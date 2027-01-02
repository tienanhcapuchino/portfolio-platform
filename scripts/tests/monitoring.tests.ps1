#Requires -Version 7
# Tests of the checks that run on GitHub against production (ADR-0049): the expiry of the domain and of the TLS
# certificates, and (backup-check) the comparison of a restored database with its manifest. No network: the answers of
# RDAP and of the servers are given.
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'assert.ps1')
. (Join-Path $PSScriptRoot '..' 'lib' 'common.ps1')
. (Join-Path $PSScriptRoot '..' 'probe' 'probe.ps1')

$root = Get-RepoRoot
$now = [datetimeoffset]'2027-01-02T00:00:00Z'
$noRdap = { param($domain) $null }
$rdap = { param($date) { param($domain) @{ events = @(@{ eventAction = 'registration'; eventDate = '2020-01-01T00:00:00Z' }, @{ eventAction = 'expiration'; eventDate = $date }) } }.GetNewClosure() }
$certificate = { param($days) { param($hostName) ([datetimeoffset]'2027-01-02T00:00:00Z').AddDays($days) }.GetNewClosure() }

function Invoke-Probe {
    param([scriptblock]$Rdap = $noRdap, [string]$Fallback = '2027-12-01', [scriptblock]$Certificate = (& $certificate 60))
    Invoke-ExternalProbe -Domain 'example.test' -Hosts 'example.test', 'admin.example.test' -FallbackExpiry $Fallback `
        -RdapQuery $Rdap -CertificateQuery $Certificate -Now $now
}

Invoke-TestCase 'a far expiry of the domain and of both certificates passes' {
    $result = Invoke-Probe
    Assert-Equal -Expected 0 -Actual $result.Failures.Count -Because ($result.Failures -join ' | ')
    Assert-Equal -Expected 3 -Actual $result.Lines.Count -Because ($result.Lines -join ' | ')
}

Invoke-TestCase 'RDAP is asked first; the variable is used only when RDAP has no date' {
    $result = Invoke-Probe -Rdap (& $rdap '2027-01-12T00:00:00Z') -Fallback '2030-01-01'
    Assert-Contains -Items $result.Failures -Pattern 'domain example\.test expires in 10 days'
}

Invoke-TestCase 'the domain line says where the date comes from, so that a wrong variable can be seen' {
    Assert-Contains -Items (Invoke-Probe -Rdap (& $rdap '2028-01-01T00:00:00Z')).Lines -Pattern 'domain example\.test .*from RDAP'
    Assert-Contains -Items (Invoke-Probe).Lines -Pattern 'domain example\.test .*from DOMAIN_EXPIRES_ON'
}

Invoke-TestCase 'a domain with less than 30 days left fails, 30 days passes' {
    Assert-Contains -Items (Invoke-Probe -Fallback '2027-01-31').Failures -Pattern 'in 29 days'
    Assert-Equal -Expected 0 -Actual (Invoke-Probe -Fallback '2027-02-01').Failures.Count
}

Invoke-TestCase 'no RDAP date and no readable variable fails, naming the variable' {
    foreach ($value in '', '01/12/2027', 'soon') {
        Assert-Contains -Items (Invoke-Probe -Fallback $value).Failures -Pattern 'DOMAIN_EXPIRES_ON'
    }
}

Invoke-TestCase 'a certificate with less than 14 days left fails for each host, 14 days passes' {
    $result = Invoke-Probe -Certificate (& $certificate 13)
    Assert-Equal -Expected 2 -Actual $result.Failures.Count -Because ($result.Failures -join ' | ')
    Assert-Equal -Expected 0 -Actual (Invoke-Probe -Certificate (& $certificate 14)).Failures.Count
}

Invoke-TestCase 'a host that cannot be checked is a failure and does not hide the next one' {
    $broken = { param($hostName) if ($hostName -eq 'example.test') { throw 'handshake failed' }; ([datetimeoffset]'2027-01-02T00:00:00Z').AddDays(60) }
    $result = Invoke-Probe -Certificate $broken
    Assert-Equal -Expected 1 -Actual $result.Failures.Count -Because ($result.Failures -join ' | ')
    Assert-Contains -Items $result.Failures -Pattern 'example\.test: handshake failed'
    Assert-Contains -Items $result.Lines -Pattern 'admin\.example\.test.*60 days'
}

Invoke-TestCase 'external-probe.yml runs weekly and by hand, reads only, and passes the variable' {
    $text = Get-Content -LiteralPath (Join-Path $root '.github' 'workflows' 'external-probe.yml') -Raw
    Assert-True ($text -match "(?m)^\s+- cron: '0 1 \* \* 1'") 'Monday 08:00 in Viet Nam'
    Assert-True ($text -match '(?m)^  workflow_dispatch:') 'by hand too'
    Assert-True ($text -match '(?s)permissions:\s+contents: read') 'read only'
    Assert-True ($text -match 'DOMAIN_EXPIRES_ON: \$\{\{ vars\.DOMAIN_EXPIRES_ON \}\}') 'the variable'
    Assert-True ($text -notmatch 'secrets\.') 'the probe needs no secret'
    Assert-True ($text -match '(?m)^        run: pwsh -NoProfile -File scripts/probe/external-probe\.ps1\s*$') 'the step runs the probe'
}

# --- backup-check ----------------------------------------------------------------------------

. (Join-Path $PSScriptRoot '..' 'backup' 'compare.ps1')

$work = Join-Path ([System.IO.Path]::GetTempPath()) "portfolio-check-tests-$PID"
New-Item -ItemType Directory -Force -Path $work | Out-Null

# Fake restic and docker: record every call and answer with what the test set in the environment.
Set-Content -LiteralPath (Join-Path $work 'restic.ps1') -Value @'
Add-Content -LiteralPath $env:FAKE_LOG -Value "restic $args"
$line = "$args"
if ($env:FAKE_FAIL -and $line -like "*$($env:FAKE_FAIL)*") { Write-Output 'Get "https://acc123.r2.example/bucket-name/config": fake failure'; exit 1 }
if ($args[0] -eq 'snapshots') {
    $time = if ($line -like '*--tag media*' -and $env:FAKE_MEDIA_TIME) { $env:FAKE_MEDIA_TIME } else { $env:FAKE_TIME }
    if ($env:FAKE_NO_SNAPSHOT) { '[]' } else { "[{`"short_id`":`"0123abcd`",`"time`":`"$time`"}]" }
}
elseif ($args[0] -eq 'restore') {
    $target = $args[[array]::IndexOf($args, '--target') + 1]
    New-Item -ItemType Directory -Force -Path $target | Out-Null
    Set-Content -LiteralPath (Join-Path $target 'portfolio.dump') -Value 'dump'
    Set-Content -LiteralPath (Join-Path $target 'manifest.json') -Value $env:FAKE_MANIFEST
}
elseif ($args[0] -eq 'ls') {
    # Like "restic ls --json": one object per line, the snapshot first.
    '{"struct_type":"snapshot"}'
    '{"struct_type":"node","type":"dir","path":"/media/portfolio-media/media"}'
    '{"struct_type":"node","type":"file","path":"/media/.rustfs.sys/format.json"}'
    if (-not $env:FAKE_NO_MEDIA) { '{"struct_type":"node","type":"file","path":"/media/portfolio-media/media/a.webp/xl.meta"}' }
}
exit 0
'@
Set-Content -LiteralPath (Join-Path $work 'docker.ps1') -Value @'
Add-Content -LiteralPath $env:FAKE_LOG -Value "docker $args"
$line = "$args"
if ($line -like '*ALTER SYSTEM*' -and $env:FAKE_QUIET_ERROR) { exit 1 }
if ($line -like '*pg_restore*' -and $env:FAKE_RESTORE_ERROR) { Write-Output 'ERROR: COPY failed, line 3: "visitor@example.com"'; exit 1 }
if ($line -like '*psql*') { $env:FAKE_COUNTS -split ';' | ForEach-Object { $_ -replace '=', "`t" } }
exit 0
'@

