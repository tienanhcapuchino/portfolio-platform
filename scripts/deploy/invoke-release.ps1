#Requires -Version 7
<#
.SYNOPSIS
  Puts one commit on the VPS: copies the release and (mode deploy) pulls the images, migrates,
  starts the stack, checks it and makes the release current. Mode prepare only copies the
  release. Runs on the runner of deploy.yml.
.DESCRIPTION
  Inputs come from the environment so no value is ever placed on a command line:
    RELEASE_SHA     full commit SHA (already checked to be in the history of main)
    RELEASE_OWNER   lower case owner of the GHCR packages
    RELEASE_IMAGES  JSON object: image name -> ghcr.io/<owner>/portfolio-platform-<name>@sha256:...
    PUBLIC_BASE_URL optional https address; when set, "/" and "/health/ready" are also checked
                    through the public name (set it only after the apex was moved)
  Failure handling: before "up" nothing of the running stack has changed, so the script only
  stops. From "up" on, a failure brings the previous release back (or stops the stack when none
  was ever promoted) and then fails the run.
#>
param(
    [Parameter(Mandatory)][ValidateSet('deploy', 'prepare')][string]$Mode,
    [string]$Sha = $env:RELEASE_SHA,
    [string]$Owner = $env:RELEASE_OWNER,
    [string]$ImagesJson = $env:RELEASE_IMAGES,
    [string]$PublicBaseUrl = $env:PUBLIC_BASE_URL
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib' 'remote.ps1')

$root = Get-RepoRoot
if (-not (Test-FullSha $Sha)) { throw 'RELEASE_SHA is not a full commit SHA.' }
if (-not $ImagesJson) { throw 'RELEASE_IMAGES is empty: the tests workflow returned no digests.' }
$images = @{}
foreach ($property in ($ImagesJson | ConvertFrom-Json -AsHashtable).GetEnumerator()) { $images[$property.Key] = [string]$property.Value }

# The bundle: the Compose file of this commit, release.env and a copy of the remote script.
$bundle = Join-Path ([System.IO.Path]::GetTempPath()) "portfolio-release-$Sha"
if (Test-Path -LiteralPath $bundle) { Remove-Item -LiteralPath $bundle -Recurse -Force }
New-Item -ItemType Directory -Path $bundle | Out-Null
Copy-Item -LiteralPath (Join-Path $root 'deploy' 'docker-compose.yml') -Destination $bundle
$releaseScriptFile = Join-Path $root 'deploy' 'remote' 'release.sh'
Copy-Item -LiteralPath $releaseScriptFile -Destination $bundle
[System.IO.File]::WriteAllText((Join-Path $bundle 'release.env'), (ConvertTo-ReleaseEnv -Sha $Sha -Owner $Owner -Images $images), [System.Text.UTF8Encoding]::new($false))
$tarball = Join-Path ([System.IO.Path]::GetTempPath()) "portfolio-release-$Sha.tar"
& tar -cf $tarball -C $bundle docker-compose.yml release.env release.sh
if ($LASTEXITCODE -ne 0) { throw 'Building the release bundle failed.' }

Initialize-RemoteAccess
Install-RemoteScript -LocalScript $releaseScriptFile
Send-ReleaseBundle -Sha $Sha -BundleFile $tarball

Invoke-RemoteStep 'receive' @($Sha)

# prepare stops here. The GHCR packages are private until the owner makes them public, and a
# package only exists after the first push, so the pull has to wait for that step.
if ($Mode -eq 'prepare') {
    Write-Host "Release $Sha is on the server and its images are on GHCR. Nothing was pulled or started."
    exit 0
}

Invoke-RemoteStep 'pull' @($Sha)

# Up to here the running stack was not touched: a failure only stops the run.
Invoke-RemoteStep 'preflight' @($Sha)
Invoke-RemoteStep 'migrate' @($Sha)

try {
    Invoke-RemoteStep 'up' @($Sha)
    Invoke-RemoteStep 'seq-init' @($Sha)
    Invoke-RemoteStep 'smoke' @($Sha)
    if ($PublicBaseUrl) { Test-PublicSite -BaseUrl $PublicBaseUrl }
}
catch {
    $failure = $_
    Write-Host "::error::Release $Sha failed: $($failure.Exception.Message)"
    Write-Host '::warning::Bringing the previous release back.'
    try {
        Invoke-RemoteStep 'restore' @($Sha)
        Write-Host '::warning::The previous release runs again. Nothing was promoted.'
    }
    catch {
        Write-Host '::error::The previous release could not be brought back. Stop here and tell the owner. If the apex was moved, point its route back to the old tunnel (deploy/README.md section 3.5).'
    }
    throw $failure
}

Invoke-RemoteStep 'promote' @($Sha)
Invoke-RemoteStep 'prune'
Write-Host "Release $Sha is live."
