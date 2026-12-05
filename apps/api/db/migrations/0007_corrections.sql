-- =============================================================================
-- Migration 0007: corrections and later versions (TDP V6 and V7)
-- Run as: migrator.
--
-- Founder decisions, 5 December 2026 (docs/FOUNDER_DECISIONS.md §4.1):
--   * "Approve (Recommended)": starting a correction automatically shows the
--     "under correction" banner; a new draft is created as a copy of the
--     published facts and texts; it goes through the full verification again;
--     publishing it replaces the old version, which stays in history marked
--     "superseded", records the reason and whether the government changed
--     something or Bharat Notice made an error, and removes the banner.
--   * "All three on key fact (Recommended)": any key-fact change re-checks
--     Bengali, Hindi and English; a wording-only change re-checks just that
--     language (FD-11).
--   * "Keep next day (Recommended)": corrections follow the same next-day
--     re-check as new notices (MVP-D4) — unchanged here, it applies per version.
-- Architecture §14.5 and procedure C (§16.12).
--
-- V7: a later version is started only by app.start_correction.
-- V6: app.publish_notice_version supersedes the current version in the same
--     transaction as it publishes the new one.
-- =============================================================================

BEGIN;

SET LOCAL search_path = app;

-- A correction draft that was started by mistake is abandoned, not deleted:
-- versions are never deleted. Set only by app.abandon_correction.
ALTER TABLE app.notice_version ADD COLUMN abandoned_at timestamptz;
ALTER TABLE app.notice_version ADD CONSTRAINT notice_version_abandoned_is_draft
  CHECK (abandoned_at IS NULL OR status = 'draft');

-- ------------------------------------------------------------- guards -------

-- V7: once a notice has a published version, later versions come only from
-- app.start_correction (which runs as migrator), so the banner and the
-- lifecycle are always set with them.
CREATE OR REPLACE FUNCTION app.guard_version_insert()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = app, pg_temp
AS $$
BEGIN
  IF NEW.status <> 'draft' OR NEW.published_at IS NOT NULL OR NEW.published_by IS NOT NULL OR NEW.abandoned_at IS NOT NULL THEN
    RAISE EXCEPTION 'a notice version can only be inserted as a draft' USING ERRCODE = 'check_violation';
  END IF;
  IF current_user <> 'migrator'
     AND EXISTS (SELECT 1 FROM app.notice WHERE id = NEW.notice_id AND current_version_id IS NOT NULL) THEN
    RAISE EXCEPTION 'notice % is published: a later version is started only by app.start_correction', NEW.notice_id
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END;
$$;

-- V6: the only change ever allowed to a non-draft row is published ->
-- superseded, by the publish function, with nothing else changed.
-- An abandoned draft cannot be changed either.
CREATE OR REPLACE FUNCTION app.guard_version_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = app, pg_temp
AS $$
BEGIN
  IF OLD.status <> 'draft' THEN
    IF OLD.status = 'published' AND NEW.status = 'superseded' AND current_user = 'migrator'
       AND (to_jsonb(NEW) - 'status') = (to_jsonb(OLD) - 'status') THEN
      RETURN NEW;
    END IF;
    RAISE EXCEPTION 'version % is %: it can never be changed', OLD.id, OLD.status
      USING ERRCODE = 'check_violation';
  END IF;
  IF OLD.abandoned_at IS NOT NULL THEN
    RAISE EXCEPTION 'version % was abandoned: it can never be changed', OLD.id USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.notice_id IS DISTINCT FROM OLD.notice_id OR NEW.version_no IS DISTINCT FROM OLD.version_no THEN
    RAISE EXCEPTION 'a version cannot be moved to another notice or renumbered' USING ERRCODE = 'check_violation';
  END IF;
  IF (NEW.status, NEW.published_at, NEW.published_by, NEW.abandoned_at)
     IS DISTINCT FROM (OLD.status, OLD.published_at, OLD.published_by, OLD.abandoned_at)
     AND current_user <> 'migrator' THEN
    RAISE EXCEPTION 'publication fields can be set only by the publish and correction functions' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF NEW.status NOT IN ('draft', 'published') THEN
    RAISE EXCEPTION 'a draft can only become published' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

-- Child rows of an abandoned draft cannot be changed.
CREATE OR REPLACE FUNCTION app.assert_version_draft(p_version_id bigint)
RETURNS void
LANGUAGE plpgsql
SET search_path = app, pg_temp
AS $$
DECLARE
  v_status app.version_status;
  v_abandoned timestamptz;
