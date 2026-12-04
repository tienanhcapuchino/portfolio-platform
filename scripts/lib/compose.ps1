# Docker Compose access for the portfolio stack. Every call is bound to the project "portfolio"
# so a script can never act on other containers on the machine, and nothing here prunes.
. (Join-Path $PSScriptRoot 'common.ps1')

$script:ComposeProject = 'portfolio'

function Get-PortfolioComposeArguments {
    param([string]$EnvFile = (Join-Path (Get-RepoRoot) 'deploy' '.env'))

    if (-not (Test-Path -LiteralPath $EnvFile)) {
        throw "Missing $EnvFile. Create it from deploy/.env.example (see deploy/README.md)."
    }
    @(
        'compose',
        '--project-name', $script:ComposeProject,
        '--file', (Join-Path (Get-RepoRoot) 'deploy' 'docker-compose.yml'),
        '--env-file', $EnvFile
    )
}

function Invoke-PortfolioCompose {
    param(
        [Parameter(Mandatory)][string[]]$Arguments,
        [string]$EnvFile = (Join-Path (Get-RepoRoot) 'deploy' '.env')
    )

    $base = Get-PortfolioComposeArguments -EnvFile $EnvFile
    Invoke-Native -Command 'docker' -Arguments ($base + $Arguments)
}
