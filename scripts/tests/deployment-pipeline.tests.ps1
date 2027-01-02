#Requires -Version 7
# Tests of the deployment pipeline: the workflows (deploy, rollback, test), the runner side helpers
# and deploy/remote/release.sh, which runs on the VPS. The shell script runs here against a
# throw-away folder and a fake "docker" that records every call. Needs bash (Git Bash on Windows),
# git and tar. No network, no real container.
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'assert.ps1')
. (Join-Path $PSScriptRoot '..' 'lib' 'common.ps1')
. (Join-Path $PSScriptRoot '..' 'deploy' 'lib' 'release.ps1')

$root = Get-RepoRoot
$workflows = Join-Path $root '.github' 'workflows'
$releaseScript = Join-Path $root 'deploy' 'remote' 'release.sh'
$bash = (Get-Command bash -ErrorAction Stop).Source

function Assert-Throws {
    param([Parameter(Mandatory)][scriptblock]$Body, [Parameter(Mandatory)][string]$Pattern)
    try { & $Body | Out-Null }
    catch {
        if ("$_" -notmatch $Pattern) { throw "expected an error matching '$Pattern' but got '$_'" }
        return
    }
    throw "expected an error matching '$Pattern' but nothing was thrown"
}

function Read-Workflow { param([string]$Name) Get-Content -LiteralPath (Join-Path $workflows $Name) -Raw }

# --- Workflows ----------------------------------------------------------------------------------

$deploy = Read-Workflow 'deploy.yml'
$rollback = Read-Workflow 'rollback.yml'
$test = Read-Workflow 'test.yml'

Invoke-TestCase 'deploy.yml and rollback.yml start by hand only' {
    foreach ($workflow in @($deploy, $rollback)) {
        Assert-True ($workflow -match '(?m)^on:\r?\n  workflow_dispatch:') 'the only trigger must be workflow_dispatch'
        Assert-True ($workflow -notmatch '(?m)^\s+(push|pull_request|pull_request_target|schedule|workflow_run):') 'no automatic trigger is allowed'
    }
}

Invoke-TestCase 'deploy.yml takes ref, mode and skip_tests' {
    foreach ($input in @('ref', 'mode', 'skip_tests')) {
        Assert-True ($deploy -match "(?m)^      $($input):\s*\r?$") "deploy.yml has no input $input"
    }
    Assert-True ($deploy -match '(?s)options:\s*\r?\n\s+- deploy\s*\r?\n\s+- prepare') 'mode must offer deploy and prepare'
}

Invoke-TestCase 'both workflows run only from main and use the production environment' {
    foreach ($workflow in @($deploy, $rollback)) {
        Assert-True ($workflow -match "if: \$\{\{ github\.ref == 'refs/heads/main' \}\}") 'the resolve job must require main'
        Assert-True ($workflow -match '(?m)^    environment: production\s*$') 'the job with the secrets must use the Environment production'
        Assert-True ($workflow -match '(?s)concurrency:\s*\r?\n\s+group: production\s*\r?\n\s+cancel-in-progress: false') 'deploy and rollback share the group production and never cancel'
    }
}

Invoke-TestCase 'only the resolved SHA is deployed, never github.sha' {
    foreach ($workflow in @($deploy, $rollback)) {
        Assert-True ($workflow -notmatch 'github\.sha') 'github.sha must not be used'
    }
    Assert-True ($deploy -match 'ref: \$\{\{ needs\.resolve\.outputs\.sha \}\}') 'the tests must get the resolved SHA'
}

Invoke-TestCase 'deploy.yml publishes through test.yml and passes skip_tests as run_tests' {
    Assert-True ($deploy -match 'uses: \./\.github/workflows/test\.yml') 'deploy.yml must call test.yml'
    Assert-True ($deploy -match 'publish: true') 'the images must be published'
    Assert-True ($deploy -match 'run_tests: \$\{\{ !inputs\.skip_tests \}\}') 'skip_tests must switch the tests off'
}

Invoke-TestCase 'packages: write is granted only where images are pushed' {
    Assert-True ([regex]::Matches($test, 'packages: write').Count -eq 1) 'test.yml may write packages in the publish job only'
    Assert-True ($test -match '(?s)  publish:.*?permissions:\s*\r?\n\s+contents: read\s*\r?\n\s+packages: write') 'the publish job holds the packages permission'
    Assert-True ([regex]::Matches($deploy, 'packages: write').Count -eq 1) 'deploy.yml grants it to the tests job only'
    Assert-True ($rollback -notmatch 'packages: write') 'rollback.yml needs no package permission'
    Assert-True ($test -match '(?m)^permissions:\r?\n  contents: read\r?$') 'test.yml is read only by default'
}

Invoke-TestCase 'the workflows follow the safety rules of the project' {
    foreach ($workflow in @($deploy, $rollback, $test)) {
        Assert-True ($workflow -notmatch 'ssh-keyscan') 'no ssh-keyscan: the host key comes from SSH_KNOWN_HOSTS'
        Assert-True ($workflow -notmatch 'pull_request_target') 'no pull_request_target'
        Assert-True ($workflow -notmatch 'system prune|volume prune|network prune|docker image prune') 'no prune in a workflow'
        Assert-True ($workflow -notmatch 'down\s+-v|--volumes') 'no volume is ever removed'
    }
}

Invoke-TestCase 'only the throw-away database of the tests publishes a port' {
    foreach ($workflow in @($deploy, $rollback, $test)) {
        Assert-True ($workflow -notmatch '(?m)^\s*ports:') 'no workflow declares a ports section'
    }
    Assert-True ($deploy -notmatch '--publish' -and $rollback -notmatch '--publish') 'deploy.yml and rollback.yml publish nothing'
    Assert-True ([regex]::Matches($test, '--publish\s+\S+').Count -eq 1 -and $test -match '--publish 5432:5432') 'test.yml publishes the port of its PostgreSQL and nothing else'
    Assert-True ($test -notmatch '(?i)(postgres_password|[;\s]password)[:=]\s*[^$"\s{]') 'the database password is generated, never written down'
}

Invoke-TestCase 'no workflow puts an expression of the caller into a shell command' {
    foreach ($name in @('deploy.yml', 'rollback.yml', 'test.yml')) {
        $insideRun = $false
        $runIndent = 0
        foreach ($line in (Read-Workflow $name) -split "`n") {
            $line = $line.TrimEnd("`r")
            if ($line -match '^(\s*)(?:-\s+)?run:\s*(.*)$') {
                $runIndent = $Matches[1].Length
                $rest = $Matches[2]
                if ($rest -match '^[|>][-+]?$') { $insideRun = $true; continue }
                Assert-True ($rest -notmatch '\$\{\{') "$name has an expression in a one line run: $rest"
                $insideRun = $false
                continue
            }
            if ($insideRun) {
                $indent = ($line.Length - $line.TrimStart().Length)
                if ($line.Trim() -and $indent -le $runIndent) { $insideRun = $false; continue }
                Assert-True ($line -notmatch '\$\{\{') "$name puts an expression into a run block: $($line.Trim())"
            }
        }
    }
}

Invoke-TestCase 'the secrets of the deployment are read from the Environment and nowhere else' {
    foreach ($secret in @('SSH_PRIVATE_KEY', 'SSH_KNOWN_HOSTS', 'DEPLOY_HOST', 'CF_ACCESS_CLIENT_ID', 'CF_ACCESS_CLIENT_SECRET')) {
        Assert-True ($deploy -match "secrets\.$secret") "deploy.yml does not use $secret"
        Assert-True ($rollback -match "secrets\.$secret") "rollback.yml does not use $secret"
    }
    Assert-True ($test -notmatch 'secrets\.(?!GITHUB_TOKEN)') 'test.yml may only use GITHUB_TOKEN'
}

Invoke-TestCase 'test.yml builds once and tests and publishes what it built' {
    foreach ($job in @('prepare', 'verify', 'images', 'scan', 'stack', 'lighthouse', 'publish')) {
        Assert-True ($test -match "(?m)^  $($job):\s*$") "missing job $job"
    }
    Assert-True ($test -match 'actions/upload-artifact' -and $test -match 'actions/download-artifact') 'images travel as artifacts'
    Assert-True ($test -match 'docker load') 'the tests load the built images'
    Assert-True ($test -match 'severity: CRITICAL' -and $test -match "exit-code: '1'") 'a Critical finding must fail the run'
    Assert-True ($test -match 'scripts/e2e\.ps1 -NoBuild' -and $test -match 'scripts/lighthouse\.ps1 -NoBuild') 'e2e and Lighthouse must not rebuild the images'
    Assert-True ($test -match 'cache-from: type=gha') 'Buildx uses the gha cache'
    Assert-True ($test -match 'verify\.ps1') 'the quality gate is scripts/verify.ps1'
}

Invoke-TestCase 'Lighthouse has a job of its own that does not stop the publish yet (ADR-0047)' {
    $job = [regex]::Match($test, '(?ms)^  lighthouse:\r?\n.*?(?=^  \S)').Value
    Assert-True ($job -match 'needs: \[prepare, images\]') 'it runs next to the stack job, on its own runner'
    Assert-True ($job -match 'continue-on-error: true') 'its red must not fail the run until the speed is fixed'
    Assert-True ($job -match 'scripts/lighthouse\.ps1 -NoBuild') 'it measures the images of the run'
    Assert-True ($job -match '- \*stack-env' -and $test -match '- &stack-env') 'it makes the database and deploy/.env exactly as the stack job does'
    Assert-True ($test -notmatch 'actions/stack-env') 'a local action would be missing in the checkout of an older commit'
    Assert-True ($job -match '(?s)name: lighthouse-summary.*include-hidden-files: true') 'the summary lives in a hidden folder'
    $stack = [regex]::Match($test, '(?ms)^  stack:\r?\n.*?(?=^  \S)').Value
    Assert-True ($stack -notmatch '(?m)^\s*run: .*lighthouse\.ps1' -and $stack -match 'timeout-minutes: 45') 'the stack job no longer measures'
    Assert-True ($test -notmatch '(?m)^    needs: \[[^\]]*\blighthouse\b') 'publish does not wait for it yet'
}

