#Requires -Version 7
# Tests of the repository rules and verification scripts. No external modules; needs the docker
# CLI (compose config only) and Node.
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'assert.ps1')
. (Join-Path $PSScriptRoot '..' 'lib' 'common.ps1')
. (Join-Path $PSScriptRoot '..' 'lib' 'compose-rules.ps1')
. (Join-Path $PSScriptRoot '..' 'lib' 'contract-compare.ps1')
. (Join-Path $PSScriptRoot '..' 'lib' 'coverage.ps1')
. (Join-Path $PSScriptRoot '..' 'db' 'database-sql.ps1')

$root = Get-RepoRoot
$samples = Join-Path $PSScriptRoot 'samples'
$deploy = Join-Path $root 'deploy'

function Assert-Throws {
    param([Parameter(Mandatory)][scriptblock]$Body, [Parameter(Mandatory)][string]$Pattern)
    try { & $Body | Out-Null }
    catch {
        if ("$_" -notmatch $Pattern) { throw "expected an error matching '$Pattern' but got '$_'" }
        return
    }
    throw "expected an error matching '$Pattern' but nothing was thrown"
}

# --- Compose rules ---------------------------------------------------------------------------

Invoke-TestCase 'compose rules accept the passing sample' {
    $violations = @(Test-ComposeModel -Model (Get-ComposeModel -Files (Join-Path $samples 'compose-passing.yml')))
    Assert-Equal -Expected 0 -Actual $violations.Count -Because ($violations -join ' | ')
}

$violating = @(Test-ComposeModel -Model (Get-ComposeModel -Files (Join-Path $samples 'compose-violating.yml')))
foreach ($expected in @(
        "'publisher' declares ports",
        "'hostnet' uses network_mode 'host'",
        "'root' is privileged",
        "'root' mounts the Docker socket",
        "'web' has a path to the host",
        "'web' must not receive the secret PORTFOLIO_CONNECTION_STRING",
        "'web' holds a literal value in the secret setting ADMIN_PASSWORD",
        "'web' passes PASSTHROUGH through",
        "'web' uses the unclassified variable SOMETHING_UNKNOWN",
        "'web' reads the env file '\.env'",
        "'web' needs a health check interval",
        "'web' may use more than 2 CPUs",
        "'unbounded' has no memory limit",
        "'unbounded' has no CPU limit",
        "'unbounded' does not limit its log files",
        "'unbounded' needs restart",
        'over 2816 MB')) {
    Invoke-TestCase "compose rules report: $expected" {
        Assert-Contains -Items $violating -Pattern $expected
    }
}

Invoke-TestCase 'the repository Compose files satisfy every rule' {
    foreach ($files in @(
            , @((Join-Path $deploy 'docker-compose.yml'))
            , @((Join-Path $deploy 'docker-compose.yml'), (Join-Path $deploy 'docker-compose.e2e.yml')))) {
        $violations = @(Test-ComposeModel -Model (Get-ComposeModel -Files $files))
        Assert-Equal -Expected 0 -Actual $violations.Count -Because ($violations -join ' | ')
    }
}

Invoke-TestCase 'the admin login settings are plain variables, default to off and reach only the api' {
    foreach ($name in 'ADMIN_AUTH_ENABLED', 'ADMIN_ALLOWED_ORIGIN', 'ADMIN_PASSWORD_ITERATIONS', 'ADMIN_SECURE_COOKIE') {
        Assert-True ($name -in $script:PlainVariables) "$name is not classified as a plain variable"
        Assert-True (-not $script:SecretVariables.ContainsKey($name)) "$name must not be a secret variable"
    }
    $services = (Get-ComposeModel -Files (Join-Path $deploy 'docker-compose.yml'))['services']
    $api = $services['api']['environment']
    Assert-Equal -Expected '${ADMIN_AUTH_ENABLED:-false}' -Actual $api['AdminAuth__Enabled'] -Because 'the login must be off unless switched on'
    Assert-Equal -Expected '${ADMIN_SECURE_COOKIE:-true}' -Actual $api['AdminAuth__SecureCookie'] -Because 'the cookie must be Secure unless switched off'
    Assert-Equal -Expected '${ADMIN_PASSWORD_ITERATIONS:-210000}' -Actual $api['AdminAuth__PasswordIterations']
    foreach ($name in 'web', 'admin', 'migrator') {
        $others = @($services[$name]['environment'].Keys | Where-Object { $_ -like 'AdminAuth__*' -or $_ -like 'ADMIN_SEED_*' })
        Assert-Equal -Expected 0 -Actual $others.Count -Because "$name must not receive the admin login settings"
    }
    Assert-True ((ConvertTo-Json -InputObject $services -Depth 20 -Compress) -notmatch 'ADMIN_SEED_') 'the seed account is never part of the Compose model'
}

