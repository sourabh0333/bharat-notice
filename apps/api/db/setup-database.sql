-- =============================================================================
-- Bharat Notice: database-level setup
-- =============================================================================
--
-- STATUS: Phase 1 (re-granted 2 December 2026, docs/FOUNDER_DECISIONS.md §4.1).
--
-- Founder decision (2 December 2026): database `bharat_notice`; all
-- application objects in schema `app`; the `public` schema locked down so no
-- application role can create objects in it; the database owned by `migrator`.
--
-- Run order (as the administrative role, with psql):
--   1. roles.sql
--   2. this file, connected to the `postgres` maintenance database:
--        psql -v ON_ERROR_STOP=1 -d postgres -f setup-database.sql
--      (it switches to the new database with \connect)
--   3. set passwords and enable LOGIN (see roles.sql, "Passwords and login")
--   4. migrations, in order, as `migrator`
--
-- Not idempotent on purpose: CREATE DATABASE and CREATE SCHEMA fail if the
-- objects already exist.
-- =============================================================================

\set ON_ERROR_STOP on

CREATE DATABASE bharat_notice
  OWNER migrator
  TEMPLATE template0
  ENCODING 'UTF8';

-- Nobody connects by default; each service role is granted CONNECT explicitly.
REVOKE ALL ON DATABASE bharat_notice FROM PUBLIC;
GRANT CONNECT ON DATABASE bharat_notice TO migrator, api, backup;

-- The maintenance and template databases: PostgreSQL grants CONNECT and
-- TEMPORARY to PUBLIC by default, so every service role could connect to
-- them. Remove that (founder decision, 2 December 2026). Superusers are
-- unaffected; bharat_notice is created from template0, which allows no
-- connections anyway. On Neon this may behave differently: re-check in Phase 6.
REVOKE ALL ON DATABASE postgres FROM PUBLIC;
REVOKE ALL ON DATABASE template1 FROM PUBLIC;

\connect bharat_notice

-- Lock down the default `public` schema. In PostgreSQL 15 and later it is owned
-- by pg_database_owner, which would be `migrator` here; ownership is moved to
-- the administrative role and every privilege is removed from PUBLIC.
ALTER SCHEMA public OWNER TO CURRENT_USER;
REVOKE ALL ON SCHEMA public FROM PUBLIC;

-- The application schema, owned by migrator. USAGE for api and backup, and all
-- object privileges, are granted by the reviewed migrations (privilege matrix,
-- Technical Decision Proposal R6).
CREATE SCHEMA app AUTHORIZATION migrator;

-- Each role resolves unqualified names in `app` only, in this database.
ALTER ROLE migrator IN DATABASE bharat_notice SET search_path = app;
ALTER ROLE api      IN DATABASE bharat_notice SET search_path = app;
ALTER ROLE backup   IN DATABASE bharat_notice SET search_path = app;
