#Requires -Version 7
<#
.SYNOPSIS
  Fails when the committed API contract differs from the one a build of the API produces.
#>
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '..' 'lib' 'contract.ps1')
. (Join-Path $PSScriptRoot '..' 'lib' 'contract-compare.ps1')

$package = Join-Path (Get-RepoRoot) 'packages' 'api-client'
$temp = New-VerifyTempDirectory -Name 'contract'
New-ContractFiles -DocumentDirectory $temp -TypesPath (Join-Path $temp 'schema.d.ts')

$different = @(
    Find-ContractDifferences -Pairs @(
        @{ Committed = Join-Path $package 'openapi' 'portfolio-api.json'; Generated = Join-Path $temp 'portfolio-api.json' }
        @{ Committed = Join-Path $package 'src' 'schema.d.ts'; Generated = Join-Path $temp 'schema.d.ts' }
    )
)
if ($different.Count -gt 0) {
    $different | ForEach-Object { Write-Host "FAIL $_" }
    Write-Host 'FAIL The API contract changed. Run "pwsh -File scripts/update-contract.ps1" and commit the result.'
    exit 1
}

# The package and both consumers must compile against the contract.
foreach ($workspace in @('./packages/api-client', './apps/web', './apps/admin')) {
    Invoke-Native -Command 'pnpm' -Arguments @('--dir', (Get-RepoRoot), '--filter', $workspace, 'run', 'typecheck')
}
Write-Host 'ok   the committed API contract matches the build'
