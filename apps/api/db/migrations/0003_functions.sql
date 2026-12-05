-- =============================================================================
-- Migration 0003: functions (architecture §14.3 layer 2; TDP Rev 2–4, Rev 20)
-- Run as: migrator. Every function that changes state is SECURITY DEFINER,
-- owned by migrator, with search_path = app, pg_temp (TDP R6). EXECUTE is
-- revoked from PUBLIC and granted to api in 0004_privileges.sql.
-- =============================================================================

BEGIN;

SET LOCAL search_path = app;

-- ---------------------------------------------------------- helpers ----------

-- Raises unless the admin exists, is active and holds one of the roles.
CREATE FUNCTION app.require_admin(p_admin_id bigint, p_roles app.admin_role[])
RETURNS void
LANGUAGE plpgsql
STABLE
SET search_path = app, pg_temp
AS $$
DECLARE
  v_role app.admin_role;
  v_active boolean;
BEGIN
  SELECT role, active INTO v_role, v_active FROM app.admin_user WHERE id = p_admin_id;
  IF NOT FOUND OR NOT v_active THEN
    RAISE EXCEPTION 'admin % is not an active admin', p_admin_id USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF NOT (v_role = ANY (p_roles)) THEN
    RAISE EXCEPTION 'admin % has role %, which may not do this', p_admin_id, v_role
      USING ERRCODE = 'insufficient_privilege';
  END IF;
END;
$$;

CREATE FUNCTION app.write_audit(
  p_admin_id bigint, p_action text, p_entity text, p_entity_id bigint,
  p_details jsonb, p_request_id text)
RETURNS void
LANGUAGE sql
SET search_path = app, pg_temp
AS $$
  INSERT INTO app.audit_log (admin_id, action, entity, entity_id, details, request_id)
  VALUES (p_admin_id, p_action, p_entity, p_entity_id, coalesce(p_details, '{}'::jsonb), p_request_id);
$$;

-- -------------------------------------------------- language text hash -------

-- TDP L3a: SHA-256 over all per-language text stored with the version, computed
-- in the database. Serialisation "bn-text-v1": a header line, then for each
-- part a length-prefixed, NFC-normalised value on its own line, in a fixed order:
-- title, summary, details, search keywords, then every list item ordered by
-- kind and position (each item contributes "kind#position" and its text).
-- Length prefixes make the separators unambiguous. Changing this format needs
-- a new version name.
CREATE FUNCTION app.language_text_hash(p_version_id bigint, p_language app.language)
RETURNS text
LANGUAGE plpgsql
STABLE
SET search_path = app, pg_temp
AS $$
DECLARE
  v_buf text := 'bn-text-v1' || chr(10);
  v_part text;
  t app.notice_translation%ROWTYPE;
  i record;
BEGIN
  SELECT * INTO t FROM app.notice_translation WHERE version_id = p_version_id AND language = p_language;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;
  FOREACH v_part IN ARRAY ARRAY[t.title, t.summary, t.details, t.search_keywords] LOOP
    v_part := normalize(v_part, NFC);
    v_buf := v_buf || char_length(v_part) || ':' || v_part || chr(10);
  END LOOP;
  FOR i IN
    SELECT kind::text || '#' || position AS label,
           CASE p_language WHEN 'bn' THEN text_bn WHEN 'hi' THEN text_hi ELSE text_en END AS body
    FROM app.notice_item
    WHERE version_id = p_version_id
    ORDER BY kind, position
  LOOP
    v_part := normalize(i.label, NFC);
    v_buf := v_buf || char_length(v_part) || ':' || v_part || chr(10);
    v_part := normalize(i.body, NFC);
    v_buf := v_buf || char_length(v_part) || ':' || v_part || chr(10);
  END LOOP;
  RETURN encode(sha256(convert_to(v_buf, 'UTF8')), 'hex');
END;
$$;

-- ------------------------------------------------ language verification ------

-- Architecture §14.4: a language version is verified only after the facts of
-- its version have been read (every field group has a first reading); the
-- database computes and stores the hash of the exact text verified.
CREATE FUNCTION app.verify_language(
  p_version_id bigint, p_language app.language, p_reference_language app.language,
  p_admin_id bigint, p_request_id text DEFAULT NULL)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = app, pg_temp
AS $$
DECLARE
  v_notice_id bigint;
  v_hash text;
  v_missing int;
  v_record_id bigint;
