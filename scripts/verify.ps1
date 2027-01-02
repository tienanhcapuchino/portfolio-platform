#Requires -Version 7
<#
.SYNOPSIS
  The common quality gate. Runs every check, cheap ones first, and reports every failing step in one run.
.DESCRIPTION
  Needs: .NET SDK (global.json), Node (.nvmrc), pnpm, Docker running, and a git repository (for
  the secret scan). Works on Windows and on Ubuntu runners.

  A failing step does not stop the run (except the prerequisites): the steps that need it are skipped and named, the
  others still run, so one run shows every problem. Writes .verify-tmp/verify/summary.md: one row per step (passed,
  FAILED, skipped, seconds) and, for each failed step, its error lines and the end of its output, plus one full log per
  failed step beside it. Claude Code reads those files; nobody has to copy a log.

  -From <step>   start at that step (the steps before it are taken as passed), to go on after a fix.
  -Only <steps>  run only these steps (comma separated), plus the prerequisites.
  -Skip <steps>  leave these steps out.
  -FailFast      stop at the first failure, as before.
  Step names: prerequisites, format, lint, typecheck, compose rules, secret scan, build, api contract, script tests,
  ui tests, backend tests, coverage floor, bundle size.
.EXAMPLE
  pwsh scripts/verify.ps1
  pwsh scripts/verify.ps1 -From 'ui tests'
  pwsh scripts/verify.ps1 -Only 'build,backend tests'
#>
param(
    [string]$From,
    [string[]]$Only,
    [string[]]$Skip,
    [switch]$FailFast
)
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

# Cheap and fast first, Docker and builds last. `needs`: the steps whose failure makes this one pointless.
$steps = [ordered]@{
    'prerequisites'  = @{ needs = @(); run = {
            Assert-CommandAvailable -Name 'dotnet' -Hint 'Install the .NET SDK of global.json.'
            Assert-CommandAvailable -Name 'node' -Hint 'Install the Node version of .nvmrc.'
            Assert-CommandAvailable -Name 'pnpm' -Hint 'Install pnpm.'
            Assert-CommandAvailable -Name 'docker' -Hint 'Install and start Docker.'
            # A running api holds the dlls of bin/: say so now, not at the build step much later.
            $api = @(Get-Process -Name 'Portfolio.Api' -ErrorAction SilentlyContinue)
            if ($api.Count) { throw "Portfolio.Api is running (PID $($api.Id -join ', ')) and locks the build output. Stop it and run again." }
            Invoke-Native -Command 'docker' -Arguments @('info', '--format', '{{.ServerVersion}}')
            Invoke-Native -Command 'pnpm' -Arguments @('install', '--frozen-lockfile')
            Invoke-Native -Command 'dotnet' -Arguments @('restore', 'Portfolio.slnx', '--nologo')
        }
    }
    'format'         = @{ needs = @(); run = {
            Invoke-Native -Command 'dotnet' -Arguments @('format', 'Portfolio.slnx', '--no-restore', '--verify-no-changes')
            Invoke-Native -Command 'pnpm' -Arguments @('run', 'format:check')
        }
    }
    'lint'           = @{ needs = @(); run = { Invoke-Native -Command 'pnpm' -Arguments @('run', 'lint') } }
    'typecheck'      = @{ needs = @(); run = { Invoke-Native -Command 'pnpm' -Arguments @('run', 'typecheck') } }
    'compose rules'  = @{ needs = @(); run = { Invoke-Check 'checks/compose-rules.ps1' } }
    'secret scan'    = @{ needs = @(); run = { Invoke-Check 'checks/secret-scan.ps1' } }
    'build'          = @{ needs = @(); run = { Invoke-Native -Command 'dotnet' -Arguments @('build', 'Portfolio.slnx', '--nologo', '--no-restore', '-warnaserror') } }
    'api contract'   = @{ needs = @('build'); run = { Invoke-Check 'checks/contract.ps1' } }
    'script tests'   = @{ needs = @(); run = {
            Invoke-Check 'tests/u1-repo-rules.tests.ps1'
            Invoke-Check 'tests/u2-content-api.tests.ps1'
            Invoke-Check 'tests/u3-public-site.tests.ps1'
            Invoke-Check 'tests/deployment-pipeline.tests.ps1'
            Invoke-Check 'tests/backup.tests.ps1'
            Invoke-Check 'tests/monitoring.tests.ps1'
        }
    }
    # One package at a time and at most four workers: web and admin side by side, each with a worker per core, starve each other
    # and give false timeouts.
    'ui tests'       = @{ needs = @(); run = {
            $workers = [math]::Max(1, [math]::Min(4, [Environment]::ProcessorCount - 1))
            Invoke-Native -Command 'pnpm' -Arguments @('-r', '--workspace-concurrency=1', 'run', 'test:coverage', "--maxWorkers=$workers")
        }
    }
    'backend tests'  = @{ needs = @('build'); run = { Invoke-Check 'checks/backend-tests.ps1' } }
    'coverage floor' = @{ needs = @('ui tests', 'backend tests'); run = { Invoke-Check 'checks/coverage.ps1' } }
    'bundle size'    = @{ needs = @(); run = { Invoke-Check 'check-bundle-size.ps1' } }
}

$names = @($steps.Keys)
$split = { param($v) @($v | Where-Object { $_ } | ForEach-Object { $_ -split ',' } | ForEach-Object { $_.Trim() } | Where-Object { $_ }) }
$onlyList = & $split $Only
$skipList = & $split $Skip
foreach ($n in @($onlyList) + @($skipList) + @(& $split $From)) {
    if ($names -notcontains $n) { throw "Unknown step '$n'. Steps: $($names -join ', ')" }
}
$fromIndex = $From ? $names.IndexOf($From.Trim()) : 0