Invoke-TestCase 'the cloudflared installer checks a pinned checksum' {
    $action = Get-Content -LiteralPath (Join-Path $root '.github' 'actions' 'install-cloudflared' 'action.yml') -Raw
    Assert-True ($action -match "CLOUDFLARED_SHA256: '[0-9a-f]{64}'") 'the checksum must be pinned'
    Assert-True ($action -match 'sha256sum --check --strict') 'the checksum must be checked'
    # The runner only uses the client side (access ssh); it need not match the connector image.
    Assert-True ($action -match "CLOUDFLARED_VERSION: '\d{4}\.\d+\.\d+'") 'the version must be pinned'
}

# --- release.ps1 ---------------------------------------------------------------------------------

$sha = 'a' * 40
$owner = 'tienanhcapuchino'
function New-ImageMap {
    param([string]$Owner = $owner, [string]$Digest = ('b' * 64))
    $map = @{}
    foreach ($name in @('web', 'admin', 'api', 'migrator', 'tools', 'backup')) {
        $map[$name] = "ghcr.io/$Owner/portfolio-platform-$name@sha256:$Digest"
    }
    $map
}

Invoke-TestCase 'release.env carries the tag, the owner and one digest per image' {
    $text = ConvertTo-ReleaseEnv -Sha $sha -Owner $owner -Images (New-ImageMap)
    foreach ($line in @("GHCR_OWNER=$owner", "TAG=$sha", "IMAGE_WEB=ghcr.io/$owner/portfolio-platform-web@sha256:$('b' * 64)", 'IMAGE_TOOLS=')) {
        Assert-True ($text.Contains($line)) "release.env lacks '$line'"
    }
    Assert-True (-not $text.Contains("`r")) 'release.env must use Unix line endings'
    foreach ($line in ($text -split "`n" | Where-Object { $_ -and -not $_.StartsWith('#') })) {
        Assert-True ($line -cmatch '^[A-Z][A-Z0-9_]*=[A-Za-z0-9./:@_-]*$') "the remote script would refuse '$line'"
    }
}

Invoke-TestCase 'release.env refuses a missing, foreign or malformed image reference' {
    $missing = New-ImageMap; $missing.Remove('api')
    Assert-Throws { ConvertTo-ReleaseEnv -Sha $sha -Owner $owner -Images $missing } "no digest for the image 'api'"
    $foreign = New-ImageMap; $foreign['web'] = "ghcr.io/someone-else/portfolio-platform-web@sha256:$('b' * 64)"
    Assert-Throws { ConvertTo-ReleaseEnv -Sha $sha -Owner $owner -Images $foreign } 'not a digest of this owner'
    $byTag = New-ImageMap; $byTag['web'] = "ghcr.io/$owner/portfolio-platform-web:latest"
    Assert-Throws { ConvertTo-ReleaseEnv -Sha $sha -Owner $owner -Images $byTag } 'not a digest of this owner'
    Assert-Throws { ConvertTo-ReleaseEnv -Sha 'main' -Owner $owner -Images (New-ImageMap) } 'not a full commit SHA'
    Assert-Throws { ConvertTo-ReleaseEnv -Sha $sha -Owner 'Upper' -Images (New-ImageMap -Owner 'Upper') } 'lowercase package owner'
}

Invoke-TestCase 'the public address must be https without a path' {
    Assert-True (Test-PublicBaseUrl 'https://tienanh2709.id.vn')
    Assert-True (-not (Test-PublicBaseUrl 'http://tienanh2709.id.vn'))
    Assert-True (-not (Test-PublicBaseUrl 'https://tienanh2709.id.vn/path'))
    Assert-True (-not (Test-PublicBaseUrl 'https://a.example; curl x'))
    Assert-True (-not (Test-PublicBaseUrl ''))
}

# --- Resolve-DeployRef on a throw-away repository ----------------------------------------------

$work = New-VerifyTempDirectory -Name 'deployment-pipeline'
$repo = Join-Path $work 'repo'
New-Item -ItemType Directory -Path $repo | Out-Null
function Invoke-Git { param([string[]]$Arguments) & git -C $repo @Arguments | Out-Null; if ($LASTEXITCODE -ne 0) { throw "git $($Arguments -join ' ') failed" } }
Invoke-Git @('init', '--quiet', '--initial-branch=main')
Invoke-Git @('config', 'user.email', 'test@example.com')
Invoke-Git @('config', 'user.name', 'test')
Invoke-Git @('config', 'commit.gpgsign', 'false')
Invoke-Git @('commit', '--quiet', '--allow-empty', '-m', 'one')
$mainCommit = (& git -C $repo rev-parse HEAD).Trim()
Invoke-Git @('checkout', '--quiet', '-b', 'side')
Invoke-Git @('commit', '--quiet', '--allow-empty', '-m', 'side only')
$sideCommit = (& git -C $repo rev-parse HEAD).Trim()
Invoke-Git @('checkout', '--quiet', 'main')

# PowerShell names are not case sensitive: a script that says $remoteScript changes
# $script:RemoteScript of the library it loaded (the path on the server became a path on the runner).
Invoke-TestCase 'the deploy scripts never reuse a script variable name of remote.ps1' {
    $deployDir = Join-Path $PSScriptRoot '..' 'deploy'
    $names = [regex]::Matches((Get-Content -Raw (Join-Path $deployDir 'lib' 'remote.ps1')), '(?m)^\$script:(\w+)\s*=') |
        ForEach-Object { $_.Groups[1].Value }
    Assert-True ($names.Count -ge 3) 'the script variables of remote.ps1 were not found'
    foreach ($file in 'invoke-release.ps1', 'invoke-rollback.ps1', 'resolve-ref.ps1') {
        $text = Get-Content -Raw (Join-Path $deployDir $file)
        foreach ($name in $names) {
            Assert-True ($text -notmatch ('(?im)^\s*\$' + $name + '\s*=')) "$file assigns `$$name, the script variable of remote.ps1"
        }
    }
}

Invoke-TestCase 'a branch name and a SHA of main resolve to the full SHA' {
    Assert-Equal -Expected $mainCommit -Actual (Resolve-DeployRef -Ref 'main' -MainRef 'main' -Repository $repo)
    Assert-Equal -Expected $mainCommit -Actual (Resolve-DeployRef -Ref $mainCommit -MainRef 'main' -Repository $repo)
}

Invoke-TestCase 'a commit that is not in the history of main is refused' {
    Assert-Throws { Resolve-DeployRef -Ref 'side' -MainRef 'main' -Repository $repo } 'not in the history of main'
    Assert-Throws { Resolve-DeployRef -Ref $sideCommit -MainRef 'main' -Repository $repo } 'not in the history of main'
}

Invoke-TestCase 'an unknown ref and a ref with strange characters are refused' {
    Assert-Throws { Resolve-DeployRef -Ref 'no-such-branch' -MainRef 'main' -Repository $repo } 'does not name a commit'
    Assert-Throws { Resolve-DeployRef -Ref 'main; rm -rf /' -MainRef 'main' -Repository $repo } 'characters'
    Assert-Throws { Resolve-DeployRef -Ref '$(whoami)' -MainRef 'main' -Repository $repo } 'characters'
}

# --- deploy/remote/release.sh --------------------------------------------------------------------

function ConvertTo-BashPath {
    param([string]$Path)
    if ($IsWindows) { return (& $bash -c 'cygpath -u "$1"' _ $Path).Trim() }
    $Path
}

$shim = Join-Path $work 'bin'
New-Item -ItemType Directory -Path $shim | Out-Null
$shimScript = @'
#!/usr/bin/env bash
# Fake docker: records the call; answers the few questions the release script asks.
printf '%s\n' "$*" >>"$SHIM_LOG"
[[ -n "${SHIM_FAIL_MATCH:-}" && "$*" == *"$SHIM_FAIL_MATCH"* ]] && exit 1
# What a lost SSH session does to the script while this command runs.
[[ -n "${SHIM_KILL_MATCH:-}" && "$*" == *"$SHIM_KILL_MATCH"* ]] && kill -TERM "$PPID"
case "$1 $2" in
  'image ls') [[ -f "$SHIM_IMAGES" ]] && cat "$SHIM_IMAGES"; exit 0 ;;
  'image inspect')
    ref="${*: -1}"
    if [[ -f "$SHIM_MISSING" ]] && grep -qxF "$ref" "$SHIM_MISSING"; then exit 1; fi
    exit 0 ;;
esac
if [[ "$1" == exec ]]; then
  # What seed-admin hands to the container: the values arrive as environment variables.
  [[ -n "${SHIM_SEED_LOG:-}" ]] && printf 'email=%s password=%s\n' "${ADMIN_SEED_EMAIL-unset}" "${ADMIN_SEED_PASSWORD-unset}" >>"$SHIM_SEED_LOG"
  exit "${SHIM_EXEC_EXIT:-0}"
fi
[[ "$1" == info ]] && echo 29.0.0
exit 0
'@
[System.IO.File]::WriteAllText((Join-Path $shim 'docker'), ($shimScript -replace "`r", ''), [System.Text.UTF8Encoding]::new($false))
if (-not $IsWindows) { chmod +x (Join-Path $shim 'docker') }

# Git Bash has no flock; the server does.
[System.IO.File]::WriteAllText((Join-Path $shim 'flock'), "#!/usr/bin/env bash`n[[ -n `"`${SHIM_LOCKED:-}`" ]] && exit 1`nexit 0`n", [System.Text.UTF8Encoding]::new($false))
if (-not $IsWindows) { chmod +x (Join-Path $shim 'flock') }
$env:FLOCK = ConvertTo-BashPath (Join-Path $shim 'flock')

function New-Server {
    param([Parameter(Mandatory)][string]$Name)
    $dir = Join-Path $work $Name
    New-Item -ItemType Directory -Force -Path (Join-Path $dir 'releases'), (Join-Path $dir 'shared'), (Join-Path $dir 'incoming') | Out-Null
    [pscustomobject]@{
        Dir     = $dir
        Log     = Join-Path $dir 'docker.log'
        Images  = Join-Path $dir 'images.txt'
        Missing = Join-Path $dir 'missing.txt'
    }
}

