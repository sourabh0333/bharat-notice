-- =============================================================================
-- Migration 0002: guards (architecture §14.3 layer 3; correction proposal PUB-1;
-- TDP Rev 2 §5 rows 9, 13–17, 27; TDP Rev 4 §1; TDP Rev 20 §1.2.8)
-- Run as: migrator.
--
-- Triggers repeat what privileges already deny, so that a later GRANT mistake
-- cannot silently remove a protection. Every trigger is ENABLE ALWAYS, so the
-- session_replication_role setting cannot silence it.
-- =============================================================================

BEGIN;

SET LOCAL search_path = app;

-- ------------------------------------------------------------ helpers --------

-- Raises unless the version exists and is a draft.
CREATE FUNCTION app.assert_version_draft(p_version_id bigint)
RETURNS void
LANGUAGE plpgsql
SET search_path = app, pg_temp
AS $$
DECLARE
  v_status app.version_status;
BEGIN
  SELECT status INTO v_status FROM app.notice_version WHERE id = p_version_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'version % does not exist', p_version_id USING ERRCODE = 'foreign_key_violation';
  END IF;
  IF v_status <> 'draft' THEN
    RAISE EXCEPTION 'version % is %, not a draft: it cannot be changed', p_version_id, v_status
      USING ERRCODE = 'check_violation';
  END IF;
END;
$$;

-- ---------------------------------------------------- notice_version ---------

-- PUB-1: an inserted version must be a draft with no publication fields.
-- Raises instead of silently correcting the row.
CREATE FUNCTION app.guard_version_insert()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = app, pg_temp
AS $$
BEGIN
  IF NEW.status <> 'draft' OR NEW.published_at IS NOT NULL OR NEW.published_by IS NOT NULL THEN
    RAISE EXCEPTION 'a notice version can only be inserted as a draft' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

-- TDP Rev 4 §1: until V6 is approved, no change at all to a published or
-- superseded row. A draft may be edited, but its status and notice may change
-- only inside a migrator-owned SECURITY DEFINER function (interim role check,
-- TDP Rev 4), which is how app.publish_notice_version runs.
CREATE FUNCTION app.guard_version_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = app, pg_temp
AS $$
BEGIN
  IF OLD.status <> 'draft' THEN
    RAISE EXCEPTION 'version % is %: it can never be changed', OLD.id, OLD.status
      USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.notice_id IS DISTINCT FROM OLD.notice_id OR NEW.version_no IS DISTINCT FROM OLD.version_no THEN
    RAISE EXCEPTION 'a version cannot be moved to another notice or renumbered' USING ERRCODE = 'check_violation';
  END IF;
  IF (NEW.status, NEW.published_at, NEW.published_by)
     IS DISTINCT FROM (OLD.status, OLD.published_at, OLD.published_by)
     AND current_user <> 'migrator' THEN
    RAISE EXCEPTION 'publication fields can be set only by the publish function' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF NEW.status NOT IN ('draft', 'published') THEN
    RAISE EXCEPTION 'a draft can only become published' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER notice_version_insert_guard BEFORE INSERT ON app.notice_version
  FOR EACH ROW EXECUTE FUNCTION app.guard_version_insert();
CREATE TRIGGER notice_version_update_guard BEFORE UPDATE ON app.notice_version
  FOR EACH ROW EXECUTE FUNCTION app.guard_version_update();

-- ---------------------------------------------------- child tables -----------

-- PUB-1: field statuses, language versions, list items and evidence links
-- accept inserts, updates and deletes only while their version is a draft.
CREATE FUNCTION app.guard_child_of_draft()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = app, pg_temp
AS $$
BEGIN
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    PERFORM app.assert_version_draft(OLD.version_id);
  END IF;
  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    PERFORM app.assert_version_draft(NEW.version_id);
    RETURN NEW;
  END IF;
  RETURN OLD;
END;
$$;

CREATE TRIGGER notice_item_draft_guard BEFORE INSERT OR UPDATE OR DELETE ON app.notice_item
  FOR EACH ROW EXECUTE FUNCTION app.guard_child_of_draft();
CREATE TRIGGER notice_translation_draft_guard BEFORE INSERT OR UPDATE OR DELETE ON app.notice_translation
  FOR EACH ROW EXECUTE FUNCTION app.guard_child_of_draft();
CREATE TRIGGER field_status_draft_guard BEFORE INSERT OR UPDATE OR DELETE ON app.field_status
  FOR EACH ROW EXECUTE FUNCTION app.guard_child_of_draft();
CREATE TRIGGER notice_document_draft_guard BEFORE INSERT ON app.notice_document
  FOR EACH ROW EXECUTE FUNCTION app.guard_child_of_draft();
