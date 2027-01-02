#Requires -Version 7
# Tests of the nightly backup (ADR-0049): the scripts of deploy/backup run here in bash (Git Bash on Windows) with fake
# pg_dump, pg_restore, psql, restic, wget, flock, df and supercronic that record every call, then the Compose service,
# the image and the lists that build and publish it. Needs bash and the docker CLI (compose config only). No network,
# no database, no container.
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'assert.ps1')
. (Join-Path $PSScriptRoot '..' 'lib' 'common.ps1')
. (Join-Path $PSScriptRoot '..' 'lib' 'compose-rules.ps1')

$root = Get-RepoRoot
$deploy = Join-Path $root 'deploy'
$scripts = Join-Path $deploy 'backup'
$bash = (Get-Command bash -ErrorAction Stop).Source
$utf8 = [System.Text.UTF8Encoding]::new($false)

function ConvertTo-BashPath {
    param([string]$Path)
    if ($IsWindows) { return (& $bash -c 'cygpath -u "$1"' _ $Path).Trim() }
    $Path
}

$work = Join-Path ([System.IO.Path]::GetTempPath()) "portfolio-backup-tests-$PID"
$shim = Join-Path $work 'bin'
New-Item -ItemType Directory -Force -Path $shim | Out-Null

function Add-Shim {
    param([string]$Name, [string]$Body)
    $file = Join-Path $shim $Name
    [System.IO.File]::WriteAllText($file, (("#!/usr/bin/env bash`n" + $Body + "`n") -replace "`r", ''), $utf8)
    if (-not $IsWindows) { chmod +x $file }
}

Add-Shim 'psql' @'
printf 'psql %s PGHOST=%s PGPORT=%s PGDATABASE=%s PGUSER=%s PGPASSWORD=%s\n' "$*" "$PGHOST" "$PGPORT" "$PGDATABASE" "$PGUSER" "${PGPASSWORD:+set}" >>"$SHIM_LOG"
[[ "${SHIM_FAIL:-}" == psql ]] && { echo 'psql: connection refused' >&2; exit 2; }
while IFS= read -r line; do
  printf '%s\n' "$line" >>"$SHIM_SQL"
  case "$line" in
    *pg_export_snapshot*) echo '00000003-0000001B-1' ;;
    *pg_tables*) [[ "${SHIM_FAIL:-}" == psql_count ]] && { echo 'psql: server closed the connection' >&2; exit 2; } ;;
    *__END__*) printf 'admin_account\t%s\nprofile\t1\nprojects\t3\n__END__\n' "${SHIM_ADMINS:-1}" ;;
    '\q') [[ "${SHIM_FAIL:-}" == psql_commit ]] && exit 3; exit 0 ;;
  esac
done
exit 0
'@

Add-Shim 'pg_dump' @'
printf 'pg_dump %s\n' "$*" >>"$SHIM_LOG"
[[ "${SHIM_FAIL:-}" == pg_dump ]] && { echo "pg_dump: error for password $PGPASSWORD" >&2; exit 1; }
for arg in "$@"; do [[ "$arg" == --file=* ]] && echo dump >"${arg#--file=}"; done
exit 0
'@

Add-Shim 'pg_restore' @'
printf 'pg_restore %s\n' "$*" >>"$SHIM_LOG"
if [[ "$*" == *--file=-* ]]; then
  echo '-- RESTORED-FROM-DUMP'
  [[ "${SHIM_FAIL:-}" == pg_restore ]] && exit 1
  exit 0
fi
echo '215; 1259 16385 TABLE public projects portfolio'
[[ "${SHIM_FAIL:-}" == empty_dump ]] || echo '3001; 0 16385 TABLE DATA public projects portfolio'
exit 0
'@

Add-Shim 'restic' @'
if [[ "$1" == -o ]]; then printf 'option %s %s\n' "$2" "$3" >>"$SHIM_LOG"; shift 2; fi
printf 'restic %s\n' "$*" >>"$SHIM_LOG"
if [[ "${SHIM_FAIL:-}" == restic_media && "$*" == *'--tag media'* ]]; then exit 1; fi
if [[ "${SHIM_FAIL:-}" == "restic_$1" ]]; then
  echo "restic $1 failed: $RESTIC_PASSWORD $AWS_ACCESS_KEY_ID $AWS_SECRET_ACCESS_KEY $PORTFOLIO_CONNECTION_STRING $BACKUP_PING_URL" >&2
  exit 1
fi
case "$1" in
  dump) [[ "${*: -1}" == */manifest.json ]] && echo '{"rustfsImage": "rustfs/rustfs:1.1.0@sha256:abc", "rows": {}}' || echo dump ;;
  ls) echo 'snapshot 0123abcd'; echo '/media'; echo '/media/.rustfs.sys'; echo '/media/.rustfs.sys/format.json'; echo '/media/portfolio-media'; [[ -n "${SHIM_EMPTY:-}" ]] || echo '/media/portfolio-media/a.webp' ;;
