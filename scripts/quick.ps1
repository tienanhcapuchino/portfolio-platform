#Requires -Version 7
<#
.SYNOPSIS
  Fast checks of the files changed on this branch, for Claude Code to run itself before handing work over.
.DESCRIPTION
  Takes the files changed since the branch left main (committed, staged, unstaged and new), and runs only the checks that
  can fail because of them: prettier and eslint on those files, the type check of the packages they are in (and of the
  packages that use them), the vitest tests that import them, and for C#: build, dotnet format on those files, the unit
  tests. It does not stop at the first failure: one run shows every failing step. Integration tests (Docker) only with
  -Integration and a filter. No Playwright, no e2e, no coverage.

  Writes .verify-tmp/quick/summary.md: one row per step (passed, failed, skipped, seconds) and, for a failed step, its
  error lines and the end of its output. Read that file instead of asking for a log.

  The build goes to .verify-tmp/quick/artifacts (dotnet --artifacts-path), so an api that is running from bin/ does not
  lock it.
.EXAMPLE
  pwsh scripts/quick.ps1
  pwsh scripts/quick.ps1 -All                       # every package, not only the changed ones (still no e2e)
  pwsh scripts/quick.ps1 -Integration 'FullyQualifiedName~Branding'
#>
param(
    [string]$Base = 'origin/main',
    [switch]$Uncommitted,
    [switch]$All,
    [switch]$NoDotnet,
    [switch]$NoWeb,
    [string]$Integration
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib' 'common.ps1')
$root = Get-RepoRoot
Set-Location -LiteralPath $root
$env:NEXT_TELEMETRY_DISABLED = '1'

$out = Join-Path $root '.verify-tmp' 'quick'
New-Item -ItemType Directory -Force -Path $out | Out-Null
$artifacts = Join-Path $out 'artifacts'

# ---------- the changed files ----------
# -Uncommitted: only what is not committed yet (the loop of one fix). Default: everything the branch changed.
$mergeBase = $Uncommitted ? 'HEAD' : (git merge-base HEAD $Base 2>$null)
if (-not $mergeBase) { $mergeBase = $Base }
$changed = @(
    git diff --name-only --diff-filter=ACMR $mergeBase
    git ls-files --others --exclude-standard
) | Where-Object { $_ } | Sort-Object -Unique | Where-Object { Test-Path -LiteralPath (Join-Path $root $_) }

# Where a JavaScript file belongs: the folder of the workspace package that holds it.
$jsPackages = @('apps/web', 'apps/admin', 'tests/e2e') + @(Get-ChildItem -Directory (Join-Path $root 'packages') | ForEach-Object { "packages/$($_.Name)" })
function Get-JsPackage([string]$file) {
    foreach ($p in $jsPackages) { if ($file.StartsWith("$p/")) { return $p } }
    return $null
}
$jsExt = '\.(ts|tsx|js|jsx|mjs|cjs)$'
$prettierScope = '^(apps|packages|tests/e2e)/|^deploy/.*\.(mjs|json)$|^scripts/.*\.mjs$|^[^/]+\.mjs$'
$jsChanged = @($changed | Where-Object { $_ -match $prettierScope })
$csChanged = @($changed | Where-Object { $_ -match '\.(cs|csproj|props|targets|slnx|editorconfig)$' -or $_ -match '^contracts/' })
$touched = @($jsChanged | ForEach-Object { Get-JsPackage $_ } | Where-Object { $_ } | Sort-Object -Unique)
if ($All) { $touched = $jsPackages }

# ---------- running a step ----------
$results = [System.Collections.Generic.List[object]]::new()
function Invoke-Step {
    param([string]$Name, [scriptblock]$Body, [string]$SkipReason)

    if ($SkipReason) {
        $results.Add([pscustomobject]@{ Name = $Name; State = 'skipped'; Seconds = 0; Note = $SkipReason; Lines = @() })
        Write-Host "--- ${Name}: skipped ($SkipReason)" -ForegroundColor DarkGray
        return $true
    }
    Write-Host "`n=== $Name ===" -ForegroundColor Cyan
    $watch = [System.Diagnostics.Stopwatch]::StartNew()
    $lines = [System.Collections.Generic.List[string]]::new()
    $ok = $true
    try {
        $global:LASTEXITCODE = 0
        & $Body 2>&1 | ForEach-Object {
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
    $results.Add([pscustomobject]@{
            Name = $Name; State = ($ok ? 'passed' : 'FAILED'); Seconds = [math]::Round($watch.Elapsed.TotalSeconds)
            Note = ''; Lines = $lines.ToArray()
        })
    Write-Host ($ok ? "=== ${Name}: passed" : "=== ${Name}: FAILED") -ForegroundColor ($ok ? 'Green' : 'Red')
    return $ok
}
function Invoke-Tool([string]$Command, [string[]]$Arguments) {
    & $Command @Arguments
    if ($LASTEXITCODE -ne 0) {
        $shown = @($Arguments | Select-Object -First 8) -join ' '
        if ($Arguments.Count -gt 8) { $shown += " … (+$($Arguments.Count - 8) more)" }
        throw "exit code ${LASTEXITCODE}: $Command $shown"
    }
}

# On Windows pnpm starts the tools through cmd, which refuses a command line over 8191 characters: a long file list goes in
# several runs. Every run is made, then the step fails if one of them failed.
$maxListLength = 6000
function Invoke-ToolOnFiles([string]$Command, [string[]]$Arguments, [string[]]$Files) {
    $batches = [System.Collections.Generic.List[string[]]]::new()
    $batch = @(); $length = 0
    foreach ($f in $Files) {
        if ($batch.Count -and $length + $f.Length + 3 -gt $maxListLength) { $batches.Add($batch); $batch = @(); $length = 0 }
        $batch += $f; $length += $f.Length + 3
    }
    if ($batch.Count) { $batches.Add($batch) }
    $errors = @()
    foreach ($b in $batches) {
        try { Invoke-Tool $Command ($Arguments + $b) } catch { $errors += $_.Exception.Message }
    }
    if ($errors.Count) { throw ($errors -join "`n") }
}
# One vitest worker per core starves the first test of each file (findBy waits one second) and gives false failures.
$workers = "--maxWorkers=$([math]::Max(1, [math]::Min(4, [Environment]::ProcessorCount - 1)))"
# vitest related needs all its files in one run; a list that is too long runs the whole package instead.
function Invoke-VitestRelated([string]$Package, [string[]]$Files) {
    $list = @($Files | ForEach-Object { [System.IO.Path]::GetRelativePath((Join-Path $root $Package), $_) -replace '\\', '/' })
    if (($list -join '   ').Length -gt $maxListLength) {
        Invoke-Tool 'pnpm' @('--dir', $Package, 'exec', 'vitest', 'run', '--reporter=dot', $workers)
        return
    }
    Invoke-Tool 'pnpm' (@('--dir', $Package, 'exec', 'vitest', 'related', '--run', '--reporter=dot', $workers, '--passWithNoTests') + $list)
}

Write-Host "quick: $($changed.Count) changed files since $($mergeBase.Substring(0, [math]::Min(10, $mergeBase.Length)))" -ForegroundColor Cyan

# ---------- JavaScript and TypeScript ----------
$noJs = if ($NoWeb) { '-NoWeb' } elseif (-not $All -and -not $jsChanged.Count) { 'no web file changed' } else { $null }

Invoke-Step 'prettier (changed files)' -SkipReason $noJs -Body {
    if ($All) { Invoke-Tool 'pnpm' @('run', 'format:check') }
    else { Invoke-ToolOnFiles 'pnpm' @('exec', 'prettier', '--check', '--ignore-unknown') $jsChanged }
} | Out-Null

foreach ($pkg in $touched) {
    $files = @($jsChanged | Where-Object { $_.StartsWith("$pkg/") -and $_ -match $jsExt } | ForEach-Object { $_.Substring($pkg.Length + 1) })
    $skip = $noJs ?? ((-not $All -and -not $files.Count) ? 'no script file changed' : $null)
    Invoke-Step "eslint $pkg" -SkipReason $skip -Body {
        $target = $All ? @('.') : $files
        Invoke-ToolOnFiles 'pnpm' @('--dir', $pkg, 'exec', 'eslint', '--max-warnings=0', '--no-warn-ignored') $target
    } | Out-Null
}
$rootScripts = @($jsChanged | Where-Object { $_ -match '^(deploy|scripts)/' -and $_ -match $jsExt })
if ($rootScripts.Count) {
    Invoke-Step 'eslint deploy, scripts' -SkipReason $noJs -Body { Invoke-Tool 'pnpm' (@('exec', 'eslint', '--max-warnings=0', '--no-warn-ignored') + $rootScripts) } | Out-Null
}

# The type check of a package also covers the packages that depend on it ("...{dir}" in pnpm).
if ($touched.Count) {
    $filters = @($touched | ForEach-Object { '--filter'; "...{./$_}" })
    Invoke-Step 'typecheck (changed packages and their users)' -SkipReason $noJs -Body {
        Invoke-Tool 'pnpm' ($filters + @('--if-present', 'run', 'typecheck'))
    } | Out-Null
}

# vitest: in a changed package, the tests that import a changed file (vitest related); a changed shared package runs its own
# tests and the related tests of web and admin.
foreach ($pkg in ($touched | Where-Object { $_ -ne 'tests/e2e' })) {
    $hasVitest = Test-Path -Path (Join-Path $root $pkg 'node_modules' '.bin' 'vitest*')
    if (-not $hasVitest) { continue }
    $files = @($jsChanged | Where-Object { $_.StartsWith("$pkg/") -and $_ -match $jsExt } | ForEach-Object { Join-Path $root $_ })
    if ($pkg -like 'apps/*') {
        $shared = @($jsChanged | Where-Object { $_ -like 'packages/*' -and $_ -match $jsExt } | ForEach-Object { Join-Path $root $_ })
        $files += $shared
    }
    $skip = $noJs ?? ((-not $All -and -not $files.Count) ? 'no file changed' : $null)
    Invoke-Step "vitest $pkg" -SkipReason $skip -Body {
        if ($All -or $pkg -like 'packages/*') { Invoke-Tool 'pnpm' @('--dir', $pkg, 'exec', 'vitest', 'run', '--reporter=dot', $workers) }
        else { Invoke-VitestRelated $pkg $files }
    } | Out-Null
}
# A shared package changed but no app did: still run the related tests of the apps.
foreach ($app in @('apps/web', 'apps/admin')) {
    if ($NoWeb -or $All -or ($touched -contains $app)) { continue }
    $shared = @($jsChanged | Where-Object { $_ -like 'packages/*' -and $_ -match $jsExt } | ForEach-Object { Join-Path $root $_ })
    if (-not $shared.Count) { continue }
    Invoke-Step "vitest $app (related to shared packages)" -Body {
        Invoke-VitestRelated $app $shared
    } | Out-Null
}

# ---------- C# ----------
$noCs = if ($NoDotnet) { '-NoDotnet' } elseif (-not $All -and -not $csChanged.Count) { 'no C# file changed' } else { $null }
if (-not $noCs -and -not (Get-Command dotnet -ErrorAction SilentlyContinue)) { $noCs = 'dotnet not found' }

$built = Invoke-Step 'dotnet build' -SkipReason $noCs -Body {
    Invoke-Tool 'dotnet' @('build', 'Portfolio.slnx', '--nologo', '-warnaserror', '--artifacts-path', $artifacts, '-clp:ErrorsOnly')
}
$csFiles = @($csChanged | Where-Object { $_ -match '\.cs$' })
Invoke-Step 'dotnet format (changed files)' -SkipReason ($noCs ?? ((-not $All -and -not $csFiles.Count) ? 'no .cs file changed' : $null)) -Body {
    $formatArgs = @('format', 'Portfolio.slnx', '--verify-no-changes', '--verbosity', 'quiet')
    if (-not $All) { $formatArgs += @('--include') + $csFiles }
    Invoke-Tool 'dotnet' $formatArgs
} | Out-Null
Invoke-Step 'dotnet unit tests' -SkipReason ($noCs ?? ($built ? $null : 'build failed')) -Body {
    Invoke-Tool 'dotnet' @('test', 'tests/Portfolio.UnitTests/Portfolio.UnitTests.csproj', '--nologo', '--no-build', '--artifacts-path', $artifacts, '--logger', 'console;verbosity=minimal')
} | Out-Null
if ($Integration) {
    Invoke-Step "dotnet integration tests ($Integration)" -SkipReason ($NoDotnet ? '-NoDotnet' : ($built ? $null : 'build failed')) -Body {
        Invoke-Tool 'dotnet' @('test', 'tests/Portfolio.IntegrationTests/Portfolio.IntegrationTests.csproj', '--nologo', '--no-build', '--artifacts-path', $artifacts, '--filter', $Integration, '--logger', 'console;verbosity=minimal')
    } | Out-Null
}

# ---------- summary ----------
$errorPattern = '(?i)(\berror\b|\bfail(ed|ure)?\b|×|✗|❯ .*\.test\.|expected|exception|\bAssert\.)'
$md = [System.Collections.Generic.List[string]]::new()
$failed = @($results | Where-Object State -eq 'FAILED')
$md.Add("# quick.ps1: $(if ($failed.Count) { "$($failed.Count) step(s) failed" } else { 'all passed' })")
$md.Add('')
$md.Add("Run $(Get-Date -Format 'yyyy-MM-dd HH:mm'), $($changed.Count) changed files since ``$mergeBase``.")
$md.Add('')
$md.Add('| Step | Result | Seconds | Note |')
$md.Add('| --- | --- | --- | --- |')
foreach ($r in $results) { $md.Add("| $($r.Name) | $($r.State) | $($r.Seconds) | $($r.Note) |") }
foreach ($r in $failed) {
    $md.Add('')
    $md.Add("## $($r.Name)")
    $md.Add('')
    $md.Add('Error lines:')
    $md.Add('```text')
    @($r.Lines | Where-Object { $_ -match $errorPattern } | Select-Object -First 60) | ForEach-Object { $md.Add($_) }
    $md.Add('```')
    $md.Add('')
    $md.Add('Last 60 lines:')
    $md.Add('```text')
    @($r.Lines | Select-Object -Last 60) | ForEach-Object { $md.Add($_) }
    $md.Add('```')
}
$summary = Join-Path $out 'summary.md'
$md | Set-Content -LiteralPath $summary -Encoding utf8
Write-Host "`nSummary: $summary" -ForegroundColor Cyan
$results | Format-Table Name, State, Seconds, Note -AutoSize | Out-String | Write-Host
exit ($failed.Count ? 1 : 0)