function Invoke-Check {
    param([hashtable]$Set = @{})
    $log = Join-Path $work "calls-$([guid]::NewGuid()).txt"
    $values = @{
        FAKE_LOG      = $log
        FAKE_TIME     = [datetimeoffset]::UtcNow.AddHours(-2).ToString('o')
        FAKE_MANIFEST = '{"createdAt": "x", "rows": {"admin_account": 1, "projects": 3}}'
        FAKE_COUNTS   = 'admin_account=1;projects=3'
    }
    foreach ($entry in $Set.GetEnumerator()) { $values[$entry.Key] = $entry.Value }
    try {
        foreach ($entry in $values.GetEnumerator()) { Set-Item "Env:$($entry.Key)" $entry.Value }
        $output = pwsh -NoProfile -File (Join-Path $root 'scripts' 'backup' 'check-restore.ps1') -Container 'pg' `
            -Restic (Join-Path $work 'restic.ps1') -Docker (Join-Path $work 'docker.ps1') 2>&1
        [pscustomobject]@{ Code = $LASTEXITCODE; Output = ($output -join "`n"); Calls = @(if (Test-Path $log) { Get-Content $log }) }
    }
    finally { foreach ($name in @($values.Keys)) { Remove-Item "Env:$name" -ErrorAction SilentlyContinue } }
}