esac
if [[ "$1" == backup && "$*" == *'--tag db'* ]]; then cp "${*: -1}/manifest.json" "$SHIM_MANIFEST"; fi
exit 0
'@

Add-Shim 'wget' @'
printf '%s\n' "$*" >>"$SHIM_PINGS"
exit 0
'@

Add-Shim 'flock' @'
[[ "${SHIM_FAIL:-}" == locked ]] && exit 1
exit 0
'@

Add-Shim 'df' @'
echo 'Filesystem 1024-blocks Used Available Capacity Mounted on'
echo "/dev/vda1 100 50 50 ${SHIM_DISK:-40}% /media"
'@

Add-Shim 'supercronic' @'
printf 'supercronic %s\n' "$*" >>"$SHIM_LOG"
'@

$password = 'db-Passw0rd-secret'
$baseEnvironment = @{
    PORTFOLIO_CONNECTION_STRING = "Host=host.docker.internal;Port=5432;Database=portfolio;Username=portfolio;Password=$password"
    RESTIC_REPOSITORY           = 's3:https://account.example/bucket'
    RESTIC_PASSWORD             = 'restic-secret-value'
    AWS_ACCESS_KEY_ID           = 'access-key-value'
    AWS_SECRET_ACCESS_KEY       = 'secret-key-value'
    BACKUP_PING_URL             = 'https://ping.example/backup-token'
    DISK_PING_URL               = 'https://ping.example/disk-token'
    BACKUP_RELEASE              = 'a' * 40
    BACKUP_RUSTFS_IMAGE         = 'rustfs/rustfs:1.1.0@sha256:abc'
}

$script:Run = 0
function Invoke-Backup {
    param([string]$Script = 'backup.sh', [hashtable]$Set = @{}, [switch]$EmptyMedia, [string[]]$Arguments = @())

    $script:Run++
    $dir = Join-Path $work "run$($script:Run)"
    New-Item -ItemType Directory -Force -Path (Join-Path $dir 'tmp'), (Join-Path $dir 'media') | Out-Null

    # A new rustfs already holds system files of its own; only files of a bucket are media.
    New-Item -ItemType Directory -Force -Path (Join-Path $dir 'media' '.rustfs.sys' 'config'), (Join-Path $dir 'media' 'portfolio-media') | Out-Null
    Set-Content -LiteralPath (Join-Path $dir 'media' '.rustfs.sys' 'config' 'format.json') -Value 'x'
    if (-not $EmptyMedia) { Set-Content -LiteralPath (Join-Path $dir 'media' 'portfolio-media' 'cover.webp') -Value 'x' }

    $environment = $baseEnvironment.Clone()
    $environment['BACKUP_WORK_DIR'] = ConvertTo-BashPath (Join-Path $dir 'tmp')
    $environment['BACKUP_MEDIA_DIR'] = ConvertTo-BashPath (Join-Path $dir 'media')
    $environment['BACKUP_RESTORE_DIR'] = ConvertTo-BashPath (Join-Path $dir 'media')
    foreach ($name in 'LOG', 'SQL', 'PINGS', 'MANIFEST') {
        $environment["SHIM_$name"] = ConvertTo-BashPath (Join-Path $dir "$($name.ToLowerInvariant()).txt")
    }
    foreach ($entry in $Set.GetEnumerator()) { $environment[$entry.Key] = $entry.Value }

    try {
        foreach ($entry in $environment.GetEnumerator()) { Set-Item "Env:$($entry.Key)" $entry.Value }
        $output = & $bash -c 'PATH="$1:$PATH" exec bash "${@:2}"' _ (ConvertTo-BashPath $shim) (ConvertTo-BashPath (Join-Path $scripts $Script)) @Arguments 2>&1
        $code = $LASTEXITCODE
    }
    finally {
        foreach ($name in @($environment.Keys) + 'SHIM_FAIL', 'SHIM_DISK', 'SHIM_ADMINS', 'SHIM_EMPTY') { Remove-Item "Env:$name" -ErrorAction SilentlyContinue }
    }

    $read = { param($file) if (Test-Path -LiteralPath $file) { @(Get-Content -LiteralPath $file) } else { @() } }
    [pscustomobject]@{
        Code     = $code
        Output   = ($output -join "`n")
        Calls    = @(& $read (Join-Path $dir 'log.txt'))
        Sql      = (& $read (Join-Path $dir 'sql.txt')) -join "`n"
        Pings    = @(& $read (Join-Path $dir 'pings.txt'))
        PingText = (& $read (Join-Path $dir 'pings.txt')) -join "`n"
        Manifest = (& $read (Join-Path $dir 'manifest.txt')) -join "`n"
        Dir      = $dir
    }
}

# --- backup.sh ---------------------------------------------------------------------------------

$ok = Invoke-Backup

