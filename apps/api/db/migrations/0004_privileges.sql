-- =============================================================================
-- Migration 0004: privilege matrix (architecture §14.3 layer 1; TDP Rev 2 §5;
-- correction proposal PUB-1)
-- Run as: migrator (owner of every object).
--
-- Rows marked PROVISIONAL follow TDP rows labelled DERIVED, ARCH or OPEN: they
-- start in the stricter position (refused or read-only) until the founder
-- decides otherwise.
-- No role gets DELETE, TRUNCATE, REFERENCES or TRIGGER on any table (TDP R6).
-- =============================================================================

BEGIN;

SET LOCAL search_path = app;

-- Start from nothing.
REVOKE ALL ON ALL TABLES IN SCHEMA app FROM PUBLIC, api, backup;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA app FROM PUBLIC, api, backup;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA app FROM PUBLIC, api, backup;

GRANT USAGE ON SCHEMA app TO api, backup;

-- ------------------------------------------------------------ backup ---------
-- TDP rows 33–35: SELECT on every table and sequence; no write; no EXECUTE.
-- (TEMP is already revoked from PUBLIC on the database by setup-database.sql.)
GRANT SELECT ON ALL TABLES IN SCHEMA app TO backup;
GRANT SELECT ON ALL SEQUENCES IN SCHEMA app TO backup;          -- PROVISIONAL (row 33, DERIVED)

-- --------------------------------------------------------------- api ---------
GRANT SELECT ON ALL TABLES IN SCHEMA app TO api;

-- Notices: create only. Lifecycle, pointer and public access are never written
-- directly (rows 7, 10, 11, 23).
GRANT INSERT (category_code, created_by) ON app.notice TO api;

-- Versions: INSERT and UPDATE only on the columns a draft may set (rows 8, 12;
-- PUB-1). Excluded: status, published_at, published_by. Triggers refuse any
-- change to a non-draft row.
GRANT INSERT (notice_id, version_no, issuing_body_id, source_url, reference_number,
              publication_date, application_start_date, application_end_date, apply_url,
              age_criteria, fees, benefits, later_key_dates, where_applies, correction_info,
              category_fields, is_correction_by_bharat_notice, change_reason, created_by)
  ON app.notice_version TO api;
GRANT UPDATE (issuing_body_id, source_url, reference_number,
              publication_date, application_start_date, application_end_date, apply_url,
              age_criteria, fees, benefits, later_key_dates, where_applies, correction_info,
              category_fields, is_correction_by_bharat_notice, change_reason)
  ON app.notice_version TO api;                                -- PROVISIONAL (row 12 column list, DERIVED)

-- Draft children (rows 13, 14, 16): only while the version is a draft (triggers).
GRANT INSERT (version_id, kind, position, text_bn, text_hi, text_en) ON app.notice_item TO api;
GRANT UPDATE (kind, position, text_bn, text_hi, text_en) ON app.notice_item TO api;   -- PROVISIONAL (row 14, DERIVED)

-- Language text: the status is set only by app.verify_language (and reset to
-- draft by the edit trigger).
GRANT INSERT (version_id, language, title, summary, details, search_keywords) ON app.notice_translation TO api;
GRANT UPDATE (title, summary, details, search_keywords) ON app.notice_translation TO api;

GRANT INSERT (version_id, field_name, status, note, document_id, set_by) ON app.field_status TO api;
GRANT UPDATE (status, note, document_id, set_by) ON app.field_status TO api;

-- Insert and read only (rows 18, 19, 26). Verification times are server time:
-- verified_at is not insertable.
GRANT INSERT (version_id, document_id) ON app.notice_document TO api;
GRANT INSERT (version_id, kind, field_group, document_id, verified_by, note) ON app.verification_record TO api;
GRANT INSERT (sha256, size_bytes, page_count, media_type, source_page_url, file_url,
              retrieved_at, form, storage_key, created_by) ON app.document TO api;
GRANT INSERT (admin_id, action, entity, entity_id, details, request_id) ON app.audit_log TO api;
GRANT INSERT (notice_id, version_id, source_url_visited, document_sha256, snapshot_ref,
              outcome, note, checked_by) ON app.recheck_record TO api;               -- PROVISIONAL (row 26, DERIVED)

-- Reference data (rows 20–22).
GRANT INSERT (domain, reuse_level, added_by) ON app.official_domain TO api;          -- PROVISIONAL (row 22, DERIVED)
-- category, category_field_rule: SELECT only (row 20; changed by migration).
-- issuing_body, district: SELECT only for now.                                      -- PROVISIONAL (row 21, ARCH)
-- admin_user: SELECT only; changes through functions (rows 28–30).
-- notice_marker: SELECT only; no write path yet (row 24).
-- language_verification_record: SELECT only; written by app.verify_language.
-- schema_migration: SELECT only.

-- Functions (rows 4–6): EXECUTE for api only.
GRANT EXECUTE ON FUNCTION app.publish_notice_version(bigint, bigint, text) TO api;
GRANT EXECUTE ON FUNCTION app.verify_language(bigint, app.language, app.language, bigint, text) TO api;
GRANT EXECUTE ON FUNCTION app.transition_notice(bigint, app.notice_lifecycle, bigint, text, text) TO api;
GRANT EXECUTE ON FUNCTION app.create_admin_user(bigint, text, text, app.admin_role, text) TO api;
GRANT EXECUTE ON FUNCTION app.set_admin_user(bigint, bigint, app.admin_role, boolean, text) TO api;
GRANT EXECUTE ON FUNCTION app.language_text_hash(bigint, app.language) TO api;
-- Called by the draft-only triggers while api writes a child row.
GRANT EXECUTE ON FUNCTION app.assert_version_draft(bigint) TO api;

INSERT INTO app.schema_migration (name) VALUES ('0004_privileges');

COMMIT;
