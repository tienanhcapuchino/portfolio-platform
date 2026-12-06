#Requires -Version 7
<#
.SYNOPSIS
  Measures the public pages of the web under load against a temporary PostgreSQL: 50 requests per
  second for 60 seconds, p95 at most 200 ms, memory under 80 percent of the limit, no restart.
  Development machine only; not part of verify.ps1 because the numbers depend on the machine.
.DESCRIPTION
  Same safety as measure-read-latency.ps1: the guard runs first, a temporary database that lives
  in memory holds the data, "down" is used to clean up (never with volumes), and the process
  variables it sets are restored. The shared refresh secret is a test constant.
#>
param([string]$EnvFile)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib' 'compose.ps1')
. (Join-Path $PSScriptRoot 'lib' 'stack-guard.ps1')
. (Join-Path $PSScriptRoot 'lib' 'read-latency.ps1')
. (Join-Path $PSScriptRoot 'lib' 'web-budget.ps1')
. (Join-Path $PSScriptRoot 'lib' 'test-secret.ps1')

$root = Get-RepoRoot
if (-not $EnvFile) { $EnvFile = Join-Path $root 'deploy' '.env' }

Assert-PortfolioStackGuard -EnvFile $EnvFile | Out-Null

$files = @('--file', (Join-Path $root 'deploy' 'docker-compose.load.yml'), '--profile', 'load')
$tempConnection = 'Host=loaddb;Port=5432;Database=portfolio;Username=portfolio'
$names = @('PORTFOLIO_CONNECTION_STRING', 'ASPNETCORE_ENVIRONMENT', 'REVALIDATE_SECRET')
$previous = @{}
foreach ($name in $names) { $previous[$name] = [Environment]::GetEnvironmentVariable($name) }

function Get-ComposeLines {
    param([Parameter(Mandatory)][string[]]$Arguments)

    $lines = & docker @(Get-PortfolioComposeArguments -EnvFile $EnvFile) @files @Arguments
    if ($LASTEXITCODE -ne 0) { throw "docker compose $($Arguments -join ' ') failed with exit code $LASTEXITCODE." }
    @($lines)
}

try {
    $env:PORTFOLIO_CONNECTION_STRING = $tempConnection
    $env:ASPNETCORE_ENVIRONMENT = 'Testing'
    [void](Use-TestRevalidateSecret)

    Write-Host '== Building images'
    Invoke-PortfolioCompose -EnvFile $EnvFile -Arguments ($files + @('build', 'api', 'migrator', 'web', 'webload'))
    Write-Host '== Starting the temporary database, the api and the web'
    Invoke-PortfolioCompose -EnvFile $EnvFile -Arguments ($files + @('up', '--detach', '--wait', '--wait-timeout', '180', 'loaddb'))
    Invoke-PortfolioCompose -EnvFile $EnvFile -Arguments ($files + @('up', '--detach', '--wait', '--wait-timeout', '180', 'migrator', 'seq', 'api', 'web'))

    $apiId = @(Get-ComposeLines -Arguments @('ps', '--quiet', 'api')) | Select-Object -First 1
    $webId = @(Get-ComposeLines -Arguments @('ps', '--quiet', 'web')) | Select-Object -First 1
    if (-not $apiId -or -not $webId) { throw 'The api or the web container is not running.' }
    $environment = @(& docker inspect --format '{{range .Config.Env}}{{println .}}{{end}}' $apiId)
    $target = @($environment | Where-Object { $_ -like 'ConnectionStrings__Portfolio=*' }) | Select-Object -First 1
    if (-not $target -or $target -notmatch '^ConnectionStrings__Portfolio=(?:.*;)?Host=loaddb(?:;|$)') {
        throw 'The api does not point at the temporary database; nothing was loaded.'
    }

    Write-Host '== Loading the large sample set'
    Invoke-PortfolioCompose -EnvFile $EnvFile -Arguments ($files + @('exec', '-T', 'api', 'dotnet', 'Portfolio.Api.dll', 'seed-sample', '--scale'))

    Write-Host '== Measuring (10 s warm up, 60 s at 50 requests per second)'
    $outputFile = Join-Path (New-VerifyTempDirectory -Name 'web-load') 'webload.json'
    $runArguments = @(Get-PortfolioComposeArguments -EnvFile $EnvFile) + $files + @('run', '--rm', '--no-deps', '-T', 'webload')
    $quoted = $runArguments | ForEach-Object { if ($_ -match '\s') { '"' + $_ + '"' } else { $_ } }
    $process = Start-Process -FilePath 'docker' -ArgumentList $quoted -NoNewWindow -PassThru -RedirectStandardOutput $outputFile

    $peakMemory = 0.0
    $memoryLimit = 0.0
    $cpuSamples = @()
    while (-not $process.HasExited) {
        $figure = (& docker stats --no-stream --format '{{.MemUsage}}|{{.CPUPerc}}' $webId) | Select-Object -First 1
        if ($figure) {
            $parts = $figure -split '\|'
            $memory = ConvertFrom-StatsMemory -Text $parts[0]
            $peakMemory = [Math]::Max($peakMemory, $memory.UsedMiB)
            $memoryLimit = $memory.LimitMiB
            $cpuSamples += [double]($parts[1].TrimEnd('%'))
        }
        Start-Sleep -Seconds 3
    }
    $process.WaitForExit()
    if ($process.ExitCode -ne 0) { throw "The load generator failed with exit code $($process.ExitCode)." }

    $report = (Get-Content -LiteralPath $outputFile | Where-Object { $_ -match '^\s*\{' } | Select-Object -Last 1) | ConvertFrom-Json
    $restarts = [int](& docker inspect --format '{{.RestartCount}}' $webId)
    $cpu = if ($cpuSamples.Count -gt 0) { ($cpuSamples | Measure-Object -Average).Average } else { 0 }

    Write-Host ("Requests {0}  statuses {1}  p50 {2} ms  p95 {3} ms  max {4} ms" -f $report.requests, ($report.statuses | ConvertTo-Json -Compress), $report.p50Ms, $report.p95Ms, $report.maxMs)
    Write-Host ("Web container: peak memory {0:N1} MiB of {1:N0} MiB; average CPU {2:N1} percent; restarts {3}" -f $peakMemory, $memoryLimit, $cpu, $restarts)

    $failures = @(Get-WebBudgetFailures -Report $report -PeakMemoryMiB $peakMemory -MemoryLimitMiB $memoryLimit -RestartCount $restarts)
    if ($failures.Count -gt 0) {
        $failures | ForEach-Object { Write-Host "FAIL $_" }
        $script:MeasurementFailed = $true
    }
    else {
        Write-Host 'All budgets met.'
    }
}
finally {
    Write-Host '== Cleaning up'
    try {
        Invoke-PortfolioCompose -EnvFile $EnvFile -Arguments ($files + @('down'))
    }
    finally {
        foreach ($name in $names) { [Environment]::SetEnvironmentVariable($name, $previous[$name]) }
    }
}

exit ($script:MeasurementFailed ? 1 : 0)