Invoke-TestCase 'a backup dumps, checks the dump, uploads database and media, prunes by 7 days, checks and pings' {
    Assert-Equal -Expected 0 -Actual $ok.Code -Because $ok.Output
    $order = @('^psql ', '^pg_dump ', '^pg_restore --list', '^restic backup .*--host portfolio .*--tag db',
        '^restic backup .*--host portfolio .*--tag media', '^restic forget --host portfolio --keep-within 7d --prune', '^restic check --quiet$')
    $index = -1
    foreach ($pattern in $order) {
        $next = -1
        for ($i = $index + 1; $i -lt $ok.Calls.Count; $i++) { if ($ok.Calls[$i] -match $pattern) { $next = $i; break } }
        Assert-True ($next -ge 0) "no call '$pattern' after position $index. Calls: $($ok.Calls -join ' | ')"
        $index = $next
    }
    Assert-Equal -Expected 1 -Actual $ok.Pings.Count -Because $ok.PingText
    Assert-True ($ok.Pings[0] -match 'https://ping\.example/backup-token$') "unexpected ping: $($ok.PingText)"
    Assert-True (-not ($ok.Calls -match 'keep-daily')) 'keep-daily would drop the night snapshot after a manual run'
}

Invoke-TestCase 'the dump and the row counts use one snapshot, with the connection taken from the connection string' {
    Assert-True ([bool]($ok.Calls -match '^pg_dump .*--format=custom .*--snapshot=00000003-0000001B-1')) ($ok.Calls -join ' | ')
    Assert-True ([bool]($ok.Calls -match '^psql .*PGHOST=host\.docker\.internal PGPORT=5432 PGDATABASE=portfolio PGUSER=portfolio PGPASSWORD=set$')) ($ok.Calls -join ' | ')
    Assert-True ($ok.Sql -match 'REPEATABLE READ') 'the counts must be read in a repeatable read transaction'
    Assert-True (-not (($ok.Calls -join "`n").Contains($password))) 'the password must never be an argument'
}

Invoke-TestCase 'the manifest holds the time, the release, the rustfs image and the rows of every table' {
    $manifest = $ok.Manifest | ConvertFrom-Json -AsHashtable
    Assert-Equal -Expected ('a' * 40) -Actual $manifest['release']
    Assert-Equal -Expected 'rustfs/rustfs:1.1.0@sha256:abc' -Actual $manifest['rustfsImage']
    Assert-Equal -Expected 1 -Actual $manifest['rows']['profile']
    Assert-Equal -Expected 3 -Actual $manifest['rows']['projects']
    Assert-True ($ok.Manifest -match '"createdAt": ?"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z"') $ok.Manifest
}

Invoke-TestCase 'the dump does not stay on the container' {
    Assert-Equal -Expected 0 -Actual @(Get-ChildItem -LiteralPath (Join-Path $ok.Dir 'tmp') -Recurse -File -Filter '*.dump').Count
}

foreach ($failure in 'psql', 'psql_count', 'psql_commit', 'pg_dump', 'empty_dump', 'restic_unlock', 'restic_backup', 'restic_media', 'restic_forget', 'restic_check') {
    Invoke-TestCase "a failure of $failure ends non-zero and pings /fail only" {
        $run = Invoke-Backup -Set @{ SHIM_FAIL = $failure }
        Assert-True ($run.Code -ne 0) "exit code must not be 0. $($run.Output)"
        Assert-True ($run.PingText -match 'https://ping\.example/backup-token/fail') "no /fail ping: $($run.PingText)"
        Assert-True ($run.PingText -notmatch 'backup-token(\s|$)') "a failed run must not report success: $($run.PingText)"
        if ($failure -ne 'restic_forget' -and $failure -ne 'restic_check') {
            Assert-True (-not ($run.Calls -match '^restic forget')) 'nothing is forgotten when the run did not upload both parts'
        }
    }
}

Invoke-TestCase 'no password, key, connection string or ping address reaches the output or the ping body' {
    foreach ($failure in 'pg_dump', 'restic_backup') {
        $run = Invoke-Backup -Set @{ SHIM_FAIL = $failure }
        $bodies = $run.PingText -replace 'https://ping\.example/backup-token/fail', ''
        foreach ($secret in $password, 'restic-secret-value', 'access-key-value', 'secret-key-value', 'ping.example', 'Password=') {
            Assert-True (-not $run.Output.Contains($secret)) "the output holds '$secret': $($run.Output)"
            Assert-True (-not $bodies.Contains($secret)) "the ping body holds '$secret': $bodies"
        }
        Assert-True ($bodies.Contains('***')) "the ping body carries the redacted log: $bodies"
    }
}

Invoke-TestCase 'a stale lock of an interrupted run is removed before the upload' {
    Assert-True ([bool]($ok.Calls -match '^restic unlock --quiet$')) ($ok.Calls -join ' | ')
}

Invoke-TestCase 'an empty installation (no media file or no admin account) uploads and forgets nothing' {
    foreach ($run in (Invoke-Backup -EmptyMedia), (Invoke-Backup -Set @{ SHIM_ADMINS = '0' })) {
        Assert-True ($run.Code -ne 0) $run.Output
        Assert-True (-not ($run.Calls -match '^restic (backup|forget)')) "an empty snapshot would push the good ones out: $($run.Calls -join ' | ')"
        Assert-True ($run.PingText -match 'backup-token/fail') $run.PingText
    }
}

