-- =============================================================================
-- Migration 0001: core schema (tables, types, constraints)
-- Run as: migrator, connected to the target database, schema app.
-- Sources: architecture §11, §14.1–14.7 (proposed); MVP spec §6.2 (draft);
-- correction proposal PUB-1; founder decisions of 2 Dec 2026 (see ../README.md).
-- No columns for Aadhaar, bank details, passwords or OTPs anywhere (R10).
-- =============================================================================

BEGIN;

SET LOCAL search_path = app;

-- Default privileges (TDP R6), set before any function or table exists:
-- no function is ever executable by PUBLIC; backup can read every future table.
ALTER DEFAULT PRIVILEGES FOR ROLE migrator REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
ALTER DEFAULT PRIVILEGES FOR ROLE migrator IN SCHEMA app GRANT SELECT ON TABLES TO backup;

-- Applied migrations (hand-written SQL; no Drizzle Kit). Each migration
-- records itself in its last statement.
CREATE TABLE app.schema_migration (
  name        text PRIMARY KEY,
  applied_at  timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------- types ------

CREATE TYPE app.admin_role AS ENUM ('owner', 'editor', 'verifier', 'viewer');

-- Notice lifecycle (architecture §14.1, Stage 1 subset; PUB-3 transitions).
CREATE TYPE app.notice_lifecycle AS ENUM (
  'awaiting_review', 'in_review', 'awaiting_information', 'awaiting_languages',
  'published', 'update_pending', 'withdrawn', 'closed', 'rejected', 'expired_unverified'
);

-- Version status (TDP Rev 3 §1a, V1). 'superseded' is defined but no path
-- sets it yet: the supersede design (V6) and new drafts of a published notice
-- (V7) are held in the accepted Technical Decision Proposal (Rev 20).
CREATE TYPE app.version_status AS ENUM ('draft', 'published', 'superseded');

CREATE TYPE app.language AS ENUM ('bn', 'hi', 'en');

-- Founder decision, 2 Dec 2026: three stored language statuses.
CREATE TYPE app.language_status AS ENUM ('draft', 'verified', 'withheld');

-- Architecture §14.7: five field statuses.
CREATE TYPE app.field_status_value AS ENUM (
  'verified', 'not_stated', 'not_applicable', 'unverified', 'missing'
);

CREATE TYPE app.requirement_level AS ENUM ('R', 'D', 'O');

-- Evidence forms for Stage 1 (stored copy, reference-only record). Tombstones
-- exist only if permanent deletion is ever built (D43).
CREATE TYPE app.evidence_form AS ENUM ('stored', 'reference_only');

-- First reading, and the founder's next-day re-check before publishing (MVP-D4).
CREATE TYPE app.verification_kind AS ENUM ('first_reading', 'second_pass');

-- Field groups verified separately (architecture §14.2).
CREATE TYPE app.field_group AS ENUM (
  'source', 'issuer_reference', 'dates', 'eligibility',
  'fees_benefits', 'application', 'category_tags'
);

CREATE TYPE app.item_kind AS ENUM ('eligibility', 'qualification', 'document', 'step', 'benefit');

CREATE TYPE app.public_access AS ENUM ('public', 'taken_down');

CREATE TYPE app.marker_kind AS ENUM ('under_correction');

-- ---------------------------------------------------------------- admins -----

CREATE TABLE app.admin_user (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email         text NOT NULL UNIQUE
                CHECK (email = lower(email) AND position('@' IN email) > 1),
  display_name  text NOT NULL CHECK (length(display_name) > 0),
  role          app.admin_role NOT NULL,
  active        boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- ------------------------------------------------------------- reference -----

CREATE TABLE app.category (
  code      text PRIMARY KEY CHECK (code ~ '^[a-z][a-z_]*$'),
  label_en  text NOT NULL
);

-- Requirement level of each field for each category (architecture §14.7).
-- Changed only by migration.
CREATE TABLE app.category_field_rule (
  category_code  text NOT NULL REFERENCES app.category (code),
  field_name     text NOT NULL CHECK (field_name ~ '^[a-z][a-z_]*$'),
  level          app.requirement_level NOT NULL,
  PRIMARY KEY (category_code, field_name)
);

CREATE TABLE app.issuing_body (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name          text NOT NULL UNIQUE CHECK (length(name) > 0),
  jurisdiction  text NOT NULL CHECK (jurisdiction IN ('west_bengal', 'central'))
);

CREATE TABLE app.district (
  code     text PRIMARY KEY CHECK (code ~ '^[a-z][a-z_]*$'),
  name_en  text NOT NULL
);

-- Allow-list of official source domains (architecture §16.4; MVP spec S8).
CREATE TABLE app.official_domain (
  domain       text PRIMARY KEY CHECK (domain = lower(domain) AND domain ~ '^[a-z0-9.-]+$'),
  reuse_level  smallint NOT NULL CHECK (reuse_level BETWEEN 0 AND 2),
  added_by     bigint NOT NULL REFERENCES app.admin_user (id),
  added_at     timestamptz NOT NULL DEFAULT now()
);

-- -------------------------------------------------------------- evidence -----

CREATE TABLE app.document (
  id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  sha256           text NOT NULL UNIQUE CHECK (sha256 ~ '^[0-9a-f]{64}$'),
  size_bytes       bigint NOT NULL CHECK (size_bytes > 0),
  page_count       integer CHECK (page_count >= 0),
  media_type       text NOT NULL,
  source_page_url  text NOT NULL CHECK (source_page_url LIKE 'https://%'),
  file_url         text CHECK (file_url LIKE 'https://%'),
  retrieved_at     timestamptz NOT NULL,
  form             app.evidence_form NOT NULL,
  storage_key      text,
  created_by       bigint NOT NULL REFERENCES app.admin_user (id),
  created_at       timestamptz NOT NULL DEFAULT now(),
  CHECK ((form = 'stored') = (storage_key IS NOT NULL))
);

-- --------------------------------------------------------------- notices -----

CREATE TABLE app.notice (
  id                  bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  category_code       text NOT NULL REFERENCES app.category (code),
  lifecycle           app.notice_lifecycle NOT NULL DEFAULT 'awaiting_review',
  current_version_id  bigint,
  public_access       app.public_access NOT NULL DEFAULT 'public',
  last_checked_at     timestamptz,
  created_by          bigint NOT NULL REFERENCES app.admin_user (id),
  created_at          timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE app.notice_version (
  id                      bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  notice_id               bigint NOT NULL REFERENCES app.notice (id),
  version_no              integer NOT NULL CHECK (version_no >= 1),
  status                  app.version_status NOT NULL DEFAULT 'draft',
  -- Language-neutral facts, entered once (architecture §11.3, §14.4).
  issuing_body_id         bigint REFERENCES app.issuing_body (id),
  source_url              text CHECK (source_url LIKE 'https://%'),
  reference_number        text,
  publication_date        date,
  application_start_date  date,
  application_end_date    date,
  apply_url               text CHECK (apply_url LIKE 'https://%'),
  age_criteria            jsonb,
  fees                    jsonb,
  benefits                jsonb,
  later_key_dates         jsonb,
  where_applies           jsonb,
  correction_info         jsonb,
  category_fields         jsonb NOT NULL DEFAULT '{}'::jsonb,
  -- Correction details (architecture §14.5).
  is_correction_by_bharat_notice  boolean NOT NULL DEFAULT false,
  change_reason           text,
  -- Publication: set only by app.publish_notice_version.
  published_at            timestamptz,
  published_by            bigint REFERENCES app.admin_user (id),
  created_by              bigint NOT NULL REFERENCES app.admin_user (id),
  created_at              timestamptz NOT NULL DEFAULT now(),
  UNIQUE (notice_id, version_no),
  UNIQUE (id, notice_id),
  CHECK ((status = 'draft') = (published_at IS NULL AND published_by IS NULL)),
  CHECK (application_start_date IS NULL OR application_end_date IS NULL
         OR application_start_date <= application_end_date)
);

-- I2 (TDP Rev 20 §1.2.1): the current-version pointer names a version of the
-- same notice.
ALTER TABLE app.notice
  ADD CONSTRAINT notice_current_version_fk
  FOREIGN KEY (current_version_id, id) REFERENCES app.notice_version (id, notice_id);

-- I1 (TDP Rev 20 §1.2.1): at most one published version per notice. Immediate.
CREATE UNIQUE INDEX notice_version_one_published
  ON app.notice_version (notice_id) WHERE status = 'published';

-- List items: each exists once and carries its text in all three languages
-- (architecture §14.4 rule 2).
CREATE TABLE app.notice_item (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  version_id  bigint NOT NULL REFERENCES app.notice_version (id),
  kind        app.item_kind NOT NULL,
  position    integer NOT NULL CHECK (position >= 1),
  text_bn     text NOT NULL DEFAULT '',
  text_hi     text NOT NULL DEFAULT '',
  text_en     text NOT NULL DEFAULT '',
  UNIQUE (version_id, kind, position)
);

-- One language version per language of a version.
CREATE TABLE app.notice_translation (
  version_id       bigint NOT NULL REFERENCES app.notice_version (id),
  language         app.language NOT NULL,
  title            text NOT NULL DEFAULT '',
  summary          text NOT NULL DEFAULT '',
  details          text NOT NULL DEFAULT '',
  search_keywords  text NOT NULL DEFAULT '',
  status           app.language_status NOT NULL DEFAULT 'draft',
  PRIMARY KEY (version_id, language)
);

-- Status of each structured field of a version (architecture §14.7).
CREATE TABLE app.field_status (
  version_id   bigint NOT NULL REFERENCES app.notice_version (id),
  field_name   text NOT NULL CHECK (field_name ~ '^[a-z][a-z_]*$'),
  status       app.field_status_value NOT NULL,
  note         text,
  document_id  bigint REFERENCES app.document (id),
  set_by       bigint NOT NULL REFERENCES app.admin_user (id),
  set_at       timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (version_id, field_name),
  -- "Not stated" and "not applicable" are verified statements with a note.
  CHECK (status NOT IN ('not_stated', 'not_applicable') OR note IS NOT NULL)
);

-- Evidence documents linked to a version.
CREATE TABLE app.notice_document (
  version_id   bigint NOT NULL REFERENCES app.notice_version (id),
  document_id  bigint NOT NULL REFERENCES app.document (id),
  PRIMARY KEY (version_id, document_id)
);

-- Who verified which field group of which version, against which document.
-- second_pass: the founder's next-day re-check of the whole version (MVP-D4).
CREATE TABLE app.verification_record (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  version_id   bigint NOT NULL REFERENCES app.notice_version (id),
  kind         app.verification_kind NOT NULL,
  field_group  app.field_group,
  document_id  bigint NOT NULL REFERENCES app.document (id),
  verified_by  bigint NOT NULL REFERENCES app.admin_user (id),
  verified_at  timestamptz NOT NULL DEFAULT now(),
  note         text,
  CHECK ((kind = 'first_reading') = (field_group IS NOT NULL))
);

-- Language verification (architecture §14.4 item 7): hash of the exact text.
CREATE TABLE app.language_verification_record (
  id                  bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  version_id          bigint NOT NULL REFERENCES app.notice_version (id),
  language            app.language NOT NULL,
  reference_language  app.language NOT NULL,
  text_hash           text NOT NULL CHECK (text_hash ~ '^[0-9a-f]{64}$'),
  verified_by         bigint NOT NULL REFERENCES app.admin_user (id),
  verified_at         timestamptz NOT NULL DEFAULT now()
);

-- Separate status record: "under correction" (architecture §14.5; FD-11).
CREATE TABLE app.notice_marker (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  notice_id   bigint NOT NULL REFERENCES app.notice (id),
  kind        app.marker_kind NOT NULL,
  reason      text NOT NULL,
  set_by      bigint NOT NULL REFERENCES app.admin_user (id),
  set_at      timestamptz NOT NULL DEFAULT now(),
  cleared_by  bigint REFERENCES app.admin_user (id),
  cleared_at  timestamptz,
  CHECK ((cleared_at IS NULL) = (cleared_by IS NULL))
);

CREATE UNIQUE INDEX notice_marker_one_active
  ON app.notice_marker (notice_id, kind) WHERE cleared_at IS NULL;

-- Rechecks with recorded evidence (correction proposal PUB-3; MVP M16):
-- the source address visited and either the document hash or a snapshot.
CREATE TABLE app.recheck_record (
  id                   bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  notice_id            bigint NOT NULL REFERENCES app.notice (id),
  version_id           bigint NOT NULL REFERENCES app.notice_version (id),
  source_url_visited   text NOT NULL CHECK (source_url_visited LIKE 'https://%'),
  document_sha256      text CHECK (document_sha256 ~ '^[0-9a-f]{64}$'),
  snapshot_ref         text,
  outcome              text NOT NULL CHECK (outcome IN ('unchanged', 'changed', 'source_gone')),
  note                 text,
  checked_by           bigint NOT NULL REFERENCES app.admin_user (id),
  checked_at           timestamptz NOT NULL DEFAULT now(),
  CHECK (document_sha256 IS NOT NULL OR snapshot_ref IS NOT NULL)
);

-- Every admin action (architecture §16.11). Insert-only.
CREATE TABLE app.audit_log (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  at          timestamptz NOT NULL DEFAULT now(),
  admin_id    bigint REFERENCES app.admin_user (id),
  action      text NOT NULL,
  entity      text NOT NULL,
  entity_id   bigint,
  details     jsonb NOT NULL DEFAULT '{}'::jsonb,
  request_id  text
);

-- ------------------------------------------------------------- indexes -------

CREATE INDEX notice_version_notice ON app.notice_version (notice_id);
CREATE INDEX notice_item_version ON app.notice_item (version_id);
CREATE INDEX verification_record_version ON app.verification_record (version_id);
CREATE INDEX language_verification_record_version
  ON app.language_verification_record (version_id, language);
CREATE INDEX audit_log_entity ON app.audit_log (entity, entity_id);

INSERT INTO app.schema_migration (name) VALUES ('0001_core_schema');

COMMIT;