Invoke-TestCase 'the admin encryption key is a secret that reaches only the api and the two factor flag is gone (u2-two-factor)' {
    Assert-True ($script:SecretVariables.ContainsKey('ADMIN_ENCRYPTION_KEY')) 'ADMIN_ENCRYPTION_KEY must be a secret variable'
    Assert-Equal -Expected 'api' -Actual ($script:SecretVariables['ADMIN_ENCRYPTION_KEY'] -join ',')
    Assert-True ('ADMIN_TWO_FACTOR_REQUIRED' -notin $script:PlainVariables) 'the two factor flag no longer exists (BR19.1)'
    $services = (Get-ComposeModel -Files (Join-Path $deploy 'docker-compose.yml'))['services']
    Assert-Equal -Expected '${ADMIN_ENCRYPTION_KEY:-}' -Actual $services['api']['environment']['AdminAuth__EncryptionKey']
    Assert-True (-not $services['api']['environment'].Contains('AdminAuth__TwoFactorRequired')) 'AdminAuth__TwoFactorRequired must not be passed to the api'
    foreach ($name in 'web', 'admin', 'migrator') {
        $variables = @(Get-ReferencedVariables -Node $services[$name])
        Assert-True ('ADMIN_ENCRYPTION_KEY' -notin $variables) "$name must not receive the encryption key"
    }
    # A model that hands the key to another service, or writes it in the file, is refused.
    $leaky = @{ web = @{ environment = @{ AdminAuth__EncryptionKey = '${ADMIN_ENCRYPTION_KEY:-}' } } }
    Assert-Contains -Items @(Test-ServiceVariables -Name 'web' -Service $leaky['web']) -Pattern 'must not receive the secret ADMIN_ENCRYPTION_KEY'
}

# --- u4-admin-shell: the Turnstile keys and the measuring service -----------------------------------

Invoke-TestCase 'the Turnstile secret key is a secret that reaches only the api, and the other three settings are plain (u4-admin-shell)' {
    Assert-Equal -Expected 'api' -Actual ($script:SecretVariables['TURNSTILE_SECRET_KEY'] -join ',')
    foreach ($name in 'TURNSTILE_ENABLED', 'TURNSTILE_SITE_KEY', 'TURNSTILE_EXPECTED_HOSTNAME') {
        Assert-True ($name -in $script:PlainVariables) "$name is not classified as a plain variable"
        Assert-True (-not $script:SecretVariables.ContainsKey($name)) "$name must not be a secret variable"
    }
    $services = (Get-ComposeModel -Files (Join-Path $deploy 'docker-compose.yml'))['services']
    $api = $services['api']['environment']
    Assert-Equal -Expected '${TURNSTILE_SECRET_KEY:-}' -Actual $api['Turnstile__SecretKey']
    Assert-Equal -Expected '${TURNSTILE_ENABLED:-true}' -Actual $api['Turnstile__Enabled'] -Because 'the check must be on unless switched off'
    Assert-Equal -Expected '${TURNSTILE_SITE_KEY:-}' -Actual $api['Turnstile__SiteKey']
    Assert-Equal -Expected '${TURNSTILE_SITE_KEY:-}' -Actual $services['admin']['environment']['TURNSTILE_SITE_KEY'] -Because 'the admin and the api share one site key variable'
    foreach ($name in 'web', 'admin', 'migrator') {
        Assert-True ('TURNSTILE_SECRET_KEY' -notin @(Get-ReferencedVariables -Node $services[$name])) "$name must not receive the Turnstile secret key"
    }
    $leaky = @{ web = @{ environment = @{ Turnstile__SecretKey = '${TURNSTILE_SECRET_KEY:-}' } } }
    Assert-Contains -Items @(Test-ServiceVariables -Name 'web' -Service $leaky['web']) -Pattern 'must not receive the secret TURNSTILE_SECRET_KEY'
}