Invoke-TestCase 'restic keeps its temporary files small enough for the 64 MB tmpfs on a slow upload' {
    $writes = @($ok.Calls | Where-Object { $_ -match '^option s3\.connections=2 (backup|forget)$' })
    Assert-Equal -Expected 3 -Actual $writes.Count -Because ($ok.Calls -join ' | ')
    Assert-True ((Get-Content -LiteralPath (Join-Path $deploy 'backup.Dockerfile') -Raw) -match 'RESTIC_PACK_SIZE=8\b') 'packs of 8 MB'
}

Invoke-TestCase 'a full disk fails the run after the upload' {
    $run = Invoke-Backup -Set @{ SHIM_DISK = '86' }
    Assert-True ($run.Code -ne 0) $run.Output
    Assert-True ([bool]($run.Calls -match '^restic backup .*--tag media')) 'the backup is still made'
    Assert-True ($run.PingText -match 'backup-token/fail') $run.PingText
}

Invoke-TestCase 'a second run while one is going does nothing and pings nothing' {
    $run = Invoke-Backup -Set @{ SHIM_FAIL = 'locked' }
    Assert-True ($run.Code -ne 0) $run.Output
    Assert-Equal -Expected 0 -Actual $run.Calls.Count -Because ($run.Calls -join ' | ')
    Assert-Equal -Expected 0 -Actual $run.Pings.Count -Because $run.PingText
}

# --- restore.sh ------------------------------------------------------------------------------------

Invoke-TestCase 'a database restore replaces the tables and drops the sessions in one transaction' {
    $run = Invoke-Backup -Script 'restore.sh' -Arguments 'db', '0123abcd'
    Assert-Equal -Expected 0 -Actual $run.Code -Because $run.Output
    Assert-True ([bool]($run.Calls -match '^restic dump --host portfolio --tag db 0123abcd /tmp/dump/portfolio\.dump$')) ($run.Calls -join ' | ')
    Assert-True (-not (($run.Calls -join "`n").Contains($password))) 'the password must never be an argument'
    $sql = $run.Sql
    $order = 'BEGIN;', 'not the database of the portfolio', 'DROP TABLE IF EXISTS', 'RESTORED-FROM-DUMP', 'admin_session', 'COMMIT;'
    $at = -1
    foreach ($part in $order) {
        $next = $sql.IndexOf($part, $at + 1)
        Assert-True ($next -gt $at) "'$part' is not in order in the SQL: $sql"
        $at = $next
    }
    Assert-True ($sql.Contains('pending_logins')) $sql
}

Invoke-TestCase 'a dump that cannot be read to the end is never committed' {
    $run = Invoke-Backup -Script 'restore.sh' -Arguments 'db', 'latest' -Set @{ SHIM_FAIL = 'pg_restore' }
    Assert-True ($run.Code -ne 0) $run.Output
    Assert-True (-not $run.Sql.Contains('COMMIT')) "a partial restore was committed: $($run.Sql)"
}

Invoke-TestCase 'the check of a database snapshot reads it and writes nothing to the database' {
    $run = Invoke-Backup -Script 'restore.sh' -Arguments 'check-db', 'latest'
    Assert-Equal -Expected 0 -Actual $run.Code -Because $run.Output
    Assert-True ($run.Output.Contains('"rows"')) "the manifest is shown: $($run.Output)"
    Assert-Equal -Expected 0 -Actual @($run.Calls | Where-Object { $_ -like 'psql*' }).Count
}

Invoke-TestCase 'a media restore removes a stale lock and warns when another rustfs wrote the snapshot' {
    $same = Invoke-Backup -Script 'restore.sh' -Arguments 'check-media', 'latest'
    Assert-Equal -Expected 0 -Actual $same.Code -Because $same.Output
    Assert-True ([bool]($same.Calls -match '^restic unlock --quiet$')) ($same.Calls -join ' | ')
    Assert-True (-not $same.Output.Contains('WARNING')) $same.Output
    $other = Invoke-Backup -Script 'restore.sh' -Arguments 'check-media', 'latest' -Set @{ BACKUP_RUSTFS_IMAGE = 'rustfs/rustfs:9.9.9' }
    Assert-Equal -Expected 0 -Actual $other.Code -Because $other.Output
    Assert-True ($other.Output -match 'WARNING.*rustfs') $other.Output
}

Invoke-TestCase 'a media restore writes the snapshot over the volume and removes what it does not hold' {
    $run = Invoke-Backup -Script 'restore.sh' -Arguments 'media', '0123abcd'
    Assert-Equal -Expected 0 -Actual $run.Code -Because $run.Output
    Assert-True ([bool]($run.Calls -match '^restic restore 0123abcd:/media --host portfolio --tag media --target \S+ --delete')) ($run.Calls -join ' | ')
}

