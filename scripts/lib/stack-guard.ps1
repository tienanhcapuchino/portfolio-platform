# Safety guard shared by scripts/e2e.ps1 and scripts/measure-read-latency.ps1. Both load sample
# data into a database and change containers of the project "portfolio", so they only run when the
# stack is clearly a development or test one. The guard is an allow list: anything it can not
# prove, it refuses. It prints no value of the env file apart from the environment name.
. (Join-Path $PSScriptRoot 'common.ps1')

$script:GuardProject = 'portfolio'
$script:AllowedEnvironments = @('Development', 'Testing', 'E2E')

# The value of NAME in an env file, or $null when the file or the name is missing. Only the
# requested name is ever returned. The last assignment wins, as in Docker Compose.
function Read-EnvFileValue {
    param(
        [AllowNull()][string]$Path,
        [Parameter(Mandatory)][string]$Name
    )

    if (-not $Path -or -not (Test-Path -LiteralPath $Path -PathType Leaf)) { return $null }
    $value = $null
    foreach ($line in Get-Content -LiteralPath $Path) {
        if ($line -match "^\s*(?:export\s+)?$([regex]::Escape($Name))\s*=\s*(.*?)\s*$") {
            $value = $Matches[1].Trim('"', "'")
        }
    }
    $value
}

# The value the person who runs the script declared: the shell first, else the env file.
function Get-DeclaredValue {
    param([Parameter(Mandatory)][string]$Name, [AllowNull()][string]$EnvFile)

    $fromShell = [Environment]::GetEnvironmentVariable($Name)
    if ($null -ne $fromShell -and $fromShell -ne '') { return $fromShell }
    Read-EnvFileValue -Path $EnvFile -Name $Name
}

# Facts about the machine, read once. $Docker takes the arguments of one docker call and returns
# its output lines; tests replace it so no real container is touched.
function Get-StackGuardFacts {
    param(
        [AllowNull()][string]$EnvFile,
        [scriptblock]$Docker = { param([string[]]$Arguments) & docker @Arguments }
    )

    $profiles = @(
        [Environment]::GetEnvironmentVariable('COMPOSE_PROFILES'),
        (Read-EnvFileValue -Path $EnvFile -Name 'COMPOSE_PROFILES')
    ) | Where-Object { $_ }

    $byService = {
        param([string]$Service)
        # One array argument: a splatted array would bind only its first element.
        @(& $Docker ([string[]]@('ps', '--all', '--quiet',
                    '--filter', "label=com.docker.compose.project=$($script:GuardProject)",
                    '--filter', "label=com.docker.compose.service=$Service")) | Where-Object { $_ })
    }

    $cloudflared = @(& $byService 'cloudflared')
    $api = @(& $byService 'api')

    $apiEnvironment = $null
    if ($api.Count -gt 0) {
        # The whole environment of the container holds the connection string; keep one variable only.
        $lines = & $Docker ([string[]]@('inspect', '--format', '{{range .Config.Env}}{{println .}}{{end}}', $api[0]))
        $match = @($lines | Where-Object { $_ -like 'ASPNETCORE_ENVIRONMENT=*' }) | Select-Object -First 1
        if ($match) { $apiEnvironment = $match.Substring('ASPNETCORE_ENVIRONMENT='.Length) }
    }

    [pscustomobject]@{
        Environment           = Get-DeclaredValue -Name 'ASPNETCORE_ENVIRONMENT' -EnvFile $EnvFile
        Profiles              = ($profiles -join ',')
        CloudflaredContainers = $cloudflared
        ApiExists             = ($api.Count -gt 0)
        ApiEnvironment        = $apiEnvironment
    }
}

# Decides from the facts. Returns Allowed and one reason per condition that failed.
function Get-StackGuardVerdict {
    param(
        [AllowNull()][string]$Environment,
        [AllowNull()][string]$Profiles,
        [string[]]$CloudflaredContainers = @(),
        [bool]$ApiExists = $false,
        [AllowNull()][string]$ApiEnvironment
    )

    $reasons = [System.Collections.Generic.List[string]]::new()

    # Exact, case sensitive: the application itself only compares these names.
    if ([string]::IsNullOrEmpty($Environment)) {
        $reasons.Add("ASPNETCORE_ENVIRONMENT is not declared. Declare it as $($script:AllowedEnvironments -join ', ') in the shell or in the env file.")
    }
    elseif ($Environment -cnotin $script:AllowedEnvironments) {
        $reasons.Add("ASPNETCORE_ENVIRONMENT is '$Environment'; it must be one of $($script:AllowedEnvironments -join ', ').")
    }

    $active = @(($Profiles -split '[,;\s]+') | Where-Object { $_ })
    if ($active -contains 'edge') {
        $reasons.Add("The profile 'edge' (cloudflared) is enabled in COMPOSE_PROFILES.")
    }

    if (@($CloudflaredContainers).Count -gt 0) {
        $reasons.Add("A cloudflared container of the project '$($script:GuardProject)' exists, in any state. Remove it yourself first.")
    }

    if ($ApiExists -and ([string]::IsNullOrEmpty($ApiEnvironment) -or $ApiEnvironment -ieq 'Production')) {
        $reasons.Add("The api container of the project '$($script:GuardProject)' runs in Production (or declares no environment). Stop that stack yourself first.")
    }

    [pscustomobject]@{ Allowed = ($reasons.Count -eq 0); Reasons = $reasons.ToArray() }
}

# Throws when the guard refuses; otherwise returns the facts. Changes nothing.
function Assert-PortfolioStackGuard {
    param(
        [AllowNull()][string]$EnvFile,
        [scriptblock]$Docker = { param([string[]]$Arguments) & docker @Arguments }
    )

    $facts = Get-StackGuardFacts -EnvFile $EnvFile -Docker $Docker
    $verdict = Get-StackGuardVerdict `
        -Environment $facts.Environment `
        -Profiles $facts.Profiles `
        -CloudflaredContainers $facts.CloudflaredContainers `
        -ApiExists $facts.ApiExists `
        -ApiEnvironment $facts.ApiEnvironment
    if (-not $verdict.Allowed) {
        throw ("The safety guard refused to run:`n  - " + ($verdict.Reasons -join "`n  - ") + "`nNothing was started, stopped or written.")
    }
    $facts
}