function Invoke-Release {
    param($Server, [Parameter(Mandatory)][string[]]$Arguments)
    $env:PORTFOLIO_ROOT = ConvertTo-BashPath $Server.Dir
    $env:DOCKER = ConvertTo-BashPath (Join-Path $shim 'docker')
    $env:SHIM_LOG = ConvertTo-BashPath $Server.Log
    $env:SHIM_IMAGES = ConvertTo-BashPath $Server.Images
    $env:SHIM_MISSING = ConvertTo-BashPath $Server.Missing
    try {
        $output = & $bash (ConvertTo-BashPath $releaseScript) @Arguments 2>&1
        [pscustomobject]@{ Code = $LASTEXITCODE; Output = ($output -join "`n") }
    }
    finally {
        foreach ($name in @('PORTFOLIO_ROOT', 'DOCKER', 'SHIM_LOG', 'SHIM_IMAGES', 'SHIM_MISSING')) { Remove-Item "Env:$name" -ErrorAction SilentlyContinue }
    }
}

function Get-DockerCalls { param($Server) if (Test-Path $Server.Log) { @(Get-Content -LiteralPath $Server.Log) } else { @() } }

function New-FakeRelease {
    param($Server, [string]$Sha, [int]$AgeMinutes = 0, [string]$Digest = ('b' * 64))
    $dir = Join-Path $Server.Dir 'releases' $Sha
    New-Item -ItemType Directory -Force -Path $dir | Out-Null
    [System.IO.File]::WriteAllText((Join-Path $dir 'release.env'), (ConvertTo-ReleaseEnv -Sha $Sha -Owner $owner -Images (New-ImageMap -Digest $Digest)), [System.Text.UTF8Encoding]::new($false))
    Set-Content -LiteralPath (Join-Path $dir 'docker-compose.yml') -Value 'name: portfolio'
    (Get-Item -LiteralPath $dir).LastWriteTime = (Get-Date).AddMinutes(-$AgeMinutes)
}

function Get-Link {
    param($Server, [string]$Name)
    $file = Join-Path $Server.Dir $Name
    if (Test-Path -LiteralPath $file) { (Get-Content -LiteralPath $file -TotalCount 1).Trim() } else { '' }
}

function Write-LfFile {
    param([string]$Path, [string[]]$Lines)
    [System.IO.File]::WriteAllText($Path, (($Lines -join "`n") + "`n"), [System.Text.UTF8Encoding]::new($false))
}

function New-Bundle {
    param([string]$Tarball, [string]$Stage, [string[]]$Names)
    & $bash -c 'tar -cf "$1" -C "$2" "${@:3}"' _ (ConvertTo-BashPath $Tarball) (ConvertTo-BashPath $Stage) @Names
    if ($LASTEXITCODE -ne 0) { throw 'tar failed' }
}

# Windows without developer mode cannot create symbolic links; the VPS and the runner can.
$canLink = $true
$probe = Join-Path $work 'link-probe'
New-Item -ItemType Directory -Force -Path $probe | Out-Null
& $bash -c 'cd "$1" && touch target && ln -s target link' _ (ConvertTo-BashPath $probe) 2>$null
if ($LASTEXITCODE -ne 0 -or -not (& $bash -c 'test -L "$1/link" && echo yes' _ (ConvertTo-BashPath $probe))) { $canLink = $false }
if (-not $canLink) { Write-Host '  [skip] symbolic links are not available here; the receive tests run on Linux only' }

function New-Sha { param([int]$Number) ('{0:x}' -f $Number).PadLeft(40, '0') }

Invoke-TestCase 'release.sh is valid bash, has Unix line endings and no stray prune' {
    $bytes = [System.IO.File]::ReadAllBytes($releaseScript)
    Assert-True (-not ($bytes -contains 13)) 'release.sh must use LF line endings'
    & $bash -n (ConvertTo-BashPath $releaseScript)
    Assert-Equal -Expected 0 -Actual $LASTEXITCODE
    $text = Get-Content -LiteralPath $releaseScript -Raw
    Assert-True ($text -notmatch 'system prune|volume prune|network prune|down -v|--volumes') 'release.sh must not prune volumes, networks or everything'
    Assert-True ($text -notmatch 'image prune(?![^\n]*--filter)') 'every image prune carries the label filter'
}

# seed-admin reads its answers from stdin (a terminal on the VPS); the tests give it a file with LF.
function Invoke-SeedAdmin {
    param($Server, [string[]]$Lines, [int]$ExecExit = 0, [string[]]$Arguments = @())
    $inputFile = Join-Path $Server.Dir 'answers.txt'
    Write-LfFile -Path $inputFile -Lines $Lines
    $seedLog = Join-Path $Server.Dir 'seed.log'
    Remove-Item -LiteralPath $seedLog -ErrorAction SilentlyContinue
    $env:PORTFOLIO_ROOT = ConvertTo-BashPath $Server.Dir
    $env:DOCKER = ConvertTo-BashPath (Join-Path $shim 'docker')
    $env:SHIM_LOG = ConvertTo-BashPath $Server.Log
    $env:SHIM_SEED_LOG = ConvertTo-BashPath $seedLog
    $env:SHIM_EXEC_EXIT = "$ExecExit"
    try {
        $output = & $bash -c 'bash "$1" seed-admin "${@:3}" < "$2"' _ (ConvertTo-BashPath $releaseScript) (ConvertTo-BashPath $inputFile) @Arguments 2>&1
        [pscustomobject]@{
            Code   = $LASTEXITCODE
            Output = ($output -join "`n")
            Seed   = @(if (Test-Path -LiteralPath $seedLog) { Get-Content -LiteralPath $seedLog })
        }
    }
    finally {
        foreach ($name in @('PORTFOLIO_ROOT', 'DOCKER', 'SHIM_LOG', 'SHIM_SEED_LOG', 'SHIM_EXEC_EXIT')) { Remove-Item "Env:$name" -ErrorAction SilentlyContinue }
    }
}

# Made up values for this test, not a real account.
$seedEmail = 'owner@example.test'
$seedPassword = 'fake-seed-password-4417'

Invoke-TestCase 'release.sh seed-admin hands the account to the api container as variables, never as arguments' {
    $server = New-Server 'seed-ok'
    $result = Invoke-SeedAdmin $server @($seedEmail, $seedPassword, $seedPassword)
    Assert-Equal -Expected 0 -Actual $result.Code -Because $result.Output
    Assert-Equal -Expected 1 -Actual @($result.Seed).Count
    Assert-Equal -Expected "email=$seedEmail password=$seedPassword" -Actual $result.Seed[0]
    $calls = (Get-DockerCalls $server) -join "`n"
    Assert-True ($calls -match 'exec -e ADMIN_SEED_EMAIL -e ADMIN_SEED_PASSWORD portfolio-api-1 dotnet Portfolio\.Api\.dll seed-admin') 'the exec call is not the agreed one'
    Assert-True ($calls -notmatch 'fake-seed-password|owner@example\.test') 'a value was on the docker command line'
    Assert-True ($result.Output -notmatch 'fake-seed-password') 'the password was printed'
    $text = Get-Content -LiteralPath $releaseScript -Raw
    Assert-True ($text -notmatch 'ADMIN_SEED_PASSWORD=[^"$\s]') 'the script must not carry a literal password value'
}

Invoke-TestCase 'release.sh seed-admin passes the exit code of the command on' {
    $server = New-Server 'seed-exit'
    foreach ($code in 2, 3, 1) {
        $result = Invoke-SeedAdmin $server @($seedEmail, $seedPassword, $seedPassword) -ExecExit $code
        Assert-Equal -Expected $code -Actual $result.Code -Because $result.Output
    }
}

Invoke-TestCase 'release.sh seed-admin writes nothing when the input is wrong or an argument is given' {
    $server = New-Server 'seed-refused'
    foreach ($case in @(
            @{ Lines = @($seedEmail, $seedPassword, 'another-password'); Pattern = 'two passwords differ' }
            @{ Lines = @('', $seedPassword, $seedPassword); Pattern = 'email is empty' }
            @{ Lines = @($seedEmail, '', ''); Pattern = 'password is empty' }
            @{ Lines = @($seedEmail); Pattern = 'password' })) {
        $result = Invoke-SeedAdmin $server $case.Lines
        Assert-Equal -Expected 1 -Actual $result.Code -Because $result.Output
        Assert-True ($result.Output -match $case.Pattern) "expected '$($case.Pattern)' in: $($result.Output)"
    }
    $withArgument = Invoke-SeedAdmin $server @($seedEmail, $seedPassword, $seedPassword) -Arguments @('hunter2')
    Assert-Equal -Expected 1 -Actual $withArgument.Code
    Assert-True ($withArgument.Output -match 'takes no argument') 'an argument must be refused'
    Assert-True ($withArgument.Output -notmatch 'hunter2') 'the refused argument must not be echoed'
    Assert-True (-not ((Get-DockerCalls $server) -match ' exec ')) 'docker exec must not run for refused input'
}

Invoke-TestCase 'release.sh lists seed-admin among its commands and leaves the other commands as they were' {
    $text = Get-Content -LiteralPath $releaseScript -Raw
    Assert-True ($text -match '(?m)^#   release\.sh seed-admin\s') 'the header does not list seed-admin'
    foreach ($command in 'receive', 'pull', 'preflight', 'migrate', 'up', 'seq-init', 'smoke', 'promote', 'restore', 'check', 'prune', 'status') {
        Assert-True ($text -match "(?m)^#   release\.sh $command[ \s]") "the header lost $command"
    }
    $server = New-Server 'seed-unknown'
    Assert-Equal -Expected 1 -Actual (Invoke-Release $server @('seed-admins')).Code
}

# --- u2-two-factor: gen-admin-key, reset-admin-2fa and the preflight warning ------------------------

