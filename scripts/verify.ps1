#Requires -Version 7
<#
.SYNOPSIS
  The common quality gate. Runs every check in order and stops at the first failure.
.DESCRIPTION
  Needs: .NET SDK (global.json), Node (.nvmrc), pnpm, Docker running, and a git repository (for
  the secret scan). Works on Windows and on Ubuntu runners.
#>
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib' 'common.ps1')

$root = Get-RepoRoot
Set-Location -LiteralPath $root
$env:NEXT_TELEMETRY_DISABLED = '1'

function Invoke-Check {
    param([string]$Script)

    & pwsh -NoProfile -File (Join-Path $PSScriptRoot $Script)
    if ($LASTEXITCODE -ne 0) { throw "$Script failed." }
}

$steps = [ordered]@{
    'prerequisites'  = {
        Assert-CommandAvailable -Name 'dotnet' -Hint 'Install the .NET SDK of global.json.'
        Assert-CommandAvailable -Name 'node' -Hint 'Install the Node version of .nvmrc.'
        Assert-CommandAvailable -Name 'pnpm' -Hint 'Install pnpm.'
        Assert-CommandAvailable -Name 'docker' -Hint 'Install and start Docker.'
        Invoke-Native -Command 'docker' -Arguments @('info', '--format', '{{.ServerVersion}}')
        Invoke-Native -Command 'pnpm' -Arguments @('install', '--frozen-lockfile')
    }
    'compose rules'  = { Invoke-Check 'checks/compose-rules.ps1' }
    'secret scan'    = { Invoke-Check 'checks/secret-scan.ps1' }
    'build'          = { Invoke-Native -Command 'dotnet' -Arguments @('build', 'Portfolio.slnx', '--nologo', '-warnaserror') }
    'api contract'   = { Invoke-Check 'checks/contract.ps1' }
    'backend tests'  = { Invoke-Check 'checks/backend-tests.ps1' }
    'script tests'   = {
        Invoke-Check 'tests/u1-repo-rules.tests.ps1'
        Invoke-Check 'tests/u2-content-api.tests.ps1'
        Invoke-Check 'tests/u3-public-site.tests.ps1'
        Invoke-Check 'tests/deployment-pipeline.tests.ps1'
    }
    'lint'           = { Invoke-Native -Command 'pnpm' -Arguments @('run', 'lint') }
    'format'         = {
        Invoke-Native -Command 'dotnet' -Arguments @('format', 'Portfolio.slnx', '--no-restore', '--verify-no-changes')
        Invoke-Native -Command 'pnpm' -Arguments @('run', 'format:check')
    }
    'typecheck'      = {Invoke-Native -Command 'pnpm' -Arguments @('run', 'typecheck') }
    'ui tests'       = { Invoke-Native -Command 'pnpm' -Arguments @('run', 'test:coverage') }
    'coverage floor' = { Invoke-Check 'checks/coverage.ps1' }
    'bundle size'    = { Invoke-Check 'check-bundle-size.ps1' }
}

foreach ($step in $steps.GetEnumerator()) {
    Write-Host "`n=== $($step.Key) ===" -ForegroundColor Cyan
    try {
        & $step.Value
    }
    catch {
        Write-Host "`nverify FAILED at step '$($step.Key)': $($_.Exception.Message)" -ForegroundColor Red
        exit 1
    }
}
Write-Host "`nverify passed" -ForegroundColor Green
