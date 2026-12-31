#Requires -Version 7
# Script tests of Unit u3-public-site. No docker CLI: the Compose files are read as text, and the
# budget and secret helpers are called directly.
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'assert.ps1')
. (Join-Path $PSScriptRoot '..' 'lib' 'common.ps1')
. (Join-Path $PSScriptRoot '..' 'lib' 'web-budget.ps1')
. (Join-Path $PSScriptRoot '..' 'lib' 'test-secret.ps1')
. (Join-Path $PSScriptRoot '..' 'lib' 'compose-rules.ps1')

$root = Get-RepoRoot
$compose = Get-Content -LiteralPath (Join-Path $root 'deploy' 'docker-compose.yml') -Raw
$e2e = Get-Content -LiteralPath (Join-Path $root 'deploy' 'docker-compose.e2e.yml') -Raw

function Get-ServiceBlock {
    param([string]$Text, [string]$Name)

    $match = [regex]::Match($Text, "(?ms)^  ${Name}:\r?\n(.*?)(?=^  [a-z][a-z0-9-]*:\r?\n|^networks:|\z)")
    if (-not $match.Success) { throw "service $Name not found" }
    $match.Groups[1].Value
}

Invoke-TestCase 'verify.ps1 runs the U3 script tests and the bundle check' {
    $verify = Get-Content -LiteralPath (Join-Path $root 'scripts' 'verify.ps1') -Raw
    Assert-True ($verify -match "Invoke-Check 'tests/u3-public-site\.tests\.ps1'") 'verify.ps1 does not run this file'
    Assert-True ($verify -match "check-bundle-size\.ps1") 'verify.ps1 does not check the bundle size'
}

# ---- Compose -----------------------------------------------------------------------------------

Invoke-TestCase 'web and api share a required secret and the api knows where to send the message' {
    $web = Get-ServiceBlock $compose 'web'
    $api = Get-ServiceBlock $compose 'api'
    Assert-True ($web -match 'REVALIDATE_SECRET: \$\{REVALIDATE_SECRET:\?') 'web must require REVALIDATE_SECRET'
    Assert-True ($api -match 'REVALIDATE_SECRET: \$\{REVALIDATE_SECRET:\?') 'api must require REVALIDATE_SECRET'
    Assert-True ($api -match 'WEB_REVALIDATE_URL: http://web:3000/internal/revalidate') 'api must target the internal route'
}

Invoke-TestCase 'web asks for the memory, tmpfs and variables of the design, and no new address or published port' {
    $web = Get-ServiceBlock $compose 'web'
    Assert-True ($web -match 'NODE_OPTIONS: --max-old-space-size=224') 'old space limit'
    Assert-True ($web -match '\.next/cache:mode=1777,size=64m') 'cache tmpfs of 64 MB'
    Assert-True ($web -match '/tmp:size=16m') 'tmp tmpfs of 16 MB'
    Assert-True ($web -match 'INTERNAL_HOSTS: web,localhost,127\.0\.0\.1') 'internal hosts'
    Assert-True ($web -notmatch 'ipv4_address') 'web must keep a dynamic address'
    Assert-True ($web -notmatch '(?m)^\s+ports:') 'web must not publish a port'
    Assert-True ($compose -notmatch 'InternalClients') 'the api client address settings are not changed by U3'
}

Invoke-TestCase 'the e2e stack has no tunnel, so the web hands the public api on' {
    Assert-True ((Get-ServiceBlock $e2e 'web') -match "PROXY_PUBLIC_API: '1'") 'PROXY_PUBLIC_API'
    Assert-True ($compose -notmatch 'PROXY_PUBLIC_API') 'the production stack must never proxy the public api'
}

Invoke-TestCase 'the browser of the e2e stack reaches the web by a name Chromium does not force to https' {
    $web = Get-ServiceBlock $e2e 'web'
    $url = [regex]::Match((Get-ServiceBlock $e2e 'e2e'), 'WEB_URL: http://([^:\s]+):3000').Groups[1].Value
    Assert-True ($url -match '-') "a name with a hyphen is never a top level domain, got '$url'"
    Assert-True ($web -match "aliases: \[$url\]") 'web must answer to that name'
    Assert-True ($web -match "INTERNAL_HOSTS: [^\r\n]*\b$url\b") 'the specs call /internal/* by that name'
}

Invoke-TestCase 'Lighthouse measures seven pages of the public site' {
    $block = Get-ServiceBlock $compose 'lighthouse'
    $urls = [regex]::Matches($block, 'http://localhost:3000/[a-z/-]*')
    Assert-Equal 7 $urls.Count
    Assert-True ($block -match 'localhost:3000/vi/contact') 'the contact page is measured'
    Assert-True ($block -match 'projects/sample-full') 'a case study is measured'
    Assert-True ($block -notmatch 'LIGHTHOUSE_(THEMES|MODES|RUNS)') 'one look, five runs: nothing narrows or multiplies the full run'
    Assert-True ($block -notmatch '(?m)^\s+cpus:') 'the browser takes every CPU of its machine (ADR-0047)'
}