# An env file the way the VPS has it (mode 600); on Windows only a file created under umask 077 reports 600.
function Write-EnvFile {
    param($Server, [string[]]$Lines)
    $path = Join-Path $Server.Dir 'shared' '.env'
    & $bash -c 'umask 077; file="$1"; shift; printf "%s\n" "$@" > "$file"' _ (ConvertTo-BashPath $path) @Lines
    $path
}

function Invoke-ReleaseCommand {
    param($Server, [string[]]$Arguments)
    $env:PORTFOLIO_ROOT = ConvertTo-BashPath $Server.Dir
    $env:DOCKER = ConvertTo-BashPath (Join-Path $shim 'docker')
    $env:SHIM_LOG = ConvertTo-BashPath $Server.Log
    $env:SHIM_EXEC_EXIT = "$script:ShimExit"
    try {
        # One run: stderr lines arrive as error records, stdout lines as strings.
        $all = @(& $bash (ConvertTo-BashPath $releaseScript) @Arguments 2>&1)
        $code = $LASTEXITCODE
        $stdout = @($all | Where-Object { $_ -isnot [System.Management.Automation.ErrorRecord] })
        [pscustomobject]@{ Code = $code; Stdout = ($stdout -join "`n"); Output = ($all -join "`n") }
    }
    finally {
        foreach ($name in @('PORTFOLIO_ROOT', 'DOCKER', 'SHIM_LOG', 'SHIM_EXEC_EXIT')) { Remove-Item "Env:$name" -ErrorAction SilentlyContinue }
    }
}
$script:ShimExit = 0

# Mode 600 cannot be made on every file system (Windows reports 644 whatever the umask); the checks that
# need it run where it can: the VPS and the Linux runner.
$probeServer = New-Server 'mode-probe'
$probePath = Write-EnvFile $probeServer @('A=1')
$canMode = ((& $bash -c 'stat -c "%a" "$1"' _ (ConvertTo-BashPath $probePath)) | Select-Object -First 1) -eq '600'
if (-not $canMode) { Write-Host '  [note] file modes are not enforced here; the gen-admin-key and preflight tests that need mode 600 run on Linux only' }

if ($canMode) { Invoke-TestCase 'release.sh gen-admin-key writes a 32 byte key once, keeps the other lines and never takes it as an argument' {
    $server = New-Server 'genkey'
    $path = Write-EnvFile $server @('ASPNETCORE_ENVIRONMENT=Production', 'ADMIN_ENCRYPTION_KEY=', 'SITE_NAME=Portfolio')
    # Only the first run may print: capture stdout of that run alone.
    $env:PORTFOLIO_ROOT = ConvertTo-BashPath $server.Dir
    $env:DOCKER = ConvertTo-BashPath (Join-Path $shim 'docker')
    $env:SHIM_LOG = ConvertTo-BashPath $server.Log
    try {
        $printed = @(& $bash (ConvertTo-BashPath $releaseScript) gen-admin-key 2>$null)
        Assert-Equal -Expected 0 -Actual $LASTEXITCODE
    }
    finally { foreach ($name in @('PORTFOLIO_ROOT', 'DOCKER', 'SHIM_LOG')) { Remove-Item "Env:$name" -ErrorAction SilentlyContinue } }

    Assert-Equal -Expected 1 -Actual $printed.Count -Because 'the key is printed once and nothing else goes to stdout'
    Assert-Equal -Expected 32 -Actual ([Convert]::FromBase64String($printed[0])).Length
    $lines = @(Get-Content -LiteralPath $path)
    Assert-Equal -Expected 3 -Actual $lines.Count
    Assert-Equal -Expected 'ASPNETCORE_ENVIRONMENT=Production' -Actual $lines[0]
    Assert-Equal -Expected "ADMIN_ENCRYPTION_KEY=$($printed[0])" -Actual $lines[1]
    Assert-Equal -Expected 'SITE_NAME=Portfolio' -Actual $lines[2]
    Assert-Equal -Expected '600' -Actual ((& $bash -c 'stat -c "%a" "$1"' _ (ConvertTo-BashPath $path)) | Select-Object -First 1)
    Assert-True ((Get-Content -LiteralPath $path -Raw) -notmatch "`r") 'the env file must keep LF'
    Assert-True (((Get-DockerCalls $server) -join "`n") -notmatch [regex]::Escape($printed[0])) 'the key was on a docker command line'
} }

if ($canMode) { Invoke-TestCase 'release.sh gen-admin-key appends when the variable is missing and leaves a key that exists alone' {
    $server = New-Server 'genkey-append'
    $path = Write-EnvFile $server @('SITE_NAME=Portfolio', '# ADMIN_ENCRYPTION_KEY=')
    $first = Invoke-ReleaseCommand $server @('gen-admin-key')
    Assert-Equal -Expected 0 -Actual $first.Code -Because $first.Output
    $lines = @(Get-Content -LiteralPath $path)
    Assert-Equal -Expected 3 -Actual $lines.Count
    Assert-Equal -Expected '# ADMIN_ENCRYPTION_KEY=' -Actual $lines[1] -Because 'a comment is not the variable'
    Assert-True ($lines[2] -match '^ADMIN_ENCRYPTION_KEY=[A-Za-z0-9+/]{43}=$') 'the appended line is not base64 of 32 bytes'
    $before = Get-Content -LiteralPath $path -Raw

    $second = Invoke-ReleaseCommand $server @('gen-admin-key')

    Assert-Equal -Expected 0 -Actual $second.Code -Because $second.Output
    Assert-Equal -Expected $before -Actual (Get-Content -LiteralPath $path -Raw) -Because 'a key in use must never change'
    Assert-Equal -Expected '' -Actual $second.Stdout -Because 'the key is not printed again'
    Assert-True ($second.Output -match 'already has a value') 'the second run must say that nothing changed'
} }

Invoke-TestCase 'release.sh gen-admin-key refuses an argument, a missing file and a file that is not mode 600' {
    $server = New-Server 'genkey-refused'
    $withArgument = Invoke-ReleaseCommand $server @('gen-admin-key', 'abc')
    Assert-Equal -Expected 1 -Actual $withArgument.Code
    Assert-True ($withArgument.Output -match 'takes no argument') 'an argument must be refused'
    Assert-True ($withArgument.Output -notmatch 'abc') 'the refused argument must not be echoed'

    $missing = Invoke-ReleaseCommand $server @('gen-admin-key')
    Assert-Equal -Expected 1 -Actual $missing.Code
    Assert-True ($missing.Output -match 'is missing') 'a missing env file must stop the command'

    $path = Join-Path $server.Dir 'shared' '.env'
    [System.IO.File]::WriteAllText($path, "SITE_NAME=Portfolio`n", [System.Text.UTF8Encoding]::new($false))
    & $bash -c 'chmod 644 "$1"' _ (ConvertTo-BashPath $path)
    $open = Invoke-ReleaseCommand $server @('gen-admin-key')
    Assert-Equal -Expected 1 -Actual $open.Code
    Assert-True ($open.Output -match 'must have mode 600') 'a readable env file must stop the command'
    Assert-Equal -Expected "SITE_NAME=Portfolio`n" -Actual (Get-Content -LiteralPath $path -Raw)
}

Invoke-TestCase 'release.sh reset-admin-2fa runs the command in the api container without arguments or secrets and passes the exit code on' {
    $server = New-Server 'reset2fa'
    foreach ($code in 0, 1, 2, 3) {
        $script:ShimExit = $code
        $result = Invoke-ReleaseCommand $server @('reset-admin-2fa')
        Assert-Equal -Expected $code -Actual $result.Code -Because $result.Output
    }
    $script:ShimExit = 0
    $calls = @(Get-DockerCalls $server | Where-Object { $_ -match '^exec ' })
    Assert-Equal -Expected 4 -Actual $calls.Count
    Assert-Equal -Expected 'exec portfolio-api-1 dotnet Portfolio.Api.dll reset-admin-2fa' -Actual $calls[0]
    $withArgument = Invoke-ReleaseCommand $server @('reset-admin-2fa', '--force')
    Assert-Equal -Expected 1 -Actual $withArgument.Code
    Assert-True ($withArgument.Output -match 'takes no argument') 'an argument must be refused'
}

Invoke-TestCase 'release.sh lists the two factor commands in its header and keeps the key out of every argument' {
    $text = Get-Content -LiteralPath $releaseScript -Raw
    foreach ($command in 'gen-admin-key', 'reset-admin-2fa') {
        Assert-True ($text -match "(?m)^#   release\.sh $command\s") "the header does not list $command"
    }
    Assert-True ($text -notmatch "`r") 'release.sh must keep LF'
    Assert-True ($text -notmatch 'awk -v') 'the key must reach awk through the environment, not an argument'
}

if ($canMode) { Invoke-TestCase 'release.sh preflight warns when the login is on and the encryption key is empty' {
    $server = New-Server 'preflight-key'
    $sha = New-Sha 7
    New-FakeRelease $server $sha
    [System.IO.File]::WriteAllText((Join-Path $server.Dir 'shared' '.env.cloudflared'), "TUNNEL_TOKEN=x`n", [System.Text.UTF8Encoding]::new($false))
    Write-EnvFile $server @('ADMIN_AUTH_ENABLED=true', 'ADMIN_ENCRYPTION_KEY=') | Out-Null
    $warned = Invoke-ReleaseCommand $server @('preflight', $sha)
    Assert-Equal -Expected 0 -Actual $warned.Code -Because $warned.Output
    Assert-True ($warned.Output -match 'WARNING: ADMIN_AUTH_ENABLED=true but ADMIN_ENCRYPTION_KEY is empty') 'the warning is missing'

    Write-EnvFile $server @('ADMIN_AUTH_ENABLED=true', 'ADMIN_ENCRYPTION_KEY=present-for-this-test') | Out-Null
    $quiet = Invoke-ReleaseCommand $server @('preflight', $sha)
    Assert-Equal -Expected 0 -Actual $quiet.Code -Because $quiet.Output
    Assert-True ($quiet.Output -notmatch 'WARNING') 'no warning is due when the key is set'

    Write-EnvFile $server @('ADMIN_AUTH_ENABLED=false') | Out-Null
    Assert-True ((Invoke-ReleaseCommand $server @('preflight', $sha)).Output -notmatch 'WARNING') 'no warning is due when the login is off'
} }

