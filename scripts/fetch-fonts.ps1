#Requires -Version 7
<#
.SYNOPSIS
  Copies the woff2 files the public site added for the prototype v7 (U15) from the Fontsource packages into apps/web/src/app/fonts.
.DESCRIPTION
  Needs the network once (npm registry). It runs `npm pack` for three packages in a temporary folder, copies only the files named
  below (subsets vietnamese, latin-ext, latin) unchanged, and deletes the temporary folder. The files are SIL Open Font License 1.1 and are
  committed, so a build needs no network (ADR-0044). Nothing is installed in the repository and package.json does not change.
#>
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$target = Join-Path $root 'apps/web/src/app/fonts'
$wanted = @(
    @{ Package = '@fontsource/barlow-semi-condensed'; Slug = 'barlow-semi-condensed'; Weights = @(500) },
    @{ Package = '@fontsource/barlow-condensed'; Slug = 'barlow-condensed'; Weights = @(600, 700) },
    @{ Package = '@fontsource/ibm-plex-mono'; Slug = 'ibm-plex-mono'; Weights = @(600) }
)
$work = Join-Path ([System.IO.Path]::GetTempPath()) ("portfolio-fonts-" + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $work | Out-Null
try {
    foreach ($item in $wanted) {
        Push-Location $work
        try {
            npm pack $item.Package --silent | Out-Null
            if ($LASTEXITCODE -ne 0) { throw "npm pack $($item.Package) failed." }
            $tgz = Get-ChildItem -Filter '*.tgz' | Select-Object -First 1
            tar -xzf $tgz.FullName
            Remove-Item $tgz.FullName
        }
        finally { Pop-Location }
        foreach ($weight in $item.Weights) {
            foreach ($subset in 'vietnamese', 'latin-ext', 'latin') {
                $name = "$($item.Slug)-$subset-$weight-normal.woff2"
                $source = Join-Path $work 'package/files' $name
                if (-not (Test-Path $source)) { throw "Missing $name in $($item.Package)." }
                Copy-Item $source (Join-Path $target $name) -Force
                Write-Host "copied $name"
            }
        }
        Remove-Item (Join-Path $work 'package') -Recurse -Force
    }
}
finally { Remove-Item $work -Recurse -Force -ErrorAction SilentlyContinue }
Write-Host 'Done. Update apps/web/src/app/fonts/README.md if you added more families.'
