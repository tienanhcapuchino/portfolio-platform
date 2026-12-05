#Requires -Version 7
<#
.SYNOPSIS
  Measures the public read endpoints under load against a temporary PostgreSQL (NFR1.6, NFR9.10 to
  NFR9.12). Development machine only; not part of verify.ps1 because the numbers depend on the machine.
.DESCRIPTION
  1. The safety guard runs first and refuses anything that is not a development stack.
  2. Builds the images, starts a temporary database (service loaddb, data in memory, no port),
     the migrator, seq and the api against it, checks that the api really points there, loads the
     large sample set and sends 50 requests per second for 60 seconds after a 10 second warm up.
  3. The p95 of each endpoint comes from the request log of the api, not from the client.
  4. Cleans up with "down" (never with volumes) and restores the two process variables it set.
  Report: the table printed here. Exit code 1 when a budget is missed; the budgets are not relaxed.
#>
param([string]$EnvFile)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib' 'compose.ps1')
. (Join-Path $PSScriptRoot 'lib' 'stack-guard.ps1')
. (Join-Path $PSScriptRoot 'lib' 'read-latency.ps1')

$root = Get-RepoRoot
if (-not $EnvFile) { $EnvFile = Join-Path $root 'deploy' '.env' }

# Step 1. Nothing below runs, and nothing is cleaned up, when the guard refuses.
Assert-PortfolioStackGuard -EnvFile $EnvFile | Out-Null

$loadFile = Join-Path $root 'deploy' 'docker-compose.load.yml'
$files = @('--file', $loadFile, '--profile', 'load')
$tempConnection = 'Host=loaddb;Port=5432;Database=portfolio;Username=portfolio'
$names = @('PORTFOLIO_CONNECTION_STRING', 'ASPNETCORE_ENVIRONMENT')
$previous = @{}
foreach ($name in $names) { $previous[$name] = [Environment]::GetEnvironmentVariable($name) }

function Get-ComposeLines {
    param([Parameter(Mandatory)][string[]]$Arguments)

    $lines = & docker @(Get-PortfolioComposeArguments -EnvFile $EnvFile) @files @Arguments
    if ($LASTEXITCODE -ne 0) { throw "docker compose $($Arguments -join ' ') failed with exit code $LASTEXITCODE." }
    @($lines)
}

function Get-ApiContainer {
    $id = @(Get-ComposeLines -Arguments @('ps', '--quiet', 'api')) | Select-Object -First 1
    if (-not $id) { throw 'The api container is not running.' }
    $id
}

