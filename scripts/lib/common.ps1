# Shared helpers for the repository scripts.
$script:RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..' '..')).Path

function Get-RepoRoot { $script:RepoRoot }

# Runs a native command and fails the script when it exits with a non zero code.
function Invoke-Native {
    param(
        [Parameter(Mandatory)][string]$Command,
        [string[]]$Arguments = @()
    )

    & $Command @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "Command failed with exit code ${LASTEXITCODE}: $Command $($Arguments -join ' ')"
    }
}

function Assert-CommandAvailable {
    param([Parameter(Mandatory)][string]$Name, [Parameter(Mandatory)][string]$Hint)

    if (-not (Get-Command $Name -ErrorAction SilentlyContinue)) {
        throw "Required command '$Name' was not found. $Hint"
    }
}

# A temporary directory inside the repository (ignored by git).
function New-VerifyTempDirectory {
    param([Parameter(Mandatory)][string]$Name)

    $path = Join-Path (Get-RepoRoot) '.verify-tmp' $Name
    if (Test-Path -LiteralPath $path) {
        Remove-Item -LiteralPath $path -Recurse -Force
    }
    New-Item -ItemType Directory -Force -Path $path | Out-Null
    $path
}
