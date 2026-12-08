#Requires -Version 7
<#
.SYNOPSIS
  Turns the "ref" input of a deploy or rollback run into a commit SHA that is in the history of
  main, and writes it to the step output "sha" (when GITHUB_OUTPUT is set).
.DESCRIPTION
  The ref comes from a person typing it into the workflow form, so it is read from the
  environment (REF_INPUT), never put into a command line by the workflow. Needs a full clone
  (fetch-depth 0).
#>
param([string]$Ref = $env:REF_INPUT)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib' 'release.ps1')

if (-not $Ref) { $Ref = 'main' }
$sha = Resolve-DeployRef -Ref $Ref
Write-Host "ref '$Ref' resolves to $sha, which is in the history of main"
if ($env:GITHUB_OUTPUT) {
    Add-Content -LiteralPath $env:GITHUB_OUTPUT -Value "sha=$sha"
}