BEGIN
  SELECT status, abandoned_at INTO v_status, v_abandoned FROM app.notice_version WHERE id = p_version_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'version % does not exist', p_version_id USING ERRCODE = 'foreign_key_violation';
  END IF;
  IF v_status <> 'draft' THEN
    RAISE EXCEPTION 'version % is %, not a draft: it cannot be changed', p_version_id, v_status
      USING ERRCODE = 'check_violation';
  END IF;
  IF v_abandoned IS NOT NULL THEN
    RAISE EXCEPTION 'version % was abandoned: it cannot be changed', p_version_id USING ERRCODE = 'check_violation';
  END IF;
END;
$$;

-- ------------------------------------------------------- key facts ----------

-- The language-neutral facts whose change re-checks all three languages
-- (founder decision "All three on key fact"): dates, eligibility (age and the
-- list items), fees, benefits, how to apply, where it applies, plus the issuing
-- body and the category-specific facts.
CREATE FUNCTION app.key_facts(p_version_id bigint)
RETURNS jsonb
LANGUAGE sql
STABLE
SET search_path = app, pg_temp
AS $$
  SELECT jsonb_build_object(
    'issuing_body_id', v.issuing_body_id,
    'publication_date', v.publication_date,
    'application_start_date', v.application_start_date,
    'application_end_date', v.application_end_date,
    'apply_url', v.apply_url,
    'age_criteria', v.age_criteria,
    'fees', v.fees,
    'benefits', v.benefits,
    'later_key_dates', v.later_key_dates,
    'where_applies', v.where_applies,
    'category_fields', v.category_fields,
    'items', (SELECT coalesce(jsonb_agg(jsonb_build_array(i.kind, i.position) ORDER BY i.kind, i.position), '[]'::jsonb)
              FROM app.notice_item i WHERE i.version_id = v.id))
  FROM app.notice_version v WHERE v.id = p_version_id;
$$;

-- ------------------------------------------------------------ V7 -----------

CREATE FUNCTION app.start_correction(
  p_notice_id bigint, p_admin_id bigint, p_reason text, p_by_bharat_notice boolean, p_request_id text DEFAULT NULL)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = app, pg_temp
AS $$
DECLARE
  v_notice app.notice%ROWTYPE;
  v_current app.notice_version%ROWTYPE;
  v_new_id bigint;
  v_no integer;
BEGIN
  PERFORM app.require_admin(p_admin_id, ARRAY['editor', 'verifier', 'owner']::app.admin_role[]);
  IF p_reason IS NULL OR length(trim(p_reason)) = 0 THEN
    RAISE EXCEPTION 'a correction needs a reason' USING ERRCODE = 'check_violation';
  END IF;
  IF p_by_bharat_notice IS NULL THEN
    RAISE EXCEPTION 'say whether the error was Bharat Notice''s own' USING ERRCODE = 'check_violation';
  END IF;

  SELECT * INTO v_notice FROM app.notice WHERE id = p_notice_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'notice % does not exist', p_notice_id USING ERRCODE = 'foreign_key_violation';
  END IF;
  IF v_notice.current_version_id IS NULL OR v_notice.lifecycle <> 'published' THEN
    RAISE EXCEPTION 'notice % is %: only a published notice can be corrected', p_notice_id, v_notice.lifecycle
      USING ERRCODE = 'check_violation';
  END IF;
  IF EXISTS (SELECT 1 FROM app.notice_version WHERE notice_id = p_notice_id AND status = 'draft' AND abandoned_at IS NULL) THEN
    RAISE EXCEPTION 'notice % already has a draft in progress', p_notice_id USING ERRCODE = 'check_violation';
  END IF;

  SELECT * INTO v_current FROM app.notice_version WHERE id = v_notice.current_version_id;
  SELECT max(version_no) + 1 INTO v_no FROM app.notice_version WHERE notice_id = p_notice_id;

  INSERT INTO app.notice_version (
    notice_id, version_no, issuing_body_id, source_url, reference_number, publication_date,
    application_start_date, application_end_date, apply_url, age_criteria, fees, benefits,
    later_key_dates, where_applies, correction_info, category_fields,
    is_correction_by_bharat_notice, change_reason, created_by)
  VALUES (
    p_notice_id, v_no, v_current.issuing_body_id, v_current.source_url, v_current.reference_number, v_current.publication_date,
    v_current.application_start_date, v_current.application_end_date, v_current.apply_url, v_current.age_criteria,
    v_current.fees, v_current.benefits, v_current.later_key_dates, v_current.where_applies, v_current.correction_info,
    v_current.category_fields, p_by_bharat_notice, p_reason, p_admin_id)
  RETURNING id INTO v_new_id;

  INSERT INTO app.notice_item (version_id, kind, position, text_bn, text_hi, text_en)
  SELECT v_new_id, kind, position, text_bn, text_hi, text_en FROM app.notice_item WHERE version_id = v_current.id;

  INSERT INTO app.notice_translation (version_id, language, title, summary, details, search_keywords)
  SELECT v_new_id, language, title, summary, details, search_keywords FROM app.notice_translation WHERE version_id = v_current.id;

  INSERT INTO app.notice_document (version_id, document_id)
  SELECT v_new_id, document_id FROM app.notice_document WHERE version_id = v_current.id;

  -- Full re-verification (founder decision): every field starts unverified.
  INSERT INTO app.field_status (version_id, field_name, status, note, set_by)
  SELECT v_new_id, field_name, 'unverified', 'Copied from version ' || v_current.version_no || '; confirm against the source', p_admin_id
  FROM app.field_status WHERE version_id = v_current.id;

  -- The automatic "under correction" banner (FD-11).
  INSERT INTO app.notice_marker (notice_id, kind, reason, set_by)
  VALUES (p_notice_id, 'under_correction', p_reason, p_admin_id);

  UPDATE app.notice SET lifecycle = 'update_pending' WHERE id = p_notice_id;

  PERFORM app.write_audit(p_admin_id, 'start_correction', 'notice_version', v_new_id,
    jsonb_build_object('notice_id', p_notice_id, 'from_version_id', v_current.id, 'by_bharat_notice', p_by_bharat_notice), p_request_id);
  RETURN v_new_id;