Invoke-TestCase 'a media snapshot without a file is refused, so that --delete never empties the volume' {
    foreach ($mode in 'check-media', 'media') {
        $run = Invoke-Backup -Script 'restore.sh' -Arguments $mode, 'latest' -Set @{ SHIM_EMPTY = '1' }
        Assert-True ($run.Code -ne 0) "$mode : $($run.Output)"
        Assert-Equal -Expected 0 -Actual @($run.Calls | Where-Object { $_ -like 'restic restore*' }).Count
    }
}

Invoke-TestCase 'restore.sh refuses another mode or an id that is not one' {
    foreach ($arguments in @('drop', 'latest'), @('db', '../x'), @('db', '--target=/')) {
        $run = Invoke-Backup -Script 'restore.sh' -Arguments $arguments
        Assert-True ($run.Code -ne 0) ($arguments -join ' ')
        Assert-Equal -Expected 0 -Actual $run.Calls.Count -Because ($run.Calls -join ' | ')
    }
}

# --- The restore drill (FR11.3) -------------------------------------------------------------------

Invoke-TestCase 'with RESTORE_READ_ONLY a restore never writes to the repository, so a read only key is enough' {
    foreach ($mode in 'check-db', 'db', 'check-media', 'media') {
        $run = Invoke-Backup -Script 'restore.sh' -Arguments $mode, 'latest' -Set @{ RESTORE_READ_ONLY = '1' }
        Assert-Equal -Expected 0 -Actual $run.Code -Because "$mode : $($run.Output)"
        Assert-Equal -Expected 0 -Actual @($run.Calls | Where-Object { $_ -like 'restic unlock*' }).Count -Because $mode
        $restic = @($run.Calls | Where-Object { $_ -like 'restic *' })
        Assert-Equal -Expected 0 -Actual @($restic | Where-Object { $_ -notmatch ' --no-lock$' }).Count -Because "$mode : $($restic -join ' | ')"
    }
}

$drillFile = Join-Path $deploy 'docker-compose.drill.yml'

Invoke-TestCase 'the drill stack shares nothing with the development or production stack' {
    $model = Get-ComposeModel -Files $drillFile
    Assert-Equal -Expected 'portfolio-drill' -Actual $model['name']
    $text = (ConvertTo-Json -InputObject $model -Depth 20 -Compress)
    Assert-True ($text -notmatch 'portfolio_mediadata|portfolio_seqdata|host-gateway|host\.docker\.internal|"ports"') $text
    foreach ($network in $model['networks'].Values) { Assert-True ($network['name'] -like 'portfolio-drill*') 'its own network' }
    foreach ($volume in $model['volumes'].Values) { Assert-True ($volume['name'] -like 'portfolio-drill*') 'its own volumes' }
    foreach ($entry in $model['services'].GetEnumerator()) {
        Assert-True (-not $entry.Value.Contains('ports')) "$($entry.Key) publishes a port"
        $fixed = @($entry.Value['networks'].Values | Where-Object { $_ -and $_['ipv4_address'] })
        Assert-Equal -Expected 0 -Actual $fixed.Count -Because "$($entry.Key) has a fixed address"
    }
    $real = (Get-ComposeModel -Files (Join-Path $deploy 'docker-compose.yml'))['services']
    Assert-Equal -Expected $real['rustfs']['image'] -Actual $model['services']['rustfs']['image'] -Because 'the rustfs that wrote the files'
    Assert-Equal -Expected '1' -Actual "$($model['services']['backup']['environment']['RESTORE_READ_ONLY'])"
    Assert-Equal -Expected 'service_healthy' -Actual $model['services']['migrator']['depends_on']['db']['condition'] -Because 'not before the database answers'
    Assert-True ($model['services']['db']['environment']['POSTGRES_USER'] -ne 'portfolio') 'the migrator refuses a superuser'
    Assert-True (($model['services']['db']['volumes'] | ConvertTo-Json -Depth 5) -match 'init-loaddb\.sql') 'the role of the application, without rights'
    Assert-Equal -Expected ($real['rustfs']['healthcheck']['test'] -join ' ') -Actual ($model['services']['rustfs']['healthcheck']['test'] -join ' ')
}

Invoke-TestCase 'the drill file satisfies every rule of the repository, and the check of the Compose files runs it' {
    $violations = @(Test-ComposeModel -Model (Get-ComposeModel -Files $drillFile))
    Assert-Equal -Expected 0 -Actual $violations.Count -Because ($violations -join ' | ')
    $check = Get-Content -LiteralPath (Join-Path $root 'scripts' 'checks' 'compose-rules.ps1') -Raw
    Assert-True ($check -match 'docker-compose\.drill\.yml') 'registered'
}

# The compose check reads files with --no-interpolate. The Linux runner then counts the colon of "${NAME:?message}"
# as a separator of the short mount form ("too many colons"); Docker Desktop on Windows does not.
Invoke-TestCase 'no mount of a Compose file uses the short form around a variable with a default or a message' {
    $short = foreach ($file in Get-ChildItem -LiteralPath (Join-Path $root 'deploy') -Filter '*compose*.y*ml') {
        Get-Content -LiteralPath $file.FullName | Where-Object { $_ -match '^\s*-\s+["'']?\$\{[A-Za-z_]+:?[?\-][^}]*\}[^:]*:/' } |
            ForEach-Object { "$($file.Name): $($_.Trim())" }
    }
    Assert-Equal -Expected 0 -Actual @($short).Count -Because (@($short) -join ' | ')
}