Invoke-TestCase 'the row counts must match table by table, in both directions' {
    $expected = @{ a = 1; b = 2 }
    Assert-Equal -Expected 0 -Actual @(Compare-RowCounts -Expected $expected -Actual @{ a = 1; b = 2 }).Count
    Assert-Contains -Items @(Compare-RowCounts -Expected $expected -Actual @{ a = 1; b = 1 }) -Pattern '^b: the row count differs from the manifest$'
    Assert-Contains -Items @(Compare-RowCounts -Expected $expected -Actual @{ a = 1 }) -Pattern '^b: missing'
    Assert-Contains -Items @(Compare-RowCounts -Expected $expected -Actual @{ a = 1; b = 2; c = 0 }) -Pattern '^c: not in the manifest'
    Assert-Contains -Items @(Compare-RowCounts -Expected @{} -Actual @{}) -Pattern 'no table'
}

Invoke-TestCase 'a good backup passes, reading the repository without a lock and printing tables and counts' {
    $run = Invoke-Check
    Assert-Equal -Expected 0 -Actual $run.Code -Because $run.Output
    Assert-True ($run.Output -match '(?m)^  projects: ok') $run.Output
    $restic = @($run.Calls | Where-Object { $_ -like 'restic *' })
    Assert-Equal -Expected 0 -Actual @($restic | Where-Object { $_ -notmatch '--no-lock' }).Count -Because 'the token of GitHub can only read'
    Assert-Contains -Items $restic -Pattern '^restic check .*--read-data-subset=5%'
    Assert-Contains -Items $run.Calls -Pattern 'pg_restore --no-owner --no-privileges --exit-on-error'
}

foreach ($case in @(
        @{ Name = 'an old snapshot'; Set = @{ FAKE_TIME = [datetimeoffset]::UtcNow.AddHours(-27).ToString('o') }; Pattern = 'older than 26 hours' }
        @{ Name = 'a row count that differs'; Set = @{ FAKE_COUNTS = 'admin_account=1;projects=2' }; Pattern = 'projects: the row count differs' }
        @{ Name = 'a media snapshot without a file of a bucket'; Set = @{ FAKE_NO_MEDIA = '1' }; Pattern = 'no file' }
        @{ Name = 'a repository check that fails'; Set = @{ FAKE_FAIL = 'check ' }; Pattern = 'restic check failed' }
        @{ Name = 'snapshots that cannot be listed'; Set = @{ FAKE_FAIL = 'snapshots' }; Pattern = 'could not be listed' }
        @{ Name = 'a repository without a snapshot'; Set = @{ FAKE_NO_SNAPSHOT = '1' }; Pattern = 'there is no db snapshot' }
        @{ Name = 'old media beside a fresh database'; Set = @{ FAKE_MEDIA_TIME = [datetimeoffset]::UtcNow.AddHours(-27).ToString('o') }; Pattern = 'media: the newest media snapshot is older' }
        @{ Name = 'a manifest without rows'; Set = @{ FAKE_MANIFEST = '{"createdAt": "x"}' }; Pattern = 'database: ' })) {
    Invoke-TestCase "$($case.Name) fails the check" {
        $run = Invoke-Check -Set $case.Set
        Assert-Equal -Expected 1 -Actual $run.Code -Because $run.Output
        Assert-True ($run.Output -match $case.Pattern) "expected '$($case.Pattern)': $($run.Output)"
    }
}

Invoke-TestCase 'an error of restic does not put the host or the bucket of the repository in the log' {
    $run = Invoke-Check -Set @{ FAKE_FAIL = 'snapshots'; RESTIC_REPOSITORY = 's3:https://acc123.r2.example/bucket-name' }
    Assert-Equal -Expected 1 -Actual $run.Code
    Assert-True ($run.Output.Contains('fake failure')) "the reason is kept: $($run.Output)"
    Assert-True (-not $run.Output.Contains('acc123') -and -not $run.Output.Contains('bucket-name')) $run.Output
}

