-- First start of the temporary measurement database (docker-compose.load.yml), run once by the
-- PostgreSQL image as the administrator "loadadmin". It makes what the migrator and the readiness
-- check of the api expect: a login role "portfolio" with no extra privilege, owning the database
-- "portfolio". Nothing here may be run on a real database.
CREATE ROLE portfolio LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE DATABASE portfolio OWNER portfolio;
