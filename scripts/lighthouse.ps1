#Requires -Version 7
<#
.SYNOPSIS
  Lighthouse against the running web container: five pages of the public site (home in both
  languages, the project list, one case study, the CV), every category at least 95.
.DESCRIPTION
  Uses the e2e stack (sample data, no tunnel), so the safety guard runs first and the sample data
  is loaded before the measurement.
#>
param([string]$EnvFile)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib' 'compose.ps1')
. (Join-Path $PSScriptRoot 'lib' 'stack-guard.ps1')
. (Join-Path $PSScriptRoot 'lib' 'test-secret.ps1')
if (-not $EnvFile) { $EnvFile = Join-Path (Get-RepoRoot) 'deploy' '.env' }

Assert-PortfolioStackGuard -EnvFile $EnvFile | Out-Null

$files = @('--file', (Join-Path (Get-RepoRoot) 'deploy' 'docker-compose.e2e.yml'))
$setSecret = Use-TestRevalidateSecret
try {
    Invoke-PortfolioCompose -EnvFile $EnvFile -Arguments ($files + @('up', '--detach', '--build', '--wait', '--wait-timeout', '180', 'migrator', 'seq', 'api', 'web'))
    Invoke-PortfolioCompose -EnvFile $EnvFile -Arguments ($files + @('exec', '-T', 'api', 'dotnet', 'Portfolio.Api.dll', 'seed-sample'))
    Invoke-PortfolioCompose -EnvFile $EnvFile -Arguments ($files + @('--profile', 'lighthouse', 'run', '--rm', '--no-deps', '--build', 'lighthouse'))
}
finally {
    Clear-TestRevalidateSecret -Set $setSecret
}
