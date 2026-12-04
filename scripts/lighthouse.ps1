#Requires -Version 7
<#
.SYNOPSIS
  Lighthouse against the running web container (all four categories at least 95).
#>
param([string]$EnvFile)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib' 'compose.ps1')
if (-not $EnvFile) { $EnvFile = Join-Path (Get-RepoRoot) 'deploy' '.env' }

Invoke-PortfolioCompose -EnvFile $EnvFile -Arguments @('--profile', 'lighthouse', 'run', '--rm', '--no-deps', '--build', 'lighthouse')
