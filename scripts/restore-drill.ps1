#Requires -Version 7
<#
.SYNOPSIS
  Restores the newest backup into a throw-away stack on this machine, opens the site and times it (FR11.3).
.DESCRIPTION
  Needs Docker Desktop. The repository and its keys come from BACKUP_REPOSITORY, BACKUP_S3_ACCESS_KEY,
  BACKUP_S3_SECRET_KEY and RESTIC_PASSWORD; what is not set is asked for and never written to disk. Use the read only
  key. The stack is deploy/docker-compose.drill.yml: it shares nothing with the development stack, publishes no port
  and is removed at the end with the restored data (which holds the admin account and contact messages).
.PARAMETER LocalRepository
  A folder with a restic repository (a copy of the bucket) instead of R2. Only RESTIC_PASSWORD is needed then.
.PARAMETER Keep
  Leave the stack running to look around; remove it later with -Remove.
.PARAMETER Remove
  Only remove a kept drill stack, with the restored data.
#>
[CmdletBinding()]
param(
    [string]$DbSnapshot = 'latest',
    [string]$MediaSnapshot = 'latest',
    [string]$LocalRepository,
    [switch]$Keep,
    [switch]$Remove
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$empty = Join-Path ([System.IO.Path]::GetTempPath()) "portfolio-drill-$PID"
New-Item -ItemType Directory -Force -Path $empty | Out-Null
# An empty --env-file: Compose would otherwise read deploy/.env, the values of the development stack.
$noEnv = Join-Path $empty 'none.env'
New-Item -ItemType File -Force -Path $noEnv | Out-Null
$compose = @('compose', '--project-name', 'portfolio-drill', '--env-file', $noEnv,
    '--file', (Join-Path $root 'deploy' 'docker-compose.drill.yml'))

function Invoke-Drill {
    param([string[]]$Arguments)
    & docker @compose @Arguments
    if ($LASTEXITCODE -ne 0) { throw "docker compose $($Arguments[0]) failed" }
}

$script:Times = [System.Collections.Generic.List[object]]::new()
function Invoke-Timed {
    param([string]$Name, [scriptblock]$Body)
    Write-Host "== $Name"
    $watch = [System.Diagnostics.Stopwatch]::StartNew()
    & $Body
    $script:Times.Add([pscustomobject]@{ Step = $Name; Seconds = [int]$watch.Elapsed.TotalSeconds })
}

function New-Key { [Convert]::ToHexString([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(24)).ToLowerInvariant() }

# Every variable this run sets gets its old value back at the end: the shell may have its own.
$previous = @{}
function Set-DrillVariable {
    param([string]$Name, [string]$Value)
    if (-not $previous.ContainsKey($Name)) { $previous[$Name] = [Environment]::GetEnvironmentVariable($Name) }
    [Environment]::SetEnvironmentVariable($Name, $Value)
}
function Restore-DrillVariables {
    foreach ($name in @($previous.Keys)) { [Environment]::SetEnvironmentVariable($name, $previous[$name]) }
}
# The throw-away values of the drill stack. The database trusts its own network, the password is never checked.
function Set-StackVariables {
    param([string]$Key)
    Set-DrillVariable 'PORTFOLIO_CONNECTION_STRING' "Host=db;Database=portfolio;Username=portfolio;Password=$Key"
    foreach ($name in 'REVALIDATE_SECRET', 'RUSTFS_ACCESS_KEY', 'RUSTFS_SECRET_KEY') { Set-DrillVariable $name $Key }
}
function Request-Variable {
    param([string]$Name)
    if ([Environment]::GetEnvironmentVariable($Name)) { return }
    $secure = Read-Host -Prompt $Name -AsSecureString
    Set-DrillVariable $Name ([System.Net.NetworkCredential]::new('', $secure).Password)
}

if ($Remove) {
    # Nothing is read from these values; the compose file only requires them to be set.
    Set-StackVariables 'unused'
    Set-DrillVariable 'DRILL_REPOSITORY_DIR' $empty
    try { Invoke-Drill @('--profile', 'tool', 'down', '--volumes', '--remove-orphans') }
    finally {
        Restore-DrillVariables
        Remove-Item -LiteralPath $empty -Recurse -Force -ErrorAction SilentlyContinue
    }
    return
}

$total = [System.Diagnostics.Stopwatch]::StartNew()
$failed = $true
$started = $false
try {
    if ($LocalRepository) {
        Set-DrillVariable 'DRILL_REPOSITORY_DIR' (Resolve-Path -LiteralPath $LocalRepository).Path
        Set-DrillVariable 'BACKUP_REPOSITORY' '/repo'
    }
    else {
        Set-DrillVariable 'DRILL_REPOSITORY_DIR' $empty
        foreach ($name in 'BACKUP_REPOSITORY', 'BACKUP_S3_ACCESS_KEY', 'BACKUP_S3_SECRET_KEY') { Request-Variable $name }
    }
    Request-Variable 'RESTIC_PASSWORD'
    Set-StackVariables (New-Key)
    $started = $true

    # A drill left over from before would make the restore look better than it is.
    Invoke-Drill @('--profile', 'tool', 'down', '--volumes', '--remove-orphans')

    Invoke-Timed 'build the images' { Invoke-Drill @('--profile', 'tool', 'build', '--quiet') }
    Invoke-Timed 'database and image store' {
        Invoke-Drill @('up', '--detach', '--wait', 'db')
        # rustfs makes the volume with its own owner before anything is written into it.
        Invoke-Drill @('up', '--detach', 'rustfs')
        Start-Sleep -Seconds 5
        Invoke-Drill @('stop', 'rustfs')
    }
    $tool = @('--profile', 'tool', 'run', '--rm', '--no-deps', '-T', 'backup')
    Invoke-Timed 'check the snapshots' {
        Invoke-Drill ($tool + @('check-db', $DbSnapshot))
        Invoke-Drill ($tool + @('check-media', $MediaSnapshot))
    }
    Invoke-Timed 'restore the database' { Invoke-Drill ($tool + @('db', $DbSnapshot)) }
    Invoke-Timed 'restore the images' { Invoke-Drill ($tool + @('media', $MediaSnapshot)) }
    Invoke-Timed 'start the site' { Invoke-Drill @('up', '--detach', '--wait', 'rustfs', 'api', 'web') }

    Invoke-Timed 'open the home page, a project and an image' {
        $get = { param($url) Invoke-Drill @('exec', '-T', 'web', 'wget', '-q', '-O', '/dev/null', $url); Write-Host "  200 $url" }
        & $get 'http://127.0.0.1:3000/'

        $projects = Invoke-Drill @('exec', '-T', 'web', 'wget', '-q', '-O', '-', 'http://api:8080/api/public/projects')
        if (-not (("$projects") -match '"slug":\s*"([a-z0-9-]+)"')) { throw 'the restored site lists no project' }
        & $get "http://127.0.0.1:3000/projects/$($Matches[1])"

        $image = Invoke-Drill @('exec', '-T', 'db', 'psql', '-qAt', '-U', 'portfolio', '-d', 'portfolio', '-c', 'SELECT id FROM media ORDER BY id LIMIT 1')
        if (-not $image) { throw 'the restored database has no image' }
        & $get "http://api:8080/api/public/media/$("$image".Trim()).webp"
    }
    $failed = $false
}
finally {
    if ($Keep) {
        Write-Host 'The drill stack is kept. Remove it, with the restored data, with:'
        Write-Host '  pwsh -File scripts/restore-drill.ps1 -Remove'
    }
    elseif ($started) {
        & docker @compose '--profile' 'tool' 'down' '--volumes' '--remove-orphans'
        if ($LASTEXITCODE -ne 0) {
            $failed = $true
            Write-Warning 'the restored data is still on this machine: run scripts/restore-drill.ps1 -Remove'
        }
    }
    Restore-DrillVariables
    Remove-Item -LiteralPath $empty -Recurse -Force -ErrorAction SilentlyContinue

    $script:Times | Format-Table -AutoSize | Out-Host
    Write-Host ("Total: {0:n1} minutes. {1}" -f $total.Elapsed.TotalMinutes, ($failed ? 'THE DRILL FAILED.' : 'The drill passed.'))
}
exit ($failed ? 1 : 0)
