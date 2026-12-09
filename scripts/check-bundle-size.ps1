#Requires -Version 7
<#
.SYNOPSIS
  Builds the web and fails when the JavaScript of any web page is over 150 KB (gzip) or the JavaScript of the admin is over 250 KB (gzip).
#>
param([switch]$SkipBuild)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib' 'common.ps1')

$root = Get-RepoRoot
Set-Location -LiteralPath $root
$env:NEXT_TELEMETRY_DISABLED = '1'

if (-not $SkipBuild) {
    Invoke-Native -Command 'pnpm' -Arguments @('--filter', 'web', 'run', 'build')
    Invoke-Native -Command 'pnpm' -Arguments @('--filter', './apps/admin', 'run', 'build')
}
Invoke-Native -Command 'node' -Arguments @((Join-Path $PSScriptRoot 'lib' 'bundle-size.mjs'), (Join-Path $root 'apps' 'web' '.next'))
Invoke-Native -Command 'node' -Arguments @((Join-Path $PSScriptRoot 'lib' 'bundle-size.mjs'), '--admin', (Join-Path $root 'apps' 'admin' 'dist'))