Invoke-TestCase 'the public log names the tables and says whether they match, never how many rows they hold' {
    $manifest = '{"createdAt": "x", "rows": {"admin_account": 41357, "projects": 86420, "contact_messages": 97531}}'
    $good = Invoke-Check -Set @{ FAKE_MANIFEST = $manifest; FAKE_COUNTS = 'admin_account=41357;projects=86420;contact_messages=97531' }
    Assert-Equal -Expected 0 -Actual $good.Code -Because $good.Output
    $bad = Invoke-Check -Set @{ FAKE_MANIFEST = $manifest; FAKE_COUNTS = 'admin_account=41357;projects=13579' }
    Assert-Equal -Expected 1 -Actual $bad.Code -Because $bad.Output
    Assert-True ($bad.Output -match '(?m)^  admin_account: ok') $bad.Output
    Assert-True ($bad.Output -match 'projects: the row count differs') $bad.Output
    Assert-True ($bad.Output -match 'contact_messages: missing') $bad.Output
    Assert-True ($bad.Output -notmatch '(?m)^  (projects|contact_messages): ok') $bad.Output
    foreach ($output in $good.Output, $bad.Output) {
        Assert-True ($output -notmatch '41357|86420|97531|13579') $output
    }
}

Invoke-TestCase 'the server is told to log nothing before the restore: the runner prints the log of its containers' {
    $run = Invoke-Check
    Assert-Equal -Expected 0 -Actual $run.Code -Because $run.Output
    $quiet = -1; $restore = -1
    for ($i = 0; $i -lt $run.Calls.Count; $i++) {
        if ($run.Calls[$i] -match "log_min_messages = 'PANIC'.*log_min_error_statement = 'PANIC'.*pg_reload_conf") { $quiet = $i }
        if ($run.Calls[$i] -match ' pg_restore ') { $restore = $i }
    }
    Assert-True ($quiet -ge 0 -and $quiet -lt $restore) ($run.Calls -join ' | ')
    $failed = Invoke-Check -Set @{ FAKE_QUIET_ERROR = '1' }
    Assert-Equal -Expected 1 -Actual $failed.Code -Because $failed.Output
    Assert-Equal -Expected 0 -Actual @($failed.Calls | Where-Object { $_ -match ' pg_restore ' }).Count -Because 'no restore into a server that still logs'
}

Invoke-TestCase 'a failed restore prints no row of the database: the log of a public repository is public' {
    $run = Invoke-Check -Set @{ FAKE_RESTORE_ERROR = '1' }
    Assert-Equal -Expected 1 -Actual $run.Code -Because $run.Output
    Assert-True ($run.Output -match 'pg_restore failed') $run.Output
    Assert-True (-not $run.Output.Contains('visitor@example.com')) $run.Output
}

Invoke-TestCase 'backup-check.yml runs weekly on main with its own environment, pinned restic and pings' {
    $text = (Get-Content -LiteralPath (Join-Path $root '.github' 'workflows' 'backup-check.yml') -Raw) -replace "`r", ''
    Assert-True ($text -match "(?m)^\s+- cron: '0 22 \* \* 6'") 'Sunday 05:00 in Viet Nam'
    # The newest snapshot allowed is 26 hours old: the one of the night before must be older than that when the
    # check starts, or a failed night still passes.
    $hour = [int][regex]::Match($text, "cron: '0 (\d+) ").Groups[1].Value
    $night = [int][regex]::Match((Get-Content -LiteralPath (Join-Path $root 'deploy' 'backup' 'crontab') -Raw), '(?m)^30 (\d+) ').Groups[1].Value
    Assert-True ((24 + $hour - $night - 0.5) -gt 26) "the snapshot of the night before is only $(24 + $hour - $night - 0.5) hours old"
    Assert-True ($text -match '(?m)^  workflow_dispatch:') 'by hand too'
    Assert-True ($text -match '(?s)permissions:\s+contents: read') 'read only'
    Assert-True ($text -match "if: github\.ref == 'refs/heads/main'") 'only main gets the secrets'
    Assert-True ($text -match '(?m)^    environment: backup-check$') 'its own environment'
    Assert-True ($text -match '(?m)^        image: postgres:17-alpine@sha256:[0-9a-f]{64}$') 'PostgreSQL 17, pinned'
    $dockerfile = Get-Content -LiteralPath (Join-Path $root 'deploy' 'backup.Dockerfile') -Raw
    $pinned = [regex]::Match($dockerfile, 'sha256:([0-9a-f]{64}) (https://github\.com/restic/\S+)')
    Assert-True ($text.Contains($pinned.Groups[1].Value) -and $text.Contains($pinned.Groups[2].Value)) 'the same restic as the backup image, checked'
    Assert-True ($text -match '(?s)if: success\(\).*"\$BACKUP_CHECK_PING_URL"') 'ping when done'
    Assert-True ($text -match '(?s)if: failure\(\) \|\| cancelled\(\).*"\$BACKUP_CHECK_PING_URL/fail"') 'ping /fail, also after the time limit'
}

Remove-Item -LiteralPath $work -Recurse -Force -ErrorAction SilentlyContinue
exit (Complete-TestRun)
