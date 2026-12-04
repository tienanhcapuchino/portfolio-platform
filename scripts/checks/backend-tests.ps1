#Requires -Version 7
<#
.SYNOPSIS
  Backend tests with coverage collection. Docker must be running (Testcontainers).
#>
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '..' 'lib' 'common.ps1')

$root = Get-RepoRoot
$results = New-VerifyTempDirectory -Name 'backend-coverage'
& dotnet test (Join-Path $root 'Portfolio.slnx') --nologo `
    --settings (Join-Path $root 'tests' 'coverlet.runsettings') `
    --collect 'XPlat Code Coverage' --results-directory $results
exit $LASTEXITCODE
