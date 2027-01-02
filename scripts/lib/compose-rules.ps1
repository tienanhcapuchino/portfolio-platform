# Rules every Compose file of the repository must satisfy. Works on the model printed by
# "docker compose config --format json --no-interpolate", read as hashtables.

$script:HostPathServices = @('api', 'migrator', 'db-isolation-check', 'backup')
$script:LongRunningWithHealthCheck = @('api', 'web', 'admin', 'seq', 'rustfs')
$script:OnDemandProfiles = @('checks', 'lighthouse', 'e2e', 'load')
$script:SecretVariables = @{
    PORTFOLIO_CONNECTION_STRING = @('api', 'migrator', 'db-isolation-check', 'backup')
    SEQ_INGEST_API_KEY          = @('api', 'migrator', 'web')
    REVALIDATE_SECRET           = @('api', 'web')
    ADMIN_ENCRYPTION_KEY        = @('api')
    TURNSTILE_SECRET_KEY        = @('api')
    SEQ_READ_API_KEY            = @('smoke')
    SEQ_ADMIN_PASSWORD          = @('seq', 'seq-init')
    RUSTFS_ACCESS_KEY           = @('api', 'rustfs')
    RUSTFS_SECRET_KEY           = @('api', 'rustfs')
    TUNNEL_TOKEN                = @()
    RESTIC_PASSWORD             = @('backup')
    BACKUP_S3_ACCESS_KEY        = @('backup')
    BACKUP_S3_SECRET_KEY        = @('backup')
    BACKUP_PING_URL             = @('backup')
    DISK_PING_URL               = @('backup')
}
$script:PlainVariables = @('GHCR_OWNER', 'TAG', 'ASPNETCORE_ENVIRONMENT', 'SEQ_NO_AUTH', 'SITE_URL', 'SITE_NAME', 'UMAMI_WEBSITE_ID', 'UMAMI_SCRIPT_ORIGIN', 'PRODUCTION_CASE_STUDY_SLUG', 'STATUS_PAGE_URL', 'FEATURE_BLOG', 'FEATURE_CONTACT', 'FEATURE_RSS', 'ADMIN_AUTH_ENABLED', 'ADMIN_ALLOWED_ORIGIN', 'ADMIN_PASSWORD_ITERATIONS', 'ADMIN_SECURE_COOKIE', 'TURNSTILE_ENABLED', 'TURNSTILE_SITE_KEY', 'TURNSTILE_EXPECTED_HOSTNAME', 'CONTACT_TURNSTILE_HOSTNAME', 'MEDIA_BUCKET', 'MEDIA_MAX_CONCURRENT_PROCESSING', 'CSP_REPORT_URL', 'BACKUP_REPOSITORY', 'BACKUP_DISK_MAX_PERCENT', 'DRILL_REPOSITORY_DIR')
# The three secret keys Cloudflare publishes for tests. Not secrets: the api accepts them only in the E2E environment.
$script:PublishedTurnstileTestSecrets = @('1x0000000000000000000000000000000AA', '2x0000000000000000000000000000000AA', '3x0000000000000000000000000000000AA')
$script:ReservedMemoryMb = 128      # kept free for Umami of a later Unit; 256 before u6-admin-content raised the api from 448m to 640m
$script:StackMemoryLimitMb = 2816   # 2.75 GB; 2560 before the backup container of ADR-0049 (256m, idle it uses a few MB)
$script:MaxCpus = 2

function ConvertTo-Megabytes {
    param([Parameter(Mandatory)][AllowNull()]$Value)

    $text = "$Value".Trim().ToLowerInvariant()
    if ($text -match '^(\d+)$') { return [double]$text / 1MB }
    if ($text -match '^(\d+(?:\.\d+)?)\s*([kmg])b?$') {
        $factor = @{ k = 1 / 1024; m = 1; g = 1024 }[$Matches[2]]
        return [double]$Matches[1] * $factor
    }
    throw "Unreadable memory size '$Value'."
}

function ConvertTo-Seconds {
    param([Parameter(Mandatory)][string]$Value)

    if ($Value -notmatch '^(?:(\d+)h)?(?:(\d+)m(?!s))?(?:(\d+(?:\.\d+)?)s)?$') {
        throw "Unreadable duration '$Value'."
    }
    [double]$Matches[1] * 3600 + [double]$Matches[2] * 60 + [double]$Matches[3]
}

function Get-ReferencedVariables {
    param([Parameter(Mandatory)][AllowNull()]$Node)

    $json = ConvertTo-Json -InputObject $Node -Depth 20 -Compress
    # "$$" is an escaped dollar sign, not a reference.
    [regex]::Matches($json.Replace('$$', ''), '\$\{?([A-Za-z_][A-Za-z0-9_]*)') |
        ForEach-Object { $_.Groups[1].Value } |
        Sort-Object -Unique
}

