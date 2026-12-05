-- =============================================================================
-- Migration 0009: idempotency keys for admin mutations (MVP spec S12)
-- Run as: migrator. Phase 2 (founder authorisation of 5 December 2026,
-- docs/FOUNDER_DECISIONS.md §4.2).
--
-- Every admin mutation carries an Idempotency-Key. The API stores the key, the
-- admin, the request fingerprint and the response in the SAME transaction as
-- the mutation, so a retried request either finds the stored response (and
-- gets it again, nothing re-done) or finds nothing (the first attempt rolled
-- back). A different request under a reused key is refused.
-- Expiry (a housekeeping job removes old keys) is a later phase; until then no
-- role may delete keys.
-- =============================================================================

BEGIN;

SET LOCAL search_path = app;

CREATE TABLE app.idempotency_key (
  key            text NOT NULL CHECK (key ~ '^[A-Za-z0-9_-]{16,128}$'),
  admin_id       bigint NOT NULL REFERENCES app.admin_user (id),
  method         text NOT NULL CHECK (method IN ('POST', 'PUT', 'PATCH', 'DELETE')),
  path           text NOT NULL,
  request_hash   text NOT NULL CHECK (request_hash ~ '^[0-9a-f]{64}$'),
  response_status integer NOT NULL CHECK (response_status BETWEEN 200 AND 299),
  response_body  jsonb NOT NULL,
  created_at     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (admin_id, key)
);

-- Stored responses never change.
CREATE TRIGGER idempotency_key_no_change BEFORE UPDATE OR DELETE ON app.idempotency_key
  FOR EACH ROW EXECUTE FUNCTION app.refuse_change();
CREATE TRIGGER idempotency_key_no_truncate BEFORE TRUNCATE ON app.idempotency_key
  FOR EACH STATEMENT EXECUTE FUNCTION app.refuse_truncate();
ALTER TABLE app.idempotency_key ENABLE ALWAYS TRIGGER idempotency_key_no_change;
ALTER TABLE app.idempotency_key ENABLE ALWAYS TRIGGER idempotency_key_no_truncate;

REVOKE ALL ON app.idempotency_key FROM PUBLIC, api, backup;
GRANT SELECT, INSERT ON app.idempotency_key TO api;
GRANT SELECT ON app.idempotency_key TO backup;

INSERT INTO app.schema_migration (name) VALUES ('0009_idempotency');

COMMIT;
