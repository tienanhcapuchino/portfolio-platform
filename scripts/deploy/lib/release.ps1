# Helpers of the deploy and rollback workflows that need no network: resolving a ref to a commit on
# main, and building the release.env that travels to the VPS. Kept apart so they can be tested.
. (Join-Path $PSScriptRoot '..' '..' 'lib' 'common.ps1')

$script:ImageNames = @('web', 'admin', 'api', 'migrator', 'tools', 'backup')

function Test-FullSha {
    param([AllowNull()][string]$Value)
    return [bool]($Value -cmatch '^[0-9a-f]{40}$')
}

# Resolves a branch, tag or SHA to a full commit SHA and refuses anything that is not already in
# the history of main. Every later step of a deployment uses this SHA and never github.sha.
function Resolve-DeployRef {
    param(
        [Parameter(Mandatory)][string]$Ref,
        [string]$MainRef = 'origin/main',
        [string]$Repository = (Get-RepoRoot)
    )

    if ($Ref -notmatch '^[A-Za-z0-9._/-]{1,100}$') {
        throw "The ref '$Ref' holds characters a branch, tag or SHA does not have."
    }
    $git = { param([string[]]$Arguments) & git -C $Repository @Arguments 2>&1 }

    # All output is collected before the exit code is read: stopping a native command early
    # (Select-Object -First 1) leaves $LASTEXITCODE undefined.
    $found = @(& $git @('rev-parse', '--verify', '--quiet', "$Ref^{commit}"))
    $sha = if ($LASTEXITCODE -eq 0) { [string]($found | Select-Object -First 1) } else { '' }
    if (-not (Test-FullSha $sha)) {
        # A remote branch name such as "main" only exists as origin/main on a runner checkout.
        $found = @(& $git @('rev-parse', '--verify', '--quiet', "origin/$Ref^{commit}"))
        $sha = if ($LASTEXITCODE -eq 0) { [string]($found | Select-Object -First 1) } else { '' }
        if (-not (Test-FullSha $sha)) {
            throw "The ref '$Ref' does not name a commit of this repository."
        }
    }

    & $git @('merge-base', '--is-ancestor', $sha, $MainRef) | Out-Null
    if ($LASTEXITCODE -ne 0) {
        throw "Commit $sha is not in the history of $MainRef. Only commits of main are deployed."
    }
    $sha
}

# release.env: the tag, the owner of the packages and the digest of every image. The remote
# script checks each line against a strict pattern before it reads the file.
function ConvertTo-ReleaseEnv {
    param(
        [Parameter(Mandatory)][string]$Sha,
        [Parameter(Mandatory)][string]$Owner,
        [Parameter(Mandatory)][hashtable]$Images
    )

    if (-not (Test-FullSha $Sha)) { throw "'$Sha' is not a full commit SHA." }
    if ($Owner -cnotmatch '^[a-z0-9][a-z0-9-]*$') { throw "'$Owner' is not a valid, lowercase package owner." }

    $lines = [System.Collections.Generic.List[string]]::new()
    $lines.Add('# Written by the deploy workflow. Do not edit.')
    $lines.Add("GHCR_OWNER=$Owner")
    $lines.Add("TAG=$Sha")
    foreach ($name in $script:ImageNames) {
        $ref = $Images[$name]
        $expected = "^ghcr\.io/$([regex]::Escape($Owner))/portfolio-platform-$name@sha256:[0-9a-f]{64}$"
        if (-not $ref) { throw "There is no digest for the image '$name'." }
        if ($ref -cnotmatch $expected) { throw "The reference of '$name' is not a digest of this owner's package: $ref" }
        $lines.Add("IMAGE_$($name.ToUpperInvariant())=$ref")
    }
    ($lines -join "`n") + "`n"
}

# The public address checked after a deployment: https, a host name, no path.
function Test-PublicBaseUrl {
    param([AllowNull()][string]$Value)
    return [bool]($Value -cmatch '^https://[a-z0-9]([a-z0-9.-]*[a-z0-9])?(:[0-9]{1,5})?$')
}
