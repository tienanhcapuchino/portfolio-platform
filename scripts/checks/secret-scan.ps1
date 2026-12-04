#Requires -Version 7
<#
.SYNOPSIS
  Secret scan with gitleaks. Exceptions live in the committed .gitleaks.toml, each with a reason.
.DESCRIPTION
  Without -CommitRange the working tree is scanned: tracked files and new files git does not
  ignore (so a local .env is left alone). With -CommitRange (for example "base..head") the
  history of those commits is scanned.
#>
param([string]$CommitRange)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '..' 'lib' 'common.ps1')

$image = 'zricethezav/gitleaks:v8.30.1@sha256:c00b6bd0aeb3071cbcb79009cb16a60dd9e0a7c60e2be9ab65d25e6bc8abbb7f'
$root = Get-RepoRoot

Assert-CommandAvailable -Name 'git' -Hint 'Install Git.'
& git -C $root rev-parse --is-inside-work-tree 2>$null | Out-Null
if ($LASTEXITCODE -ne 0) {
    Write-Host 'FAIL The secret scan needs the list of files git knows about, but this folder is not a git repository.'
    Write-Host '     Run "git init" in the project root first (docs/03-quy-trinh-ai-dlc.md, section 2).'
    exit 1
}

$docker = @('run', '--rm', '--network', 'none', '--label', 'io.portfolio.project=portfolio')
if ($CommitRange) {
    $arguments = $docker + @(
        '--volume', "${root}:/repo:ro", $image,
        'git', '/repo', "--log-opts=$CommitRange", '--config', '/repo/.gitleaks.toml', '--redact', '--no-banner')
}
else {
    $listing = (& git -C $root -c core.quotepath=false ls-files --cached --others --exclude-standard -z) -join "`n"
    if ($LASTEXITCODE -ne 0) { throw 'git ls-files failed.' }

    $copy = New-VerifyTempDirectory -Name 'secret-scan'
    foreach ($file in $listing.Split([char]0, [System.StringSplitOptions]::RemoveEmptyEntries)) {
        $source = Join-Path $root $file
        if (-not (Test-Path -LiteralPath $source -PathType Leaf)) { continue }
        $target = Join-Path $copy $file
        New-Item -ItemType Directory -Force -Path (Split-Path -Parent $target) | Out-Null
        Copy-Item -LiteralPath $source -Destination $target
    }
    Copy-Item -LiteralPath (Join-Path $root '.gitleaks.toml') -Destination (Join-Path $copy '.gitleaks.toml') -Force
    $arguments = $docker + @(
        '--volume', "${copy}:/scan:ro", $image,
        'dir', '/scan', '--config', '/scan/.gitleaks.toml', '--redact', '--no-banner', '--verbose')
}

& docker @arguments
$result = $LASTEXITCODE
if (-not $CommitRange) {
    Remove-Item -LiteralPath (Join-Path $root '.verify-tmp' 'secret-scan') -Recurse -Force
}
if ($result -ne 0) {
    Write-Host 'FAIL The secret scan found something (or could not run). Remove and rotate real secrets.'
    exit 1
}
Write-Host 'ok   no secrets found'