# The one narrow exception to "no literal secret": the api of the E2E stack may hold a secret key that Cloudflare
# published for tests, and only there (service api, setting Turnstile__SecretKey, ASPNETCORE_ENVIRONMENT is E2E).
function Test-PublishedTestSecret {
    param([string]$Name, [System.Collections.IDictionary]$Service, [string]$Key, [string]$Value)

    $environment = $Service['environment']
    $Name -eq 'api' -and $Key -eq 'Turnstile__SecretKey' -and
        $Value -in $script:PublishedTurnstileTestSecrets -and
        $environment -is [System.Collections.IDictionary] -and
        "$($environment['ASPNETCORE_ENVIRONMENT'])" -eq 'E2E'
}

function Test-ServiceVariables {
    param([string]$Name, [System.Collections.IDictionary]$Service)

    foreach ($variable in Get-ReferencedVariables -Node $Service) {
        if ($script:SecretVariables.ContainsKey($variable)) {
            if ($Name -notin $script:SecretVariables[$variable]) {
                "service '$Name' must not receive the secret $variable"
            }
        }
        elseif ($variable -notin $script:PlainVariables) {
            "service '$Name' uses the unclassified variable $variable (add it to scripts/lib/compose-rules.ps1)"
        }
    }

    if ($Service['environment'] -is [System.Collections.IDictionary]) {
        foreach ($entry in $Service['environment'].GetEnumerator()) {
            if ($null -eq $entry.Value) {
                "service '$Name' passes $($entry.Key) through from the shell"
            }
            elseif ($entry.Key -match '(?i)password|token|secret|api_?key|connectionstring' -and
                "$($entry.Value)" -ne '' -and "$($entry.Value)" -notmatch '^\$\{[^}]+\}$' -and
                -not (Test-PublishedTestSecret -Name $Name -Service $Service -Key $entry.Key -Value "$($entry.Value)")) {
                "service '$Name' holds a literal value in the secret setting $($entry.Key)"
            }
        }
    }

    foreach ($file in @($Service['env_file'] | Where-Object { $_ })) {
        $path = if ($file -is [System.Collections.IDictionary]) { $file['path'] } else { "$file" }
        if (-not ($Name -eq 'cloudflared' -and (Split-Path -Leaf $path) -eq '.env.cloudflared')) {
            "service '$Name' reads the env file '$(Split-Path -Leaf $path)'; variables are named per service"
        }
    }
}

function Test-ServiceIsolation {
    param([string]$Name, [System.Collections.IDictionary]$Service)

    if ($Service.Contains('ports')) { "service '$Name' declares ports; nothing may publish a port" }
    if ($Service['privileged']) { "service '$Name' is privileged" }

    $mode = $Service['network_mode']
    if ($mode -and -not ($Name -eq 'lighthouse' -and $mode -eq 'service:web')) {
        "service '$Name' uses network_mode '$mode'"
    }
    if ($Service['pid'] -eq 'host') { "service '$Name' shares the host process namespace" }

    $volumes = ConvertTo-Json -InputObject @($Service['volumes']) -Depth 5 -Compress
    if ($volumes -match 'docker\.sock|docker_engine') { "service '$Name' mounts the Docker socket" }

    $hosts = ConvertTo-Json -InputObject $Service['extra_hosts'] -Depth 5 -Compress
    if ($hosts -match 'host-gateway|host\.docker\.internal' -and $Name -notin $script:HostPathServices) {
        "service '$Name' has a path to the host; only $($script:HostPathServices -join ', ') may"
    }
}

function Test-ServiceOperation {
    param([string]$Name, [System.Collections.IDictionary]$Service)

    if (-not $Service['mem_limit']) { "service '$Name' has no memory limit" }
    # Lighthouse alone takes every CPU of its machine (ADR-0047): a CPU quota pauses Chrome inside a measurement. It runs on
    # demand on a development machine or a CI runner, never on the VPS.
    if (-not $Service['cpus']) { if ($Name -ne 'lighthouse') { "service '$Name' has no CPU limit" } }
    elseif ([double]$Service['cpus'] -gt $script:MaxCpus) { "service '$Name' may use more than $($script:MaxCpus) CPUs" }

    $logging = $Service['logging']
    if (-not $logging -or $logging['driver'] -ne 'json-file' -or
        -not $logging['options'] -or -not $logging['options']['max-size'] -or -not $logging['options']['max-file']) {
        "service '$Name' does not limit its log files (json-file with max-size and max-file)"
    }

    $onDemand = @($Service['profiles'] | Where-Object { $_ -in $script:OnDemandProfiles }).Count -gt 0
    if (-not $onDemand -and $Service['restart'] -notin @('unless-stopped', 'no')) {
        "service '$Name' needs restart 'unless-stopped', or 'no' when it runs once"
    }

    $healthCheck = $Service['healthcheck']
    if ($Name -in $script:LongRunningWithHealthCheck) {
        if (-not $healthCheck -or -not $healthCheck['test']) { "service '$Name' has no health check" }
        if ($Service['restart'] -ne 'unless-stopped') { "service '$Name' must restart unless stopped" }
    }
    if ($healthCheck -and $healthCheck['test']) {
        if (-not $healthCheck['interval'] -or (ConvertTo-Seconds $healthCheck['interval']) -lt 30) {
            "service '$Name' needs a health check interval of at least 30 seconds"
        }
    }
}

