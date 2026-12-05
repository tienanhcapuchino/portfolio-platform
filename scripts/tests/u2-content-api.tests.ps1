#Requires -Version 7
# Script tests of Unit u2-content-api. No external modules and no docker CLI: the safety guard is
# fed a fake docker call, so no test here starts, stops, inspects or removes a real container.
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'assert.ps1')
. (Join-Path $PSScriptRoot '..' 'lib' 'common.ps1')
. (Join-Path $PSScriptRoot '..' 'lib' 'compose-rules.ps1')
. (Join-Path $PSScriptRoot '..' 'lib' 'stack-guard.ps1')
. (Join-Path $PSScriptRoot '..' 'lib' 'read-latency.ps1')

$root = Get-RepoRoot

function New-TempEnvFile {
    param([string[]]$Lines)

    $path = Join-Path ([System.IO.Path]::GetTempPath()) ("u2-guard-$([guid]::NewGuid().ToString('N')).env")
    Set-Content -LiteralPath $path -Value $Lines
    $path
}

# Runs a body with COMPOSE_PROFILES and ASPNETCORE_ENVIRONMENT of the shell set to known values.
function Invoke-WithShell {
    param([hashtable]$Variables, [scriptblock]$Body)

    $names = @('COMPOSE_PROFILES', 'ASPNETCORE_ENVIRONMENT')
    $previous = @{}
    foreach ($name in $names) {
        $previous[$name] = [Environment]::GetEnvironmentVariable($name)
        [Environment]::SetEnvironmentVariable($name, $Variables[$name])
    }
    try { & $Body }
    finally { foreach ($name in $names) { [Environment]::SetEnvironmentVariable($name, $previous[$name]) } }
}

Invoke-TestCase 'verify.ps1 runs the U2 script tests' {
    $verify = Get-Content -LiteralPath (Join-Path $root 'scripts' 'verify.ps1') -Raw
    Assert-True ($verify -match "Invoke-Check 'tests/u2-content-api\.tests\.ps1'") 'verify.ps1 does not run this file'
}

# ---- Read-EnvFileValue -------------------------------------------------------------------------

Invoke-TestCase 'Read-EnvFileValue returns the last assignment of the requested name only' {
    $file = New-TempEnvFile @('# comment', 'ASPNETCORE_ENVIRONMENT=Production', 'OTHER=1', 'export ASPNETCORE_ENVIRONMENT="Development"')
    try {
        Assert-Equal 'Development' (Read-EnvFileValue -Path $file -Name 'ASPNETCORE_ENVIRONMENT')
        Assert-Equal '1' (Read-EnvFileValue -Path $file -Name 'OTHER')
        Assert-True ($null -eq (Read-EnvFileValue -Path $file -Name 'MISSING')) 'a missing name must give $null'
    }
    finally { Remove-Item -LiteralPath $file }
}

Invoke-TestCase 'Read-EnvFileValue gives null for a missing file or no path' {
    Assert-True ($null -eq (Read-EnvFileValue -Path (Join-Path ([System.IO.Path]::GetTempPath()) 'u2-does-not-exist.env') -Name 'X')) 'missing file'
    Assert-True ($null -eq (Read-EnvFileValue -Path $null -Name 'X')) 'no path'
}

# ---- Get-StackGuardVerdict ---------------------------------------------------------------------

foreach ($allowed in 'Development', 'Testing', 'E2E') {
    Invoke-TestCase "guard allows the environment $allowed on a clean machine" {
        $verdict = Get-StackGuardVerdict -Environment $allowed -Profiles ''
        Assert-True $verdict.Allowed "refused: $($verdict.Reasons -join '; ')"
    }
}

foreach ($case in @(
        @{ Name = 'Production'; Value = 'Production' }
        @{ Name = 'Staging'; Value = 'Staging' }
        @{ Name = 'lower case development'; Value = 'development' }
        @{ Name = 'upper case TESTING'; Value = 'TESTING' }
        @{ Name = 'empty'; Value = '' }
        @{ Name = 'not declared'; Value = $null })) {
    Invoke-TestCase "guard refuses the environment: $($case.Name)" {
        $verdict = Get-StackGuardVerdict -Environment $case.Value -Profiles ''
        Assert-True (-not $verdict.Allowed) 'the environment must be refused'
        Assert-Contains $verdict.Reasons 'ASPNETCORE_ENVIRONMENT'
    }
}

