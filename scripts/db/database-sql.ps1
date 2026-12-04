# SQL used by prepare-database.ps1. It may only create or alter the role "portfolio" and the
# database "portfolio": the PostgreSQL instance is shared with other applications.

function Get-PortfolioDatabaseSql {
    param([Parameter(Mandatory)][string]$Password)

    if ($Password.Length -lt 12) {
        throw 'The portfolio database password must have at least 12 characters.'
    }
    if ($Password -match "[\x00-\x1f\\]") {
        throw 'The portfolio database password must not contain control characters or backslashes.'
    }
    $literal = $Password.Replace("'", "''")

    @"
SET standard_conforming_strings = on;
SET password_encryption = 'scram-sha-256';

SELECT 'CREATE ROLE portfolio LOGIN'
WHERE NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = 'portfolio') \gexec

DO `$check`$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_catalog.pg_auth_members m
             JOIN pg_catalog.pg_roles r ON r.oid = m.member
             WHERE r.rolname = 'portfolio') THEN
    RAISE EXCEPTION 'role portfolio is a member of another role; remove that membership first';
  END IF;
END
`$check`$;

ALTER ROLE portfolio WITH LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS
  CONNECTION LIMIT 25 PASSWORD '$literal';

SELECT 'CREATE DATABASE portfolio OWNER portfolio'
WHERE NOT EXISTS (SELECT 1 FROM pg_catalog.pg_database WHERE datname = 'portfolio') \gexec

ALTER DATABASE portfolio OWNER TO portfolio;
REVOKE CONNECT, TEMPORARY ON DATABASE portfolio FROM PUBLIC;
GRANT CONNECT, TEMPORARY ON DATABASE portfolio TO portfolio;
"@
}
