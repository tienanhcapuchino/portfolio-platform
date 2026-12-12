#Requires -Version 7
<#
.SYNOPSIS
  Playwright and axe against the images that get deployed, with the browser inside the Compose
  network. Needs deploy/.env (PostgreSQL of this machine or of the runner) and built images.
  Report and traces land in test-results/e2e.
.DESCRIPTION
  The safety guard runs first. When the stack is healthy the small sample data set is loaded into
  the database of the stack, through the seed command of the api image (it only runs in the
  Development, Testing and E2E environments). The stack has no tunnel, so the web hands the public
  API (the CV download) on to the api, and the shared refresh secret is a test constant.
  -UpdateSnapshots: writes the reference screenshots (tests/e2e/specs/*-snapshots) instead of
  comparing with them; run it on the CI runner (tests workflow, update_snapshots) so they match the
  browser image and fonts of every later run, then commit them.
  -NoBuild (the tests workflow): the images of the stack were loaded from the build of the run and
  are used as they are; only the browser image of this test is built.
#>
param([string]$EnvFile, [switch]$NoBuild, [switch]$UpdateSnapshots)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib' 'compose.ps1')
. (Join-Path $PSScriptRoot 'lib' 'stack-guard.ps1')
. (Join-Path $PSScriptRoot 'lib' 'test-secret.ps1')
if (-not $EnvFile) { $EnvFile = Join-Path (Get-RepoRoot) 'deploy' '.env' }

# Before anything that changes a container. A refusal stops the script here.
Assert-PortfolioStackGuard -EnvFile $EnvFile | Out-Null

# u4-admin-shell: the sign in page loads the Cloudflare Turnstile widget (test site key), so every login spec needs
# the network to challenges.cloudflare.com. Stop early with a clear message instead of a wall of timeouts.
try {
    Invoke-WebRequest -Uri 'https://challenges.cloudflare.com/turnstile/v0/api.js' -Method Head -TimeoutSec 15 -UseBasicParsing | Out-Null
}
catch {
    throw "The E2E tests need to reach https://challenges.cloudflare.com (the Turnstile widget on the admin sign in page). Check the network or proxy and run again. ($($_.Exception.Message))"
}

$files = @('--file', (Join-Path (Get-RepoRoot) 'deploy' 'docker-compose.e2e.yml'))
# -UpdateSnapshots: write the reference screenshots into tests/e2e/specs instead of comparing.
if ($UpdateSnapshots) { $files += @('--file', (Join-Path (Get-RepoRoot) 'deploy' 'docker-compose.e2e-baselines.yml')) }
$stackBuild = if ($NoBuild) { @() } else { @('--build') }
New-Item -ItemType Directory -Force -Path (Join-Path (Get-RepoRoot) 'test-results' 'e2e') | Out-Null

$setSecret = Use-TestRevalidateSecret
$setKey = Use-TestAdminEncryptionKey
$setRustFs = Use-TestRustFsKeys
try {
    Invoke-PortfolioCompose -EnvFile $EnvFile -Arguments ($files + @('up', '--detach') + $stackBuild + @('--wait', '--wait-timeout', '180', 'migrator', 'seq', 'rustfs', 'api', 'web', 'admin'))
    Invoke-PortfolioCompose -EnvFile $EnvFile -Arguments ($files + @('exec', '-T', 'api', 'dotnet', 'Portfolio.Api.dll', 'seed-sample'))
    # Fixed, made up account of the test stack (no real secret; the stack has no Cloudflare Access).
    # Same values as tests/e2e/support/admin-account.ts. The command reads them from variables.
    Invoke-PortfolioCompose -EnvFile $EnvFile -Arguments ($files + @('exec', '-T', '-e', 'ADMIN_SEED_EMAIL=owner@example.test', '-e', 'ADMIN_SEED_PASSWORD=e2e-only-Password-4417', 'api', 'dotnet', 'Portfolio.Api.dll', 'seed-admin'))
    # A database left by an earlier run may hold a second factor sealed with a key that no longer exists:
    # start from an account without one, so the first spec sets it up through the page (also runs the command).
    Invoke-PortfolioCompose -EnvFile $EnvFile -Arguments ($files + @('exec', '-T', 'api', 'dotnet', 'Portfolio.Api.dll', 'reset-admin-2fa'))
    Invoke-PortfolioCompose -EnvFile $EnvFile -Arguments ($files + @('--profile', 'e2e', 'run', '--rm', '--no-deps', '--build', 'e2e'))
}
finally {
    Clear-TestRevalidateSecret -Set $setSecret
    Clear-TestAdminEncryptionKey -Set $setKey
    Clear-TestRustFsKeys -Set $setRustFs
}
