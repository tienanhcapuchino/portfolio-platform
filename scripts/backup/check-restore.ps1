#Requires -Version 7
<#
.SYNOPSIS
  Restores the newest backup into a throw-away PostgreSQL and compares it with its manifest (FR11.2, ADR-0049).
  Run by backup-check.yml; RESTIC_REPOSITORY, RESTIC_PASSWORD and the S3 keys (read only) come from the environment.
.DESCRIPTION
  The log of this repository is public: only table names and whether they match are printed, never a row count and
  never the output of pg_restore or psql, which can quote rows. Every restic call uses --no-lock, because the token can only read.
#>
param(
    [Parameter(Mandatory)][string]$Container,
    [string]$Restic = 'restic',
    [string]$Docker = 'docker',
    [int]$MaximumAgeHours = 26
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'compare.ps1')

# An S3 error quotes the address in a form that the secret masking of GitHub does not match: the host and the bucket
# are taken out before anything is printed.
function Hide-Repository {
    param([string]$Text)
    if ("$env:RESTIC_REPOSITORY" -match '^s3:https?://([^/]+)/(.+)$') {
        $Text = $Text.Replace($Matches[1], '***').Replace($Matches[2].TrimEnd('/'), '***')
    }
    $Text
}

function Invoke-Restic {
    param([string[]]$Arguments, [string]$Failure)
    $output = & $Restic @Arguments --no-lock --no-cache 2>&1
    if ($LASTEXITCODE -ne 0) {
        $output | ForEach-Object { Write-Host (Hide-Repository "$_") }
        throw $Failure
    }
    # Warnings come on stderr: they are not part of the answer.
    $output | Where-Object { $_ -isnot [System.Management.Automation.ErrorRecord] }
}

# The output is returned, never printed: it can hold rows of the database.
function Invoke-InContainer {
    param([string[]]$Arguments, [string]$Failure)
    $output = & $Docker @Arguments 2>&1
    if ($LASTEXITCODE -ne 0) { throw $Failure }
    $output
}

function Get-FreshSnapshot {
    param([string]$Tag)
    $json = Invoke-Restic @('snapshots', '--json', '--host', 'portfolio', '--tag', $Tag) "the $Tag snapshots could not be listed"
    $newest = @(($json -join "`n") | ConvertFrom-Json) | Sort-Object { [datetimeoffset]$_.time } | Select-Object -Last 1
    if (-not $newest) { throw "there is no $Tag snapshot" }
    $age = [datetimeoffset]::UtcNow - [datetimeoffset]$newest.time
    Write-Host "newest $Tag snapshot: $($newest.short_id), $([int]$age.TotalHours) hours old"
    if ($age.TotalHours -ge $MaximumAgeHours) { throw "the newest $Tag snapshot is older than $MaximumAgeHours hours" }
    $newest.short_id
}

$work = Join-Path ([System.IO.Path]::GetTempPath()) "backup-check-$PID"
$failures = [System.Collections.Generic.List[string]]::new()
try {
    try {
        $id = Get-FreshSnapshot 'db'
        $null = Invoke-Restic @('restore', "${id}:/tmp/dump", '--target', $work) 'the dump could not be read from the repository'
        $manifest = Get-Content -LiteralPath (Join-Path $work 'manifest.json') -Raw | ConvertFrom-Json -AsHashtable

        # A failed COPY makes the server log the row itself, and the GitHub runner prints the log of a service container.
        $null = Invoke-InContainer @('exec', $Container, 'psql', '-q', '-v', 'ON_ERROR_STOP=1', '-U', 'postgres',
            '-c', "ALTER SYSTEM SET log_min_messages = 'PANIC'", '-c', "ALTER SYSTEM SET log_min_error_statement = 'PANIC'",
            '-c', 'SELECT pg_reload_conf()') 'the server log could not be switched off; nothing was restored'
        $null = Invoke-InContainer @('cp', (Join-Path $work 'portfolio.dump'), "${Container}:/tmp/portfolio.dump") 'the dump could not be copied'
        $null = Invoke-InContainer @('exec', $Container, 'createdb', '-U', 'postgres', 'check') 'createdb failed'
        $null = Invoke-InContainer @('exec', $Container, 'pg_restore', '--no-owner', '--no-privileges', '--exit-on-error',
            '-U', 'postgres', '-d', 'check', '/tmp/portfolio.dump') 'pg_restore failed (its output is not printed: it can quote rows)'

        $count = "SELECT format('SELECT %L || chr(9) || count(*) FROM %I.%I;', tablename, schemaname, tablename) FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename \gexec"
        $sql = Join-Path $work 'count.sql'
        Set-Content -LiteralPath $sql -Value $count
        $null = Invoke-InContainer @('cp', $sql, "${Container}:/tmp/count.sql") 'the query could not be copied'
        $rows = Invoke-InContainer @('exec', $Container, 'psql', '-qAt', '-v', 'ON_ERROR_STOP=1', '-U', 'postgres', '-d', 'check', '-f', '/tmp/count.sql') 'the rows could not be counted'
        $actual = @{}
        foreach ($row in $rows) {
            if ("$row" -match '^([A-Za-z0-9_]+)\t(\d+)$') {
                $actual[$Matches[1]] = [long]$Matches[2]
            }
        }
        $differences = @(Compare-RowCounts -Expected $manifest['rows'] -Actual $actual)
        foreach ($table in $actual.Keys | Sort-Object) {
            if (-not ($differences -like "${table}:*")) { Write-Host "  ${table}: ok" }
        }
        foreach ($difference in $differences) { $failures.Add($difference) }
    }
    catch { $failures.Add("database: $($_.Exception.Message)") }

    try {
        $id = Get-FreshSnapshot 'media'
        $entries = Invoke-Restic @('ls', '--json', '--recursive', '--host', 'portfolio', $id, '/media') 'the media snapshot could not be listed'
        # Files inside a bucket only: a new rustfs already has system folders, whose names start with a dot.
        $files = @($entries | ForEach-Object { "$_" | ConvertFrom-Json } |
                Where-Object { $_.type -eq 'file' -and $_.path -match '^/media/[^./][^/]*/.' }).Count
        Write-Host "media snapshot: $files files"
        if ($files -eq 0) { throw 'the media snapshot holds no file' }
        $null = Invoke-Restic @('check', '--read-data-subset=5%') 'restic check failed'
    }
    catch { $failures.Add("media: $($_.Exception.Message)") }
}
finally {
    if (Test-Path -LiteralPath $work) { Remove-Item -LiteralPath $work -Recurse -Force }
}

$failures | ForEach-Object { Write-Host "::error::$_" }
if ($failures.Count -eq 0) { Write-Host 'backup check passed' }
exit ($failures.Count -gt 0 ? 1 : 0)