Invoke-TestCase 'guard refuses when the edge profile is enabled, in any position' {
    foreach ($profiles in 'edge', 'checks,edge', 'edge,load', 'checks;edge', 'checks edge') {
        $verdict = Get-StackGuardVerdict -Environment 'Development' -Profiles $profiles
        Assert-True (-not $verdict.Allowed) "profiles '$profiles' must be refused"
        Assert-Contains $verdict.Reasons 'edge'
    }
}

Invoke-TestCase 'guard does not mistake a longer profile name for edge' {
    $verdict = Get-StackGuardVerdict -Environment 'Development' -Profiles 'knowledge,load'
    Assert-True $verdict.Allowed "refused: $($verdict.Reasons -join '; ')"
}

Invoke-TestCase 'guard refuses when a cloudflared container exists in any state' {
    $verdict = Get-StackGuardVerdict -Environment 'Development' -Profiles '' -CloudflaredContainers @('abc123')
    Assert-True (-not $verdict.Allowed) 'a cloudflared container must refuse the run'
    Assert-Contains $verdict.Reasons 'cloudflared'
}

Invoke-TestCase 'guard refuses an existing api container in Production or without an environment' {
    foreach ($apiEnvironment in 'Production', 'production', '', $null) {
        $verdict = Get-StackGuardVerdict -Environment 'Development' -Profiles '' -ApiExists $true -ApiEnvironment $apiEnvironment
        Assert-True (-not $verdict.Allowed) "api environment '$apiEnvironment' must be refused"
        Assert-Contains $verdict.Reasons 'api container'
    }
}

Invoke-TestCase 'guard allows an existing api container in a development environment' {
    foreach ($apiEnvironment in 'Development', 'Testing', 'E2E') {
        $verdict = Get-StackGuardVerdict -Environment 'Development' -Profiles '' -ApiExists $true -ApiEnvironment $apiEnvironment
        Assert-True $verdict.Allowed "refused: $($verdict.Reasons -join '; ')"
    }
}

Invoke-TestCase 'guard reports every failed condition, not only the first' {
    $verdict = Get-StackGuardVerdict -Environment 'Production' -Profiles 'edge' -CloudflaredContainers @('x') -ApiExists $true -ApiEnvironment 'Production'
    Assert-Equal 4 $verdict.Reasons.Count
}

# ---- Get-StackGuardFacts and Assert-PortfolioStackGuard with a fake docker -----------------------

# A fake docker: records every call, answers from the given container ids and api environment.
function New-FakeDocker {
    param([string[]]$Cloudflared = @(), [string[]]$Api = @(), [string[]]$ApiEnv = @())

    $calls = [System.Collections.Generic.List[string]]::new()
    $block = {
        param([string[]]$Arguments)
        $calls.Add($Arguments -join ' ')
        if ($Arguments[0] -eq 'ps') {
            if ($Arguments -contains 'label=com.docker.compose.service=cloudflared') { return $Cloudflared }
            if ($Arguments -contains 'label=com.docker.compose.service=api') { return $Api }
            return @()
        }
        if ($Arguments[0] -eq 'inspect') { return $ApiEnv }
        throw "the guard must not call docker $($Arguments[0])"
    }.GetNewClosure()
    [pscustomobject]@{ Block = $block; Calls = $calls }
}

Invoke-TestCase 'guard facts read only ps and inspect, and keep one variable of the api environment' {
    $fake = New-FakeDocker -Api @('api1') -ApiEnv @('ConnectionStrings__Portfolio=Host=secret;Password=hidden', 'ASPNETCORE_ENVIRONMENT=Development')
    $file = New-TempEnvFile @('ASPNETCORE_ENVIRONMENT=Development')
    try {
        Invoke-WithShell @{} {
            $facts = Get-StackGuardFacts -EnvFile $file -Docker $fake.Block
            Assert-Equal 'Development' $facts.ApiEnvironment
            Assert-True ($facts.ApiExists) 'the api container was not found'
            Assert-True (($facts | ConvertTo-Json -Depth 4) -notmatch 'hidden|Password') 'the facts hold a secret'
        }
        foreach ($call in $fake.Calls) { Assert-True ($call -match '^(ps|inspect) ') "unexpected docker call: $call" }
    }
    finally { Remove-Item -LiteralPath $file }
}

