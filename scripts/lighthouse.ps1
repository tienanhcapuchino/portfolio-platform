#Requires -Version 7
<#
.SYNOPSIS
  Lighthouse against the running web container: seven pages of the public site (home in both
  languages, the project list, one case study, the CV, the contact page in both languages), every
  category at least 95.
.DESCRIPTION
  Uses the e2e stack (sample data, no tunnel), so the safety guard runs first and the sample data
  is loaded before the measurement.
  -NoBuild (the tests workflow): the images of the stack were loaded from the build of the run and
  are used as they are; only the browser image of this test is built.
  One look is measured (ADR-0047): the default theme in light mode, straight from the web container. Each page is measured
  once without counting it, then five times.
  -Quick: three pages (/, /projects, one case study), three runs each, for a look while fixing. For reference only.
  After the run, .verify-tmp/lighthouse/summary.md has the scores of every page and, for the pages below the
  floor, the audits that pull them down (read it, do not copy the log).
#>
param([string]$EnvFile, [switch]$NoBuild, [switch]$Quick)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib' 'compose.ps1')
. (Join-Path $PSScriptRoot 'lib' 'stack-guard.ps1')
. (Join-Path $PSScriptRoot 'lib' 'test-secret.ps1')
if (-not $EnvFile) { $EnvFile = Join-Path (Get-RepoRoot) 'deploy' '.env' }

Assert-PortfolioStackGuard -EnvFile $EnvFile | Out-Null

$files = @('--file', (Join-Path (Get-RepoRoot) 'deploy' 'docker-compose.e2e.yml'))
$stackBuild = if ($NoBuild) { @() } else { @('--build') }
$results = Join-Path (Get-RepoRoot) '.verify-tmp' 'lighthouse'
$summary = Join-Path $results 'summary.md'
New-Item -ItemType Directory -Force -Path $results | Out-Null
# The browser image runs as its own user, who must be able to write the summary into the folder of the host.
if ($IsLinux) { chmod 0777 $results }
$quickVariables = @(if ($Quick) {
        '-e', 'LIGHTHOUSE_URLS=http://localhost:3000/,http://localhost:3000/projects,http://localhost:3000/projects/sample-full', '-e', 'LIGHTHOUSE_RUNS=3'
    })
# A summary of an earlier run must never be read as the one of this run.
Remove-Item -LiteralPath $summary -Force -ErrorAction SilentlyContinue
$setSecret = Use-TestRevalidateSecret
$setKey = Use-TestAdminEncryptionKey
$setRustFs = Use-TestRustFsKeys
try {
    # rustfs with the api: both get the keys of this run, or every picture would answer 503.
    Invoke-PortfolioCompose -EnvFile $EnvFile -Arguments ($files + @('up', '--detach') + $stackBuild + @('--wait', '--wait-timeout', '180', 'migrator', 'seq', 'rustfs', 'api', 'web'))
    Invoke-PortfolioCompose -EnvFile $EnvFile -Arguments ($files + @('exec', '-T', 'api', 'dotnet', 'Portfolio.Api.dll', 'seed-sample'))
    Invoke-PortfolioCompose -EnvFile $EnvFile -Arguments ($files + @('--profile', 'lighthouse', 'run', '--rm', '--no-deps', '--build', '--volume', "${results}:/reports", '-e', 'LIGHTHOUSE_SUMMARY_DIR=/reports') + $quickVariables + @('lighthouse'))
}
finally {
    Clear-TestRevalidateSecret -Set $setSecret
    Clear-TestAdminEncryptionKey -Set $setKey
    Clear-TestRustFsKeys -Set $setRustFs
    if (Test-Path -LiteralPath $summary) { Write-Host "Summary for Claude Code: $summary" }
}