# --- u4-admin-shell: the preflight of the bot check keys ----------------------------------------------

# A release whose compose file uses the Turnstile variables on lines that are not comments (the u4 shape), or only
# names them in a comment (a release from before u4-admin-shell).
function New-TurnstileRelease {
    param($Server, [string]$Sha, [switch]$OldRelease)
    New-FakeRelease $Server $Sha
    $lines = if ($OldRelease) { @('name: portfolio', '# Turnstile__SecretKey: ${TURNSTILE_SECRET_KEY:-} comes with u4') }
    else { @('name: portfolio', 'services:', '  api:', '    environment:', '      Turnstile__SecretKey: ${TURNSTILE_SECRET_KEY:-}') }
    Write-LfFile (Join-Path $Server.Dir 'releases' $Sha 'docker-compose.yml') $lines
    [System.IO.File]::WriteAllText((Join-Path $Server.Dir 'shared' '.env.cloudflared'), "TUNNEL_TOKEN=x`n", [System.Text.UTF8Encoding]::new($false))
}

if ($canMode) { Invoke-TestCase 'release.sh preflight stops when the login is on and a Turnstile key is missing, off, or has a bad character, and prints no value' {
    $server = New-Server 'preflight-turnstile'
    $sha = New-Sha 8
    New-TurnstileRelease $server $sha
    $secret = 'marker-secret-value-6612'
    $badSite = 'marker site!key'

    Write-EnvFile $server @('ADMIN_AUTH_ENABLED=true', 'TURNSTILE_SITE_KEY=0x4AAAA') | Out-Null
    $noSecret = Invoke-ReleaseCommand $server @('preflight', $sha)
    Assert-Equal -Expected 1 -Actual $noSecret.Code -Because $noSecret.Output
    Assert-True ($noSecret.Output -match 'TURNSTILE_SECRET_KEY is empty') 'a missing secret key must stop the preflight'

    Write-EnvFile $server @('ADMIN_AUTH_ENABLED=true', "TURNSTILE_SECRET_KEY=$secret") | Out-Null
    $noSite = Invoke-ReleaseCommand $server @('preflight', $sha)
    Assert-Equal -Expected 1 -Actual $noSite.Code -Because $noSite.Output
    Assert-True ($noSite.Output -match 'TURNSTILE_SITE_KEY is empty') 'a missing site key must stop the preflight'

    foreach ($off in 'false', 'False', 'FALSE') {
        Write-EnvFile $server @('ADMIN_AUTH_ENABLED=true', "TURNSTILE_SECRET_KEY=$secret", 'TURNSTILE_SITE_KEY=0x4AAAA', "TURNSTILE_ENABLED=$off") | Out-Null
        $disabled = Invoke-ReleaseCommand $server @('preflight', $sha)
        Assert-Equal -Expected 1 -Actual $disabled.Code -Because "TURNSTILE_ENABLED=$off`n$($disabled.Output)"
        Assert-True ($disabled.Output -match 'TURNSTILE_ENABLED=false') 'a disabled check must stop the preflight'
    }

    Write-EnvFile $server @('ADMIN_AUTH_ENABLED=true', "TURNSTILE_SECRET_KEY=$secret", "TURNSTILE_SITE_KEY=$badSite") | Out-Null
    $badChar = Invoke-ReleaseCommand $server @('preflight', $sha)
    Assert-Equal -Expected 1 -Actual $badChar.Code -Because $badChar.Output
    Assert-True ($badChar.Output -match 'characters that are not allowed') 'a site key with other characters must stop the preflight'

    foreach ($result in @($noSecret, $noSite, $badChar)) {
        Assert-True ($result.Output -notmatch [regex]::Escape($secret)) 'the secret key was printed'
        Assert-True ($result.Output -notmatch [regex]::Escape($badSite)) 'the site key was printed'
    }
} }

if ($canMode) { Invoke-TestCase 'release.sh preflight passes with both keys, reads quoted values with blanks, and is not asked for keys that do not apply' {
    $server = New-Server 'preflight-turnstile-ok'
    $sha = New-Sha 9
    New-TurnstileRelease $server $sha
    Write-EnvFile $server @('ADMIN_AUTH_ENABLED=true', 'TURNSTILE_SECRET_KEY="0x4-secret-value"', "TURNSTILE_SITE_KEY= '0x4AAA_site-1' ", 'TURNSTILE_ENABLED=true') | Out-Null
    $ok = Invoke-ReleaseCommand $server @('preflight', $sha)
    Assert-Equal -Expected 0 -Actual $ok.Code -Because $ok.Output

    # A release from before u4-admin-shell (rollback) is never blocked, whatever the keys.
    $oldSha = New-Sha 10
    New-TurnstileRelease $server $oldSha -OldRelease
    Write-EnvFile $server @('ADMIN_AUTH_ENABLED=true') | Out-Null
    $rollback = Invoke-ReleaseCommand $server @('preflight', $oldSha)
    Assert-Equal -Expected 0 -Actual $rollback.Code -Because $rollback.Output

    # With the login off, the keys do not matter.
    Write-EnvFile $server @('ADMIN_AUTH_ENABLED=false') | Out-Null
    $off = Invoke-ReleaseCommand $server @('preflight', $sha)
    Assert-Equal -Expected 0 -Actual $off.Code -Because $off.Output
} }

if ($canMode) { Invoke-TestCase 'release.sh preflight reads ADMIN_AUTH_ENABLED without regard to case and warns when the expected hostname is empty' {
    $server = New-Server 'preflight-turnstile-case'
    $sha = New-Sha 11
    New-TurnstileRelease $server $sha

    # The api reads the flag as a .NET boolean, so "True" turns the login on and the keys are needed.
    Write-EnvFile $server @('ADMIN_AUTH_ENABLED=True') | Out-Null
    $mixed = Invoke-ReleaseCommand $server @('preflight', $sha)
    Assert-Equal -Expected 1 -Actual $mixed.Code -Because $mixed.Output
    Assert-True ($mixed.Output -match 'TURNSTILE_SECRET_KEY is empty') 'a mixed-case flag must still require the keys'

    Write-EnvFile $server @('ADMIN_AUTH_ENABLED=true', 'TURNSTILE_SECRET_KEY=0x4-secret-value', 'TURNSTILE_SITE_KEY=0x4AAAA') | Out-Null
    $noHost = Invoke-ReleaseCommand $server @('preflight', $sha)
    Assert-Equal -Expected 0 -Actual $noHost.Code -Because $noHost.Output
    Assert-True ($noHost.Output -match 'TURNSTILE_EXPECTED_HOSTNAME is empty') 'an empty expected hostname must be said'

    Write-EnvFile $server @('ADMIN_AUTH_ENABLED=true', 'TURNSTILE_SECRET_KEY=0x4-secret-value', 'TURNSTILE_SITE_KEY=0x4AAAA', 'TURNSTILE_EXPECTED_HOSTNAME=portfolio-admin.example.test') | Out-Null
    $withHost = Invoke-ReleaseCommand $server @('preflight', $sha)
    Assert-Equal -Expected 0 -Actual $withHost.Code -Because $withHost.Output
    Assert-True ($withHost.Output -notmatch 'TURNSTILE_EXPECTED_HOSTNAME is empty') 'a set hostname must not be warned about'
} }

Invoke-TestCase 'an unknown command and a bad SHA are refused' {
    $server = New-Server 'refuse'
    Assert-Equal -Expected 1 -Actual (Invoke-Release $server @('format-disk')).Code
    $bad = Invoke-Release $server @('promote', 'main')
    Assert-Equal -Expected 1 -Actual $bad.Code
    Assert-True ($bad.Output -match 'not a full commit SHA')
}

Invoke-TestCase 'promote moves current and previous, and leaves previous alone for the same SHA' {
    $server = New-Server 'promote'
    $one = New-Sha 1; $two = New-Sha 2
    New-FakeRelease $server $one; New-FakeRelease $server $two
    Assert-Equal -Expected 0 -Actual (Invoke-Release $server @('promote', $one)).Code
    Assert-Equal -Expected $one -Actual (Get-Link $server 'current')
    Assert-Equal -Expected '' -Actual (Get-Link $server 'previous')
    Assert-Equal -Expected 0 -Actual (Invoke-Release $server @('promote', $two)).Code
    Assert-Equal -Expected $two -Actual (Get-Link $server 'current')
    Assert-Equal -Expected $one -Actual (Get-Link $server 'previous')
    # Deploying the SHA that already runs must not push it into "previous".
    Assert-Equal -Expected 0 -Actual (Invoke-Release $server @('promote', $two)).Code
    Assert-Equal -Expected $two -Actual (Get-Link $server 'current')
    Assert-Equal -Expected $one -Actual (Get-Link $server 'previous') -Because 'previous would otherwise point at the build that just failed'
}

