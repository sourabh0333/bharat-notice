-- =============================================================================
-- Bharat Notice: database roles script (spec S1)
-- =============================================================================
--
-- STATUS: Phase 1 (re-granted 2 December 2026, docs/FOUNDER_DECISIONS.md §4.1).
-- First run against the local development server (PostgreSQL 18, localhost,
-- port 5433) on 2 December 2026; evidence in docs/evidence/phase1/.
--
-- What it does
--   Creates the three Stage 1 service roles named in spec S1, all NOLOGIN:
--     migrator  owns every table and function; applies reviewed migrations by hand
--     api       used by the API Worker
--     backup    used by the founder's pg_dump run
--   Sources: spec section 9.1 S1; TECHNICAL_ARCHITECTURE.md sections 14.3
--   (L2061), 16.1 (L2629) and 17.8 (L3354-3361).
--
-- Founder decisions applied (2 December 2026, docs/FOUNDER_DECISIONS.md §4.1)
--   * Roles start with login OFF (Technical Decision Proposal R2). LOGIN is
--     enabled for a role only after its password has been set (see "Passwords
--     and login" below). This satisfies FD-7b check 6: no role can log in
--     without a SCRAM-SHA-256 verifier.
--   * No `processor` role now; it is added when Stage 2 needs it (R1).
--   * backup: connection limit 2. migrator and api: default (no limit).
--
-- What it deliberately does NOT do
--   * No passwords. Passwords never appear in the repository.
--   * No privileges on the database, schemas, tables, sequences or functions:
--     database-level steps are in setup-database.sql; object privileges are in
--     the reviewed migrations (V1.0 L3293).
--   * No role memberships. Each role is a member of no other role
--     (V1.0 17.8 for backup; 16.1 for the others).
--
-- How it is run
--   Once per database cluster or Neon project, by hand, as the administrative
--   role. Never through the Neon console, API or CLI: roles created there
--   become members of neon_superuser (V1.0 L2061).
--   The script is not idempotent on purpose: CREATE ROLE fails if a role of
--   the same name already exists, so a pre-existing role with unknown
--   attributes is never silently reused.
--
-- Passwords and login (after this script; not stored in the repository)
--   For each role: generate a random password, keep it only outside the
--   repository (locally: C:\Projects\bharat-notice-local-db\secrets\), then as
--   the administrative role, with password_encryption = 'scram-sha-256':
--     ALTER ROLE <role> PASSWORD '<password>';   -- sent over stdin, never on a command line
--     ALTER ROLE <role> LOGIN;
-- =============================================================================

BEGIN;

-- Migration role: owns every table and function, including the publish
-- function. Credential kept offline; never used by a running service
-- (V1.0 L2629).
CREATE ROLE migrator
  NOLOGIN
  NOSUPERUSER
  NOCREATEDB
  NOCREATEROLE
  NOREPLICATION
  NOBYPASSRLS;

-- API role: reads and writes drafts and reference data; no direct write to
-- publication state; no schema changes (V1.0 L2630). Its table and column
-- privileges are granted by migrations.
CREATE ROLE api
  NOLOGIN
  NOSUPERUSER
  NOCREATEDB
  NOCREATEROLE
  NOREPLICATION
  NOBYPASSRLS;

-- Backup role (V1.0 17.8 L3356): cannot create databases or roles; cannot
-- replicate; does not bypass row-level security; member of no other role;
-- a low connection limit (2: founder decision, 2 December 2026).
CREATE ROLE backup
  NOLOGIN
  NOSUPERUSER
  NOCREATEDB
  NOCREATEROLE
  NOREPLICATION
  NOBYPASSRLS
  CONNECTION LIMIT 2;

-- Every transaction of the backup role starts read-only by default
-- (V1.0 L3359). This is a session default, not an enforcement mechanism:
-- the absence of write privileges is what prevents writes.
ALTER ROLE backup SET default_transaction_read_only = on;

COMMIT;