Invoke-TestCase 'the drill gives back the variables of the shell it borrows' {
    $text = Get-Content -LiteralPath (Join-Path $root 'scripts' 'restore-drill.ps1') -Raw
    Assert-True ($text -match '(?s)function Restore-DrillVariables.*\$previous') 'PORTFOLIO_CONNECTION_STRING and the others may be set already'
}

Invoke-TestCase 'restore-drill.ps1 removes only the drill project and prints no secret' {
    $text = Get-Content -LiteralPath (Join-Path $root 'scripts' 'restore-drill.ps1') -Raw
    Assert-True ($text -match "'--project-name', 'portfolio-drill'") 'every compose call is bound to the drill project'
    Assert-True ($text -notmatch "'--project-name', 'portfolio'") 'never the real project'
    Assert-True ($text -match "'down', '--volumes'") 'the restored data does not stay on the machine'
    Assert-True ($text -notmatch 'Write-Host[^\n]*\$env:(RESTIC_PASSWORD|BACKUP_S3|BACKUP_REPOSITORY|DRILL_)') 'no value is printed'
}

# The drill runs here against a fake docker on PATH: the order of its steps and its cleaning up.
function Invoke-DrillScript {
    param([string]$FailMatch = '', [switch]$Keep, [switch]$Remove)
    $dir = Join-Path $work "drill-$([guid]::NewGuid())"
    New-Item -ItemType Directory -Force -Path (Join-Path $dir 'bin'), (Join-Path $dir 'repo') | Out-Null
    Set-Content -LiteralPath (Join-Path $dir 'bin' 'docker.ps1') -Value @'
Add-Content -LiteralPath $env:FAKE_LOG -Value "$args"
$line = "$args"
if ($env:FAKE_FAIL -and $line -like "*$($env:FAKE_FAIL)*") { exit 1 }
if ($line -like '*api/public/projects*') { '[{"id":"1","slug":"first-case"}]' }
if ($line -like '*SELECT id FROM media*') { '0b9d6f0a-0000-0000-0000-000000000001' }
exit 0
'@
    $path = $env:PATH
    try {
        $env:PATH = (Join-Path $dir 'bin') + [System.IO.Path]::PathSeparator + $path
        $env:FAKE_LOG = Join-Path $dir 'calls.txt'
        $env:FAKE_FAIL = $FailMatch
        $env:RESTIC_PASSWORD = 'marker-restic-drill'
        $arguments = @('-NoProfile', '-File', (Join-Path $root 'scripts' 'restore-drill.ps1'), '-LocalRepository', (Join-Path $dir 'repo'))
        if ($Keep) { $arguments += '-Keep' }
        if ($Remove) { $arguments = @('-NoProfile', '-File', (Join-Path $root 'scripts' 'restore-drill.ps1'), '-Remove') }
        $output = & (Get-Process -Id $PID).Path @arguments 2>&1
        [pscustomobject]@{ Code = $LASTEXITCODE; Output = ($output -join "`n"); Calls = @(Get-Content -LiteralPath $env:FAKE_LOG) }
    }
    finally {
        $env:PATH = $path
        foreach ($name in 'FAKE_LOG', 'FAKE_FAIL', 'RESTIC_PASSWORD') { Remove-Item "Env:$name" -ErrorAction SilentlyContinue }
    }
}

Invoke-TestCase 'the drill restores into its own stack, opens three addresses, times itself and removes everything' {
    $run = Invoke-DrillScript
    Assert-Equal -Expected 0 -Actual $run.Code -Because $run.Output
    Assert-Equal -Expected 0 -Actual @($run.Calls | Where-Object { $_ -notlike 'compose --project-name portfolio-drill *' }).Count -Because ($run.Calls -join ' | ')
    $order = 'down --volumes', 'build', 'check-db latest', 'check-media latest', '-T backup db latest', '-T backup media latest',
        'up --detach --wait rustfs api web', 'http://127.0.0.1:3000/$', 'projects/first-case', '00000001.webp', 'down --volumes'
    $at = -1
    foreach ($pattern in $order) {
        $next = -1
        for ($i = $at + 1; $i -lt $run.Calls.Count; $i++) { if ($run.Calls[$i] -match $pattern) { $next = $i; break } }
        Assert-True ($next -gt $at) "no '$pattern' after position $at : $($run.Calls -join ' | ')"
        $at = $next
    }
    Assert-True ($run.Output -match 'Total: .* The drill passed\.') $run.Output
    Assert-True (-not $run.Output.Contains('marker-restic-drill')) $run.Output
}

