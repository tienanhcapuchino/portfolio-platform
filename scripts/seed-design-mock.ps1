#Requires -Version 7
<#
.SYNOPSIS
  Makes the development database equal to the design mock of the public site (U15, v7), so the site can be compared with the
  prototype word for word (scripts/design-parity.ps1).
.DESCRIPTION
  Reads docs/public-site-redesign/v2/mock/seed-v7.json and runs the api command `seed-design-mock`, which REPLACES the profile, the
  experiences, the skills and the projects of the database (posts, messages and the admin account stay). The command refuses to run
  unless ASPNETCORE_ENVIRONMENT is exactly Development; there is no endpoint for it and it is never started by the api, the migrator
  or a deploy. Run it on a development machine only, never on the VPS.

  The three images of the prototype (the portrait and two covers) are downloaded with plain GET requests from the live site named in
  the seed file (`...UrlInPrototype`) into a temporary folder, then stored through the media store of the api (Media__* variables;
  without a store they are left out and the site shows its drawn pictures).

  Needs, in this shell: ASPNETCORE_ENVIRONMENT=Development and ConnectionStrings__Portfolio (see deploy/README.md section 1.5).
.PARAMETER Yes
  Do not ask before replacing the content.
.PARAMETER SkipImages
  Do not download or store the images.
.PARAMETER ImagesFolder
  Store the files of this folder (named as the seed names them) instead of downloading the three images; for a machine that must
  not reach the site the images come from. The files may be any picture: the parity run masks the photos.
.EXAMPLE
  $env:ASPNETCORE_ENVIRONMENT = 'Development'
  $env:ConnectionStrings__Portfolio = 'Host=localhost;Database=portfolio;Username=portfolio;Password=<password>'
  pwsh scripts/seed-design-mock.ps1
#>
param([switch]$Yes, [switch]$SkipImages, [string]$ImagesFolder)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

if ($env:ASPNETCORE_ENVIRONMENT -cne 'Development') {
    throw "Refused: ASPNETCORE_ENVIRONMENT must be exactly 'Development' in this shell (now '$($env:ASPNETCORE_ENVIRONMENT)'). Nothing was changed."
}
if ([string]::IsNullOrWhiteSpace($env:ConnectionStrings__Portfolio)) {
    throw 'Missing ConnectionStrings__Portfolio in this shell (deploy/README.md section 1.5). Nothing was changed.'
}

$seed = Join-Path $root 'docs/public-site-redesign/v2/mock/seed-v7.json'
if (-not (Test-Path $seed)) { throw "Missing $seed." }

if (-not $Yes) {
    Write-Host 'This REPLACES the profile, experiences, skills and projects of the database in ConnectionStrings__Portfolio.'
    $answer = Read-Host 'Type yes to go on'
    if ($answer -ne 'yes') { Write-Host 'Stopped. Nothing was changed.'; exit 1 }
}

$arguments = @('run', '-c', 'Release', '--project', 'src/Portfolio.Api', '--no-launch-profile', '--', 'seed-design-mock', $seed)

if ($ImagesFolder) {
    $arguments += @('--images', (Resolve-Path $ImagesFolder).Path)
}
elseif (-not $SkipImages) {
    $folder = Join-Path ([System.IO.Path]::GetTempPath()) 'portfolio-design-mock-images'
    New-Item -ItemType Directory -Force -Path $folder | Out-Null
    $data = Get-Content $seed -Raw -Encoding utf8 | ConvertFrom-Json
    $urls = @($data.profile.avatarUrlInPrototype) + @($data.projects | ForEach-Object { $_.coverUrlInPrototype })
    foreach ($url in $urls | Where-Object { $_ }) {
        # Only the three files the seed names, only on the site the seed names, only GET.
        $uri = [Uri]$url
        if ($uri.Scheme -ne 'https' -or $uri.AbsolutePath -notmatch '^/api/public/media/[0-9a-f-]{36}\.webp$') {
            Write-Warning "Skipped an unexpected image address: $($uri.Host)$($uri.AbsolutePath)"
            continue
        }
        $target = Join-Path $folder ([System.IO.Path]::GetFileName($uri.AbsolutePath))
        if (-not (Test-Path $target)) {
            Write-Host "GET $($uri.Host)$($uri.AbsolutePath)"
            Invoke-WebRequest -Uri $uri -Method Get -OutFile $target -TimeoutSec 60
        }
    }
    $arguments += @('--images', $folder)
}

dotnet @arguments
if ($LASTEXITCODE -ne 0) { throw "seed-design-mock failed with exit code $LASTEXITCODE." }
Write-Host 'Done. Start the web app (pnpm --filter ./apps/web dev) and the api, then run scripts/design-parity.ps1 -SkipPrototype.'