if ($canLink) { Invoke-TestCase 'receive unpacks a bundle once and never overwrites an existing release' {
    $server = New-Server 'receive'
    $stage = Join-Path $work 'bundle'
    New-Item -ItemType Directory -Force -Path $stage | Out-Null
    Set-Content -LiteralPath (Join-Path $stage 'docker-compose.yml') -Value 'name: portfolio'
    Set-Content -LiteralPath (Join-Path $stage 'release.sh') -Value '#!/usr/bin/env bash'
    [System.IO.File]::WriteAllText((Join-Path $stage 'release.env'), (ConvertTo-ReleaseEnv -Sha $sha -Owner $owner -Images (New-ImageMap)), [System.Text.UTF8Encoding]::new($false))
    $tarball = Join-Path $server.Dir 'incoming' "$sha.tar"
    New-Bundle -Tarball $tarball -Stage $stage -Names @('docker-compose.yml', 'release.env', 'release.sh')
    $first = Invoke-Release $server @('receive', $sha)
    Assert-Equal -Expected 0 -Actual $first.Code -Because $first.Output
    $dir = Join-Path $server.Dir 'releases' $sha
    Assert-True (Test-Path -LiteralPath (Join-Path $dir 'release.env')) 'release.env is in the release'
    Assert-Equal -Expected '../../shared/.env.cloudflared' -Actual (& $bash -c 'readlink "$1"' _ (ConvertTo-BashPath (Join-Path $dir '.env.cloudflared'))).Trim()
    Assert-True (-not (Test-Path -LiteralPath $tarball)) 'the bundle is removed after unpacking'

    # A second run of the same SHA brings other digests; the first ones stay.
    $before = Get-Content -LiteralPath (Join-Path $dir 'release.env') -Raw
    $other = New-ImageMap; $other['web'] = "ghcr.io/$owner/portfolio-platform-web@sha256:$('c' * 64)"
    [System.IO.File]::WriteAllText((Join-Path $stage 'release.env'), (ConvertTo-ReleaseEnv -Sha $sha -Owner $owner -Images $other), [System.Text.UTF8Encoding]::new($false))
    New-Bundle -Tarball $tarball -Stage $stage -Names @('docker-compose.yml', 'release.env', 'release.sh')
    $second = Invoke-Release $server @('receive', $sha)
    Assert-Equal -Expected 0 -Actual $second.Code -Because $second.Output
    Assert-Equal -Expected $before -Actual (Get-Content -LiteralPath (Join-Path $dir 'release.env') -Raw)
} }

Invoke-TestCase 'receive refuses a bundle with files it does not expect' {
    $server = New-Server 'receive-bad'
    $stage = Join-Path $work 'bundle-bad'
    New-Item -ItemType Directory -Force -Path $stage | Out-Null
    foreach ($name in @('docker-compose.yml', 'release.env', 'release.sh', 'extra.txt')) { Set-Content -LiteralPath (Join-Path $stage $name) -Value 'x' }
    New-Bundle -Tarball (Join-Path $server.Dir 'incoming' "$sha.tar") -Stage $stage -Names @('docker-compose.yml', 'release.env', 'release.sh', 'extra.txt')
    $result = Invoke-Release $server @('receive', $sha)
    Assert-Equal -Expected 1 -Actual $result.Code
    Assert-True ($result.Output -match 'unexpected files')
    Assert-True (-not (Test-Path -LiteralPath (Join-Path $server.Dir 'releases' $sha))) 'nothing is unpacked'
}

Invoke-TestCase 'a release.env line that is not KEY=value stops the run' {
    $server = New-Server 'badenv'
    New-FakeRelease $server $sha
    Add-Content -LiteralPath (Join-Path $server.Dir 'releases' $sha 'release.env') -Value 'X=$(touch /tmp/pwned)'
    $result = Invoke-Release $server @('up', $sha)
    Assert-Equal -Expected 1 -Actual $result.Code
    Assert-True ($result.Output -match 'unexpected line')
    Assert-Equal -Expected 0 -Actual (Get-DockerCalls $server).Count -Because 'docker must not run'
}

Invoke-TestCase 'pull fetches every image by digest and tags it with the SHA' {
    $server = New-Server 'pull'
    New-FakeRelease $server $sha
    $result = Invoke-Release $server @('pull', $sha)
    Assert-Equal -Expected 0 -Actual $result.Code -Because $result.Output
    $calls = Get-DockerCalls $server
    foreach ($name in @('web', 'admin', 'api', 'migrator', 'tools')) {
        Assert-Contains -Items $calls -Pattern "^pull --quiet ghcr\.io/$owner/portfolio-platform-$name@sha256:"
        Assert-Contains -Items $calls -Pattern "^tag ghcr\.io/$owner/portfolio-platform-$name@sha256:\w+ ghcr\.io/$owner/portfolio-platform-$name`:$sha$"
    }

    # The two third-party images (pinned by digest in the compose file) are fetched too, because up never pulls.
    Assert-Contains -Items $calls -Pattern ' pull --quiet seq rustfs cloudflared$'
}

Invoke-TestCase 'every compose call is bound to the project portfolio and never publishes or prunes' {
    $server = New-Server 'compose'
    $one = New-Sha 21
    New-FakeRelease $server $one
    foreach ($step in @('migrate', 'up', 'seq-init', 'smoke')) {
        $result = Invoke-Release $server @($step, $one)
        Assert-Equal -Expected 0 -Actual $result.Code -Because "$step : $($result.Output)"
    }
    $calls = @(Get-DockerCalls $server | Where-Object { $_ -like 'compose *' })
    Assert-Equal -Expected 4 -Actual $calls.Count
    foreach ($call in $calls) {
        Assert-True ($call -match '^compose --project-name portfolio --env-file \S+/shared/\.env --file \S+/releases/[0-9a-f]{40}/docker-compose\.yml ') "not project bound: $call"
    }
    Assert-Contains -Items $calls -Pattern ' up --detach --wait --wait-timeout 240 --pull never migrator seq rustfs api web admin cloudflared$'
    Assert-Contains -Items $calls -Pattern ' run --rm --no-deps -T migrator$'
    Assert-Contains -Items $calls -Pattern ' --profile checks run --rm --no-deps -T smoke$'
}

# --- ADR-0049: the backup service is optional -----------------------------------------------------

function New-BackupRelease {
    param($Server, [string]$Sha, [string]$Profiles = '')
    New-FakeRelease $Server $Sha
    Write-LfFile -Path (Join-Path $Server.Dir 'releases' $Sha 'docker-compose.yml') -Lines @('name: portfolio', 'services:', '  backup:', '    profiles: [backup]')
    Write-LfFile -Path (Join-Path $Server.Dir 'shared' '.env') -Lines @("COMPOSE_PROFILES=$Profiles")
}

Invoke-TestCase 'a release from before the backup pulls and starts without it, even with the profile on (rollback)' {
    $server = New-Server 'backup-old'
    New-FakeRelease $server $sha
    Write-LfFile -Path (Join-Path $server.Dir 'shared' '.env') -Lines @('COMPOSE_PROFILES=edge,backup')
    foreach ($step in 'pull', 'up') {
        $result = Invoke-Release $server @($step, $sha)
        Assert-Equal -Expected 0 -Actual $result.Code -Because "$step : $($result.Output)"
    }
    Assert-Equal -Expected 0 -Actual @(Get-DockerCalls $server | Where-Object { $_ -match 'backup@sha256| backup( |$)' }).Count
}

Invoke-TestCase 'a release with the backup service pulls its image, and up starts it only with the profile' {
    $on = New-Server 'backup-on'
    New-BackupRelease $on $sha -Profiles 'edge,backup'
    Assert-Equal -Expected 0 -Actual (Invoke-Release $on @('pull', $sha)).Code
    Assert-Contains -Items (Get-DockerCalls $on) -Pattern "^pull --quiet ghcr\.io/$owner/portfolio-platform-backup@sha256:"
    $result = Invoke-Release $on @('up', $sha)
    Assert-Equal -Expected 0 -Actual $result.Code -Because $result.Output
    $calls = Get-DockerCalls $on
    # Apart from the site: a backup that does not start must not fail the deployment or the way back.
    Assert-Contains -Items $calls -Pattern ' --pull never migrator seq rustfs api web admin cloudflared$'
    Assert-Contains -Items $calls -Pattern ' up --detach --no-deps --pull never backup$'

    $off = New-Server 'backup-off'
    New-BackupRelease $off $sha -Profiles 'edge'
    $result = Invoke-Release $off @('up', $sha)
    Assert-Equal -Expected 0 -Actual $result.Code -Because $result.Output
    $calls = Get-DockerCalls $off
    Assert-Contains -Items $calls -Pattern ' --pull never migrator seq rustfs api web admin cloudflared$'
    Assert-Contains -Items $calls -Pattern ' --profile backup rm --stop --force backup$'
}

Invoke-TestCase 'a backup that does not start is a warning, not a failed deployment' {
    $server = New-Server 'backup-broken'
    New-BackupRelease $server $sha -Profiles 'edge,backup'
    $env:SHIM_FAIL_MATCH = 'pull never backup'
    try { $result = Invoke-Release $server @('up', $sha) } finally { Remove-Item Env:SHIM_FAIL_MATCH }
    Assert-Equal -Expected 0 -Actual $result.Code -Because $result.Output
    Assert-True ($result.Output -match 'WARNING.*backup') $result.Output
}

Invoke-TestCase 'rolling back past the backup removes its container only when the profile is off' {
    foreach ($case in @{ Profiles = 'edge'; Removed = 1 }, @{ Profiles = 'edge,backup'; Removed = 0 }) {
        $server = New-Server "backup-rollback-$($case.Removed)"
        New-FakeRelease $server $sha
        Write-LfFile -Path (Join-Path $server.Dir 'shared' '.env') -Lines @("COMPOSE_PROFILES=$($case.Profiles)")
        Assert-Equal -Expected 0 -Actual (Invoke-Release $server @('up', $sha)).Code
        Assert-Equal -Expected $case.Removed -Actual @(Get-DockerCalls $server | Where-Object { $_ -eq 'rm --force portfolio-backup-1' }).Count -Because $case.Profiles
    }
}

Invoke-TestCase 'prune keeps the backup image of the current release' {
    $server = New-Server 'backup-prune'
    New-BackupRelease $server $sha
    Assert-Equal -Expected 0 -Actual (Invoke-Release $server @('promote', $sha)).Code
    Write-LfFile -Path $server.Images -Lines @("ghcr.io/$owner/portfolio-platform-backup`:$sha ghcr.io/$owner/portfolio-platform-backup@sha256:$('b' * 64)")
    $result = Invoke-Release $server @('prune')
    Assert-Equal -Expected 0 -Actual $result.Code -Because $result.Output
    Assert-Equal -Expected 0 -Actual @(Get-DockerCalls $server | Where-Object { $_ -like 'image rm *' }).Count
}