Invoke-TestCase 'the quick Lighthouse run is three pages and three runs, asked for by hand' {
    $script = Get-Content -LiteralPath (Join-Path $root 'scripts' 'lighthouse.ps1') -Raw
    Assert-True ($script -match '\[switch\]\$Quick') '-Quick is a switch'
    $quick = [regex]::Match($script, "'LIGHTHOUSE_URLS=([^']+)'").Groups[1].Value -split ','
    Assert-Equal 3 $quick.Count
    Assert-True ($script -match 'LIGHTHOUSE_RUNS=3') 'three runs'
    Assert-True ((Get-Content -LiteralPath (Join-Path $root '.github' 'workflows' 'test.yml') -Raw) -notmatch 'lighthouse\.ps1[^\r\n]*-Quick') 'CI always measures in full'
}

Invoke-TestCase 'Lighthouse starts the image store with the api, so both have the keys of the run' {
    $script = Get-Content -LiteralPath (Join-Path $root 'scripts' 'lighthouse.ps1') -Raw
    Assert-True ($script -match "'up',[^\r\n]*'rustfs', 'api'") 'rustfs must start with the api'
}

Invoke-TestCase 'Lighthouse leaves a summary, and removes the one of the run before first' {
    $script = Get-Content -LiteralPath (Join-Path $root 'scripts' 'lighthouse.ps1') -Raw
    Assert-True ($script -match 'LIGHTHOUSE_SUMMARY_DIR=/reports') 'the container is told where to write'
    $removed = $script.IndexOf('Remove-Item -LiteralPath $summary')
    Assert-True ($removed -gt 0 -and $removed -lt $script.IndexOf("'up', '--detach'")) 'an old summary must go before the run'
}

Invoke-TestCase 'the new variables are classified for the Compose rules' {
    Assert-Equal 'api web' (($script:SecretVariables['REVALIDATE_SECRET'] | Sort-Object) -join ' ')
    foreach ($name in 'SITE_URL', 'UMAMI_WEBSITE_ID', 'FEATURE_BLOG') {
        Assert-True ($name -in $script:PlainVariables) "$name is not classified"
    }
}

Invoke-TestCase 'the example env names the secret with a placeholder only' {
    $example = Get-Content -LiteralPath (Join-Path $root 'deploy' '.env.example') -Raw
    Assert-True ($example -match '(?m)^REVALIDATE_SECRET=replace-with') 'placeholder expected'
}

# ---- Web budget --------------------------------------------------------------------------------

function New-Report {
    param([int]$P95 = 120, [int]$Ok = 3000, $Other = $null)
    $statuses = [ordered]@{ '200' = $Ok }
    if ($Other) { $statuses[$Other.Status] = $Other.Count }
    [pscustomobject]@{ requests = $Ok; statuses = [pscustomobject]$statuses; p95Ms = $P95 }
}

Invoke-TestCase 'a run inside the budget has no failure' {
    $failures = @(Get-WebBudgetFailures -Report (New-Report) -PeakMemoryMiB 200 -MemoryLimitMiB 448 -RestartCount 0)
    Assert-Equal 0 $failures.Count
}

Invoke-TestCase 'the budget names a slow p95, a non 200, high memory and a restart' {
    $report = New-Report -P95 250 -Other @{ Status = '500'; Count = 4 }
    $failures = @(Get-WebBudgetFailures -Report $report -PeakMemoryMiB 400 -MemoryLimitMiB 448 -RestartCount 2)
    Assert-Contains $failures 'p95 250 ms is over 200 ms'
    Assert-Contains $failures '4 requests answered 500'
    Assert-Contains $failures 'peak memory'
    Assert-Contains $failures 'restarted 2 times'
}

Invoke-TestCase 'a run without any request fails' {
    $failures = @(Get-WebBudgetFailures -Report ([pscustomobject]@{ requests = 0; statuses = [pscustomobject]@{}; p95Ms = 0 }) -PeakMemoryMiB 1 -MemoryLimitMiB 448 -RestartCount 0)
    Assert-Contains $failures 'measured no request'
}

# ---- Test secret -------------------------------------------------------------------------------

Invoke-TestCase 'the test secret is set only when the caller has none, and removed again' {
    $previous = $env:REVALIDATE_SECRET
    try {
        Remove-Item Env:REVALIDATE_SECRET -ErrorAction SilentlyContinue
        $set = Use-TestRevalidateSecret
        Assert-True $set 'it must report that it set the value'
        Assert-True ($env:REVALIDATE_SECRET.Length -ge 32) 'at least 32 characters'
        Clear-TestRevalidateSecret -Set $set
        Assert-True (-not $env:REVALIDATE_SECRET) 'it must remove what it set'

        $env:REVALIDATE_SECRET = 'caller-owned-value-caller-owned-value'
        $set = Use-TestRevalidateSecret
        Assert-True (-not $set) 'a value of the caller is kept'
        Clear-TestRevalidateSecret -Set $set
        Assert-Equal 'caller-owned-value-caller-owned-value' $env:REVALIDATE_SECRET
    }
    finally {
        if ($null -eq $previous) { Remove-Item Env:REVALIDATE_SECRET -ErrorAction SilentlyContinue } else { $env:REVALIDATE_SECRET = $previous }
    }
}

# ---- Node tests --------------------------------------------------------------------------------

Invoke-TestCase 'node tests of the load generator and the bundle check pass' {
    $tests = @(Get-ChildItem -LiteralPath (Join-Path $PSScriptRoot 'u3') -Filter '*.test.mjs')
    Assert-True ($tests.Count -gt 0) 'no node test found'
    & node --test --test-reporter=spec @($tests.FullName) | Out-Host
    Assert-Equal 0 $LASTEXITCODE
}

exit (Complete-TestRun)