Invoke-TestCase 'a published Cloudflare test secret is allowed only in the api of the E2E environment, and no other literal is' {
    $testKey = '1x0000000000000000000000000000000AA'
    $e2e = @{ environment = @{ ASPNETCORE_ENVIRONMENT = 'E2E'; Turnstile__SecretKey = $testKey } }
    Assert-Equal -Expected 0 -Actual @(Test-ServiceVariables -Name 'api' -Service $e2e).Count -Because 'the test key is allowed in the E2E api'

    $production = @{ environment = @{ ASPNETCORE_ENVIRONMENT = 'Production'; Turnstile__SecretKey = $testKey } }
    Assert-Contains -Items @(Test-ServiceVariables -Name 'api' -Service $production) -Pattern 'literal value in the secret setting Turnstile__SecretKey'
    $unset = @{ environment = @{ Turnstile__SecretKey = $testKey } }
    Assert-Contains -Items @(Test-ServiceVariables -Name 'api' -Service $unset) -Pattern 'literal value in the secret setting Turnstile__SecretKey'
    $realKey = @{ environment = @{ ASPNETCORE_ENVIRONMENT = 'E2E'; Turnstile__SecretKey = '0x4AAAAAAAmarker' } }
    Assert-Contains -Items @(Test-ServiceVariables -Name 'api' -Service $realKey) -Pattern 'literal value in the secret setting Turnstile__SecretKey'
    $otherSetting = @{ environment = @{ ASPNETCORE_ENVIRONMENT = 'E2E'; REVALIDATE_SECRET = $testKey } }
    Assert-Contains -Items @(Test-ServiceVariables -Name 'api' -Service $otherSetting) -Pattern 'literal value in the secret setting REVALIDATE_SECRET'
    $otherService = @{ environment = @{ ASPNETCORE_ENVIRONMENT = 'E2E'; Turnstile__SecretKey = $testKey } }
    Assert-Contains -Items @(Test-ServiceVariables -Name 'web' -Service $otherService) -Pattern 'literal value in the secret setting Turnstile__SecretKey'
    $almost = @{ environment = @{ ASPNETCORE_ENVIRONMENT = 'E2E'; Turnstile__SecretKey = "${testKey}x" } }
    Assert-Contains -Items @(Test-ServiceVariables -Name 'api' -Service $almost) -Pattern 'literal value in the secret setting Turnstile__SecretKey'
}

Invoke-TestCase 'exactly four services have a path to the host and the addresses are fixed' {
    $model = Get-ComposeModel -Files (Join-Path $deploy 'docker-compose.yml')
    $withHost = @($model.services.Keys | Where-Object { $model.services[$_]['extra_hosts'] } | Sort-Object)
    Assert-Equal -Expected 'api,backup,db-isolation-check,migrator' -Actual ($withHost -join ',')
    foreach ($pair in @{ cloudflared = '10'; api = '11'; migrator = '12'; 'db-isolation-check' = '13'; backup = '15' }.GetEnumerator()) {
        Assert-Equal -Expected "172.30.0.$($pair.Value)" -Actual $model.services[$pair.Key].networks.portfolio.ipv4_address
    }
    Assert-Equal -Expected '172.30.0.10' -Actual $model.services.api.environment.ClientAddress__TrustedProxies
}