Invoke-TestCase 'restore brings current back, or stops the stack when nothing was ever promoted' {
    $first = New-Server 'restore-first'
    New-FakeRelease $first $sha
    $result = Invoke-Release $first @('restore', $sha)
    Assert-Equal -Expected 0 -Actual $result.Code -Because $result.Output
    Assert-Contains -Items (Get-DockerCalls $first) -Pattern ' down --remove-orphans$'

    $second = New-Server 'restore-later'
    $old = New-Sha 31; $new = New-Sha 32
    New-FakeRelease $second $old; New-FakeRelease $second $new
    Assert-Equal -Expected 0 -Actual (Invoke-Release $second @('promote', $old)).Code
    $result = Invoke-Release $second @('restore', $new)
    Assert-Equal -Expected 0 -Actual $result.Code -Because $result.Output
    $calls = @(Get-DockerCalls $second | Where-Object { $_ -like 'compose *' })
    Assert-Equal -Expected 3 -Actual $calls.Count -Because 'up, seq-init and smoke of the old release'
    foreach ($call in $calls) { Assert-True ($call -match "/releases/$old/docker-compose\.yml") "restore used the wrong release: $call" }
    Assert-Equal -Expected $old -Actual (Get-Link $second 'current')
}

Invoke-TestCase 'check names the way back when the release was cleaned up' {
    $server = New-Server 'check'
    $result = Invoke-Release $server @('check', $sha)
    Assert-Equal -Expected 1 -Actual $result.Code
    Assert-True ($result.Output -match 'skip_tests')
}

Invoke-TestCase 'prune keeps the directories of current, previous and the three newest releases, and the images of current only' {
    $server = New-Server 'prune'
    $shas = 1..7 | ForEach-Object { New-Sha (100 + $_) }
    # Every release has a digest of its own: the digit of its position, repeated.
    $digests = 0..6 | ForEach-Object { "$_" * 64 }
    for ($i = 0; $i -lt $shas.Count; $i++) { New-FakeRelease $server $shas[$i] -AgeMinutes (($shas.Count - $i) * 10) -Digest $digests[$i] }
    # shas[6] is the newest. current is an old one, previous another old one.
    Assert-Equal -Expected 0 -Actual (Invoke-Release $server @('promote', $shas[0])).Code
    Assert-Equal -Expected 0 -Actual (Invoke-Release $server @('promote', $shas[1])).Code
    # docker image ls prints the tag and the digest reference of each image: both must go for the space to be free.
    $images = for ($i = 0; $i -lt $shas.Count; $i++) {
        foreach ($name in @('web', 'api')) { "ghcr.io/$owner/portfolio-platform-$name`:$($shas[$i]) ghcr.io/$owner/portfolio-platform-$name@sha256:$($digests[$i])" }
    }
    Write-LfFile -Path $server.Images -Lines @($images)
    $result = Invoke-Release $server @('prune')
    Assert-Equal -Expected 0 -Actual $result.Code -Because $result.Output

    $kept = @($shas[1], $shas[0]) + @($shas[6], $shas[5], $shas[4])
    foreach ($s in $shas) {
        $exists = Test-Path -LiteralPath (Join-Path $server.Dir 'releases' $s)
        Assert-Equal -Expected ($kept -contains $s) -Actual $exists -Because "release $s"
    }
    $calls = Get-DockerCalls $server
    for ($i = 0; $i -lt $shas.Count; $i++) {
        $tags = @($calls | Where-Object { $_ -like "image rm *:$($shas[$i])" }).Count
        $digestRefs = @($calls | Where-Object { $_ -like "image rm *@sha256:$($digests[$i])" }).Count
        if ($i -eq 1) {
            Assert-Equal -Expected 0 -Actual ($tags + $digestRefs) -Because 'the images of the current release must stay'
        }
        else {
            Assert-Equal -Expected 2 -Actual $tags -Because "the tags of release $i must go"
            Assert-Equal -Expected 2 -Actual $digestRefs -Because "the digest references of release $i must go"
        }
    }
    $prunes = @($calls | Where-Object { $_ -like 'image prune*' })
    Assert-Equal -Expected 1 -Actual $prunes.Count
    Assert-Contains -Items $prunes -Pattern '--filter label=io\.portfolio\.project=portfolio$'
    Assert-Equal -Expected 0 -Actual @($calls | Where-Object { $_ -match 'system prune|volume|network' }).Count
}

Invoke-TestCase 'prune fails loudly when the image of a kept release is gone' {
    $server = New-Server 'prune-missing'
    New-FakeRelease $server $sha
    Assert-Equal -Expected 0 -Actual (Invoke-Release $server @('promote', $sha)).Code
    Write-LfFile -Path $server.Missing -Lines @("ghcr.io/$owner/portfolio-platform-api`:$sha")
    $result = Invoke-Release $server @('prune')
    Assert-Equal -Expected 1 -Actual $result.Code
    Assert-True ($result.Output -match 'is gone')
}

# --- ADR-0049: backup and restore by hand, and the preflight of the backup ------------------------

function New-CurrentBackupServer {
    param([string]$Name, [string]$Profiles = 'edge,backup')
    $server = New-Server $Name
    New-BackupRelease $server $sha -Profiles $Profiles
    Set-Content -LiteralPath (Join-Path $server.Dir 'current') -Value $sha
    Write-LfFile -Path (Join-Path $server.Dir 'shared' '.env') -Lines @("COMPOSE_PROFILES=$Profiles",
        'PORTFOLIO_CONNECTION_STRING=Host=db;Database=portfolio;Username=portfolio;Password=x', 'BACKUP_REPOSITORY=s3:https://a.example/b',
        'BACKUP_S3_ACCESS_KEY=a', 'BACKUP_S3_SECRET_KEY=b', 'RESTIC_PASSWORD=c', 'BACKUP_PING_URL=https://p.example/x')
    $server
}

function Invoke-Restore {
    param($Server, [string[]]$Arguments, [string]$Answer = 'restore', [string]$FailMatch = '')
    $env:PORTFOLIO_ROOT = ConvertTo-BashPath $Server.Dir
    $env:DOCKER = ConvertTo-BashPath (Join-Path $shim 'docker')
    $env:SHIM_LOG = ConvertTo-BashPath $Server.Log
    if ($FailMatch) { $env:SHIM_FAIL_MATCH = $FailMatch }
    try {
        $output = $Answer | & $bash (ConvertTo-BashPath $releaseScript) @Arguments 2>&1
        [pscustomobject]@{ Code = $LASTEXITCODE; Output = ($output -join "`n") }
    }
    finally {
        foreach ($name in 'PORTFOLIO_ROOT', 'DOCKER', 'SHIM_LOG', 'SHIM_FAIL_MATCH') { Remove-Item "Env:$name" -ErrorAction SilentlyContinue }
    }
}

# The calls as one line each, without the project arguments of compose.
function Get-Steps {
    param($Server)
    @(Get-DockerCalls $Server | ForEach-Object { $_ -replace '^compose --project-name portfolio --env-file \S+ --file \S+ ', 'compose ' })
}

function Assert-InOrder {
    param([string[]]$Steps, [string[]]$Patterns)
    $index = -1
    foreach ($pattern in $Patterns) {
        $next = -1
        for ($i = $index + 1; $i -lt $Steps.Count; $i++) { if ($Steps[$i] -match $pattern) { $next = $i; break } }
        Assert-True ($next -ge 0) "no call '$pattern' after position $index. Calls: $($Steps -join ' | ')"
        $index = $next
    }
}

Invoke-TestCase 'a restore that is cut off or cannot stop the site still starts it again' {
    $killed = New-CurrentBackupServer 'restore-killed'
    $env:SHIM_KILL_MATCH = 'backup db latest'
    try { $result = Invoke-Restore $killed @('restore-db', 'latest') } finally { Remove-Item Env:SHIM_KILL_MATCH }
    Assert-True ($result.Code -ne 0) $result.Output
    $log = Get-Content -LiteralPath (Join-Path $killed.Dir 'restore.log') -Raw -ErrorAction SilentlyContinue
    Assert-InOrder -Steps (Get-Steps $killed) -Patterns @(' backup db latest$', '^rm --force portfolio-restore$', ' up --detach --wait ')
    Assert-True ("$log".Length -gt 0) 'what happened after the interruption is kept in restore.log'

    $stuck = New-CurrentBackupServer 'restore-stop-fails'
    $result = Invoke-Restore $stuck @('restore-db', 'latest') -FailMatch 'stop web admin api'
    Assert-True ($result.Code -ne 0) $result.Output
    Assert-InOrder -Steps (Get-Steps $stuck) -Patterns @(' stop web admin api$', ' up --detach --wait ')
    Assert-Equal -Expected 0 -Actual @(Get-Steps $stuck | Where-Object { $_ -match ' backup db latest$' }).Count -Because 'nothing is restored beside a running site'
}

Invoke-TestCase 'while a restore runs, a second one, a migration and an up are refused' {
    $server = New-CurrentBackupServer 'restore-locked'
    $env:SHIM_LOCKED = '1'
    try {
        foreach ($arguments in @('restore-db', 'latest'), @('up', $sha), @('migrate', $sha)) {
            $result = Invoke-Restore $server $arguments
            Assert-Equal -Expected 1 -Actual $result.Code -Because "$($arguments -join ' '): $($result.Output)"
            Assert-True ($result.Output -match 'restore is running') $result.Output
        }
    }
    finally { Remove-Item Env:SHIM_LOCKED }
    Assert-Equal -Expected 0 -Actual @(Get-DockerCalls $server).Count
}

Invoke-TestCase 'a restore tells its result even when the site does not come back' {
    $server = New-CurrentBackupServer 'restore-up-fails'
    $result = Invoke-Restore $server @('restore-db', 'latest') -FailMatch 'migrator seq rustfs'
    Assert-Equal -Expected 1 -Actual $result.Code
    Assert-True ($result.Output -match 'the database was restored') $result.Output
    Assert-True ($result.Output -match 'did not start') $result.Output
}

