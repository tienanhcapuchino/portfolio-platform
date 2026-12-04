#Requires -Version 7
<#
.SYNOPSIS
  Regenerates the committed API contract in packages/api-client after an API change.
#>
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib' 'contract.ps1')

$package = Join-Path (Get-RepoRoot) 'packages' 'api-client'
New-ContractFiles -DocumentDirectory (Join-Path $package 'openapi') -TypesPath (Join-Path $package 'src' 'schema.d.ts')
Write-Host 'The API contract was regenerated. Review and commit the changes in packages/api-client.'