BEGIN
  PERFORM app.require_admin(p_admin_id, ARRAY['verifier', 'owner']::app.admin_role[]);
  SELECT notice_id INTO v_notice_id FROM app.notice_version WHERE id = p_version_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'version % does not exist', p_version_id USING ERRCODE = 'foreign_key_violation';
  END IF;
  PERFORM 1 FROM app.notice WHERE id = v_notice_id FOR UPDATE;   -- MR-1: notice first
  PERFORM app.assert_version_draft(p_version_id);

  SELECT count(*) INTO v_missing
  FROM unnest(enum_range(NULL::app.field_group)) AS g(grp)
  WHERE NOT EXISTS (SELECT 1 FROM app.verification_record r
                    WHERE r.version_id = p_version_id AND r.kind = 'first_reading' AND r.field_group = g.grp);
  IF v_missing > 0 THEN
    RAISE EXCEPTION 'version %: % field group(s) not yet read; verify the facts before any language', p_version_id, v_missing
      USING ERRCODE = 'check_violation';
  END IF;

  v_hash := app.language_text_hash(p_version_id, p_language);
  IF v_hash IS NULL THEN
    RAISE EXCEPTION 'version % has no % text', p_version_id, p_language USING ERRCODE = 'check_violation';
  END IF;

  INSERT INTO app.language_verification_record (version_id, language, reference_language, text_hash, verified_by)
  VALUES (p_version_id, p_language, p_reference_language, v_hash, p_admin_id)
  RETURNING id INTO v_record_id;

  UPDATE app.notice_translation SET status = 'verified'
  WHERE version_id = p_version_id AND language = p_language;

  PERFORM app.write_audit(p_admin_id, 'verify_language', 'notice_version', p_version_id,
                          jsonb_build_object('language', p_language, 'reference_language', p_reference_language),
                          p_request_id);
  RETURN v_record_id;
END;
$$;

-- ------------------------------------------------------------- publish -------