Invoke-TestCase 'an inline comment after COMPOSE_PROFILES does not switch the backup off' {
    $server = New-Server 'profile-comment'
    New-BackupRelease $server $sha -Profiles 'edge,backup # nightly'
    Assert-Equal -Expected 0 -Actual (Invoke-Release $server @('up', $sha)).Code
    Assert-Contains -Items (Get-DockerCalls $server) -Pattern ' up --detach --no-deps --pull never backup$'
}

Invoke-TestCase 'backup-init, backup-now and backup-list run inside the backup container and pass the exit code on' {
    $expected = @{
        'backup-init' = '^exec portfolio-backup-1 restic init$'
        'backup-now'  = '^exec portfolio-backup-1 /opt/backup/backup\.sh$'
        'backup-list' = '^exec portfolio-backup-1 restic snapshots --host portfolio$'
    }
    foreach ($pair in $expected.GetEnumerator()) {
        $server = New-CurrentBackupServer "run-$($pair.Key)"
        $result = Invoke-Release $server @($pair.Key)
        Assert-Equal -Expected 0 -Actual $result.Code -Because $result.Output
        Assert-Contains -Items (Get-Steps $server) -Pattern $pair.Value
        $env:SHIM_EXEC_EXIT = '7'
        try { $failed = Invoke-Release $server @($pair.Key) } finally { Remove-Item Env:SHIM_EXEC_EXIT }
        Assert-Equal -Expected 7 -Actual $failed.Code -Because $pair.Key
        Assert-Equal -Expected 1 -Actual (Invoke-Release $server @($pair.Key, 'extra')).Code -Because 'no argument'
    }
}

Invoke-TestCase 'the backup commands stop with a clear message without a backup container or a release that has it' {
    $server = New-CurrentBackupServer 'no-container'
    $result = Invoke-Restore $server @('backup-now') -FailMatch 'container inspect'
    Assert-Equal -Expected 1 -Actual $result.Code
    Assert-True ($result.Output -match 'COMPOSE_PROFILES') $result.Output

    $old = New-Server 'no-service'
    New-FakeRelease $old $sha
    Set-Content -LiteralPath (Join-Path $old.Dir 'current') -Value $sha
    foreach ($command in @('backup-now'), @('restore-db', 'latest')) {
        $result = Invoke-Restore $old $command
        Assert-Equal -Expected 1 -Actual $result.Code
        Assert-True ($result.Output -match 'has no backup service') $result.Output
    }
    Assert-Equal -Expected 0 -Actual @(Get-DockerCalls $old).Count
}

Invoke-TestCase 'restore-db checks the snapshot, stops the site, restores, brings the site back and smoke tests it' {
    $server = New-CurrentBackupServer 'restore-db'
    $result = Invoke-Restore $server @('restore-db', '0123abcd')
    Assert-Equal -Expected 0 -Actual $result.Code -Because $result.Output
    $run = 'compose --profile backup run --rm --no-deps -T --name portfolio-restore --entrypoint /opt/backup/restore\.sh backup'
    Assert-InOrder -Steps (Get-Steps $server) -Patterns @(
        '^compose --profile backup stop backup$', "^$run check-db 0123abcd$", '^compose stop web admin api$',
        "^$run db 0123abcd$", ' up --detach --wait .* migrator seq rustfs api web admin cloudflared$',
        ' up --detach --no-deps --pull never backup$', ' run --rm --no-deps -T smoke$')
}

Invoke-TestCase 'restore-media stops rustfs too and mounts the media volume for writing in that one run only' {
    $server = New-CurrentBackupServer 'restore-media'
    $result = Invoke-Restore $server @('restore-media', 'latest')
    Assert-Equal -Expected 0 -Actual $result.Code -Because $result.Output
    Assert-InOrder -Steps (Get-Steps $server) -Patterns @(
        '^compose --profile backup stop backup$', ' backup check-media latest$', '^compose stop web admin api rustfs$',
        '^compose --profile backup run --rm --no-deps -T --name portfolio-restore --volume portfolio_mediadata:/restore --entrypoint /opt/backup/restore\.sh backup media latest$',
        ' up --detach --wait ', ' run --rm --no-deps -T smoke$')
}

Invoke-TestCase 'a restore does nothing without the word "restore", with a bad id or with an argument too many' {
    $server = New-CurrentBackupServer 'restore-refused'
    foreach ($case in @(
            @{ Arguments = @('restore-db', '0123abcd'); Answer = 'yes' }
            @{ Arguments = @('restore-media', '0123abcd'); Answer = '' }
            @{ Arguments = @('restore-db', '0123abcd; rm -rf /'); Answer = 'restore' }
            @{ Arguments = @('restore-db', '--help'); Answer = 'restore' }
            @{ Arguments = @('restore-db'); Answer = 'restore' }
            @{ Arguments = @('restore-db', 'latest', 'extra'); Answer = 'restore' })) {
        $result = Invoke-Restore $server $case.Arguments -Answer $case.Answer
        Assert-Equal -Expected 1 -Actual $result.Code -Because "$($case.Arguments -join ' '): $($result.Output)"
    }
    Assert-Equal -Expected 0 -Actual @(Get-DockerCalls $server).Count
}

Invoke-TestCase 'a snapshot that cannot be read leaves the site running; a restore that fails brings it back and fails' {
    $check = New-CurrentBackupServer 'restore-check-fails'
    $result = Invoke-Restore $check @('restore-db', 'latest') -FailMatch 'backup check-db'
    Assert-Equal -Expected 1 -Actual $result.Code -Because $result.Output
    $steps = Get-Steps $check
    Assert-Equal -Expected 0 -Actual @($steps | Where-Object { $_ -match '^compose stop | migrator seq rustfs ' }).Count -Because 'the site is not touched'
    Assert-Contains -Items $steps -Pattern ' up --detach --no-deps --pull never backup$'

    $broken = New-CurrentBackupServer 'restore-fails'
    $result = Invoke-Restore $broken @('restore-db', 'latest') -FailMatch 'backup db latest'
    Assert-Equal -Expected 1 -Actual $result.Code -Because $result.Output
    Assert-InOrder -Steps (Get-Steps $broken) -Patterns @(' backup db latest$', ' up --detach --wait ', ' run --rm --no-deps -T smoke$')
    Assert-True ($result.Output -match 'the restore failed') $result.Output
}

function Write-BackupEnv {
    param($Server, [hashtable]$Change = @{})
    $values = [ordered]@{
        COMPOSE_PROFILES            = 'edge,backup'
        PORTFOLIO_CONNECTION_STRING = 'Host=host.docker.internal;Port=5432;Database=portfolio;Username=portfolio;Password=marker-db-pass'
        BACKUP_REPOSITORY           = 's3:https://account.example/bucket'
        BACKUP_S3_ACCESS_KEY        = 'marker-access'
        BACKUP_S3_SECRET_KEY        = 'marker-secret'
        RESTIC_PASSWORD             = 'marker-restic'
        BACKUP_PING_URL             = 'https://ping.example/marker-ping'
    }
    foreach ($entry in $Change.GetEnumerator()) { $values[$entry.Key] = $entry.Value }
    Remove-Item -LiteralPath (Join-Path $Server.Dir 'shared' '.env') -Force -ErrorAction SilentlyContinue
    Write-EnvFile $Server @($values.GetEnumerator() | ForEach-Object { "$($_.Key)=$($_.Value)" }) | Out-Null
    Set-Content -LiteralPath (Join-Path $Server.Dir 'shared' '.env.cloudflared') -Value 'TUNNEL_TOKEN=x'
}

if ($canMode) { Invoke-TestCase 'preflight with the backup profile names every missing variable and prints no value' {
    $server = New-Server 'preflight-backup'
    New-BackupRelease $server $sha
    Write-BackupEnv $server
    $ok = Invoke-ReleaseCommand $server @('preflight', $sha)
    Assert-Equal -Expected 0 -Actual $ok.Code -Because $ok.Output

    foreach ($name in 'BACKUP_REPOSITORY', 'BACKUP_S3_ACCESS_KEY', 'BACKUP_S3_SECRET_KEY', 'RESTIC_PASSWORD', 'BACKUP_PING_URL') {
        Write-BackupEnv $server @{ $name = '' }
        $result = Invoke-ReleaseCommand $server @('preflight', $sha)
        Assert-Equal -Expected 1 -Actual $result.Code -Because $name
        Assert-True ($result.Output.Contains($name)) "the message must name $name : $($result.Output)"
        Assert-True ($result.Output -notmatch 'marker-') "a value was printed: $($result.Output)"
    }

    foreach ($connection in 'Server=x;Database=portfolio;User Id=portfolio;Password=marker-db-pass',
        "Host=x;Database=portfolio;Username=portfolio;Password='marker-db-pass'",
        'Host=x;Database=portfolio;Username=portfolio') {
        Write-BackupEnv $server @{ PORTFOLIO_CONNECTION_STRING = $connection }
        $result = Invoke-ReleaseCommand $server @('preflight', $sha)
        Assert-Equal -Expected 1 -Actual $result.Code -Because $result.Output
        Assert-True ($result.Output -match 'PORTFOLIO_CONNECTION_STRING') $result.Output
        Assert-True ($result.Output -notmatch 'marker-') "a value was printed: $($result.Output)"
    }

    Write-BackupEnv $server @{ COMPOSE_PROFILES = 'edge'; RESTIC_PASSWORD = '' }
    Assert-Equal -Expected 0 -Actual (Invoke-ReleaseCommand $server @('preflight', $sha)).Code -Because 'the profile is off'
    $old = New-Server 'preflight-no-backup'
    New-FakeRelease $old $sha
    Write-BackupEnv $old @{ RESTIC_PASSWORD = '' }
    Assert-Equal -Expected 0 -Actual (Invoke-ReleaseCommand $old @('preflight', $sha)).Code -Because 'a release from before the backup'
} }

Remove-Item Env:FLOCK -ErrorAction SilentlyContinue
Remove-Item -LiteralPath $work -Recurse -Force -ErrorAction SilentlyContinue
exit (Complete-TestRun)