# The api only believes the client address header of the proxies it is configured with, so the
# fixed address of cloudflared must be one of them (U1 and U2 rely on it for the rate limit).
function Test-TrustedProxyAddress {
    param([Parameter(Mandatory)][System.Collections.IDictionary]$Services)

    if (-not $Services.Contains('cloudflared') -or -not $Services.Contains('api')) { return }

    $address = $null
    $networks = $Services['cloudflared']['networks']
    if ($networks -is [System.Collections.IDictionary]) {
        foreach ($network in $networks.Values) {
            if ($network -is [System.Collections.IDictionary] -and $network['ipv4_address']) { $address = "$($network['ipv4_address'])" }
        }
    }
    if (-not $address) {
        'service ''cloudflared'' needs a fixed ipv4_address so the api can trust it'
        return
    }

    # A merged model may hold the environment as a map or as a list of KEY=value entries.
    $configured = $null
    $environment = $Services['api']['environment']
    if ($environment -is [System.Collections.IDictionary]) {
        $configured = $environment['ClientAddress__TrustedProxies']
    }
    elseif ($environment -is [System.Collections.IEnumerable] -and $environment -isnot [string]) {
        foreach ($item in $environment) {
            if ("$item" -match '^ClientAddress__TrustedProxies=(.*)$') { $configured = $Matches[1] }
        }
    }
    if (-not $configured -or "$configured" -match '\$') {
        'service ''api'' must set ClientAddress__TrustedProxies to a literal list that holds the address of cloudflared'
        return
    }

    $trusted = $false
    foreach ($entry in ("$configured" -split '[,;]' | ForEach-Object { $_.Trim() } | Where-Object { $_ })) {
        if ($entry -eq $address) { $trusted = $true }
        elseif ($entry -like '*/*') {
            $network = [System.Net.IPNetwork]::new([System.Net.IPAddress]::Any, 0)
            if ([System.Net.IPNetwork]::TryParse($entry, [ref]$network) -and $network.Contains([System.Net.IPAddress]::Parse($address))) { $trusted = $true }
        }
    }
    if (-not $trusted) {
        "service 'api' does not trust cloudflared: $address is not in ClientAddress__TrustedProxies"
    }
}

# Returns one message per violation; nothing when the model satisfies every rule.
function Test-ComposeModel {
    param([Parameter(Mandatory)][System.Collections.IDictionary]$Model)

    $services = $Model['services']
    if (-not $services -or $services.Count -eq 0) {
        'the Compose model has no services'
        return
    }

    Test-TrustedProxyAddress -Services $services

    $stackMemory = $script:ReservedMemoryMb
    foreach ($entry in $services.GetEnumerator()) {
        $name = $entry.Key
        $service = $entry.Value
        Test-ServiceIsolation -Name $name -Service $service
        Test-ServiceVariables -Name $name -Service $service
        Test-ServiceOperation -Name $name -Service $service

        $onDemand = @($service['profiles'] | Where-Object { $_ -in $script:OnDemandProfiles }).Count -gt 0
        if (-not $onDemand -and $service['mem_limit']) {
            $stackMemory += ConvertTo-Megabytes $service['mem_limit']
        }
    }

    if ($stackMemory -gt $script:StackMemoryLimitMb) {
        "the deployed stack plus the $($script:ReservedMemoryMb) MB reserve needs $stackMemory MB, over $($script:StackMemoryLimitMb) MB"
    }
}

function Get-ComposeConfigArguments {
    param([Parameter(Mandatory)][string[]]$Files)

    $arguments = @('compose')
    foreach ($file in $Files) { $arguments += @('--file', $file) }
    # "--profile=*" as one argument: PowerShell on Linux expands a separate "*" into file names.
    $arguments + @('--profile=*', 'config', '--no-interpolate', '--format', 'json')
}

function Get-ComposeModel {
    param([Parameter(Mandatory)][string[]]$Files)

    $arguments = Get-ComposeConfigArguments -Files $Files
    $json = & docker @arguments
    if ($LASTEXITCODE -ne 0) {
        throw "docker compose could not read $($Files -join ', ')."
    }
    $json -join "`n" | ConvertFrom-Json -AsHashtable
}