Invoke-TestCase 'Assert-PortfolioStackGuard returns the facts on a clean development machine' {
    $fake = New-FakeDocker
    $file = New-TempEnvFile @('ASPNETCORE_ENVIRONMENT=Development')
    try {
        Invoke-WithShell @{} {
            $facts = Assert-PortfolioStackGuard -EnvFile $file -Docker $fake.Block
            Assert-Equal 'Development' $facts.Environment
        }
    }
    finally { Remove-Item -LiteralPath $file }
}

Invoke-TestCase 'Assert-PortfolioStackGuard throws for Production in the env file' {
    $fake = New-FakeDocker
    $file = New-TempEnvFile @('ASPNETCORE_ENVIRONMENT=Production')
    try {
        Invoke-WithShell @{} {
            $thrown = $null
            try { Assert-PortfolioStackGuard -EnvFile $file -Docker $fake.Block | Out-Null } catch { $thrown = "$_" }
            Assert-True ($null -ne $thrown) 'the guard did not throw'
            Assert-True ($thrown -match 'refused to run') "unexpected message: $thrown"
        }
    }
    finally { Remove-Item -LiteralPath $file }
}

Invoke-TestCase 'the shell value of ASPNETCORE_ENVIRONMENT wins over the env file' {
    $fake = New-FakeDocker
    $file = New-TempEnvFile @('ASPNETCORE_ENVIRONMENT=Development')
    try {
        Invoke-WithShell @{ ASPNETCORE_ENVIRONMENT = 'Production' } {
            $thrown = $null
            try { Assert-PortfolioStackGuard -EnvFile $file -Docker $fake.Block | Out-Null } catch { $thrown = "$_" }
            Assert-True ($null -ne $thrown) 'Production in the shell must be refused'
        }
    }
    finally { Remove-Item -LiteralPath $file }
}

Invoke-TestCase 'Assert-PortfolioStackGuard throws for the edge profile in the env file or in the shell' {
    $fake = New-FakeDocker
    $file = New-TempEnvFile @('ASPNETCORE_ENVIRONMENT=Development', 'COMPOSE_PROFILES=edge')
    try {
        Invoke-WithShell @{} {
            $thrown = $null
            try { Assert-PortfolioStackGuard -EnvFile $file -Docker $fake.Block | Out-Null } catch { $thrown = "$_" }
            Assert-True ($null -ne $thrown -and $thrown -match 'edge') 'edge in the env file must be refused'
        }
        $clean = New-TempEnvFile @('ASPNETCORE_ENVIRONMENT=Development')
        try {
            Invoke-WithShell @{ COMPOSE_PROFILES = 'checks,edge' } {
                $thrown = $null
                try { Assert-PortfolioStackGuard -EnvFile $clean -Docker $fake.Block | Out-Null } catch { $thrown = "$_" }
                Assert-True ($null -ne $thrown -and $thrown -match 'edge') 'edge in the shell must be refused'
            }
        }
        finally { Remove-Item -LiteralPath $clean }
    }
    finally { Remove-Item -LiteralPath $file }
}

Invoke-TestCase 'Assert-PortfolioStackGuard throws when a cloudflared container exists' {
    $fake = New-FakeDocker -Cloudflared @('cf1')
    $file = New-TempEnvFile @('ASPNETCORE_ENVIRONMENT=Development')
    try {
        Invoke-WithShell @{} {
            $thrown = $null
            try { Assert-PortfolioStackGuard -EnvFile $file -Docker $fake.Block | Out-Null } catch { $thrown = "$_" }
            Assert-True ($null -ne $thrown -and $thrown -match 'cloudflared') 'cloudflared must be refused'
        }
    }
    finally { Remove-Item -LiteralPath $file }
}