END;
$$;

-- A correction started by mistake: the draft is kept, marked abandoned; the
-- banner is removed and the notice returns to published. Owner only.
CREATE FUNCTION app.abandon_correction(
  p_version_id bigint, p_admin_id bigint, p_reason text, p_request_id text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = app, pg_temp
AS $$
DECLARE
  v_version app.notice_version%ROWTYPE;
  v_notice app.notice%ROWTYPE;
BEGIN
  PERFORM app.require_admin(p_admin_id, ARRAY['owner']::app.admin_role[]);
  IF p_reason IS NULL OR length(trim(p_reason)) = 0 THEN
    RAISE EXCEPTION 'abandoning a correction needs a reason' USING ERRCODE = 'check_violation';
  END IF;
  SELECT * INTO v_version FROM app.notice_version WHERE id = p_version_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'version % does not exist', p_version_id USING ERRCODE = 'foreign_key_violation';
  END IF;
  SELECT * INTO v_notice FROM app.notice WHERE id = v_version.notice_id FOR UPDATE;
  SELECT * INTO v_version FROM app.notice_version WHERE id = p_version_id FOR UPDATE;
  IF v_version.status <> 'draft' OR v_version.abandoned_at IS NOT NULL
     OR v_notice.current_version_id IS NULL OR v_notice.lifecycle <> 'update_pending' THEN
    RAISE EXCEPTION 'version % is not a correction in progress', p_version_id USING ERRCODE = 'check_violation';
  END IF;

  UPDATE app.notice_version SET abandoned_at = now() WHERE id = p_version_id;
  UPDATE app.notice_marker SET cleared_by = p_admin_id, cleared_at = now()
  WHERE notice_id = v_notice.id AND kind = 'under_correction' AND cleared_at IS NULL;
  UPDATE app.notice SET lifecycle = 'published' WHERE id = v_notice.id;
  PERFORM app.write_audit(p_admin_id, 'abandon_correction', 'notice_version', p_version_id,
    jsonb_build_object('notice_id', v_notice.id, 'reason', p_reason), p_request_id);
END;
$$;

-- ------------------------------------------------------------ V6 -----------

CREATE OR REPLACE FUNCTION app.publish_notice_version(
  p_version_id bigint, p_admin_id bigint, p_request_id text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = app, pg_temp
AS $$
DECLARE
  v_notice app.notice%ROWTYPE;
  v_version app.notice_version%ROWTYPE;
  v_previous app.notice_version%ROWTYPE;
  v_count int;
  v_last_first_reading date;
  v_second_pass date;
  v_lang app.language;
  v_status app.language_status;
  v_hash text;
  v_key_changed boolean := true;
  v_carried text[] := ARRAY[]::text[];
BEGIN
  -- Step 6 first, so an unauthorised caller learns nothing else.
  PERFORM app.require_admin(p_admin_id, ARRAY['verifier', 'owner']::app.admin_role[]);

  SELECT * INTO v_version FROM app.notice_version WHERE id = p_version_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'version % does not exist', p_version_id USING ERRCODE = 'foreign_key_violation';
  END IF;

  -- Step 1: lock the notice row (MR-1, MR-2: notice before versions).
  SELECT * INTO v_notice FROM app.notice WHERE id = v_version.notice_id FOR UPDATE;
  SELECT * INTO v_version FROM app.notice_version WHERE id = p_version_id FOR UPDATE;

  -- Step 2: the version is a live draft of that notice.
  IF v_version.status <> 'draft' THEN
    RAISE EXCEPTION 'version % is %, not a draft', p_version_id, v_version.status USING ERRCODE = 'check_violation';
  END IF;
  IF v_version.abandoned_at IS NOT NULL THEN
    RAISE EXCEPTION 'version % was abandoned', p_version_id USING ERRCODE = 'check_violation';
  END IF;
  IF v_notice.current_version_id IS NULL THEN
    IF v_notice.lifecycle NOT IN ('in_review', 'awaiting_languages') THEN
      RAISE EXCEPTION 'notice % is %; it can be published only from in_review or awaiting_languages', v_notice.id, v_notice.lifecycle
        USING ERRCODE = 'check_violation';
    END IF;
  ELSE
    -- V6: a later version replaces the current one only as a correction.
    SELECT * INTO v_previous FROM app.notice_version WHERE id = v_notice.current_version_id FOR UPDATE;
    IF v_notice.lifecycle <> 'update_pending' THEN
      RAISE EXCEPTION 'notice % has no correction in progress', v_notice.id USING ERRCODE = 'check_violation';
    END IF;
    IF v_version.version_no <= v_previous.version_no THEN
      RAISE EXCEPTION 'version % is older than the current version', p_version_id USING ERRCODE = 'check_violation';
    END IF;
    IF v_version.change_reason IS NULL OR length(trim(v_version.change_reason)) = 0 THEN
      RAISE EXCEPTION 'version %: a correction needs a reason', p_version_id USING ERRCODE = 'check_violation';
    END IF;
    v_key_changed := app.key_facts(p_version_id) IS DISTINCT FROM app.key_facts(v_previous.id);
  END IF;

  -- Step 3a: a first reading for every field group.
  SELECT count(*) INTO v_count
  FROM unnest(enum_range(NULL::app.field_group)) AS g(grp)
  WHERE NOT EXISTS (SELECT 1 FROM app.verification_record r
                    WHERE r.version_id = p_version_id AND r.kind = 'first_reading' AND r.field_group = g.grp);
  IF v_count > 0 THEN
    RAISE EXCEPTION 'version %: % field group(s) have no verification record', p_version_id, v_count
      USING ERRCODE = 'check_violation';
  END IF;

  -- Step 3b (MVP-D4; corrections too, founder decision "Keep next day"): a
  -- second pass on a later calendar day (India time) than the latest first reading.
  SELECT max((verified_at AT TIME ZONE 'Asia/Kolkata')::date) INTO v_last_first_reading
  FROM app.verification_record WHERE version_id = p_version_id AND kind = 'first_reading';
  SELECT max((verified_at AT TIME ZONE 'Asia/Kolkata')::date) INTO v_second_pass
  FROM app.verification_record WHERE version_id = p_version_id AND kind = 'second_pass';
  IF v_second_pass IS NULL OR v_second_pass <= v_last_first_reading THEN
    RAISE EXCEPTION 'version %: the next-day re-check is missing (a second pass on a later day than %)',
      p_version_id, v_last_first_reading USING ERRCODE = 'check_violation';
  END IF;

  -- Step 3c: the category's field rules (architecture §14.7).
  SELECT count(*) INTO v_count
  FROM app.category_field_rule cr
  LEFT JOIN app.field_status fs ON fs.version_id = p_version_id AND fs.field_name = cr.field_name
  WHERE cr.category_code = v_notice.category_code
    AND ((cr.level = 'R' AND coalesce(fs.status, 'missing') <> 'verified')
      OR (cr.level = 'D' AND coalesce(fs.status, 'missing') NOT IN ('verified', 'not_stated', 'not_applicable')));
  IF v_count > 0 THEN
    RAISE EXCEPTION 'version %: % required field(s) are not resolved for category %', p_version_id, v_count, v_notice.category_code
      USING ERRCODE = 'check_violation';
  END IF;

  -- Step 4: evidence linked, and every verification record refers to a
  -- document linked to this version.
  IF NOT EXISTS (SELECT 1 FROM app.notice_document WHERE version_id = p_version_id) THEN
    RAISE EXCEPTION 'version %: no evidence document is linked', p_version_id USING ERRCODE = 'check_violation';
  END IF;
  SELECT count(*) INTO v_count
  FROM app.verification_record r
  WHERE r.version_id = p_version_id
    AND NOT EXISTS (SELECT 1 FROM app.notice_document d
                    WHERE d.version_id = p_version_id AND d.document_id = r.document_id);
  IF v_count > 0 THEN
    RAISE EXCEPTION 'version %: % verification record(s) refer to a document not linked to the version', p_version_id, v_count
      USING ERRCODE = 'check_violation';
  END IF;

  -- Step 5: Bengali, Hindi and English each verified for this text. For a
  -- correction with no key-fact change, a language whose text is identical to
  -- the published version's carries that verification forward (FD-11; §14.5).
  FOREACH v_lang IN ARRAY ARRAY['bn', 'hi', 'en']::app.language[] LOOP
    SELECT status INTO v_status FROM app.notice_translation WHERE version_id = p_version_id AND language = v_lang;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'version %: the % version is missing', p_version_id, v_lang USING ERRCODE = 'check_violation';
    END IF;
    v_hash := app.language_text_hash(p_version_id, v_lang);
    IF v_status = 'verified' AND EXISTS (SELECT 1 FROM app.language_verification_record
                                          WHERE version_id = p_version_id AND language = v_lang AND text_hash = v_hash) THEN
      CONTINUE;
    END IF;
    IF NOT v_key_changed AND v_hash = app.language_text_hash(v_previous.id, v_lang) THEN
      UPDATE app.notice_translation SET status = 'verified' WHERE version_id = p_version_id AND language = v_lang;
      v_carried := v_carried || v_lang::text;
      CONTINUE;
    END IF;
    IF v_status = 'verified' THEN
      RAISE EXCEPTION 'version %: the % text has changed since it was verified', p_version_id, v_lang
        USING ERRCODE = 'check_violation';
    END IF;
    RAISE EXCEPTION 'version %: the % version is not verified%', p_version_id, v_lang,
      CASE WHEN v_previous.id IS NOT NULL AND v_key_changed THEN ' (a key fact changed, so every language is re-checked)' ELSE '' END
      USING ERRCODE = 'check_violation';
  END LOOP;

  -- Step 7: supersede, publish, move the pointer, clear the banner, write the
  -- audit row. One transaction; the superseded row goes first (index I1).
  IF v_previous.id IS NOT NULL THEN
    UPDATE app.notice_version SET status = 'superseded' WHERE id = v_previous.id;
  END IF;
  UPDATE app.notice_version
  SET status = 'published', published_at = now(), published_by = p_admin_id
  WHERE id = p_version_id;
  UPDATE app.notice
  SET current_version_id = p_version_id, lifecycle = 'published', last_checked_at = now()
  WHERE id = v_notice.id;
  UPDATE app.notice_marker SET cleared_by = p_admin_id, cleared_at = now()
  WHERE notice_id = v_notice.id AND kind = 'under_correction' AND cleared_at IS NULL;
  PERFORM app.write_audit(p_admin_id, 'publish', 'notice_version', p_version_id,
    jsonb_build_object('notice_id', v_notice.id, 'superseded_version_id', v_previous.id,
                       'key_facts_changed', CASE WHEN v_previous.id IS NULL THEN NULL ELSE v_key_changed END,
                       'languages_carried_forward', to_jsonb(v_carried)), p_request_id);
END;
$$;

-- ------------------------------------------------------- privileges --------

REVOKE ALL ON FUNCTION app.key_facts(bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app.start_correction(bigint, bigint, text, boolean, text) TO api;
GRANT EXECUTE ON FUNCTION app.abandon_correction(bigint, bigint, text, text) TO api;

INSERT INTO app.schema_migration (name) VALUES ('0007_corrections');

COMMIT;