CREATE TRIGGER verification_record_draft_guard BEFORE INSERT ON app.verification_record
  FOR EACH ROW EXECUTE FUNCTION app.guard_child_of_draft();
CREATE TRIGGER language_verification_record_draft_guard BEFORE INSERT ON app.language_verification_record
  FOR EACH ROW EXECUTE FUNCTION app.guard_child_of_draft();

-- Architecture §14.4 item 7: editing the text of a verified language version
-- returns it to draft. (Its old verification record then no longer matches.)
CREATE FUNCTION app.reset_language_status_on_edit()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = app, pg_temp
AS $$
BEGIN
  IF (NEW.title, NEW.summary, NEW.details, NEW.search_keywords)
     IS DISTINCT FROM (OLD.title, OLD.summary, OLD.details, OLD.search_keywords)
     AND NEW.status = OLD.status THEN
    NEW.status := 'draft';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER notice_translation_reset_status BEFORE UPDATE ON app.notice_translation
  FOR EACH ROW EXECUTE FUNCTION app.reset_language_status_on_edit();

-- --------------------------------------------- never-changing rows -----------

-- Rows that are never updated or deleted by anyone but a manual migrator
-- procedure (architecture §11.3 rule 1): versions (deletion), documents,
-- evidence links, verification records, language verification records,
-- rechecks, audit rows, notices and admin users (deletion).
CREATE FUNCTION app.refuse_change()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = app, pg_temp
AS $$
BEGIN
  RAISE EXCEPTION '% on % is not allowed', TG_OP, TG_TABLE_NAME USING ERRCODE = 'insufficient_privilege';
END;
$$;

CREATE TRIGGER notice_version_no_delete BEFORE DELETE ON app.notice_version
  FOR EACH ROW EXECUTE FUNCTION app.refuse_change();
CREATE TRIGGER document_no_change BEFORE UPDATE OR DELETE ON app.document
  FOR EACH ROW EXECUTE FUNCTION app.refuse_change();
CREATE TRIGGER notice_document_no_change BEFORE UPDATE OR DELETE ON app.notice_document
  FOR EACH ROW EXECUTE FUNCTION app.refuse_change();
CREATE TRIGGER verification_record_no_change BEFORE UPDATE OR DELETE ON app.verification_record
  FOR EACH ROW EXECUTE FUNCTION app.refuse_change();
CREATE TRIGGER language_verification_record_no_change BEFORE UPDATE OR DELETE ON app.language_verification_record
  FOR EACH ROW EXECUTE FUNCTION app.refuse_change();
CREATE TRIGGER recheck_record_no_change BEFORE UPDATE OR DELETE ON app.recheck_record
  FOR EACH ROW EXECUTE FUNCTION app.refuse_change();
CREATE TRIGGER audit_log_no_change BEFORE UPDATE OR DELETE ON app.audit_log
  FOR EACH ROW EXECUTE FUNCTION app.refuse_change();
CREATE TRIGGER notice_no_delete BEFORE DELETE ON app.notice
  FOR EACH ROW EXECUTE FUNCTION app.refuse_change();
CREATE TRIGGER admin_user_no_delete BEFORE DELETE ON app.admin_user
  FOR EACH ROW EXECUTE FUNCTION app.refuse_change();
CREATE TRIGGER notice_marker_no_delete BEFORE DELETE ON app.notice_marker
  FOR EACH ROW EXECUTE FUNCTION app.refuse_change();

-- -------------------------------------------------------- TRUNCATE -----------

-- Row triggers do not fire on TRUNCATE (TDP Rev 20 §1.2.8): a statement-level
-- trigger refuses it on every table.
CREATE FUNCTION app.refuse_truncate()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = app, pg_temp
AS $$
BEGIN
  RAISE EXCEPTION 'TRUNCATE on % is not allowed', TG_TABLE_NAME USING ERRCODE = 'insufficient_privilege';
END;
$$;

DO $$
DECLARE
  t text;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'app' ORDER BY tablename LOOP
    EXECUTE format('CREATE TRIGGER %I BEFORE TRUNCATE ON app.%I FOR EACH STATEMENT EXECUTE FUNCTION app.refuse_truncate()',
                   t || '_no_truncate', t);
  END LOOP;
END;
$$;

-- ------------------------------------------------- ENABLE ALWAYS -------------

DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT c.relname AS tbl, tg.tgname AS trg
    FROM pg_trigger tg
    JOIN pg_class c ON c.oid = tg.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'app' AND NOT tg.tgisinternal
  LOOP
    EXECUTE format('ALTER TABLE app.%I ENABLE ALWAYS TRIGGER %I', r.tbl, r.trg);
  END LOOP;
END;
$$;

INSERT INTO app.schema_migration (name) VALUES ('0002_guards');

COMMIT;
