#Requires -Version 7
<#
.SYNOPSIS
  Starts an older release that is still on the VPS and makes it current. Runs on the runner of
  rollback.yml.
.DESCRIPTION
  Inputs come from the environment: RELEASE_SHA (already checked to be in the history of main)
  and PUBLIC_BASE_URL (optional, as in invoke-release.ps1). No migration runs: migrations are
  backward compatible, so the old images work on the newer schema. When the release is gone from
  the server (cleaned up), the script stops and says how to put it back.
  If the older release does not come up healthy, the release that was current is brought back.
#>
param(
    [string]$Sha = $env:RELEASE_SHA,
    [string]$PublicBaseUrl = $env:PUBLIC_BASE_URL
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib' 'remote.ps1')

if (-not (Test-FullSha $Sha)) { throw 'RELEASE_SHA is not a full commit SHA.' }
$releaseScriptFile = Join-Path (Get-RepoRoot) 'deploy' 'remote' 'release.sh'

Initialize-RemoteAccess
Install-RemoteScript -LocalScript $releaseScriptFile

Invoke-RemoteStep 'check' @($Sha)
Invoke-RemoteStep 'pull' @($Sha)
Invoke-RemoteStep 'preflight' @($Sha)

try {
    Invoke-RemoteStep 'up' @($Sha)
    Invoke-RemoteStep 'seq-init' @($Sha)
    Invoke-RemoteStep 'smoke' @($Sha)
    if ($PublicBaseUrl) { Test-PublicSite -BaseUrl $PublicBaseUrl }
}
catch {
    $failure = $_
    Write-Host "::error::Rolling back to $Sha failed: $($failure.Exception.Message)"
    Write-Host '::warning::Bringing the release that was current back.'
    try { Invoke-RemoteStep 'restore' @($Sha) }
    catch {
        Write-Host '::error::Neither release could be started. Stop here and tell the owner. If the apex was moved, point its route back to the old tunnel (deploy/README.md section 3.5).'
    }
    throw $failure
}

Invoke-RemoteStep 'promote' @($Sha)
Write-Host "Release $Sha is current again."