Invoke-TestCase 'Assert-PortfolioStackGuard throws when the running api is in Production' {
    $fake = New-FakeDocker -Api @('api1') -ApiEnv @('ASPNETCORE_ENVIRONMENT=Production')
    $file = New-TempEnvFile @('ASPNETCORE_ENVIRONMENT=Development')
    try {
        Invoke-WithShell @{} {
            $thrown = $null
            try { Assert-PortfolioStackGuard -EnvFile $file -Docker $fake.Block | Out-Null } catch { $thrown = "$_" }
            Assert-True ($null -ne $thrown -and $thrown -match 'api container') 'a Production api must be refused'
        }
    }
    finally { Remove-Item -LiteralPath $file }
}

Invoke-TestCase 'Assert-PortfolioStackGuard throws when the environment is not declared at all' {
    $fake = New-FakeDocker
    $file = New-TempEnvFile @('SOMETHING=else')
    try {
        Invoke-WithShell @{} {
            $thrown = $null
            try { Assert-PortfolioStackGuard -EnvFile $file -Docker $fake.Block | Out-Null } catch { $thrown = "$_" }
            Assert-True ($null -ne $thrown -and $thrown -match 'not declared') 'a missing environment must be refused'
        }
    }
    finally { Remove-Item -LiteralPath $file }
}

# ---- The scripts call the guard before anything else --------------------------------------------

foreach ($script in 'e2e.ps1', 'measure-read-latency.ps1') {
    Invoke-TestCase "$script calls the guard before its first docker or compose call" {
        $text = Get-Content -LiteralPath (Join-Path $root 'scripts' $script) -Raw
        $guard = $text.IndexOf('Assert-PortfolioStackGuard -EnvFile')
        Assert-True ($guard -ge 0) 'the script never calls the guard'
        $first = [regex]::Match($text, 'Invoke-PortfolioCompose|Get-ComposeLines|\& docker|Start-Process|Invoke-Native')
        Assert-True ($first.Success -and $guard -lt $first.Index) 'a docker call comes before the guard'
    }
}

Invoke-TestCase 'measure-read-latency.ps1 never removes volumes or prunes' {
    $text = Get-Content -LiteralPath (Join-Path $root 'scripts' 'measure-read-latency.ps1') -Raw
    Assert-True ($text -notmatch "'-v'|--volumes|prune|down -v") 'the script removes volumes or prunes'
}

# ---- Compose rules of the load profile and the trusted proxy -------------------------------------

function New-ProxyModel {
    param($ApiEnvironment, [string]$Address = '172.30.0.10')

    @{
        cloudflared = @{ networks = @{ portfolio = @{ ipv4_address = $Address } } }
        api         = @{ environment = $ApiEnvironment }
    }
}

Invoke-TestCase 'trusted proxy rule accepts the address as a map entry, in a list or in a network' {
    foreach ($environment in @(
            @{ ClientAddress__TrustedProxies = '172.30.0.10' }
            @{ ClientAddress__TrustedProxies = '172.30.0.0/24' }
            @{ ClientAddress__TrustedProxies = '10.0.0.1, 172.30.0.10' }
            , @('ASPNETCORE_ENVIRONMENT=E2E', 'ClientAddress__TrustedProxies=172.30.0.10'))) {
        $messages = @(Test-TrustedProxyAddress -Services (New-ProxyModel -ApiEnvironment $environment))
        Assert-Equal 0 $messages.Count "unexpected: $($messages -join '; ')"
    }
}

Invoke-TestCase 'trusted proxy rule rejects a missing, interpolated or foreign list' {
    foreach ($environment in @(
            @{}
            @{ ClientAddress__TrustedProxies = '${PROXIES}' }
            @{ ClientAddress__TrustedProxies = '10.0.0.1' }
            @{ ClientAddress__TrustedProxies = '172.31.0.0/16' }
            , @('ASPNETCORE_ENVIRONMENT=E2E'))) {
        $messages = @(Test-TrustedProxyAddress -Services (New-ProxyModel -ApiEnvironment $environment))
        Assert-True ($messages.Count -ge 1) "no violation for $($environment | ConvertTo-Json -Compress)"
    }
}

Invoke-TestCase 'trusted proxy rule asks for a fixed address of cloudflared' {
    $services = @{ cloudflared = @{ networks = @{ portfolio = @{} } }; api = @{ environment = @{} } }
    Assert-Contains @(Test-TrustedProxyAddress -Services $services) 'ipv4_address'
}