-- Architecture §14.3 layer 2, steps 1–7; TDP V5 (first version only: refuses
-- if the notice already has a current version, since V6 is held); founder
-- decision MVP-D4 (next-day re-check before publishing).
CREATE FUNCTION app.publish_notice_version(
  p_version_id bigint, p_admin_id bigint, p_request_id text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = app, pg_temp
AS $$
DECLARE
  v_notice app.notice%ROWTYPE;
  v_version app.notice_version%ROWTYPE;
  v_count int;
  v_last_first_reading date;
  v_second_pass date;
  v_lang app.language;
  v_status app.language_status;
  v_hash text;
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

  -- Step 2: the version is a draft of that notice.
  IF v_version.status <> 'draft' THEN
    RAISE EXCEPTION 'version % is %, not a draft', p_version_id, v_version.status USING ERRCODE = 'check_violation';
  END IF;
  IF v_notice.current_version_id IS NOT NULL THEN
    RAISE EXCEPTION 'notice % already has a published version; publishing a later version is held (TDP V6)', v_notice.id
      USING ERRCODE = 'feature_not_supported';
  END IF;
  IF v_notice.lifecycle NOT IN ('in_review', 'awaiting_languages') THEN
    RAISE EXCEPTION 'notice % is %; it can be published only from in_review or awaiting_languages', v_notice.id, v_notice.lifecycle
      USING ERRCODE = 'check_violation';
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

  -- Step 3b (MVP-D4): a second pass on a later calendar day (India time) than
  -- the latest first reading.
  SELECT max((verified_at AT TIME ZONE 'Asia/Kolkata')::date) INTO v_last_first_reading
  FROM app.verification_record WHERE version_id = p_version_id AND kind = 'first_reading';
  SELECT max((verified_at AT TIME ZONE 'Asia/Kolkata')::date) INTO v_second_pass
  FROM app.verification_record WHERE version_id = p_version_id AND kind = 'second_pass';
  IF v_second_pass IS NULL OR v_second_pass <= v_last_first_reading THEN
    RAISE EXCEPTION 'version %: the next-day re-check is missing (a second pass on a later day than %)',
      p_version_id, v_last_first_reading USING ERRCODE = 'check_violation';
  END IF;

  -- Step 3c: the category's field rules (architecture §14.7). A field with no
  -- status row is "missing".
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

  -- Step 5: Bengali, Hindi and English each verified, with a record whose
  -- hash matches the text being published.
  FOREACH v_lang IN ARRAY ARRAY['bn', 'hi', 'en']::app.language[] LOOP
    SELECT status INTO v_status FROM app.notice_translation WHERE version_id = p_version_id AND language = v_lang;
    IF NOT FOUND OR v_status <> 'verified' THEN
      RAISE EXCEPTION 'version %: the % version is not verified', p_version_id, v_lang USING ERRCODE = 'check_violation';
    END IF;
    v_hash := app.language_text_hash(p_version_id, v_lang);
    IF NOT EXISTS (SELECT 1 FROM app.language_verification_record
                   WHERE version_id = p_version_id AND language = v_lang AND text_hash = v_hash) THEN
      RAISE EXCEPTION 'version %: the % text has changed since it was verified', p_version_id, v_lang
        USING ERRCODE = 'check_violation';
    END IF;
  END LOOP;

  -- Step 7: publish, move the pointer, write the audit row. One transaction.
  UPDATE app.notice_version
  SET status = 'published', published_at = now(), published_by = p_admin_id
  WHERE id = p_version_id;
  UPDATE app.notice
  SET current_version_id = p_version_id, lifecycle = 'published', last_checked_at = now()
  WHERE id = v_notice.id;
  PERFORM app.write_audit(p_admin_id, 'publish', 'notice_version', p_version_id,
                          jsonb_build_object('notice_id', v_notice.id), p_request_id);
END;
$$;

-- --------------------------------------------------- lifecycle transitions ---

-- TDP P1 group A transitions other than publishing (1, 2, 4, 5, 6, 7, 10, 11,
-- 12). Owner only (TDP row 32). Withdrawal needs a reason, which is stored in
-- the audit row. Groups B (provisional), C, D (takedown) and E (M-11) are not
-- implemented.
CREATE FUNCTION app.transition_notice(
  p_notice_id bigint, p_to app.notice_lifecycle, p_admin_id bigint,
  p_reason text DEFAULT NULL, p_request_id text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = app, pg_temp
AS $$
DECLARE
  v_from app.notice_lifecycle;
BEGIN
  PERFORM app.require_admin(p_admin_id, ARRAY['owner']::app.admin_role[]);
  SELECT lifecycle INTO v_from FROM app.notice WHERE id = p_notice_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'notice % does not exist', p_notice_id USING ERRCODE = 'foreign_key_violation';
  END IF;
  IF (v_from::text || '>' || p_to::text) NOT IN (
       'awaiting_review>in_review',            -- 1
       'in_review>awaiting_languages',         -- 2
       'in_review>awaiting_information',       -- 4
       'in_review>rejected',                   -- 5
       'awaiting_languages>rejected',          -- 6
       'awaiting_languages>expired_unverified',-- 7
       'published>withdrawn',                  -- 10
       'published>closed',                     -- 11
       'closed>withdrawn')                     -- 12
  THEN
    RAISE EXCEPTION 'transition % -> % is not allowed', v_from, p_to USING ERRCODE = 'check_violation';
  END IF;
  IF p_to = 'withdrawn' AND coalesce(btrim(p_reason), '') = '' THEN
    RAISE EXCEPTION 'a withdrawal needs a reason' USING ERRCODE = 'check_violation';
  END IF;
  UPDATE app.notice SET lifecycle = p_to WHERE id = p_notice_id;
  PERFORM app.write_audit(p_admin_id, 'transition', 'notice', p_notice_id,
                          jsonb_build_object('from', v_from, 'to', p_to, 'reason', p_reason), p_request_id);
END;
$$;

-- -------------------------------------------------------------- admins -------

-- Correction proposal PUB-1; TDP rows 28–30: admin rows are created and
-- changed only through these functions, by an active Owner. The first Owner is
-- created by migrator by hand. The last active Owner cannot be removed.
CREATE FUNCTION app.create_admin_user(
  p_actor_id bigint, p_email text, p_display_name text, p_role app.admin_role,
  p_request_id text DEFAULT NULL)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = app, pg_temp
AS $$
DECLARE
  v_id bigint;
BEGIN
  PERFORM app.require_admin(p_actor_id, ARRAY['owner']::app.admin_role[]);
  INSERT INTO app.admin_user (email, display_name, role) VALUES (lower(p_email), p_display_name, p_role)
  RETURNING id INTO v_id;
  PERFORM app.write_audit(p_actor_id, 'create_admin', 'admin_user', v_id,
                          jsonb_build_object('role', p_role), p_request_id);
  RETURN v_id;
END;
$$;

CREATE FUNCTION app.set_admin_user(
  p_actor_id bigint, p_admin_id bigint, p_role app.admin_role, p_active boolean,
  p_request_id text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = app, pg_temp
AS $$
DECLARE
  v_old app.admin_user%ROWTYPE;
BEGIN
  PERFORM app.require_admin(p_actor_id, ARRAY['owner']::app.admin_role[]);
  PERFORM 1 FROM app.admin_user WHERE role = 'owner' AND active FOR UPDATE;
  SELECT * INTO v_old FROM app.admin_user WHERE id = p_admin_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'admin % does not exist', p_admin_id USING ERRCODE = 'foreign_key_violation';
  END IF;
  IF v_old.role = 'owner' AND v_old.active AND (p_role <> 'owner' OR NOT p_active)
     AND (SELECT count(*) FROM app.admin_user WHERE role = 'owner' AND active) = 1 THEN
    RAISE EXCEPTION 'the last active Owner cannot be removed or demoted' USING ERRCODE = 'check_violation';
  END IF;
  UPDATE app.admin_user SET role = p_role, active = p_active WHERE id = p_admin_id;
  PERFORM app.write_audit(p_actor_id, 'set_admin', 'admin_user', p_admin_id,
                          jsonb_build_object('role', p_role, 'active', p_active), p_request_id);
END;
$$;

INSERT INTO app.schema_migration (name) VALUES ('0003_functions');

COMMIT;