Invoke-TestCase 'a drill that fails says so and still removes the restored data; -Keep leaves it and says how to remove it' {
    $run = Invoke-DrillScript -FailMatch 'backup media'
    Assert-True ($run.Code -ne 0) $run.Output
    Assert-True ($run.Output -match 'THE DRILL FAILED') $run.Output
    Assert-True ($run.Calls[-1] -match 'down --volumes') ($run.Calls -join ' | ')
    $kept = Invoke-DrillScript -Keep
    Assert-Equal -Expected 1 -Actual @($kept.Calls | Where-Object { $_ -match 'down --volumes' }).Count -Because 'only the leftover of before'
    Assert-True ($kept.Output -match 'restore-drill\.ps1 -Remove') $kept.Output
    # Without the compose file of the drill, "down --volumes" run in deploy/ would take the volumes of development.
    Assert-True ($kept.Output -notmatch 'docker compose') $kept.Output
}

Invoke-TestCase '-Remove takes the kept drill away with its own compose file, and every call leaves deploy/.env unread' {
    $run = Invoke-DrillScript -Remove
    Assert-Equal -Expected 0 -Actual $run.Code -Because $run.Output
    Assert-Equal -Expected 1 -Actual $run.Calls.Count -Because ($run.Calls -join ' | ')
    Assert-True ($run.Calls[0] -match '^compose --project-name portfolio-drill .*--env-file \S+ --file \S*docker-compose\.drill\.yml --profile tool down --volumes') $run.Calls[0]
}

Invoke-TestCase 'restored data that could not be removed makes the drill fail' {
    $run = Invoke-DrillScript -FailMatch 'down --volumes'
    Assert-True ($run.Code -ne 0) $run.Output
}

# --- disk.sh and start.sh ------------------------------------------------------------------------

Invoke-TestCase 'the disk check pings when under the limit and /fail when over it (default 85)' {
    $under = Invoke-Backup -Script 'disk.sh' -Set @{ SHIM_DISK = '85' }
    Assert-Equal -Expected 0 -Actual $under.Code -Because $under.Output
    Assert-True ($under.PingText -match 'disk-token(\s|$)') $under.PingText
    $over = Invoke-Backup -Script 'disk.sh' -Set @{ SHIM_DISK = '86' }
    Assert-True ($over.Code -ne 0) $over.Output
    Assert-True ($over.PingText -match 'disk-token/fail') $over.PingText
    $raised = Invoke-Backup -Script 'disk.sh' -Set @{ SHIM_DISK = '86'; BACKUP_DISK_MAX_PERCENT = '90' }
    Assert-Equal -Expected 0 -Actual $raised.Code -Because $raised.Output
}

Invoke-TestCase 'the disk check without an address pings nothing and still fails on a full disk' {
    $run = Invoke-Backup -Script 'disk.sh' -Set @{ SHIM_DISK = '99'; DISK_PING_URL = '' }
    Assert-True ($run.Code -ne 0) $run.Output
    Assert-Equal -Expected 0 -Actual $run.Pings.Count -Because $run.PingText
}

Invoke-TestCase 'the container stops, naming the variable of the env file and no value, when one is missing' {
    $names = @{
        RESTIC_REPOSITORY     = 'BACKUP_REPOSITORY'
        RESTIC_PASSWORD       = 'RESTIC_PASSWORD'
        AWS_ACCESS_KEY_ID     = 'BACKUP_S3_ACCESS_KEY'
        AWS_SECRET_ACCESS_KEY = 'BACKUP_S3_SECRET_KEY'
        BACKUP_PING_URL       = 'BACKUP_PING_URL'
    }
    foreach ($pair in $names.GetEnumerator()) {
        $run = Invoke-Backup -Script 'start.sh' -Set @{ $pair.Key = '' }
        Assert-True ($run.Code -ne 0) "start.sh must fail without $($pair.Key)"
        Assert-True ($run.Output.Contains($pair.Value)) "the message must name $($pair.Value): $($run.Output)"
        Assert-True (-not ($run.Calls -match '^supercronic')) 'the scheduler must not start'
        Assert-True (-not $run.Output.Contains($password)) $run.Output
    }
}

Invoke-TestCase 'with every variable the container starts the scheduler with the crontab' {
    $run = Invoke-Backup -Script 'start.sh' -Set @{ DISK_PING_URL = '' }
    Assert-Equal -Expected 0 -Actual $run.Code -Because $run.Output
    Assert-True ([bool]($run.Calls -match '^supercronic .*/crontab$')) ($run.Calls -join ' | ')
}

Invoke-TestCase 'the crontab runs the backup at 19:30 UTC (02:30 in Vietnam) and the disk check every hour' {
    $lines = @(Get-Content -LiteralPath (Join-Path $scripts 'crontab') | Where-Object { $_ -and -not $_.StartsWith('#') })
    Assert-Equal -Expected '30 19 * * * /opt/backup/backup.sh|0 * * * * /opt/backup/disk.sh' -Actual ($lines -join '|')
}

Invoke-TestCase 'the scripts are valid bash with Unix line endings' {
    foreach ($file in Get-ChildItem -LiteralPath $scripts) {
        Assert-True (-not ([System.IO.File]::ReadAllBytes($file.FullName) -contains 13)) "$($file.Name) must use LF"
        if ($file.Extension -eq '.sh') {
            & $bash -n (ConvertTo-BashPath $file.FullName)
            Assert-Equal -Expected 0 -Actual $LASTEXITCODE -Because "$($file.Name) does not parse"
        }
    }
}