Invoke-TestCase 'trusted proxy rule is silent when the model has no cloudflared' {
    $messages = @(Test-TrustedProxyAddress -Services @{ api = @{ environment = @{} } })
    Assert-Equal 0 $messages.Count
}

Invoke-TestCase 'the load profile is an on-demand profile: no restart policy and no share of the stack memory' {
    Assert-True ('load' -in $script:OnDemandProfiles) 'load is not an on-demand profile'
    $logging = @{ driver = 'json-file'; options = @{ 'max-size' = '10m'; 'max-file' = '3' } }
    $service = @{ profiles = @('load'); mem_limit = '2g'; cpus = 1; logging = $logging }
    $messages = @(Test-ServiceOperation -Name 'loaddb' -Service $service)
    Assert-Equal 0 $messages.Count "unexpected: $($messages -join '; ')"
    $model = @{ services = @{ loaddb = $service } }
    Assert-Equal 0 @(Test-ComposeModel -Model $model).Count
}

Invoke-TestCase 'a load service still needs a memory limit' {
    $logging = @{ driver = 'json-file'; options = @{ 'max-size' = '10m'; 'max-file' = '3' } }
    $messages = @(Test-ServiceOperation -Name 'loaddb' -Service @{ profiles = @('load'); cpus = 1; logging = $logging })
    Assert-Contains $messages 'memory limit'
}

# ---- Read latency helpers ------------------------------------------------------------------------

Invoke-TestCase 'Get-ReadRouteGroup maps every public read path and nothing else' {
    $expected = @{
        '/api/public/profile'       = 'profile'
        '/api/public/projects'      = 'projects'
        '/api/public/projects/abc'  = 'project'
        '/api/public/posts'         = 'posts'
        '/api/public/posts/hello'   = 'post'
        '/api/public/pages/about'   = 'page'
    }
    foreach ($path in $expected.Keys) { Assert-Equal $expected[$path] (Get-ReadRouteGroup -Path $path) $path }
    foreach ($path in '/health/ready', '/api/public/projects/a/b', '/api/public', '/api/admin/posts') {
        Assert-True ($null -eq (Get-ReadRouteGroup -Path $path)) "$path must not be a read route"
    }
}

Invoke-TestCase 'Get-Percentile uses the nearest rank' {
    $values = [double[]](1..100)
    Assert-Equal 95 (Get-Percentile -Values $values -Percentile 95)
    Assert-Equal 100 (Get-Percentile -Values $values -Percentile 100)
    Assert-Equal 7 (Get-Percentile -Values ([double[]]@(7)) -Percentile 95)
    Assert-True ($null -eq (Get-Percentile -Values ([double[]]@()) -Percentile 95)) 'no values must give $null'
}

Invoke-TestCase 'ConvertFrom-ApiRequestLog keeps only public reads inside the window' {
    $from = [datetime]::Parse('2026-12-05T10:00:00Z', [cultureinfo]::InvariantCulture, [System.Globalization.DateTimeStyles]::AdjustToUniversal)
    $to = $from.AddSeconds(60)
    $lines = @(
        '{"@t":"2026-12-05T10:00:10.0000000Z","Path":"/api/public/projects","ElapsedMs":12.5,"Status":200}'
        '{"@t":"2026-12-05T10:00:11.0000000Z","Path":"/api/public/projects/p1","ElapsedMs":8,"Status":404}'
        '{"@t":"2026-12-05T10:00:12.0000000Z","Path":"/health/ready","ElapsedMs":1,"Status":200}'
        '{"@t":"2026-12-05T09:59:00.0000000Z","Path":"/api/public/posts","ElapsedMs":3,"Status":200}'
        '{"@t":"2026-12-05T10:02:00.0000000Z","Path":"/api/public/posts","ElapsedMs":3,"Status":200}'
        'not json at all'
        '{"Message":"no path"}')
    $records = @(ConvertFrom-ApiRequestLog -Lines $lines -From $from -To $to)
    Assert-Equal 2 $records.Count
    Assert-Equal 'projects' $records[0].Group
    Assert-Equal 404 $records[1].Status
}