Invoke-TestCase 'no compose argument can be expanded into file names' {
    # PowerShell on Linux expands a splatted wildcard against the current folder before docker
    # sees it, so no argument may be a pattern that matches a file of the repository root.
    $names = @(Get-ChildItem -LiteralPath $root).Name
    foreach ($argument in Get-ComposeConfigArguments -Files 'compose.yml') {
        if (-not [System.Management.Automation.WildcardPattern]::ContainsWildcardCharacters($argument)) { continue }
        $matched = @($names | Where-Object { $_ -like $argument })
        Assert-Equal -Expected 0 -Actual $matched.Count -Because "'$argument' expands to $($matched -join ', ')"
    }
}

Invoke-TestCase 'a memory size or duration that cannot be read is an error' {
    Assert-Equal -Expected 1536 -Actual (ConvertTo-Megabytes '1.5g')
    Assert-Equal -Expected 64 -Actual (ConvertTo-Megabytes '67108864')
    Assert-Equal -Expected 90 -Actual (ConvertTo-Seconds '1m30s')
    Assert-Throws { ConvertTo-Megabytes 'lots' } 'Unreadable memory size'
    Assert-Throws { ConvertTo-Seconds 'soon' } 'Unreadable duration'
}

# --- Coverage floor --------------------------------------------------------------------------

Invoke-TestCase 'the coverage floor is 80 percent and is not rounded up' {
    Assert-True (Test-CoverageFloor -Name 'sample' -Coverage ([pscustomobject]@{ Covered = 80; Total = 100; Percent = 80.0 }))
    Assert-True (-not (Test-CoverageFloor -Name 'sample' -Coverage ([pscustomobject]@{ Covered = 7999; Total = 10000; Percent = 79.99 })))
}

Invoke-TestCase 'the 90 percent login floor covers the two factor code, the tickets and both admin commands (u2-two-factor)' {
    foreach ($name in 'Portfolio.Application.Admin.TwoFactor.TotpGenerator', 'Portfolio.Application.Admin.TwoFactor.SecretProtector',
        'Portfolio.Infrastructure.Admin.AdminIdentityService', 'Portfolio.Api.Admin.AdminAuthEndpoints',
        'Portfolio.Domain.Admin.PendingLogin', 'Portfolio.Api.Commands.SeedAdminCommand', 'Portfolio.Api.Commands.ResetAdmin2faCommand') {
        Assert-True ($name -match $script:LoginClassPattern) "$name is outside the 90 percent floor"
    }
    foreach ($name in 'Portfolio.Api.Commands.SeedSampleCommand', 'Portfolio.Application.Posts.PostService') {
        Assert-True ($name -notmatch $script:LoginClassPattern) "$name must stay under the 80 percent floor"
    }
    Assert-Equal -Expected 90 -Actual $script:LoginCoverageFloor
}

Invoke-TestCase 'backend reports are merged line by line' {
    $temp = New-VerifyTempDirectory -Name 'script-tests'
    $template = '<coverage><sources><source>C:/repo/src/</source></sources><packages><package><classes><class filename="{0}"><lines>{1}</lines></class></classes></package></packages></coverage>'
    $first = Join-Path $temp 'first.xml'
    $second = Join-Path $temp 'second.xml'
    Set-Content -LiteralPath $first -Value ($template -f 'A.cs', '<line number="1" hits="1"/><line number="2" hits="0"/><line number="3" hits="0"/>')
    Set-Content -LiteralPath $second -Value ($template -f 'A.cs', '<line number="1" hits="0"/><line number="2" hits="4"/><line number="3" hits="0"/>')

    $coverage = Get-CoberturaLineCoverage -ReportPaths $first, $second

    Assert-Equal -Expected 3 -Actual $coverage.Total
    Assert-Equal -Expected 2 -Actual $coverage.Covered
}

Invoke-TestCase 'an empty or missing coverage report is an error' {
    $temp = New-VerifyTempDirectory -Name 'script-tests'
    $empty = Join-Path $temp 'empty.xml'
    Set-Content -LiteralPath $empty -Value '<coverage><packages/></coverage>'
    $summary = Join-Path $temp 'summary.json'
    Set-Content -LiteralPath $summary -Value '{"total":{"lines":{"total":0,"covered":0}}}'

    Assert-Throws { Get-CoberturaLineCoverage -ReportPaths $empty } 'contain no lines'
    Assert-Throws { Get-SummaryLineCoverage -SummaryPath $summary } 'contains no lines'
    Assert-Throws { Get-SummaryLineCoverage -SummaryPath (Join-Path $temp 'absent.json') } 'Missing coverage summary'
}

