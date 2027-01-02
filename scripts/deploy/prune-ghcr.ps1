#requires -Version 7
<#
Keeps the newest versions of every portfolio image package on GHCR and deletes the older ones.

- Tagged versions: the newest $Keep (by creation time) stay; older ones are deleted.
- Untagged versions: they can be the child manifests of a tagged image, so only those created
  more than an hour before the oldest kept version are deleted (orphans of removed tags).
- -DryRun lists what would be deleted and deletes nothing.

Needs GH_TOKEN with permission to delete the packages (packages: write in Actions) and the
variable GITHUB_REPOSITORY_OWNER. Package names: portfolio-platform-<image>.
#>
[CmdletBinding()]
param(
    [int] $Keep = 2,
    [switch] $DryRun,
    [string[]] $Images = @('api', 'web', 'admin', 'migrator', 'tools', 'backup')
)

$ErrorActionPreference = 'Stop'
if ($Keep -lt 1) { throw 'Keep must be at least 1.' }

$owner = $env:GITHUB_REPOSITORY_OWNER
if (-not $owner) { throw 'GITHUB_REPOSITORY_OWNER is not set.' }

# An organisation owns its packages under /orgs, a person under /users.
$ownerType = gh api "/users/$owner" --jq '.type'
$base = if ($ownerType -eq 'Organization') { "/orgs/$owner" } else { "/users/$owner" }

foreach ($image in $Images) {
    $package = "portfolio-platform-$image"
    $raw = gh api "$base/packages/container/$package/versions" --paginate 2>&1
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[$package] skipped: $raw"
        continue
    }
    $versions = @($raw | ConvertFrom-Json | ForEach-Object { $_ } |
            Sort-Object { [datetime] $_.created_at } -Descending)

    $tagged = @($versions | Where-Object { $_.metadata.container.tags.Count -gt 0 })
    $untagged = @($versions | Where-Object { $_.metadata.container.tags.Count -eq 0 })
    $kept = @($tagged | Select-Object -First $Keep)
    $doomed = @($tagged | Select-Object -Skip $Keep)

    if ($kept.Count -ge $Keep) {
        $cutoff = ([datetime] $kept[-1].created_at).AddHours(-1)
        $doomed += @($untagged | Where-Object { [datetime] $_.created_at -lt $cutoff })
    }

    Write-Host "[$package] versions=$($versions.Count) kept=$($kept.Count) to delete=$($doomed.Count)"
    foreach ($v in $kept) {
        Write-Host "  keep   $($v.id) $($v.created_at) $($v.metadata.container.tags -join ',')"
    }
    foreach ($v in $doomed) {
        $label = "$($v.id) $($v.created_at) $($v.metadata.container.tags -join ',')"
        if ($DryRun) {
            Write-Host "  would delete $label"
            continue
        }
        gh api -X DELETE "$base/packages/container/$package/versions/$($v.id)" | Out-Null
        if ($LASTEXITCODE -ne 0) { throw "Could not delete $label" }
        Write-Host "  deleted $label"
    }
}
