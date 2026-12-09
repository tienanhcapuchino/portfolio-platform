#Requires -Version 7
<#
.SYNOPSIS
  Enforces the line coverage floor separately for the backend, web and admin. Run after
  backend-tests.ps1 and "pnpm run test:coverage".
#>
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '..' 'lib' 'common.ps1')
. (Join-Path $PSScriptRoot '..' 'lib' 'coverage.ps1')

$root = Get-RepoRoot
$reports = @(Get-ChildItem -LiteralPath (Join-Path $root '.verify-tmp' 'backend-coverage') -Recurse -Filter 'coverage.cobertura.xml')
if ($reports.Count -lt 2) {
    Write-Host "FAIL expected the coverage reports of both backend test projects, found $($reports.Count)."
    exit 1
}

$passed = @(
    Test-CoverageFloor -Name 'backend' -Coverage (Get-CoberturaLineCoverage -ReportPaths $reports.FullName)
    # The admin login code of the backend holds 90%; the admin UI login module holds the same in
    # apps/admin/vitest.config.ts (src/features/auth).
    Test-CoverageFloor -Name 'backend admin login' -Floor $script:LoginCoverageFloor -Coverage (Get-CoberturaLineCoverage -ReportPaths $reports.FullName -ClassNamePattern $script:LoginClassPattern)
    foreach ($app in @('web', 'admin')) {
        Test-CoverageFloor -Name $app -Coverage (Get-SummaryLineCoverage -SummaryPath (Join-Path $root 'apps' $app 'coverage' 'coverage-summary.json'))
    }
)
exit (($passed -contains $false) ? 1 : 0)