Invoke-TestCase 'the UI summary is read from the totals' {
    $temp = New-VerifyTempDirectory -Name 'script-tests'
    $summary = Join-Path $temp 'summary.json'
    Set-Content -LiteralPath $summary -Value '{"total":{"lines":{"total":8,"covered":6}}}'

    Assert-Equal -Expected 75 -Actual (Get-SummaryLineCoverage -SummaryPath $summary).Percent
}

# --- Contract comparison ---------------------------------------------------------------------

Invoke-TestCase 'the contract comparison ignores line endings only' {
    $temp = New-VerifyTempDirectory -Name 'script-tests'
    $committed = Join-Path $temp 'committed.json'
    $same = Join-Path $temp 'same.json'
    $changed = Join-Path $temp 'changed.json'
    Set-Content -LiteralPath $committed -Value "{`r`n}`r`n" -NoNewline
    Set-Content -LiteralPath $same -Value "{`n}`n" -NoNewline
    Set-Content -LiteralPath $changed -Value "{ }`n" -NoNewline

    Assert-Equal -Expected 0 -Actual @(Find-ContractDifferences -Pairs @{ Committed = $committed; Generated = $same }).Count
    Assert-Contains -Items @(Find-ContractDifferences -Pairs @{ Committed = $committed; Generated = $changed }) -Pattern 'differs'
    Assert-Contains -Items @(Find-ContractDifferences -Pairs @{ Committed = (Join-Path $temp 'absent'); Generated = $same }) -Pattern 'missing'
}

# --- Database preparation SQL (text only; nothing is executed) -------------------------------

Invoke-TestCase 'the database SQL creates a limited role and closes the database' {
    $sql = Get-PortfolioDatabaseSql -Password "long-enough-'password"
    foreach ($fragment in @('scram-sha-256', 'CONNECTION LIMIT 25', 'NOSUPERUSER', 'REVOKE CONNECT, TEMPORARY', "long-enough-''password")) {
        Assert-True ($sql -match [regex]::Escape($fragment)) "missing '$fragment'"
    }
}

Invoke-TestCase 'the database SQL refuses a weak or unsafe password' {
    Assert-Throws { Get-PortfolioDatabaseSql -Password 'short' } '12'
    Assert-Throws { Get-PortfolioDatabaseSql -Password 'back\slash-password' } '.'
    Assert-Throws { Get-PortfolioDatabaseSql -Password "line`nbreak-password" } '.'
}

# --- Files -----------------------------------------------------------------------------------

Invoke-TestCase 'shell scripts and Dockerfiles use LF' {
    $files = @(Get-ChildItem -LiteralPath $deploy -Recurse -File | Where-Object { $_.Name -match '\.sh$|Dockerfile$' })
    Assert-True ($files.Count -ge 5) 'expected the Dockerfiles and the admin entry script'
    $withCr = @($files | Where-Object { [System.IO.File]::ReadAllText($_.FullName).Contains("`r") })
    Assert-Equal -Expected '' -Actual ($withCr.Name -join ',')
}

Invoke-TestCase 'every image is labelled and every base image is pinned by digest' {
    foreach ($file in Get-ChildItem -LiteralPath $deploy -Filter '*.Dockerfile') {
        $text = Get-Content -LiteralPath $file.FullName -Raw
        Assert-True ($text -match 'io\.portfolio\.project="portfolio"') "$($file.Name) has no project label"
        $stages = @([regex]::Matches($text, '(?m)^FROM\s+\S+\s+AS\s+(\S+)') | ForEach-Object { $_.Groups[1].Value })
        foreach ($from in [regex]::Matches($text, '(?m)^FROM\s+(?:--platform=\S+\s+)?(\S+)')) {
            $image = $from.Groups[1].Value
            Assert-True ($image -in $stages -or $image -match '@sha256:[0-9a-f]{64}$') "$($file.Name): $image is not pinned"
        }
    }
}