try {
    # Step 2 and 3. The process variables win over the env file in Compose.
    $env:PORTFOLIO_CONNECTION_STRING = $tempConnection
    $env:ASPNETCORE_ENVIRONMENT = 'Testing'

    Write-Host '== Building images'
    Invoke-PortfolioCompose -EnvFile $EnvFile -Arguments ($files + @('build', 'api', 'migrator', 'loadgen'))

    Write-Host '== Starting the temporary database, the migrator, seq and the api'
    Invoke-PortfolioCompose -EnvFile $EnvFile -Arguments ($files + @('up', '--detach', '--wait', '--wait-timeout', '180', 'loaddb'))
    Invoke-PortfolioCompose -EnvFile $EnvFile -Arguments ($files + @('up', '--detach', '--wait', '--wait-timeout', '180', 'migrator', 'seq', 'api'))

    # Step 5. The connection string is read but never printed.
    $apiId = Get-ApiContainer
    $environment = @(& docker inspect --format '{{range .Config.Env}}{{println .}}{{end}}' $apiId)
    $target = @($environment | Where-Object { $_ -like 'ConnectionStrings__Portfolio=*' }) | Select-Object -First 1
    if (-not $target -or $target -notmatch '^ConnectionStrings__Portfolio=(?:.*;)?Host=loaddb(?:;|$)') {
        throw 'The api does not point at the temporary database; nothing was loaded.'
    }
    if ('ASPNETCORE_ENVIRONMENT=Testing' -notin $environment) {
        throw 'The api does not run in the Testing environment; nothing was loaded.'
    }
    Write-Host 'The api points at the temporary database.'

    Write-Host '== Loading the large sample set'
    Invoke-PortfolioCompose -EnvFile $EnvFile -Arguments ($files + @('exec', '-T', 'api', 'dotnet', 'Portfolio.Api.dll', 'seed-sample', '--scale'))

    # Step 7. The load generator runs as a child process so memory can be sampled meanwhile.
    Write-Host '== Measuring (10 s warm up, 60 s at 50 requests per second)'
    $outputFile = Join-Path (New-VerifyTempDirectory -Name 'read-latency') 'loadgen.json'
    $runArguments = @(Get-PortfolioComposeArguments -EnvFile $EnvFile) + $files + @('run', '--rm', '--no-deps', '-T', 'loadgen')
    $quoted = $runArguments | ForEach-Object { if ($_ -match '\s') { '"' + $_ + '"' } else { $_ } }
    $process = Start-Process -FilePath 'docker' -ArgumentList $quoted -NoNewWindow -PassThru -RedirectStandardOutput $outputFile

    $peakMemory = 0.0
    $memoryLimit = 0.0
    while (-not $process.HasExited) {
        $figure = (& docker stats --no-stream --format '{{.MemUsage}}' $apiId) | Select-Object -First 1
        if ($figure) {
            $memory = ConvertFrom-StatsMemory -Text $figure
            $peakMemory = [Math]::Max($peakMemory, $memory.UsedMiB)
            $memoryLimit = $memory.LimitMiB
        }
        Start-Sleep -Seconds 3
    }
    $process.WaitForExit()
    if ($process.ExitCode -ne 0) { throw "The load generator failed with exit code $($process.ExitCode)." }

    $report = (Get-Content -LiteralPath $outputFile | Where-Object { $_ -match '^\s*\{' } | Select-Object -Last 1) | ConvertFrom-Json
    $from = [datetime]::Parse($report.windowStart, [cultureinfo]::InvariantCulture, [System.Globalization.DateTimeStyles]::AdjustToUniversal)
    $to = [datetime]::Parse($report.windowEnd, [cultureinfo]::InvariantCulture, [System.Globalization.DateTimeStyles]::AdjustToUniversal).AddSeconds(1)

    # p95 from the request log of the api.
    $logLines = Get-ComposeLines -Arguments @('logs', '--no-log-prefix', '--no-color', '--since', $from.AddSeconds(-5).ToString('o'), 'api')
    $summary = @(Get-LatencySummary -Records @(ConvertFrom-ApiRequestLog -Lines $logLines -From $from -To $to))

    $restarts = [int](& docker inspect --format '{{.RestartCount}}' $apiId)
    $largest = ($report.groups.PSObject.Properties | Where-Object { $_.Name -in 'projects', 'posts' } |
            ForEach-Object { $_.Value.maxBytes } | Measure-Object -Maximum).Maximum

    Write-Host ''
    Write-Host 'Server side latency (from the api request log)'
    $summary | Format-Table Group, Count, P95Ms, Failures -AutoSize | Out-String | Write-Host
    Write-Host 'Client side view (load generator)'
    $report.groups.PSObject.Properties | ForEach-Object {
        Write-Host ("  {0,-9} requests {1,5}  statuses {2}  largest body {3,8} bytes  client p95 {4} ms" -f $_.Name, $_.Value.count, ($_.Value.statuses | ConvertTo-Json -Compress), $_.Value.maxBytes, $_.Value.clientP95Ms)
    }
    Write-Host ("Peak memory of the api: {0:N1} MiB of {1:N0} MiB; restarts: {2}" -f $peakMemory, $memoryLimit, $restarts)

    $failures = @(Get-ReadBudgetFailures `
            -Summary $summary `
            -ExpectedGroups @('profile', 'projects', 'project', 'posts', 'post', 'page') `
            -LargestListBytes ([int]$largest) `
            -PeakMemoryMiB $peakMemory `
            -MemoryLimitMiB $memoryLimit `
            -RestartCount $restarts)
    if ($failures.Count -gt 0) {
        $failures | ForEach-Object { Write-Host "FAIL $_" }
        $script:MeasurementFailed = $true
    }
    else {
        Write-Host 'All budgets met.'
    }
}
finally {
    # Step 8. Only reached after the guard allowed the run. Volumes are kept (no -v).
    Write-Host '== Cleaning up'
    try {
        Invoke-PortfolioCompose -EnvFile $EnvFile -Arguments ($files + @('down'))
    }
    finally {
        foreach ($name in $names) { [Environment]::SetEnvironmentVariable($name, $previous[$name]) }
    }
}

exit ($script:MeasurementFailed ? 1 : 0)
