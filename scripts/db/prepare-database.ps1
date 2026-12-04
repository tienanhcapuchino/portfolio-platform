#Requires -Version 7
<#
.SYNOPSIS
  Creates or repairs the "portfolio" role and database on a PostgreSQL 17 instance.
.DESCRIPTION
  Run by the owner of the machine. Only the role and the database named "portfolio" are created
  or altered. Server configuration (postgresql.conf, pg_hba.conf, firewall) is never edited by
  this script; deploy/README.md lists the lines to add. The role password comes from the
  environment variable PORTFOLIO_DB_PASSWORD or an interactive prompt. psql asks for the
  administrator password itself (or reads PGPASSWORD).
  When deploy/.env exists, the database isolation check runs afterwards from a container in the
  portfolio network.
#>
param(
    [string]$HostName = 'localhost',
    [int]$Port = 5432,
    [string]$AdminUser = 'postgres',
    [string]$PsqlPath,
    [switch]$SkipIsolationCheck
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '..' 'lib' 'compose.ps1')
. (Join-Path $PSScriptRoot 'database-sql.ps1')

if (-not $PsqlPath) {
    $found = Get-Command psql -ErrorAction SilentlyContinue
    $PsqlPath = if ($found) { $found.Source } else { 'C:\Program Files\PostgreSQL\17\bin\psql.exe' }
}
if (-not (Test-Path -LiteralPath $PsqlPath)) {
    throw "psql was not found at '$PsqlPath'. Pass -PsqlPath."
}

$password = $env:PORTFOLIO_DB_PASSWORD
if (-not $password) {
    $secure = Read-Host -Prompt 'Password for the role "portfolio"' -AsSecureString
    $password = [System.Net.NetworkCredential]::new('', $secure).Password
}

# The SQL (which holds the password) goes to psql on standard input, never on a command line.
Get-PortfolioDatabaseSql -Password $password |
    & $PsqlPath --no-psqlrc --set ON_ERROR_STOP=1 --host $HostName --port $Port --username $AdminUser --dbname postgres
if ($LASTEXITCODE -ne 0) {
    throw "psql failed with exit code $LASTEXITCODE."
}
Write-Host 'Role "portfolio" and database "portfolio" are ready.'

if ($SkipIsolationCheck) {
    Write-Warning 'The database isolation check was skipped. It must pass before the stack is trusted.'
    exit 0
}
if (-not (Test-Path -LiteralPath (Join-Path (Get-RepoRoot) 'deploy' '.env'))) {
    Write-Warning 'deploy/.env does not exist, so the database isolation check was NOT run.'
    Write-Warning 'Add the pg_hba.conf lines of deploy/README.md, create deploy/.env, then run this script again.'
    exit 2
}

Invoke-PortfolioCompose -Arguments @('--profile', 'checks', 'run', '--rm', '--no-deps', '--build', 'db-isolation-check')
Write-Host 'Database isolation check passed.'