Invoke-TestCase 'the application images do not run as root' {
    foreach ($name in @('api', 'migrator', 'web', 'admin', 'tools', 'lighthouse', 'backup')) {
        $users = @([regex]::Matches((Get-Content -LiteralPath (Join-Path $deploy "$name.Dockerfile") -Raw), '(?m)^USER\s+(\S+)'))
        Assert-True ($users.Count -gt 0) "$name.Dockerfile sets no user"
        Assert-True ($users[-1].Groups[1].Value -notin @('root', '0')) "$name.Dockerfile ends as root"
    }
}

Invoke-TestCase 'the .NET service images run on the ASP.NET Core runtime' {
    # DbTools inherits the ASP.NET Core framework reference through Portfolio.Infrastructure, so
    # the migrator cannot start on the plain .NET runtime image.
    foreach ($name in @('api', 'migrator')) {
        $stages = @([regex]::Matches((Get-Content -LiteralPath (Join-Path $deploy "$name.Dockerfile") -Raw), '(?m)^FROM\s+(\S+)'))
        Assert-True ($stages[-1].Groups[1].Value -match '/dotnet/aspnet:') "$name.Dockerfile must end on the dotnet/aspnet image"
    }
}

Invoke-TestCase 'the example env files hold placeholders only' {
    $assignments = Get-Content -LiteralPath (Join-Path $deploy '.env.example'), (Join-Path $deploy '.env.cloudflared.example') |
        Where-Object { $_ -match '^(\w*(PASSWORD|TOKEN|KEY)\w*)=(.*)$' }
    foreach ($line in $assignments) {
        $value = ($line -split '=', 2)[1]
        Assert-True ($value -in @('', 'replace-me')) "unexpected value in: $($line -split '=', 2 | Select-Object -First 1)"
    }
    $connection = Get-Content -LiteralPath (Join-Path $deploy '.env.example') | Where-Object { $_ -match '^PORTFOLIO_CONNECTION_STRING=' }
    Assert-True ($connection -match 'Password=replace-me$') 'the connection string must carry the placeholder password'
}

# --- Quality gate -----------------------------------------------------------------------------

Invoke-TestCase 'verify.ps1 runs every gate' {
    $verify = Get-Content -LiteralPath (Join-Path $root 'scripts' 'verify.ps1') -Raw
    foreach ($step in @('compose rules', 'secret scan', 'build', 'api contract', 'backend tests', 'script tests',
            'lint', 'format', 'typecheck', 'ui tests', 'coverage floor')) {
        Assert-True ($verify -match "(?m)^\s+'$step'\s+=") "verify.ps1 has no step '$step'"
    }
}

# --- CI definition ----------------------------------------------------------------------------

$ci = Get-Content -LiteralPath (Join-Path $root '.github' 'workflows' 'ci.yml') -Raw

Invoke-TestCase 'ci.yml has the agreed jobs behind one gate' {
    foreach ($job in @('changes', 'guard', 'backend', 'web', 'admin', 'contract', 'ci-gate')) {
        Assert-True ($ci -match "(?m)^  $($job):\s*$") "missing job $job"
    }
    Assert-True ($ci -match 'needs: \[changes, guard, backend, web, admin, contract\]') 'ci-gate must wait for every job'
}

# Rebuilds the regular expression the 'changes' job uses for one output, from ci.yml itself.
function Get-CiFilterPattern {
    param([Parameter(Mandatory)][string]$Output)

    $line = [regex]::Match($ci, "(?m)^\s*echo `"$Output=\`$\(matches `"(.+)`"\)`"\r?$")
    if (-not $line.Success) { throw "ci.yml has no filter for '$Output'" }
    $pattern = $line.Groups[1].Value
    foreach ($name in @('shared', 'backend')) {
        $value = [regex]::Match($ci, "(?m)^\s*$name='([^']+)'\r?$")
        if (-not $value.Success) { throw "ci.yml does not define `$$name" }
        $pattern = $pattern.Replace("`$$name", $value.Groups[1].Value)
    }
    $pattern
}