Invoke-TestCase 'Get-LatencySummary counts failures and rounds the p95' {
    $records = 1..20 | ForEach-Object { [pscustomobject]@{ Group = 'posts'; Status = 200; ElapsedMs = [double]$_ } }
    $records += [pscustomobject]@{ Group = 'posts'; Status = 500; ElapsedMs = 21.04 }
    $rows = @(Get-LatencySummary -Records $records)
    Assert-Equal 1 $rows.Count
    Assert-Equal 21 $rows[0].Count
    Assert-Equal 1 $rows[0].Failures
    Assert-Equal 20 $rows[0].P95Ms
}

Invoke-TestCase 'size and memory figures of docker stats are read in mebibytes' {
    Assert-Equal 1 (ConvertTo-Mebibytes '1MiB')
    Assert-Equal 1536 (ConvertTo-Mebibytes '1.5GiB')
    Assert-Equal 1 (ConvertTo-Mebibytes '1048576B')
    $memory = ConvertFrom-StatsMemory -Text '120.5MiB / 448MiB'
    Assert-Equal 120.5 $memory.UsedMiB
    Assert-Equal 448 $memory.LimitMiB
    $threw = $false
    try { ConvertTo-Mebibytes 'lots' | Out-Null } catch { $threw = $true }
    Assert-True $threw 'an unreadable size must throw'
}

$groups = @('profile', 'projects', 'project', 'posts', 'post', 'page')
function New-Summary {
    param([double]$P95 = 50, [int]$Failures = 0, [string[]]$Skip = @())
    $groups | Where-Object { $_ -notin $Skip } | ForEach-Object { [pscustomobject]@{ Group = $_; Count = 100; P95Ms = $P95; Failures = $Failures } }
}

Invoke-TestCase 'budgets: a measurement inside every budget has no failure' {
    $failures = @(Get-ReadBudgetFailures -Summary (New-Summary) -ExpectedGroups $groups -LargestListBytes 500000 -PeakMemoryMiB 100 -MemoryLimitMiB 448 -RestartCount 0)
    Assert-Equal 0 $failures.Count "unexpected: $($failures -join '; ')"
}

Invoke-TestCase 'budgets: each missed budget is reported and none is relaxed' {
    $slow = @(Get-ReadBudgetFailures -Summary (New-Summary -P95 300.1) -ExpectedGroups $groups -LargestListBytes 1 -PeakMemoryMiB 1 -MemoryLimitMiB 448 -RestartCount 0)
    Assert-Equal 6 $slow.Count 'p95 over 300 ms for all six groups'
    $edge = @(Get-ReadBudgetFailures -Summary (New-Summary -P95 300) -ExpectedGroups $groups -LargestListBytes 1000000 -PeakMemoryMiB 358.4 -MemoryLimitMiB 448 -RestartCount 0)
    Assert-Equal 0 $edge.Count 'exactly on the budgets is allowed'
    Assert-Contains @(Get-ReadBudgetFailures -Summary (New-Summary -Failures 1) -ExpectedGroups $groups -LargestListBytes 1 -PeakMemoryMiB 1 -MemoryLimitMiB 448 -RestartCount 0) 'not a success'
    Assert-Contains @(Get-ReadBudgetFailures -Summary (New-Summary) -ExpectedGroups $groups -LargestListBytes 1000001 -PeakMemoryMiB 1 -MemoryLimitMiB 448 -RestartCount 0) 'largest list'
    Assert-Contains @(Get-ReadBudgetFailures -Summary (New-Summary) -ExpectedGroups $groups -LargestListBytes 1 -PeakMemoryMiB 359 -MemoryLimitMiB 448 -RestartCount 0) 'peak memory'
    Assert-Contains @(Get-ReadBudgetFailures -Summary (New-Summary) -ExpectedGroups $groups -LargestListBytes 1 -PeakMemoryMiB 1 -MemoryLimitMiB 448 -RestartCount 1) 'restarted'
}

Invoke-TestCase 'budgets: a group without any logged request is a failure, not a pass' {
    $failures = @(Get-ReadBudgetFailures -Summary (New-Summary -Skip @('page')) -ExpectedGroups $groups -LargestListBytes 1 -PeakMemoryMiB 1 -MemoryLimitMiB 448 -RestartCount 0)
    Assert-Contains $failures 'page : no request was logged'
}

exit (Complete-TestRun)
