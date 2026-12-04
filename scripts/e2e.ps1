#Requires -Version 7
<#
.SYNOPSIS
  Playwright and axe against the images that get deployed, with the browser inside the Compose
  network. Needs deploy/.env (PostgreSQL of this machine or of the runner) and built images.
  Report and traces land in test-results/e2e.
#>
param([string]$EnvFile)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib' 'compose.ps1')
if (-not $EnvFile) { $EnvFile = Join-Path (Get-RepoRoot) 'deploy' '.env' }

$files = @('--file', (Join-Path (Get-RepoRoot) 'deploy' 'docker-compose.e2e.yml'))
New-Item -ItemType Directory -Force -Path (Join-Path (Get-RepoRoot) 'test-results' 'e2e') | Out-Null

Invoke-PortfolioCompose -EnvFile $EnvFile -Arguments ($files + @('up', '--detach', '--build', '--wait', '--wait-timeout', '180', 'migrator', 'seq', 'api', 'web', 'admin'))
Invoke-PortfolioCompose -EnvFile $EnvFile -Arguments ($files + @('--profile', 'e2e', 'run', '--rm', '--no-deps', '--build', 'e2e'))