Invoke-TestCase 'the contract job runs when a shared dependency file changes' {
    $pattern = Get-CiFilterPattern -Output 'contract'
    foreach ($file in @('pnpm-lock.yaml', 'package.json', 'pnpm-workspace.yaml', 'tsconfig.base.json', '.nvmrc')) {
        Assert-True ($file -cmatch $pattern) "a change to $file skips the contract job"
    }
}

Invoke-TestCase 'the contract job follows the contract sources and skips unrelated changes' {
    $pattern = Get-CiFilterPattern -Output 'contract'
    foreach ($file in @('src/Portfolio.Api/Program.cs', 'packages/api-client/src/index.ts', 'scripts/checks/contract.ps1')) {
        Assert-True ($file -cmatch $pattern) "a change to $file skips the contract job"
    }
    foreach ($file in @('README.md', 'docs/README.md', 'apps/web/src/app/page.tsx', 'apps/admin/package.json', 'deploy/README.md')) {
        Assert-True ($file -cnotmatch $pattern) "a change to $file should not start the contract job"
    }
}

Invoke-TestCase 'ci.yml is read only, uses no secrets and no privileged trigger' {
    Assert-True ($ci -match '(?m)^permissions:\r?\n  contents: read\r?$') 'permissions must be contents: read'
    Assert-True ($ci -notmatch 'pull_request_target') 'pull_request_target is not allowed'
    Assert-True ($ci -notmatch 'secrets\.|: write') 'no secrets and no write permission'
}

# Actions of other repositories are pinned to a commit; a workflow or action of this repository
# ("./...") is already part of the commit that runs.
Invoke-TestCase 'every action is pinned to a commit' {
    foreach ($workflow in @(Get-ChildItem -LiteralPath (Join-Path $root '.github' 'workflows') -Filter '*.yml') + @(Get-ChildItem -LiteralPath (Join-Path $root '.github' 'actions') -Filter 'action.yml' -Recurse)) {
        foreach ($use in [regex]::Matches((Get-Content -LiteralPath $workflow.FullName -Raw), '(?m)^\s*(?:-\s+)?uses:\s*(\S+)')) {
            Assert-True ($use.Groups[1].Value -match '^\./|@[0-9a-f]{40}$') "$($workflow.Name): $($use.Groups[1].Value) is not pinned"
        }
    }
}

Invoke-TestCase 'Dependabot covers the four ecosystems' {
    $dependabot = Get-Content -LiteralPath (Join-Path $root '.github' 'dependabot.yml') -Raw
    foreach ($ecosystem in @('nuget', 'npm', 'docker', 'github-actions')) {
        Assert-True ($dependabot -match "package-ecosystem: $ecosystem\s") "missing $ecosystem"
    }
}

Invoke-TestCase 'the lockout and rate limit test values live only in the E2E overlay (u3-lockout-limits)' {
    # docker compose writes the environment as a map or as a list of KEY=VALUE, depending on the files.
    $asMap = {
        param($environment)
        if ($environment -is [System.Collections.IDictionary]) { return $environment }
        $map = @{}
        foreach ($item in $environment) { $key, $value = "$item" -split '=', 2; $map[$key] = $value }
        $map
    }
    $production = & $asMap (Get-ComposeModel -Files (Join-Path $deploy 'docker-compose.yml'))['services']['api']['environment']
    foreach ($name in 'RateLimiting__Policies__admin-login__PermitLimit', 'AdminAuth__LockDuration', 'AdminAuth__MaxFailedAttempts') {
        Assert-True (-not $production.ContainsKey($name)) "$name must not be set in the production Compose file (the defaults of appsettings.json apply)"
    }
    $e2e = & $asMap (Get-ComposeModel -Files (Join-Path $deploy 'docker-compose.yml'), (Join-Path $deploy 'docker-compose.e2e.yml'))['services']['api']['environment']
    Assert-Equal -Expected '1000' -Actual ([string]$e2e['RateLimiting__Policies__admin-login__PermitLimit']) -Because 'the E2E overlay raises the admin-login limit so the specs never answer 429'
    Assert-Equal -Expected '00:01:00' -Actual ([string]$e2e['AdminAuth__LockDuration']) -Because 'the E2E overlay shortens the lockout so a spec can wait for it'
    Assert-True (-not $e2e.ContainsKey('AdminAuth__MaxFailedAttempts')) 'the E2E overlay keeps the default of 5 wrong answers'
}