# --- Compose, image and the lists that publish it ----------------------------------------------

$services = (Get-ComposeModel -Files (Join-Path $deploy 'docker-compose.yml'))['services']

Invoke-TestCase 'the backup service is optional, closed, bounded and reads the media volume only' {
    $backup = $services['backup']
    Assert-True ($null -ne $backup) 'docker-compose.yml has no service backup'
    Assert-Equal -Expected 'backup' -Actual ($backup['profiles'] -join ',')
    Assert-Equal -Expected '172.30.0.15' -Actual $backup['networks']['portfolio']['ipv4_address']
    Assert-Equal -Expected '256m' -Actual $backup['mem_limit']
    Assert-True ($backup['read_only']) 'read only file system'
    Assert-True (-not $backup.Contains('ports')) 'no port'
    Assert-Equal -Expected 'unless-stopped' -Actual $backup['restart']
    $media = @($backup['volumes'] | Where-Object { $_['target'] -eq '/media' })
    Assert-Equal -Expected 1 -Actual $media.Count
    Assert-Equal -Expected 'mediadata' -Actual $media[0]['source']
    Assert-True ([bool]$media[0]['read_only']) 'the media volume must be read only'
    # Without it Docker copies the folders /media of the image into an empty volume, owned by root: rustfs cannot write.
    Assert-True ([bool]$media[0]['volume']['nocopy']) 'nothing of the image may be copied into the media volume'
    # The base image declares a volume for a database it never runs here; a tmpfs keeps Docker from creating one.
    Assert-True ([bool](@($backup['tmpfs']) -match '^/var/lib/postgresql/data')) 'the volume of the base image must be a tmpfs'
    $real = (Get-ComposeModel -Files (Join-Path $deploy 'docker-compose.yml'))['services']
    Assert-Equal -Expected $real['rustfs']['image'] -Actual $backup['environment']['BACKUP_RUSTFS_IMAGE'] -Because 'the manifest names the rustfs version that wrote the files'
}

Invoke-TestCase 'the backup secrets reach the backup service only' {
    foreach ($name in 'RESTIC_PASSWORD', 'BACKUP_S3_ACCESS_KEY', 'BACKUP_S3_SECRET_KEY', 'BACKUP_PING_URL', 'DISK_PING_URL') {
        Assert-Equal -Expected 'backup' -Actual ($script:SecretVariables[$name] -join ',') -Because $name
    }
    Assert-Equal -Expected 2816 -Actual $script:StackMemoryLimitMb -Because 'raised by 256 MB for the backup container (ADR-0049)'
}

Invoke-TestCase 'the backup image pins its downloads by checksum, drops gosu and does not run as root' {
    $text = Get-Content -LiteralPath (Join-Path $deploy 'backup.Dockerfile') -Raw
    Assert-True ($text -match '(?m)^FROM postgres:17-alpine@sha256:[0-9a-f]{64}') 'the PostgreSQL 17 image, pinned'
    Assert-Equal -Expected 2 -Actual @([regex]::Matches($text, '(?m)^ADD --checksum=sha256:[0-9a-f]{64} https://github\.com/')).Count
    Assert-True ($text -match 'rm [^\n]*/usr/local/bin/gosu') 'gosu is not used and only brings findings to the scan'
    Assert-Equal -Expected '10001:10001' -Actual @([regex]::Matches($text, '(?m)^USER\s+(\S+)'))[-1].Groups[1].Value -Because 'the uid that owns the files of rustfs'
}

Invoke-TestCase 'the backup image is built, scanned, published, named in release.env and cleaned up like the others' {
    $workflow = (Get-Content -LiteralPath (Join-Path $root '.github' 'workflows' 'test.yml') -Raw) -replace "`r", ''
    # deploy.yml runs the workflow of main for older commits too, so the list follows the Dockerfiles of the commit.
    Assert-True ($workflow -match 'images=''\["web","admin","api","migrator","tools"\]''') 'the images every commit has'
    Assert-True ($workflow -match '\[\[ -f deploy/backup\.Dockerfile \]\]') 'backup only when the commit has it'
    Assert-Equal -Expected 2 -Actual @([regex]::Matches($workflow, 'image: \$\{\{ fromJSON\(needs\.prepare\.outputs\.images\) \}\}')).Count -Because 'build and scan'
    Assert-True ($workflow -match 'for name in \$\(jq -r ''\.\[\]'' <<<"\$IMAGES"\); do') 'publish loop'
    foreach ($file in 'scripts/deploy/lib/release.ps1', 'scripts/deploy/prune-ghcr.ps1') {
        Assert-True ((Get-Content -LiteralPath (Join-Path $root $file) -Raw) -match "'tools', 'backup'") $file
    }
}

Remove-Item -LiteralPath $work -Recurse -Force -ErrorAction SilentlyContinue
exit (Complete-TestRun)
