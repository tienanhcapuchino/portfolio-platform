#Requires -Version 7
<#
.SYNOPSIS
  Checks every Compose file against the repository rules (no published ports, isolation, limits).
#>
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '..' 'lib' 'common.ps1')
. (Join-Path $PSScriptRoot '..' 'lib' 'compose-rules.ps1')

$deploy = Join-Path (Get-RepoRoot) 'deploy'
$base = Join-Path $deploy 'docker-compose.yml'
$known = @('docker-compose.yml', 'docker-compose.e2e.yml', 'docker-compose.load.yml', 'docker-compose.e2e-baselines.yml', 'docker-compose.drill.yml')
$unknown = Get-ChildItem -LiteralPath $deploy -Filter '*compose*.y*ml' | Where-Object { $_.Name -notin $known }
if ($unknown) {
    Write-Host "FAIL unchecked Compose files: $($unknown.Name -join ', '). Add them to scripts/checks/compose-rules.ps1."
    exit 1
}

$failed = $false
$combinations = @(
    @($base),
    @($base, (Join-Path $deploy 'docker-compose.e2e.yml')),
    @($base, (Join-Path $deploy 'docker-compose.load.yml')),
    @($base, (Join-Path $deploy 'docker-compose.e2e.yml'), (Join-Path $deploy 'docker-compose.e2e-baselines.yml')),
    # The restore drill: a stack of its own, not merged with the deployed one.
    @((Join-Path $deploy 'docker-compose.drill.yml'))
)
foreach ($files in $combinations) {
    $label = ($files | Split-Path -Leaf) -join ' + '
    $violations = @(Test-ComposeModel -Model (Get-ComposeModel -Files $files))
    if ($violations.Count -eq 0) {
        Write-Host "ok   $label"
        continue
    }
    $failed = $true
    $violations | ForEach-Object { Write-Host "FAIL ${label}: $_" }
}
exit ($failed ? 1 : 0)
