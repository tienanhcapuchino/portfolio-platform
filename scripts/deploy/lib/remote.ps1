# SSH access to the VPS through Cloudflare Access, and one function per remote step. Only the
# user "deploy" is used; the remote script bound to the Compose project "portfolio" is the only
# thing that runs there.
. (Join-Path $PSScriptRoot '..' '..' 'lib' 'common.ps1')
. (Join-Path $PSScriptRoot 'release.ps1')

$script:RemoteRoot = '/opt/portfolio'
$script:RemoteScript = "$script:RemoteRoot/bin/release.sh"
$script:SshConfig = $null

# Writes ~/.ssh files from the secrets of the Environment "production" and checks the connector.
#   SSH_PRIVATE_KEY, SSH_KNOWN_HOSTS (one line for DEPLOY_HOST, no ssh-keyscan), DEPLOY_HOST,
#   TUNNEL_SERVICE_TOKEN_ID and TUNNEL_SERVICE_TOKEN_SECRET (Cloudflare Access service token).
function Initialize-RemoteAccess {
    foreach ($name in @('SSH_PRIVATE_KEY', 'SSH_KNOWN_HOSTS', 'DEPLOY_HOST', 'TUNNEL_SERVICE_TOKEN_ID', 'TUNNEL_SERVICE_TOKEN_SECRET')) {
        if (-not [Environment]::GetEnvironmentVariable($name)) {
            throw "The secret $name is not set in the Environment 'production'."
        }
    }
    if ($env:DEPLOY_HOST -cnotmatch '^[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?$') {
        throw 'DEPLOY_HOST must be a host name.'
    }
    if (-not (Get-Command cloudflared -ErrorAction SilentlyContinue)) {
        throw 'cloudflared is not installed on this runner (the workflow installs a pinned version).'
    }

    $dir = Join-Path $HOME '.ssh'
    New-Item -ItemType Directory -Force -Path $dir | Out-Null
    chmod 700 $dir

    $key = Join-Path $dir 'deploy_key'
    # The private key is stored with exactly one trailing newline and Unix line endings.
    $keyText = ($env:SSH_PRIVATE_KEY -replace "`r", '').TrimEnd("`n") + "`n"
    [System.IO.File]::WriteAllText($key, $keyText, [System.Text.UTF8Encoding]::new($false))
    chmod 600 $key

    $known = Join-Path $dir 'known_hosts'
    [System.IO.File]::WriteAllText($known, (($env:SSH_KNOWN_HOSTS -replace "`r", '').TrimEnd("`n") + "`n"), [System.Text.UTF8Encoding]::new($false))
    chmod 644 $known
    $knownLines = @(Get-Content -LiteralPath $known | Where-Object { $_ -and -not $_.StartsWith('#') })
    if ($knownLines.Count -lt 1) { throw 'SSH_KNOWN_HOSTS holds no host key line.' }
    if (-not ($knownLines | Where-Object { $_.StartsWith("$($env:DEPLOY_HOST) ") })) {
        throw 'SSH_KNOWN_HOSTS must hold a line that starts with the value of DEPLOY_HOST.'
    }

    $cloudflared = (Get-Command cloudflared).Source
    $config = Join-Path $dir 'config'
    # The service token reaches cloudflared through TUNNEL_SERVICE_TOKEN_ID/_SECRET (environment),
    # never through the command line. One connection is shared (ControlMaster): the firewall
    # limits new SSH connections per address.
    $text = @"
Host portfolio-vps
  HostName $($env:DEPLOY_HOST)
  User deploy
  IdentityFile $key
  IdentitiesOnly yes
  BatchMode yes
  StrictHostKeyChecking yes
  UserKnownHostsFile $known
  ProxyCommand $cloudflared access ssh --hostname %h
  ControlMaster auto
  ControlPath $dir/cm-%C
  ControlPersist 300
  ServerAliveInterval 30
  ServerAliveCountMax 6
"@
    [System.IO.File]::WriteAllText($config, ($text -replace "`r", '') + "`n", [System.Text.UTF8Encoding]::new($false))
    chmod 600 $config
    $script:SshConfig = $config
}

function Assert-RemoteArgument {
    param([string[]]$Arguments)
    foreach ($argument in $Arguments) {
        if ($argument -cnotmatch '^[A-Za-z0-9._-]+$') { throw "Refusing the remote argument '$argument'." }
    }
}

function Invoke-Ssh {
    param([Parameter(Mandatory)][string]$RemoteCommand)

    if (-not $script:SshConfig) { throw 'Initialize-RemoteAccess has not run.' }
    # -n: standard input is /dev/null, so nothing on the server can read from the runner.
    & ssh -n -F $script:SshConfig portfolio-vps -- $RemoteCommand
    if ($LASTEXITCODE -ne 0) { throw "The remote command failed with exit code ${LASTEXITCODE}: $RemoteCommand" }
}

# Copies the remote script and prepares the folders of /opt/portfolio (only inside it).
function Install-RemoteScript {
    param([Parameter(Mandatory)][string]$LocalScript)

    Invoke-Ssh -RemoteCommand "mkdir -p $script:RemoteRoot/bin $script:RemoteRoot/incoming $script:RemoteRoot/releases"
    & scp -F $script:SshConfig -q $LocalScript "portfolio-vps:$script:RemoteScript"
    if ($LASTEXITCODE -ne 0) { throw 'Copying release.sh to the server failed.' }
    Invoke-Ssh -RemoteCommand "chmod 755 $script:RemoteScript"
}

function Send-ReleaseBundle {
    param([Parameter(Mandatory)][string]$Sha, [Parameter(Mandatory)][string]$BundleFile)

    Assert-RemoteArgument @($Sha)
    & scp -F $script:SshConfig -q $BundleFile "portfolio-vps:$script:RemoteRoot/incoming/$Sha.tar"
    if ($LASTEXITCODE -ne 0) { throw 'Copying the release bundle to the server failed.' }
}

function Invoke-RemoteStep {
    param([Parameter(Mandatory)][string]$Step, [string[]]$Arguments = @())

    Assert-RemoteArgument (@($Step) + $Arguments)
    Write-Host "::group::remote $Step $($Arguments -join ' ')"
    try { Invoke-Ssh -RemoteCommand ((@($script:RemoteScript, $Step) + $Arguments) -join ' ') }
    finally { Write-Host '::endgroup::' }
}

# Both pages answer 200 through the public name; a few tries absorb the start of the web server.
function Test-PublicSite {
    param([Parameter(Mandatory)][string]$BaseUrl, [int]$Attempts = 6, [int]$DelaySeconds = 5)

    if (-not (Test-PublicBaseUrl $BaseUrl)) { throw "PUBLIC_BASE_URL '$BaseUrl' is not an https address without a path." }
    foreach ($path in @('/', '/health/ready')) {
        $ok = $false
        for ($attempt = 1; $attempt -le $Attempts -and -not $ok; $attempt++) {
            try {
                $response = Invoke-WebRequest -Uri ($BaseUrl + $path) -Method Get -TimeoutSec 15 -SkipHttpErrorCheck -MaximumRedirection 5
                $ok = ($response.StatusCode -eq 200)
                Write-Host "public check $path -> $($response.StatusCode) (try $attempt)"
            }
            catch { Write-Host "public check $path failed (try $attempt): $($_.Exception.Message)" }
            if (-not $ok -and $attempt -lt $Attempts) { Start-Sleep -Seconds $DelaySeconds }
        }
        if (-not $ok) { throw "The public check of $path did not pass." }
    }
}
