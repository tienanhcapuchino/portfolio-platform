#Requires -Version 7
<#
.SYNOPSIS
  Lighthouse against the running web container: five pages of the public site (home in both
  languages, the project list, one case study, the CV), every category at least 95.
.DESCRIPTION
  Uses the e2e stack (sample data, no tunnel), so the safety guard runs first and the sample data
  is loaded before the measurement.
  -NoBuild (the tests workflow): the images of the stack were loaded from the build of the run and
  are used as they are; only the browser image of this test is built.
#>
param([string]$EnvFile, [switch]$NoBuild)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib' 'compose.ps1')
. (Join-Path $PSScriptRoot 'lib' 'stack-guard.ps1')
. (Join-Path $PSScriptRoot 'lib' 'test-secret.ps1')
if (-not $EnvFile) { $EnvFile = Join-Path (Get-RepoRoot) 'deploy' '.env' }

Assert-PortfolioStackGuard -EnvFile $EnvFile | Out-Null

$files = @('--file', (Join-Path (Get-RepoRoot) 'deploy' 'docker-compose.e2e.yml'))
$stackBuild = if ($NoBuild) { @() } else { @('--build') }
$setSecret = Use-TestRevalidateSecret
$setKey = Use-TestAdminEncryptionKey
# The pages are measured by service name (the browser container is not in the namespace of web), so the site
# must name itself the same way: its canonical links and metadata come from SITE_URL.
$previousSiteUrl = $env:SITE_URL
$env:SITE_URL = 'http://web:3000'
try {
    Invoke-PortfolioCompose -EnvFile $EnvFile -Arguments ($files + @('up', '--detach') + $stackBuild + @('--wait', '--wait-timeout', '180', 'migrator', 'seq', 'api', 'web', 'admin'))
    Invoke-PortfolioCompose -EnvFile $EnvFile -Arguments ($files + @('exec', '-T', 'api', 'dotnet', 'Portfolio.Api.dll', 'seed-sample'))
    Invoke-PortfolioCompose -EnvFile $EnvFile -Arguments ($files + @('--profile', 'lighthouse', 'run', '--rm', '--no-deps', '--build', 'lighthouse'))
}
finally {
    $env:SITE_URL = $previousSiteUrl
    Clear-TestRevalidateSecret -Set $setSecret
    Clear-TestAdminEncryptionKey -Set $setKey
}