# --- Node tests of the smoke test, Seq retention and Lighthouse gate (fake servers) ----------

Invoke-TestCase 'node tests of the deployment scripts pass' {
    $tests = @(Get-ChildItem -LiteralPath (Join-Path $PSScriptRoot 'u1') -Filter '*.test.mjs')
    Assert-True ($tests.Count -ge 3) 'expected the Node test files'
    & node --test --test-reporter=spec @($tests.FullName) | Out-Host
    Assert-Equal -Expected 0 -Actual $LASTEXITCODE
}

# --- u5-media: the image store ------------------------------------------------------------------------

Invoke-TestCase 'the image store keys are secrets that reach only rustfs and the api, and rustfs is pinned, closed and bounded (u5-media)' {
    foreach ($name in 'RUSTFS_ACCESS_KEY', 'RUSTFS_SECRET_KEY') {
        Assert-Equal -Expected 'api,rustfs' -Actual (($script:SecretVariables[$name] | Sort-Object) -join ',') -Because "$name must reach only rustfs and the api"
    }
    foreach ($name in 'MEDIA_BUCKET', 'MEDIA_MAX_CONCURRENT_PROCESSING') {
        Assert-True ($name -in $script:PlainVariables) "$name is not classified as a plain variable"
    }
    $services = (Get-ComposeModel -Files (Join-Path $deploy 'docker-compose.yml'))['services']
    $rustfs = $services['rustfs']
    Assert-Equal -Expected 'rustfs/rustfs:1.1.0@sha256:2b7ab5b97481d4670de29826b09999ec809ad94e1825cec39642023477742620' -Actual $rustfs['image'] -Because 'the image is pinned by tag and digest, never latest'
    Assert-True (-not $rustfs.Contains('ports')) 'rustfs must not publish a port'
    Assert-Equal -Expected '192m' -Actual $rustfs['mem_limit']
    Assert-Equal -Expected 'false' -Actual "$($rustfs['environment']['RUSTFS_CONSOLE_ENABLE'])" -Because 'the web console stays off'
    Assert-True ($rustfs['read_only']) 'rustfs runs with a read only file system'
    Assert-True ('rustfs' -in $script:LongRunningWithHealthCheck) 'rustfs needs a health check'
    Assert-True (-not $services['api'].Contains('depends_on') -or -not $services['api']['depends_on'].Contains('rustfs')) 'the api must not wait for rustfs'
    foreach ($name in 'web', 'admin', 'migrator', 'seq') {
        $variables = @(Get-ReferencedVariables -Node $services[$name])
        Assert-True ('RUSTFS_SECRET_KEY' -notin $variables -and 'RUSTFS_ACCESS_KEY' -notin $variables) "$name must not receive the image store keys"
    }
    $leaky = @{ web = @{ environment = @{ Media__SecretKey = '${RUSTFS_SECRET_KEY:-}' } } }
    Assert-Contains -Items @(Test-ServiceVariables -Name 'web' -Service $leaky['web']) -Pattern 'must not receive the secret RUSTFS_SECRET_KEY'
    Assert-Equal -Expected 128 -Actual $script:ReservedMemoryMb -Because 'the reserve shrinks to 128 MB once the api has 640m (u6-admin-content)'
    Assert-Equal -Expected '640m' -Actual $services['api']['mem_limit'] -Because 'u6-admin-content raised the api limit (Markdown rendering and previews)'
    Assert-Equal -Expected 2816 -Actual ($script:StackMemoryLimitMb) -Because 'the ceiling of the stack is not lowered or raised to let a step pass'
    Assert-Equal -Expected @() -Actual @(Test-ComposeModel -Model (Get-ComposeModel -Files (Join-Path $deploy 'docker-compose.yml'))) -Because 'the real stack satisfies every rule'
}

exit (Complete-TestRun)