$out = Join-Path $root '.verify-tmp' 'verify'
if (Test-Path -LiteralPath $out) { Remove-Item -LiteralPath $out -Recurse -Force }
New-Item -ItemType Directory -Force -Path $out | Out-Null
$results = [System.Collections.Generic.List[object]]::new()
$state = @{}
$total = [System.Diagnostics.Stopwatch]::StartNew()

for ($i = 0; $i -lt $names.Count; $i++) {
    $name = $names[$i]
    $step = $steps[$name]
    $why = $null
    if ($name -ne 'prerequisites') {
        if ($i -lt $fromIndex) { $why = "before -From '$From'" }
        elseif ($onlyList.Count -and $onlyList -notcontains $name) { $why = 'not in -Only' }
        elseif ($skipList -contains $name) { $why = '-Skip' }
        else {
            $broken = @($step.needs | Where-Object { $state[$_] -in @('FAILED', 'skipped (needs)') })
            if ($broken.Count) { $why = "needs $($broken -join ', ')" }
        }
    }
    if ($why) {
        $state[$name] = ($why -like 'needs *') ? 'skipped (needs)' : 'skipped'
        $results.Add([pscustomobject]@{ Name = $name; State = $state[$name]; Seconds = 0; Note = $why; Lines = @() })
        Write-Host "`n--- $name skipped ($why)" -ForegroundColor DarkGray
        continue
    }

    Write-Host "`n=== $name ===" -ForegroundColor Cyan
    $watch = [System.Diagnostics.Stopwatch]::StartNew()
    $lines = [System.Collections.Generic.List[string]]::new()
    $ok = $true
    try {
        & $step.run 2>&1 | ForEach-Object {
            # A line of a native command on stderr arrives as an error record; an empty one prints as the type name.
            $s = ($_ -is [System.Management.Automation.ErrorRecord]) ? $_.Exception.Message : "$_"
            if ($s -eq 'System.Management.Automation.RemoteException') { $s = '' }
            $lines.Add($s); Write-Host $s
        }
    }
    catch {
        $lines.Add("$($_.Exception.Message)")
        Write-Host $_.Exception.Message -ForegroundColor Red
        $ok = $false
    }
    $watch.Stop()
    $state[$name] = $ok ? 'passed' : 'FAILED'
    $results.Add([pscustomobject]@{ Name = $name; State = $state[$name]; Seconds = [math]::Round($watch.Elapsed.TotalSeconds); Note = ''; Lines = $lines.ToArray() })
    Write-Host "=== ${name}: $($state[$name]) in $([math]::Round($watch.Elapsed.TotalSeconds))s" -ForegroundColor ($ok ? 'Green' : 'Red')
    if (-not $ok -and ($FailFast -or $name -eq 'prerequisites')) { break }
}
$total.Stop()

# ---------- summary for Claude Code ----------
$ansi = "`e\[[0-9;]*m"
$errorPattern = '(?i)(\berror\b|\bfail(ed|ure)?\b|×|✗|expected|exception|\bAssert\.)'
$failed = @($results | Where-Object State -eq 'FAILED')
$dirty = (git status --porcelain) ? ' + uncommitted changes' : ''
$md = [System.Collections.Generic.List[string]]::new()
$md.Add("# verify.ps1: $(if ($failed.Count) { "$($failed.Count) step(s) failed" } else { 'passed' })")
$md.Add('')
$md.Add("Run $(Get-Date -Format 'yyyy-MM-dd HH:mm'), $([math]::Round($total.Elapsed.TotalMinutes, 1)) min, commit ``$(git rev-parse --short HEAD)``$dirty.")
$md.Add('')
$md.Add('| Step | Result | Seconds | Note |')
$md.Add('| --- | --- | --- | --- |')
foreach ($r in $results) { $md.Add("| $($r.Name) | $($r.State) | $($r.Seconds) | $($r.Note) |") }
if ($failed.Count) {
    $md.Add('')
    $md.Add("After the fix, run only what failed: ``pwsh scripts/verify.ps1 -Only '$(@($failed.Name) -join ',')'``")
}
foreach ($r in $failed) {
    $clean = @($r.Lines | ForEach-Object { $_ -replace $ansi, '' })
    $log = Join-Path $out ("$($r.Name -replace '\W', '-').log")
    $clean | Set-Content -LiteralPath $log -Encoding utf8
    $md.Add('')
    $md.Add("## $($r.Name)")
    $md.Add('')
    $md.Add("Full output: ``.verify-tmp/verify/$(Split-Path -Leaf $log)``")
    $md.Add('')
    $md.Add('Error lines (first 80):')
    $md.Add('```text')
    @($clean | Where-Object { $_ -match $errorPattern } | Select-Object -First 80) | ForEach-Object { $md.Add($_) }
    $md.Add('```')
    $md.Add('')
    $md.Add('Last 80 lines:')
    $md.Add('```text')
    @($clean | Select-Object -Last 80) | ForEach-Object { $md.Add($_) }
    $md.Add('```')
}
$summary = Join-Path $out 'summary.md'
$md | Set-Content -LiteralPath $summary -Encoding utf8

Write-Host ''
$results | Format-Table Name, State, Seconds, Note -AutoSize | Out-String | Write-Host
Write-Host "Summary for Claude Code: $summary" -ForegroundColor Cyan
if ($failed.Count) {
    Write-Host "verify FAILED: $(@($failed.Name) -join ', ')" -ForegroundColor Red
    exit 1
}
if (@($results | Where-Object { $_.State -like 'skipped*' }).Count) {
    Write-Host 'verify passed for the steps that ran (some were skipped: not a full pass)' -ForegroundColor Yellow
    exit 0
}
Write-Host "`nverify passed" -ForegroundColor Green
