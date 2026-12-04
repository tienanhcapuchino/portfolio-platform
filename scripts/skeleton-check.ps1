#Requires -Version 7
<#
.SYNOPSIS
  The walking skeleton check on a development machine: verify, build the images, start the stack,
  smoke test, database isolation check and Lighthouse. Acts on the Compose project "portfolio"
  only. The stack keeps running afterwards; stop it with
  "docker compose --project-name portfolio down".
#>
param([switch]$SkipVerify)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib' 'compose.ps1')
Set-Location -LiteralPath (Get-RepoRoot)

if (-not $SkipVerify) {
    Invoke-Native -Command 'pwsh' -Arguments @('-NoProfile', '-File', (Join-Path $PSScriptRoot 'verify.ps1'))
}

Write-Host "`n=== build images ===" -ForegroundColor Cyan
Invoke-PortfolioCompose -Arguments @('--profile', 'checks', '--profile', 'lighthouse', 'build')

Write-Host "`n=== start the stack ===" -ForegroundColor Cyan
Invoke-PortfolioCompose -Arguments @('up', '--detach', '--wait', '--wait-timeout', '180', 'migrator', 'seq', 'api', 'web', 'admin')
Invoke-PortfolioCompose -Arguments @('run', '--rm', 'seq-init')

Write-Host "`n=== smoke test ===" -ForegroundColor Cyan
Invoke-PortfolioCompose -Arguments @('--profile', 'checks', 'run', '--rm', '--no-deps', 'smoke')

Write-Host "`n=== database isolation ===" -ForegroundColor Cyan
Invoke-PortfolioCompose -Arguments @('--profile', 'checks', 'run', '--rm', '--no-deps', 'db-isolation-check')

Write-Host "`n=== Lighthouse ===" -ForegroundColor Cyan
Invoke-Native -Command 'pwsh' -Arguments @('-NoProfile', '-File', (Join-Path $PSScriptRoot 'lighthouse.ps1'))

Write-Host "`nSkeleton check passed" -ForegroundColor Green
