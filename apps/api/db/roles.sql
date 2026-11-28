-- =============================================================================
-- Bharat Notice: database roles script (spec S1)
-- =============================================================================
--
-- STATUS: Phase 1 preparation-only (FD-3). WRITTEN, NOT EXECUTED.
-- This file has never been run against any database. Running it requires
-- FD-6 and FD-7 (and FD-7b or FD-8 as applicable) to be approved first.
--
-- What it does
--   Creates the three Stage 1 service roles named in spec S1:
--     migrator  owns every table and function; applies reviewed migrations by hand
--     api       used by the API Worker
--     backup    used by the founder's pg_dump run
--   Sources: spec section 9.1 S1; TECHNICAL_ARCHITECTURE.md sections 14.3
--   (L2061), 16.1 (L2629) and 17.8 (L3354-3361).
--
-- What it deliberately does NOT do
--   * No passwords. Passwords are set by hand afterwards, with
--     password_encryption = 'scram-sha-256' in effect, and are never stored in
--     the repository (V1.0 17.8: "without passwords").
--   * No privileges on the database, schemas, tables, sequences or functions.
--     Those are part of the reviewed migrations (V1.0 L3293), because they
--     depend on objects the migrations create.
--   * No role memberships. Each role is a member of no other role
--     (V1.0 17.8 for backup; 16.1 for the others).
--   * No `processor` role. V1.0 (L2061, L2639) defines it from the start with
--     no grants; spec S1 lists only migrator, api and backup, and spec 6.5
--     excludes Stage 2. Left out pending a founder decision (see the Phase 1
--     preparation report).
--
-- How it is meant to be run (later, not now)
--   Once per database cluster or Neon project, by hand, as the administrative
--   role. Never through the Neon console, API or CLI: roles created there
--   become members of neon_superuser (V1.0 L2061).
--   The script is not idempotent on purpose: CREATE ROLE fails if a role of
--   the same name already exists, so a pre-existing role with unknown
--   attributes is never silently reused.
-- =============================================================================

BEGIN;

-- Migration role: owns every table and function, including the publish
-- function. Credential kept offline; never used by a running service
-- (V1.0 L2629). Attributes beyond LOGIN are PostgreSQL defaults, stated
-- explicitly so that the intent is visible.
CREATE ROLE migrator
  LOGIN
  NOSUPERUSER
  NOCREATEDB
  NOCREATEROLE
  NOREPLICATION
  NOBYPASSRLS;

-- API role: reads and writes drafts and reference data; no direct write to
-- publication state; no schema changes (V1.0 L2630). Its table and column
-- privileges are granted by migrations.
CREATE ROLE api
  LOGIN
  NOSUPERUSER
  NOCREATEDB
  NOCREATEROLE
  NOREPLICATION
  NOBYPASSRLS;

-- Backup role (V1.0 17.8 L3356): can log in; cannot create databases or
-- roles; cannot replicate; does not bypass row-level security; member of no
-- other role; a low connection limit.
--
-- ASSUMPTION [A]: the connection limit of 2. V1.0 says only "a low connection
-- limit". Two covers one pg_dump connection plus one connection for the
-- read-only verification queries, and the two-connection snapshot
-- cross-check of V1.0 L3455-3457. Founder to confirm.
CREATE ROLE backup
  LOGIN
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

-- -----------------------------------------------------------------------------
-- Open points recorded, not resolved, by this script
--   1. Database and schema names are not defined in the sources. CONNECT on
--      the database and USAGE/CREATE on the application schema(s) for
--      migrator, api and backup must be granted by the administrative role
--      or by the first migration once those names are decided.
--   2. FD-7b verification check 6 requires every LOGIN role to have a
--      SCRAM-SHA-256 verifier. Between this script and the manual password
--      step, these three LOGIN roles have no password and would fail that
--      check. Whether to create them NOLOGIN and enable LOGIN when the
--      password is set is a founder decision.
--   3. Connection limits for migrator and api are not specified in the
--      sources and are left at the default (no limit).
-- -----------------------------------------------------------------------------
