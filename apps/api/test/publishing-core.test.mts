// Role tests for the publishing core (MVP spec S5; architecture §14.3
// "Verification of the enforcement itself"; correction proposal PUB-1).
// Every forbidden action must fail; the one permitted publishing path must work.
// Runs only against the throw-away database on the local server (db-harness).
// All data is synthetic (".invalid" e-mail addresses, invented names).
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type pg from "pg";
import { getTableConfig, isPgEnum } from "drizzle-orm/pg-core";
import { connect, errorCode, resetTestDatabase } from "./db-harness.mts";
import * as schema from "../src/db/schema.ts";
import { findForbiddenFieldNames } from "../../../packages/shared/src/forbidden-fields.ts";
import { PHRASES } from "../../../packages/shared/src/phrases.ts";

const PERMISSION_DENIED = "42501";
const CHECK_VIOLATION = "23514";
const READ_ONLY_TRANSACTION = "25006";

let migrator: pg.Client;
let api: pg.Client;
let backup: pg.Client;
const admin = { owner: 0, editor: 0, verifier: 0, inactive: 0 };
let issuingBodyId = 0;
let counter = 0;

const GROUPS = ["source", "issuer_reference", "dates", "eligibility", "fees_benefits", "application", "category_tags"];

async function one<T = Record<string, unknown>>(client: pg.Client, sql: string, params: unknown[] = []): Promise<T> {
  const result = await client.query(sql, params);
  return result.rows[0] as T;
}

/** A draft notice with evidence, field statuses, three language versions and one list item, written as `api`. */
async function makeDraft(category = "synthetic_cat"): Promise<{ noticeId: number; versionId: number; documentId: number }> {
  counter += 1;
  const sha = createHash("sha256").update(`synthetic-document-${counter}`).digest("hex");
  const { id: documentId } = await one<{ id: number }>(api,
    `INSERT INTO document (sha256, size_bytes, page_count, media_type, source_page_url, retrieved_at, form, created_by)
     VALUES ($1, 1000, 2, 'application/pdf', 'https://example.invalid/notice', now(), 'reference_only', $2) RETURNING id`,
    [sha, admin.owner]);
  const { id: noticeId } = await one<{ id: number }>(api,
    `INSERT INTO notice (category_code, created_by) VALUES ($1, $2) RETURNING id`, [category, admin.owner]);
  const { id: versionId } = await one<{ id: number }>(api,
    `INSERT INTO notice_version (notice_id, version_no, issuing_body_id, source_url, application_end_date, created_by)
     VALUES ($1, 1, $2, 'https://example.invalid/notice', current_date + 30, $3) RETURNING id`,
    [noticeId, issuingBodyId, admin.owner]);
  await api.query(`INSERT INTO notice_document (version_id, document_id) VALUES ($1, $2)`, [versionId, documentId]);
  await api.query(
    `INSERT INTO field_status (version_id, field_name, status, note, document_id, set_by) VALUES
       ($1, 'issuing_authority', 'verified', NULL, $2, $3),
       ($1, 'reference_number', 'not_stated', 'Not given in the synthetic notice', $2, $3),
       ($1, 'application_end_date', 'verified', NULL, $2, $3)`,
    [versionId, documentId, admin.verifier]);
  for (const [language, title] of [["bn", "সিন্থেটিক বিজ্ঞপ্তি"], ["hi", "कृत्रिम सूचना"], ["en", "Synthetic notice"]]) {
    await api.query(`INSERT INTO notice_translation (version_id, language, title, summary) VALUES ($1, $2, $3, 'synthetic')`,
      [versionId, language, title]);
  }
  await api.query(
    `INSERT INTO notice_item (version_id, kind, position, text_bn, text_hi, text_en)
     VALUES ($1, 'eligibility', 1, 'যোগ্যতা', 'पात्रता', 'Eligibility')`, [versionId]);
  return { noticeId, versionId, documentId };
}

/** First readings of every field group, written as migrator so they can be dated in the past. */
async function readAllGroups(versionId: number, documentId: number, daysAgo: number): Promise<void> {
  for (const group of GROUPS) {
    await migrator.query(
      `INSERT INTO verification_record (version_id, kind, field_group, document_id, verified_by, verified_at)
       VALUES ($1, 'first_reading', $2, $3, $4, now() - make_interval(days => $5))`,
      [versionId, group, documentId, admin.verifier, daysAgo]);
  }
}

async function secondPass(versionId: number, documentId: number): Promise<void> {
  await api.query(`INSERT INTO verification_record (version_id, kind, document_id, verified_by) VALUES ($1, 'second_pass', $2, $3)`,
    [versionId, documentId, admin.verifier]);
}

async function verifyAllLanguages(versionId: number): Promise<void> {
  for (const language of ["bn", "hi", "en"]) {
    await api.query(`SELECT verify_language($1, $2, 'en', $3)`, [versionId, language, admin.verifier]);
  }
}

async function toAwaitingLanguages(noticeId: number): Promise<void> {
  await api.query(`SELECT transition_notice($1, 'in_review', $2)`, [noticeId, admin.owner]);
  await api.query(`SELECT transition_notice($1, 'awaiting_languages', $2)`, [noticeId, admin.owner]);
}

/** A draft that satisfies every publishing check. */
async function readyDraft(): Promise<{ noticeId: number; versionId: number; documentId: number }> {
  const draft = await makeDraft();
  await readAllGroups(draft.versionId, draft.documentId, 2);
  await secondPass(draft.versionId, draft.documentId);
  await verifyAllLanguages(draft.versionId);
  await toAwaitingLanguages(draft.noticeId);
  return draft;
}

const publish = (versionId: number, adminId: number): Promise<unknown> =>
  api.query(`SELECT publish_notice_version($1, $2)`, [versionId, adminId]);

before(async () => {
  const applied = await resetTestDatabase();
  assert.deepEqual(applied, [
    "0001_core_schema.sql", "0002_guards.sql", "0003_functions.sql", "0004_privileges.sql", "0005_launch_categories.sql",
    "0006_reference_lists.sql", "0007_corrections.sql", "0008_issuing_offices.sql",
    "0009_idempotency.sql",
  ]);
  migrator = await connect("migrator");
  api = await connect("api");
  backup = await connect("backup");
  // The first Owner and the other synthetic admins are created by migrator by hand (TDP row 30).
  const rows = (await migrator.query(
    `INSERT INTO admin_user (email, display_name, role) VALUES
       ('owner@test.invalid', 'Synthetic Owner', 'owner'),
       ('editor@test.invalid', 'Synthetic Editor', 'editor'),
       ('verifier@test.invalid', 'Synthetic Verifier', 'verifier'),
       ('inactive@test.invalid', 'Synthetic Inactive', 'verifier')
     RETURNING id, email`)).rows as { id: number; email: string }[];
  for (const row of rows) admin[row.email.split("@")[0] as keyof typeof admin] = Number(row.id);
  await migrator.query(`UPDATE admin_user SET active = false WHERE id = $1`, [admin.inactive]);
  await migrator.query(`INSERT INTO category (code, label_en) VALUES ('synthetic_cat', 'Synthetic category')`);
  await migrator.query(
    `INSERT INTO category_field_rule (category_code, field_name, level) VALUES
       ('synthetic_cat', 'issuing_authority', 'R'),
       ('synthetic_cat', 'reference_number', 'D'),
       ('synthetic_cat', 'application_end_date', 'R'),
       ('synthetic_cat', 'later_key_dates', 'O')`);
  ({ id: issuingBodyId } = await one<{ id: number }>(migrator,
    `INSERT INTO issuing_body (name, jurisdiction) VALUES ('Synthetic Issuing Body', 'west_bengal') RETURNING id`));
});

after(async () => {
  await Promise.all([migrator?.end(), api?.end(), backup?.end()]);
});

describe("roles and memberships", () => {
  test("no service role is a superuser or a member of any role", async () => {
    const rows = (await migrator.query(
      `SELECT r.rolname, r.rolsuper, (SELECT count(*) FROM pg_auth_members m WHERE m.member = r.oid)::int AS memberships
       FROM pg_roles r WHERE r.rolname IN ('migrator', 'api', 'backup') ORDER BY 1`)).rows;
    assert.deepEqual(rows, [
      { rolname: "api", rolsuper: false, memberships: 0 },
      { rolname: "backup", rolsuper: false, memberships: 0 },
      { rolname: "migrator", rolsuper: false, memberships: 0 },
    ]);
  });

  test("api and backup cannot create objects in app or public", async () => {
    assert.equal(await errorCode(api.query(`CREATE TABLE app.x (id int)`)), PERMISSION_DENIED);
    assert.equal(await errorCode(api.query(`CREATE TABLE public.x (id int)`)), PERMISSION_DENIED);
    // backup sessions are read-only, so CREATE is refused before the privilege
    // check; in a read-write session it is refused by privileges as well.
    assert.equal(await errorCode(backup.query(`CREATE TABLE app.x (id int)`)), READ_ONLY_TRANSACTION);
    await backup.query(`SET SESSION CHARACTERISTICS AS TRANSACTION READ WRITE`);
    try {
      assert.equal(await errorCode(backup.query(`CREATE TABLE app.x (id int)`)), PERMISSION_DENIED);
      assert.equal(await errorCode(backup.query(`CREATE TABLE public.x (id int)`)), PERMISSION_DENIED);
    } finally {
      await backup.query(`SET SESSION CHARACTERISTICS AS TRANSACTION READ ONLY`);
    }
  });

  test("no function is executable by PUBLIC", async () => {
    const rows = (await migrator.query(
      `SELECT p.proname FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
       WHERE n.nspname = 'app' AND has_function_privilege('public', p.oid, 'EXECUTE')`)).rows;
    assert.deepEqual(rows, []);
  });
});

describe("the permitted path: publishing a verified first version", () => {
  test("a fully verified draft is published, the pointer moves and an audit row is written", async () => {
    const { noticeId, versionId } = await readyDraft();
    await publish(versionId, admin.verifier);
    const version = await one(api, `SELECT status, published_by FROM notice_version WHERE id = $1`, [versionId]);
    assert.deepEqual(version, { status: "published", published_by: String(admin.verifier) });
    const notice = await one(api, `SELECT lifecycle, current_version_id FROM notice WHERE id = $1`, [noticeId]);
    assert.deepEqual(notice, { lifecycle: "published", current_version_id: String(versionId) });
    const audit = await one<{ n: number }>(api,
      `SELECT count(*)::int AS n FROM audit_log WHERE action = 'publish' AND entity_id = $1`, [versionId]);
    assert.equal(audit.n, 1);
  });
});

describe("publication state cannot be written directly (layer 1)", () => {
  test("api cannot update a version's status or publication fields", async () => {
    const { versionId } = await makeDraft();
    assert.equal(await errorCode(api.query(`UPDATE notice_version SET status = 'published' WHERE id = $1`, [versionId])), PERMISSION_DENIED);
    assert.equal(await errorCode(api.query(`UPDATE notice_version SET published_at = now() WHERE id = $1`, [versionId])), PERMISSION_DENIED);
  });

  test("api cannot move the current-version pointer, the lifecycle or public access", async () => {
    const { noticeId, versionId } = await makeDraft();
    assert.equal(await errorCode(api.query(`UPDATE notice SET current_version_id = $2 WHERE id = $1`, [noticeId, versionId])), PERMISSION_DENIED);
    assert.equal(await errorCode(api.query(`UPDATE notice SET lifecycle = 'published' WHERE id = $1`, [noticeId])), PERMISSION_DENIED);
    assert.equal(await errorCode(api.query(`UPDATE notice SET public_access = 'taken_down' WHERE id = $1`, [noticeId])), PERMISSION_DENIED);
  });

  test("api cannot insert a version with a status (PUB-1, privileges)", async () => {
    const { noticeId } = await makeDraft();
    assert.equal(await errorCode(api.query(
      `INSERT INTO notice_version (notice_id, version_no, status, created_by) VALUES ($1, 2, 'published', $2)`,
      [noticeId, admin.owner])), PERMISSION_DENIED);
  });

  test("even migrator cannot insert a non-draft version (PUB-1 insert trigger)", async () => {
    const { noticeId } = await makeDraft();
    assert.equal(await errorCode(migrator.query(
      `INSERT INTO notice_version (notice_id, version_no, status, published_at, published_by, created_by)
       VALUES ($1, 2, 'published', now(), $2, $2)`, [noticeId, admin.owner])), CHECK_VIOLATION);
  });

  test("api cannot set verification times (server time only)", async () => {
    const { versionId, documentId } = await makeDraft();
    assert.equal(await errorCode(api.query(
      `INSERT INTO verification_record (version_id, kind, document_id, verified_by, verified_at)
       VALUES ($1, 'second_pass', $2, $3, now() + interval '2 days')`, [versionId, documentId, admin.verifier])), PERMISSION_DENIED);
  });

  test("api cannot change language statuses directly", async () => {
    const { versionId } = await makeDraft();
    assert.equal(await errorCode(api.query(
      `UPDATE notice_translation SET status = 'verified' WHERE version_id = $1`, [versionId])), PERMISSION_DENIED);
  });
});

describe("published content cannot be changed (layer 3)", () => {
  let published: { noticeId: number; versionId: number; documentId: number };

  before(async () => {
    published = await readyDraft();
    await publish(published.versionId, admin.owner);
  });

  test("a published version cannot be updated, even by migrator", async () => {
    assert.equal(await errorCode(api.query(`UPDATE notice_version SET reference_number = 'X' WHERE id = $1`, [published.versionId])), CHECK_VIOLATION);
    assert.equal(await errorCode(migrator.query(`UPDATE notice_version SET reference_number = 'X' WHERE id = $1`, [published.versionId])), CHECK_VIOLATION);
  });

  test("no child row of a published version can be added, changed or removed (PUB-1)", async () => {
    const v = published.versionId;
    const d = published.documentId;
    assert.equal(await errorCode(api.query(`UPDATE notice_translation SET title = 'changed' WHERE version_id = $1`, [v])), CHECK_VIOLATION);
    assert.equal(await errorCode(api.query(`UPDATE field_status SET note = 'x' WHERE version_id = $1`, [v])), CHECK_VIOLATION);
    assert.equal(await errorCode(api.query(`UPDATE notice_item SET text_en = 'x' WHERE version_id = $1`, [v])), CHECK_VIOLATION);
    assert.equal(await errorCode(api.query(
      `INSERT INTO field_status (version_id, field_name, status, set_by) VALUES ($1, 'fees', 'unverified', $2)`, [v, admin.verifier])), CHECK_VIOLATION);
    assert.equal(await errorCode(api.query(
      `INSERT INTO notice_item (version_id, kind, position) VALUES ($1, 'document', 1)`, [v])), CHECK_VIOLATION);
    assert.equal(await errorCode(api.query(
      `INSERT INTO verification_record (version_id, kind, document_id, verified_by) VALUES ($1, 'second_pass', $2, $3)`, [v, d, admin.verifier])), CHECK_VIOLATION);
    assert.equal(await errorCode(migrator.query(`DELETE FROM notice_translation WHERE version_id = $1`, [v])), CHECK_VIOLATION);
  });

  test("a later version cannot be inserted directly; only start_correction begins one (V7)", async () => {
    assert.equal(await errorCode(api.query(
      `INSERT INTO notice_version (notice_id, version_no, created_by) VALUES ($1, 2, $2)`,
      [published.noticeId, admin.owner])), PERMISSION_DENIED);
  });

  test("verification records, evidence links, documents and audit rows never change", async () => {
    for (const table of ["audit_log", "verification_record", "language_verification_record", "notice_document", "document"]) {
      // api: refused by privileges. migrator (the owner): refused by the trigger.
      assert.equal(await errorCode(api.query(`DELETE FROM ${table}`)), PERMISSION_DENIED, table);
      assert.equal(await errorCode(migrator.query(`DELETE FROM ${table}`)), PERMISSION_DENIED, table);
    }
    assert.equal(await errorCode(migrator.query(`UPDATE audit_log SET action = 'x'`)), PERMISSION_DENIED);
  });

  test("TRUNCATE is refused for api and, by trigger, even for migrator", async () => {
    assert.equal(await errorCode(api.query(`TRUNCATE audit_log`)), PERMISSION_DENIED);
    assert.equal(await errorCode(migrator.query(`TRUNCATE audit_log`)), PERMISSION_DENIED);
  });

  test("versions and notices cannot be deleted", async () => {
    assert.equal(await errorCode(api.query(`DELETE FROM notice_version WHERE id = $1`, [published.versionId])), PERMISSION_DENIED);
    assert.equal(await errorCode(migrator.query(`DELETE FROM notice_version WHERE id = $1`, [published.versionId])), PERMISSION_DENIED);
    assert.equal(await errorCode(migrator.query(`DELETE FROM notice WHERE id = $1`, [published.noticeId])), PERMISSION_DENIED);
  });
});

describe("the publish function refuses incomplete versions (layer 2)", () => {
  test("refused for an Editor and for an inactive Verifier", async () => {
    const { versionId } = await readyDraft();
    assert.equal(await errorCode(publish(versionId, admin.editor)), PERMISSION_DENIED);
    assert.equal(await errorCode(publish(versionId, admin.inactive)), PERMISSION_DENIED);
  });

  test("refused with a field group not yet read", async () => {
    const { noticeId, versionId, documentId } = await makeDraft();
    for (const group of GROUPS.slice(1)) {
      await migrator.query(
        `INSERT INTO verification_record (version_id, kind, field_group, document_id, verified_by, verified_at)
         VALUES ($1, 'first_reading', $2, $3, $4, now() - interval '2 days')`, [versionId, group, documentId, admin.verifier]);
    }
    await secondPass(versionId, documentId);
    await toAwaitingLanguages(noticeId);
    assert.equal(await errorCode(publish(versionId, admin.owner)), CHECK_VIOLATION);
  });

  test("refused without the next-day re-check (MVP-D4)", async () => {
    const { noticeId, versionId, documentId } = await makeDraft();
    await readAllGroups(versionId, documentId, 0);   // read today
    await secondPass(versionId, documentId);          // also today
    await verifyAllLanguages(versionId);
    await toAwaitingLanguages(noticeId);
    assert.equal(await errorCode(publish(versionId, admin.owner)), CHECK_VIOLATION);
  });

  test("refused when a required (R) field is not verified", async () => {
    const draft = await makeDraft();
    await api.query(`UPDATE field_status SET status = 'not_applicable', note = 'synthetic'
                     WHERE version_id = $1 AND field_name = 'application_end_date'`, [draft.versionId]);
    await readAllGroups(draft.versionId, draft.documentId, 2);
    await secondPass(draft.versionId, draft.documentId);
    await verifyAllLanguages(draft.versionId);
    await toAwaitingLanguages(draft.noticeId);
    assert.equal(await errorCode(publish(draft.versionId, admin.owner)), CHECK_VIOLATION);
  });

  test("refused when a verification record refers to a document not linked to the version", async () => {
    const draft = await makeDraft();
    const other = await makeDraft();
    await readAllGroups(draft.versionId, draft.documentId, 2);
    await api.query(`INSERT INTO verification_record (version_id, kind, document_id, verified_by) VALUES ($1, 'second_pass', $2, $3)`,
      [draft.versionId, other.documentId, admin.verifier]);
    await verifyAllLanguages(draft.versionId);
    await toAwaitingLanguages(draft.noticeId);
    assert.equal(await errorCode(publish(draft.versionId, admin.owner)), CHECK_VIOLATION);
  });

  test("refused when a language text changed after it was verified; the edit returns it to draft", async () => {
    const draft = await readyDraft();
    await api.query(`UPDATE notice_translation SET summary = 'edited after verification' WHERE version_id = $1 AND language = 'hi'`,
      [draft.versionId]);
    const row = await one(api, `SELECT status FROM notice_translation WHERE version_id = $1 AND language = 'hi'`, [draft.versionId]);
    assert.deepEqual(row, { status: "draft" });
    assert.equal(await errorCode(publish(draft.versionId, admin.owner)), CHECK_VIOLATION);
  });

  test("refused when a list item's text changed after verification (the hash covers items)", async () => {
    const draft = await readyDraft();
    await api.query(`UPDATE notice_item SET text_bn = 'পরিবর্তিত' WHERE version_id = $1`, [draft.versionId]);
    assert.equal(await errorCode(publish(draft.versionId, admin.owner)), CHECK_VIOLATION);
  });

  test("a language cannot be verified before the facts have been read", async () => {
    const { versionId } = await makeDraft();
    assert.equal(await errorCode(api.query(`SELECT verify_language($1, 'bn', 'en', $2)`, [versionId, admin.verifier])), CHECK_VIOLATION);
  });
});

describe("lifecycle transitions", () => {
  test("only allowed transitions, only by the Owner; withdrawal needs a reason", async () => {
    const { noticeId, versionId } = await readyDraft();
    await publish(versionId, admin.owner);
    assert.equal(await errorCode(api.query(`SELECT transition_notice($1, 'in_review', $2)`, [noticeId, admin.owner])), CHECK_VIOLATION);
    assert.equal(await errorCode(api.query(`SELECT transition_notice($1, 'withdrawn', $2, 'r')`, [noticeId, admin.verifier])), PERMISSION_DENIED);
    assert.equal(await errorCode(api.query(`SELECT transition_notice($1, 'withdrawn', $2)`, [noticeId, admin.owner])), CHECK_VIOLATION);
    await api.query(`SELECT transition_notice($1, 'withdrawn', $2, 'Cancelled by the issuing body (synthetic)')`, [noticeId, admin.owner]);
    const notice = await one(api, `SELECT lifecycle, current_version_id FROM notice WHERE id = $1`, [noticeId]);
    assert.deepEqual(notice, { lifecycle: "withdrawn", current_version_id: String(versionId) });
  });
});

describe("admin users", () => {
  test("api cannot write admin_user directly; only an active Owner can create or change admins", async () => {
    assert.equal(await errorCode(api.query(`INSERT INTO admin_user (email, display_name, role) VALUES ('x@test.invalid', 'X', 'owner')`)), PERMISSION_DENIED);
    assert.equal(await errorCode(api.query(`UPDATE admin_user SET role = 'owner'`)), PERMISSION_DENIED);
    assert.equal(await errorCode(api.query(`SELECT create_admin_user($1, 'new@test.invalid', 'New', 'editor')`, [admin.verifier])), PERMISSION_DENIED);
    const { create_admin_user: newId } = await one<{ create_admin_user: string }>(api,
      `SELECT create_admin_user($1, 'new@test.invalid', 'New', 'editor')`, [admin.owner]);
    assert.ok(Number(newId) > 0);
  });

  test("the last active Owner cannot be demoted or deactivated", async () => {
    assert.equal(await errorCode(api.query(`SELECT set_admin_user($1, $1, 'verifier', true)`, [admin.owner])), CHECK_VIOLATION);
    assert.equal(await errorCode(api.query(`SELECT set_admin_user($1, $1, 'owner', false)`, [admin.owner])), CHECK_VIOLATION);
  });

  test("api cannot call internal helper functions", async () => {
    assert.equal(await errorCode(api.query(`SELECT require_admin($1, ARRAY['owner']::admin_role[])`, [admin.owner])), PERMISSION_DENIED);
    assert.equal(await errorCode(api.query(`SELECT write_audit(NULL, 'x', 'x', NULL, NULL, NULL)`)), PERMISSION_DENIED);
  });
});

describe("the backup role is read-only", () => {
  test("backup can read every table", async () => {
    const tables = (await migrator.query(`SELECT tablename FROM pg_tables WHERE schemaname = 'app' ORDER BY 1`)).rows as { tablename: string }[];
    for (const { tablename } of tables) {
      await backup.query(`SELECT count(*) FROM ${tablename}`);
    }
  });

  test("backup sessions are read-only and backup holds no write or EXECUTE privilege", async () => {
    assert.equal((await one<{ v: string }>(backup, `SELECT current_setting('default_transaction_read_only') AS v`)).v, "on");
    assert.equal(await errorCode(backup.query(`INSERT INTO audit_log (action, entity) VALUES ('x', 'x')`)), READ_ONLY_TRANSACTION);
    await backup.query(`SET SESSION CHARACTERISTICS AS TRANSACTION READ WRITE`);
    try {
      assert.equal(await errorCode(backup.query(`INSERT INTO audit_log (action, entity) VALUES ('x', 'x')`)), PERMISSION_DENIED);
      assert.equal(await errorCode(backup.query(`UPDATE notice SET lifecycle = 'closed'`)), PERMISSION_DENIED);
      assert.equal(await errorCode(backup.query(`SELECT publish_notice_version(1, 1)`)), PERMISSION_DENIED);
    } finally {
      await backup.query(`SET SESSION CHARACTERISTICS AS TRANSACTION READ ONLY`);
    }
  });
});

// The approved field rules for the launch categories (migration 0005; founder
// decision of 2 December 2026; architecture §14.7). Order: jobs, schemes, scholarships.
const LAUNCH_MATRIX: Record<string, [string, string, string]> = {
  issuing_authority: ["R", "R", "R"],
  source_url: ["R", "R", "R"],
  evidence_record: ["R", "R", "R"],
  reference_number: ["D", "D", "D"],
  publication_date: ["D", "D", "D"],
  application_start_date: ["D", "D", "D"],
  application_end_date: ["R", "D", "R"],
  eligibility: ["R", "R", "R"],
  age_criteria: ["D", "D", "D"],
  qualification: ["R", "D", "R"],
  fees: ["D", "D", "D"],
  benefits: ["D", "R", "R"],
  how_to_apply: ["R", "R", "R"],
  later_key_dates: ["D", "O", "D"],
  where_applies: ["R", "R", "R"],
  correction_info: ["D", "D", "D"],
  sensitive_data_check: ["R", "R", "R"],
};
const LAUNCH_CATEGORIES = ["jobs_recruitment", "schemes_benefits", "scholarships_education"] as const;

/** A launch-category draft with every field verified except the closing date, which is recorded as "not applicable". */
async function launchDraftWithOngoingDate(category: string): Promise<{ noticeId: number; versionId: number; documentId: number }> {
  const draft = await makeDraft(category);
  for (const field of Object.keys(LAUNCH_MATRIX)) {
    if (["issuing_authority", "reference_number", "application_end_date"].includes(field)) continue;
    await api.query(`INSERT INTO field_status (version_id, field_name, status, document_id, set_by) VALUES ($1, $2, 'verified', $3, $4)`,
      [draft.versionId, field, draft.documentId, admin.verifier]);
  }
  await api.query(`UPDATE field_status SET status = 'not_applicable', note = 'Synthetic: open-ended, ongoing'
                   WHERE version_id = $1 AND field_name = 'application_end_date'`, [draft.versionId]);
  await readAllGroups(draft.versionId, draft.documentId, 2);
  await secondPass(draft.versionId, draft.documentId);
  await verifyAllLanguages(draft.versionId);
  await toAwaitingLanguages(draft.noticeId);
  return draft;
}

describe("launch categories and their field rules (migration 0005)", () => {
  test("the three launch categories exist with the approved labels", async () => {
    const rows = (await api.query(`SELECT code, label_en FROM category WHERE code <> 'synthetic_cat' ORDER BY code`)).rows;
    assert.deepEqual(rows, [
      { code: "jobs_recruitment", label_en: "Jobs and recruitment" },
      { code: "schemes_benefits", label_en: "Schemes and benefits" },
      { code: "scholarships_education", label_en: "Scholarships and education" },
    ]);
  });

  test("each category's field rules match the approved matrix exactly", async () => {
    const rows = (await api.query(
      `SELECT category_code, field_name, level::text AS level FROM category_field_rule
       WHERE category_code <> 'synthetic_cat' ORDER BY category_code, field_name`)).rows as
      { category_code: string; field_name: string; level: string }[];
    const expected = LAUNCH_CATEGORIES.flatMap((code, index) =>
      Object.entries(LAUNCH_MATRIX).map(([field_name, levels]) => ({ category_code: code, field_name, level: levels[index] })))
      .sort((a, b) => a.category_code.localeCompare(b.category_code) || a.field_name.localeCompare(b.field_name));
    assert.equal(rows.length, 51);
    assert.deepEqual(rows, expected);
  });

  test("api cannot add, change or remove categories or field rules", async () => {
    assert.equal(await errorCode(api.query(`INSERT INTO category (code, label_en) VALUES ('x', 'x')`)), PERMISSION_DENIED);
    assert.equal(await errorCode(api.query(`UPDATE category SET label_en = 'x' WHERE code = 'jobs_recruitment'`)), PERMISSION_DENIED);
    assert.equal(await errorCode(api.query(
      `INSERT INTO category_field_rule (category_code, field_name, level) VALUES ('jobs_recruitment', 'x', 'O')`)), PERMISSION_DENIED);
    assert.equal(await errorCode(api.query(
      `UPDATE category_field_rule SET level = 'O' WHERE category_code = 'jobs_recruitment'`)), PERMISSION_DENIED);
    assert.equal(await errorCode(api.query(
      `DELETE FROM category_field_rule WHERE category_code = 'jobs_recruitment'`)), PERMISSION_DENIED);
  });

  test("a closing date recorded as 'not applicable' blocks jobs and scholarships but is accepted for schemes", async () => {
    for (const category of ["jobs_recruitment", "scholarships_education"]) {
      const draft = await launchDraftWithOngoingDate(category);
      assert.equal(await errorCode(publish(draft.versionId, admin.verifier)), CHECK_VIOLATION, category);
    }
    const scheme = await launchDraftWithOngoingDate("schemes_benefits");
    await publish(scheme.versionId, admin.verifier);
    const row = await one<{ status: string }>(api, `SELECT status FROM notice_version WHERE id = $1`, [scheme.versionId]);
    assert.equal(row.status, "published");
  });

  test("a launch-category draft with a required field missing is refused", async () => {
    const draft = await makeDraft("schemes_benefits");
    await readAllGroups(draft.versionId, draft.documentId, 2);
    await secondPass(draft.versionId, draft.documentId);
    await verifyAllLanguages(draft.versionId);
    await toAwaitingLanguages(draft.noticeId);
    assert.equal(await errorCode(publish(draft.versionId, admin.verifier)), CHECK_VIOLATION);
  });
});

describe("the Drizzle schema mirrors the migrations", () => {
  type Column = { table: string; column: string; type: string; not_null: boolean; has_default: boolean };
  const order = (a: Column, b: Column): number =>
    a.table < b.table ? -1 : a.table > b.table ? 1 : a.column < b.column ? -1 : a.column > b.column ? 1 : 0;

  test("every table and column matches in name, type, nullability and default", async () => {
    const inDatabase = ((await migrator.query(
      `SELECT c.relname AS table, a.attname AS column, format_type(a.atttypid, a.atttypmod) AS type,
              a.attnotnull AS not_null, (a.atthasdef OR a.attidentity <> '') AS has_default
       FROM pg_attribute a
       JOIN pg_class c ON c.oid = a.attrelid
       JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = 'app' AND c.relkind = 'r' AND a.attnum > 0 AND NOT a.attisdropped`)).rows as Column[])
      .map((row) => ({ ...row, type: row.type.replace(/^app\./, "") }))
      .sort(order);
    const inDrizzle = Object.values(schema.tables).flatMap((table) => {
      const config = getTableConfig(table);
      assert.equal(config.schema, "app", config.name);
      return config.columns.map((column) => ({
        table: config.name,
        column: column.name,
        type: column.getSQLType(),
        not_null: column.notNull,
        has_default: column.hasDefault || column.generatedIdentity !== undefined,
      }));
    }).sort(order);
    assert.deepEqual(inDrizzle, inDatabase);
  });

  test("every enum type has the same values in the same order", async () => {
    const rows = (await migrator.query(
      `SELECT t.typname AS name, array_agg(e.enumlabel::text ORDER BY e.enumsortorder) AS values
       FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid JOIN pg_namespace n ON n.oid = t.typnamespace
       WHERE n.nspname = 'app' GROUP BY t.typname`)).rows as { name: string; values: string[] }[];
    const inDatabase = Object.fromEntries(rows.map((row) => [row.name, row.values]));
    const inDrizzle = Object.fromEntries(Object.values(schema).flatMap((e) => (isPgEnum(e) ? [[e.enumName, [...e.enumValues]]] : [])));
    assert.deepEqual(inDrizzle, inDatabase);
  });
});

// APP-P1-10, MVP spec S11 (schema part): no Aadhaar, bank, password or OTP
// fields anywhere (architecture "No columns for Aadhaar, bank details,
// passwords or OTPs"; requirement R10). Uses the shared name-based guard
// `packages/shared/src/forbidden-fields.ts`. A name check cannot prove absence
// (for example `acct_no` would pass), so the schema review remains necessary.
describe("no forbidden personal-data fields in the schema (S11, APP-P1-10)", () => {
  test("the shared guard catches the forbidden names it is meant to catch", () => {
    const found = findForbiddenFieldNames(["aadhaar_number", "user_password", "otp", "bank_ifsc", "bankAccount", "title"]);
    assert.deepEqual(found.map((m) => m.name), ["aadhaar_number", "user_password", "otp", "bank_ifsc", "bankAccount"]);
  });

  test("no table, column, type, enum value, function or argument name in the database is forbidden", async () => {
    const names = (await migrator.query(
      `SELECT 'table ' || c.relname AS what, c.relname AS name
         FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname IN ('app', 'public')
       UNION ALL
       SELECT 'column ' || c.relname || '.' || a.attname, a.attname
         FROM pg_attribute a JOIN pg_class c ON c.oid = a.attrelid JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname IN ('app', 'public') AND a.attnum > 0 AND NOT a.attisdropped
       UNION ALL
       SELECT 'type ' || t.typname, t.typname
         FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname IN ('app', 'public')
       UNION ALL
       SELECT 'enum value ' || t.typname || '.' || e.enumlabel, e.enumlabel::text
         FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid JOIN pg_namespace n ON n.oid = t.typnamespace
        WHERE n.nspname = 'app'
       UNION ALL
       SELECT 'function ' || p.proname, p.proname
         FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname IN ('app', 'public')
       UNION ALL
       SELECT 'argument ' || p.proname || '(' || arg || ')', arg
         FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace, unnest(p.proargnames) AS arg
        WHERE n.nspname IN ('app', 'public') AND arg <> ''`)).rows as { what: string; name: string }[];
    assert.ok(names.length > 200, `only ${names.length} names inspected`);
    const found = findForbiddenFieldNames(names.map((row) => row.name));
    assert.deepEqual(found.map((m) => names.find((row) => row.name === m.name)?.what ?? m.name), []);
  });

  test("no field name in the category rules or in the Drizzle schema is forbidden", async () => {
    const ruleNames = ((await migrator.query(`SELECT DISTINCT field_name FROM category_field_rule`)).rows as { field_name: string }[])
      .map((row) => row.field_name);
    const drizzleNames = Object.entries(schema.tables).flatMap(([key, table]) => {
      const config = getTableConfig(table);
      return [key, config.name, ...Object.keys(table), ...config.columns.map((column) => column.name)];
    });
    assert.deepEqual(findForbiddenFieldNames([...ruleNames, ...drizzleNames, ...Object.keys(schema)]), []);
  });

  test("the public schema holds no objects at all", async () => {
    const row = await one<{ n: number }>(migrator,
      `SELECT count(*)::int AS n FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public'`);
    assert.equal(row.n, 0);
  });
});

// APP-P1D-05: the approved reference lists (migration 0006; founder decisions of
// 2 December 2026; research in apps/api/db/REFERENCE_LISTS_PROPOSAL.md).
describe("districts and issuing bodies (migration 0006)", () => {
  test("the 23 districts in force are present with the approved names", async () => {
    const rows = (await api.query(`SELECT code, name_en FROM district ORDER BY code`)).rows as { code: string; name_en: string }[];
    assert.equal(rows.length, 23);
    const names = rows.map((row) => row.name_en);
    for (const name of ["Cooch Behar", "North 24 Parganas", "South 24 Parganas", "Paschim Bardhaman", "Purba Bardhaman", "Kolkata"]) {
      assert.ok(names.includes(name), name);
    }
    // Proposed in the State Budget 2026-27 but not notified: not loaded.
    for (const code of ["basirhat", "sundarban", "jangipur", "arambagh"]) {
      assert.ok(!rows.some((row) => row.code === code), code);
    }
  });

  test("31 issuing bodies from 0006, plus two departments and two district offices from 0008", async () => {
    const rows = (await api.query(
      `SELECT jurisdiction, count(*)::int AS n FROM issuing_body WHERE name <> 'Synthetic Issuing Body'
       GROUP BY jurisdiction ORDER BY jurisdiction`)).rows;
    assert.deepEqual(rows, [{ jurisdiction: "central", n: 8 }, { jurisdiction: "west_bengal", n: 27 }]);
    const offices = (await api.query(
      `SELECT o.name, o.district_code, p.name AS parent FROM issuing_body o JOIN issuing_body p ON p.id = o.parent_body_id ORDER BY o.name`)).rows;
    assert.deepEqual(offices, [
      { name: "Chief Medical Officer of Health, Bankura", district_code: "bankura", parent: "Health and Family Welfare Department" },
      { name: "Project Officer-cum-District Welfare Officer, Backward Classes Welfare and Tribal Development, Bankura", district_code: "bankura", parent: "Backward Classes Welfare Department" },
    ]);
    assert.equal(await errorCode(migrator.query(
      `INSERT INTO issuing_body (name, jurisdiction, district_code) VALUES ('An office with no department', 'west_bengal', 'bankura')`)), CHECK_VIOLATION);
    const held = await one<{ n: number }>(api, `SELECT count(*)::int AS n FROM issuing_body WHERE name ILIKE '%staff selection commission%' AND jurisdiction = 'west_bengal'`);
    assert.equal(held.n, 0);
  });

  test("no official domain is loaded by migration (each is added after its terms are read)", async () => {
    const row = await one<{ n: number }>(api, `SELECT count(*)::int AS n FROM official_domain`);
    assert.equal(row.n, 0);
  });

  test("api cannot add, change or remove districts or issuing bodies", async () => {
    assert.equal(await errorCode(api.query(`INSERT INTO district (code, name_en) VALUES ('x', 'x')`)), PERMISSION_DENIED);
    assert.equal(await errorCode(api.query(`UPDATE district SET name_en = 'x' WHERE code = 'kolkata'`)), PERMISSION_DENIED);
    assert.equal(await errorCode(api.query(`DELETE FROM district WHERE code = 'kolkata'`)), PERMISSION_DENIED);
    assert.equal(await errorCode(api.query(`INSERT INTO issuing_body (name, jurisdiction) VALUES ('x', 'central')`)), PERMISSION_DENIED);
    assert.equal(await errorCode(api.query(`UPDATE issuing_body SET name = 'x' WHERE name = 'Kolkata Police'`)), PERMISSION_DENIED);
    assert.equal(await errorCode(api.query(`DELETE FROM issuing_body WHERE name = 'Kolkata Police'`)), PERMISSION_DENIED);
  });
});

// APP-P1D-06: every district and launch category in the database has a fixed
// phrase in all three languages, and the phrase list names nothing that the
// database does not have (FD-10; packages/shared/src/phrases.ts).
describe("fixed phrases match the reference data (APP-P1D-06)", () => {
  test("district and category phrases match the database exactly, with the same English names", async () => {
    for (const [prefix, sql] of [
      ["district.", `SELECT code, name_en AS name FROM district`],
      ["category.", `SELECT code, label_en AS name FROM category WHERE code <> 'synthetic_cat'`],
    ] as const) {
      const rows = (await api.query(sql)).rows as { code: string; name: string }[];
      const inPhrases = Object.keys(PHRASES).filter((key) => key.startsWith(prefix)).map((key) => key.slice(prefix.length)).sort();
      assert.deepEqual(inPhrases, rows.map((row) => row.code).sort(), prefix);
      for (const row of rows) {
        assert.equal(PHRASES[`${prefix}${row.code}` as keyof typeof PHRASES].en, row.name, row.code);
      }
    }
  });
});

// APP-GS-01: the golden test set (docs/golden-set/). Every record is checked
// against the reference data and field rules, and every record that can be
// entered is run through the real publish function on the test database.
type GoldenField = { status: "verified" | "not_stated" | "not_applicable"; value?: unknown; note?: string };
type GoldenRecord = {
  schema: string; review_status: string; id: string; kind: "notice" | "extension" | "cancellation"; category: string; title: string;
  issuing_body: { as_printed: string; list_match: string | null; jurisdiction: string };
  source: { page_url: string; file_url: string; retrieved_at: string; sha256: string; size_bytes: number; page_count: number | null; text_layer: string; languages: string[] };
  fields: Record<string, GoldenField>;
  expected: { publishable: boolean; blocking_fields: string[]; reason: string };
  related: { id: string; relation: string }[];
};

const GOLDEN_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "docs", "golden-set", "records");
const GOLDEN: GoldenRecord[] = readdirSync(GOLDEN_DIR).filter((f) => f.endsWith(".json")).sort()
  .map((f) => JSON.parse(readFileSync(join(GOLDEN_DIR, f), "utf8")) as GoldenRecord);

async function rulesFor(category: string): Promise<Map<string, string>> {
  const rows = (await api.query(`SELECT field_name, level::text AS level FROM category_field_rule WHERE category_code = $1`, [category])).rows as { field_name: string; level: string }[];
  return new Map(rows.map((r) => [r.field_name, r.level]));
}

function blockingFields(record: GoldenRecord, rules: Map<string, string>): string[] {
  return [...rules].filter(([field, level]) => level === "R" && record.fields[field]?.status !== "verified").map(([field]) => field).sort();
}

/** The record entered as a draft on the test database, as a verifier would record it. */
async function draftFromRecord(record: GoldenRecord): Promise<{ noticeId: number; versionId: number; documentId: number }> {
  const { id: bodyId } = await one<{ id: number }>(api, `SELECT id FROM issuing_body WHERE name = $1`, [record.issuing_body.list_match]);
  const { id: documentId } = await one<{ id: number }>(api,
    `INSERT INTO document (sha256, size_bytes, page_count, media_type, source_page_url, file_url, retrieved_at, form, created_by)
     VALUES ($1, $2, $3, 'application/pdf', $4, $5, $6, 'reference_only', $7) RETURNING id`,
    [record.source.sha256, record.source.size_bytes, record.source.page_count, record.source.page_url, record.source.file_url, record.source.retrieved_at, admin.owner]);
  const { id: noticeId } = await one<{ id: number }>(api, `INSERT INTO notice (category_code, created_by) VALUES ($1, $2) RETURNING id`, [record.category, admin.owner]);
  const value = (field: string): unknown => (record.fields[field]?.status === "verified" ? record.fields[field]?.value : null);
  const { id: versionId } = await one<{ id: number }>(api,
    `INSERT INTO notice_version (notice_id, version_no, issuing_body_id, source_url, reference_number, publication_date,
                                 application_start_date, application_end_date, created_by)
     VALUES ($1, 1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
    [noticeId, bodyId, record.source.file_url, value("reference_number"), value("publication_date"), value("application_start_date"), value("application_end_date"), admin.owner]);
  await api.query(`INSERT INTO notice_document (version_id, document_id) VALUES ($1, $2)`, [versionId, documentId]);
  for (const [field, entry] of Object.entries(record.fields)) {
    await api.query(`INSERT INTO field_status (version_id, field_name, status, note, document_id, set_by) VALUES ($1, $2, $3, $4, $5, $6)`,
      [versionId, field, entry.status, entry.status === "verified" ? null : entry.note, documentId, admin.verifier]);
  }
  // Language texts are test placeholders: real texts are written and checked in Phase 2.
  for (const language of ["bn", "hi", "en"]) {
    await api.query(`INSERT INTO notice_translation (version_id, language, title, summary) VALUES ($1, $2, $3, 'test placeholder')`,
      [versionId, language, `${record.id} (${language})`]);
  }
  return { noticeId, versionId, documentId };
}

describe("golden test set (APP-GS-01, docs/golden-set)", () => {
  test("has 10 to 20 records, at least one per launch category, with unique ids and fingerprints", () => {
    assert.ok(GOLDEN.length >= 10 && GOLDEN.length <= 20, `${GOLDEN.length} records`);
    for (const category of LAUNCH_CATEGORIES) assert.ok(GOLDEN.some((r) => r.category === category), category);
    assert.equal(new Set(GOLDEN.map((r) => r.id)).size, GOLDEN.length);
    assert.equal(new Set(GOLDEN.map((r) => r.source.sha256)).size, GOLDEN.length);
  });

  test("every record is well formed and matches the reference data", async () => {
    const ids = new Set(GOLDEN.map((r) => r.id));
    for (const r of GOLDEN) {
      assert.equal(r.schema, "golden-notice-v1", r.id);
      assert.ok(["draft", "checked"].includes(r.review_status), r.id);
      assert.ok(["notice", "extension", "cancellation"].includes(r.kind), r.id);
      assert.match(r.source.sha256, /^[0-9a-f]{64}$/, r.id);
      assert.ok(r.source.size_bytes > 0, r.id);
      assert.match(r.source.file_url, /^https:\/\//, r.id);
      assert.match(r.source.page_url, /^https:\/\//, r.id);
      assert.match(r.source.retrieved_at, /^\d{4}-\d{2}-\d{2}$/, r.id);
      const rules = await rulesFor(r.category);
      assert.equal(rules.size, 17, `${r.id}: category ${r.category} has rules`);
      assert.deepEqual(Object.keys(r.fields).sort(), [...rules.keys()].sort(), `${r.id}: one entry per field rule`);
      for (const [field, entry] of Object.entries(r.fields)) {
        assert.ok(["verified", "not_stated", "not_applicable"].includes(entry.status), `${r.id}.${field}`);
        if (entry.status !== "verified") assert.ok(entry.note !== undefined && entry.note.length > 0, `${r.id}.${field} needs a note`);
      }
      for (const field of ["publication_date", "application_start_date", "application_end_date"]) {
        const entry = r.fields[field];
        if (entry?.status === "verified") assert.match(String(entry.value), /^\d{4}-\d{2}-\d{2}$/, `${r.id}.${field}`);
      }
      if (r.issuing_body.list_match !== null) {
        const found = (await api.query(`SELECT jurisdiction FROM issuing_body WHERE name = $1`, [r.issuing_body.list_match])).rows as { jurisdiction: string }[];
        assert.equal(found[0]?.jurisdiction, r.issuing_body.jurisdiction, `${r.id}: issuing body in the approved list`);
      }
      for (const link of r.related) assert.ok(ids.has(link.id), `${r.id} -> ${link.id}`);
      assert.deepEqual(findForbiddenFieldNames(Object.keys(r.fields)), [], r.id);
    }
  });

  test("each expected result agrees with the approved field rules", async () => {
    for (const r of GOLDEN) {
      const blocking = blockingFields(r, await rulesFor(r.category));
      if (r.kind === "notice") {
        assert.deepEqual([...r.expected.blocking_fields].sort(), blocking, `${r.id}: blocking fields`);
        assert.equal(r.expected.publishable, blocking.length === 0 && r.issuing_body.list_match !== null, `${r.id}: publishable`);
      } else {
        assert.equal(r.expected.publishable, false, `${r.id}: an ${r.kind} is not publishable as a new notice`);
      }
    }
  });

  test("entered as drafts, the publish function gives exactly the expected result", async () => {
    let published = 0;
    for (const r of GOLDEN.filter((g) => g.kind === "notice" && g.issuing_body.list_match !== null)) {
      const draft = await draftFromRecord(r);
      await readAllGroups(draft.versionId, draft.documentId, 2);
      await secondPass(draft.versionId, draft.documentId);
      await verifyAllLanguages(draft.versionId);
      await toAwaitingLanguages(draft.noticeId);
      if (r.expected.publishable) {
        await publish(draft.versionId, admin.verifier);
        const row = await one<{ status: string }>(api, `SELECT status FROM notice_version WHERE id = $1`, [draft.versionId]);
        assert.equal(row.status, "published", r.id);
        published += 1;
      } else {
        assert.equal(await errorCode(publish(draft.versionId, admin.verifier)), CHECK_VIOLATION, r.id);
      }
    }
    assert.ok(published >= 2, "at least two golden notices publish");
  });

  test("the real extension gs-jobs-02 is published as version 2 of gs-jobs-01 through a correction", async () => {
    const base = GOLDEN.find((g) => g.id === "gs-jobs-01");
    const ext = GOLDEN.find((g) => g.id === "gs-jobs-02");
    assert.ok(base !== undefined && ext !== undefined);
    const found = (await api.query(
      `SELECT n.id FROM notice n JOIN notice_version v ON v.id = n.current_version_id WHERE v.source_url = $1`, [base.source.file_url])).rows as { id: number }[];
    assert.equal(found.length, 1);
    const noticeId = Number(found[0]?.id);
    // A direct second version is refused; the extension goes through start_correction.
    assert.equal(await errorCode(api.query(
      `INSERT INTO notice_version (notice_id, version_no, created_by) VALUES ($1, 2, $2)`, [noticeId, admin.owner])), PERMISSION_DENIED);
    const started = await api.query(`SELECT start_correction($1, $2, $3, false) AS id`, [noticeId, admin.editor, ext.title]);
    const versionId = Number((started.rows[0] as { id: number }).id);
    const { id: documentId } = await one<{ id: number }>(api,
      `INSERT INTO document (sha256, size_bytes, page_count, media_type, source_page_url, file_url, retrieved_at, form, created_by)
       VALUES ($1, $2, $3, 'application/pdf', $4, $5, $6, 'reference_only', $7) RETURNING id`,
      [ext.source.sha256, ext.source.size_bytes, ext.source.page_count, ext.source.page_url, ext.source.file_url, ext.source.retrieved_at, admin.owner]);
    await api.query(`INSERT INTO notice_document (version_id, document_id) VALUES ($1, $2)`, [versionId, documentId]);
    await api.query(`UPDATE notice_version SET application_end_date = $2 WHERE id = $1`, [versionId, ext.fields["application_end_date"]?.value]);
    for (const [field, entry] of Object.entries(base.fields)) {
      const chosen = field === "application_end_date" ? ext.fields[field] : entry;
      assert.ok(chosen !== undefined);
      await api.query(`UPDATE field_status SET status = $3, note = $4, document_id = $5, set_by = $6 WHERE version_id = $1 AND field_name = $2`,
        [versionId, field, chosen.status, chosen.status === "verified" ? null : chosen.note, documentId, admin.verifier]);
    }
    await readAllGroups(versionId, documentId, 2);
    await secondPass(versionId, documentId);
    assert.equal(await errorCode(publish(versionId, admin.verifier)), CHECK_VIOLATION, "the closing date is a key fact: languages are re-checked");
    await verifyAllLanguages(versionId);
    await publish(versionId, admin.verifier);
    const now = await one<{ end_date: string; version_no: number }>(api,
      `SELECT v.application_end_date::text AS end_date, v.version_no FROM notice n JOIN notice_version v ON v.id = n.current_version_id WHERE n.id = $1`, [noticeId]);
    assert.deepEqual(now, { end_date: "2026-06-03", version_no: 2 });
  });
});

// Corrections and later versions (TDP V6/V7; migration 0007; founder decisions
// of 5 December 2026). A published notice is corrected only through
// app.start_correction; the new version passes the full verification again and,
// when published, supersedes the old one.
async function publishedNotice(): Promise<{ noticeId: number; versionId: number; documentId: number }> {
  const draft = await readyDraft();
  await publish(draft.versionId, admin.verifier);
  return draft;
}

const startCorrection = (noticeId: number, adminId: number, reason: string | null = "Closing date extended by the authority", byBharatNotice: boolean | null = false): Promise<pg.QueryResult> =>
  api.query(`SELECT start_correction($1, $2, $3, $4) AS id`, [noticeId, adminId, reason, byBharatNotice]);

async function newCorrection(noticeId: number): Promise<number> {
  const { rows } = await startCorrection(noticeId, admin.editor);
  return Number((rows[0] as { id: number }).id);
}

/** The synthetic category's field determinations, set again on a correction draft. */
async function redetermineFields(versionId: number, documentId: number): Promise<void> {
  await api.query(`UPDATE field_status SET status = 'verified', note = NULL, document_id = $2, set_by = $3
                   WHERE version_id = $1 AND field_name IN ('issuing_authority', 'application_end_date')`, [versionId, documentId, admin.verifier]);
  await api.query(`UPDATE field_status SET status = 'not_stated', note = 'Not given in the synthetic notice', document_id = $2, set_by = $3
                   WHERE version_id = $1 AND field_name = 'reference_number'`, [versionId, documentId, admin.verifier]);
}

async function markerActive(noticeId: number): Promise<boolean> {
  const row = await one<{ n: number }>(api,
    `SELECT count(*)::int AS n FROM notice_marker WHERE notice_id = $1 AND kind = 'under_correction' AND cleared_at IS NULL`, [noticeId]);
  return row.n === 1;
}

describe("corrections and later versions (V6/V7, migration 0007)", () => {
  test("only start_correction can begin a later version of a published notice", async () => {
    const live = await publishedNotice();
    assert.equal(await errorCode(api.query(
      `INSERT INTO notice_version (notice_id, version_no, created_by) VALUES ($1, 2, $2)`, [live.noticeId, admin.owner])), PERMISSION_DENIED);
    const draft = await makeDraft();
    assert.equal(await errorCode(startCorrection(draft.noticeId, admin.editor)), CHECK_VIOLATION, "an unpublished notice");
    assert.equal(await errorCode(startCorrection(live.noticeId, admin.inactive)), PERMISSION_DENIED, "an inactive admin");
    assert.equal(await errorCode(startCorrection(live.noticeId, admin.editor, "  ")), CHECK_VIOLATION, "no reason");
    assert.equal(await errorCode(startCorrection(live.noticeId, admin.editor, "x", null)), CHECK_VIOLATION, "error source not given");
  });

  test("starting a correction copies the facts and texts, resets every field, shows the banner and blocks a second one", async () => {
    const live = await publishedNotice();
    const versionId = await newCorrection(live.noticeId);
    const v = await one<{ version_no: number; status: string; change_reason: string; is_correction_by_bharat_notice: boolean }>(api,
      `SELECT version_no, status, change_reason, is_correction_by_bharat_notice FROM notice_version WHERE id = $1`, [versionId]);
    assert.deepEqual(v, { version_no: 2, status: "draft", change_reason: "Closing date extended by the authority", is_correction_by_bharat_notice: false });
    const same = await one<{ same: boolean }>(migrator, `SELECT key_facts($1) = key_facts($2) AS same`, [versionId, live.versionId]);
    assert.equal(same.same, true);
    const texts = (await api.query(`SELECT language::text, status::text FROM notice_translation WHERE version_id = $1 ORDER BY 1`, [versionId])).rows;
    assert.deepEqual(texts, [{ language: "bn", status: "draft" }, { language: "en", status: "draft" }, { language: "hi", status: "draft" }]);
    const fields = (await api.query(`SELECT DISTINCT status::text FROM field_status WHERE version_id = $1`, [versionId])).rows;
    assert.deepEqual(fields, [{ status: "unverified" }]);
    assert.equal(await markerActive(live.noticeId), true);
    const n = await one<{ lifecycle: string; current_version_id: number }>(api, `SELECT lifecycle, current_version_id FROM notice WHERE id = $1`, [live.noticeId]);
    assert.equal(n.lifecycle, "update_pending");
    assert.equal(Number(n.current_version_id), Number(live.versionId), "the published version stays current until the correction is published");
    assert.equal(await errorCode(startCorrection(live.noticeId, admin.editor)), CHECK_VIOLATION, "one correction at a time");
  });

  test("a correction is published only after the full verification, including the next-day re-check", async () => {
    const live = await publishedNotice();
    const versionId = await newCorrection(live.noticeId);
    assert.equal(await errorCode(publish(versionId, admin.verifier)), CHECK_VIOLATION, "nothing re-read yet");
    await redetermineFields(versionId, live.documentId);
    await readAllGroups(versionId, live.documentId, 0);
    await secondPass(versionId, live.documentId);
    await verifyAllLanguages(versionId);
    assert.equal(await errorCode(publish(versionId, admin.verifier)), CHECK_VIOLATION, "second pass on the same day");
  });

  test("a key-fact change re-checks all three languages; publishing supersedes the old version and clears the banner", async () => {
    const live = await publishedNotice();
    const versionId = await newCorrection(live.noticeId);
    await api.query(`UPDATE notice_version SET application_end_date = application_end_date + 14 WHERE id = $1`, [versionId]);
    await redetermineFields(versionId, live.documentId);
    await readAllGroups(versionId, live.documentId, 2);
    await secondPass(versionId, live.documentId);
    assert.equal(await errorCode(publish(versionId, admin.verifier)), CHECK_VIOLATION, "languages not re-checked");
    await api.query(`SELECT verify_language($1, 'en', 'en', $2)`, [versionId, admin.verifier]);
    assert.equal(await errorCode(publish(versionId, admin.verifier)), CHECK_VIOLATION, "only English re-checked");
    await verifyAllLanguages(versionId);
    await publish(versionId, admin.verifier);
    const rows = (await api.query(`SELECT id, status::text FROM notice_version WHERE notice_id = $1 ORDER BY version_no`, [live.noticeId])).rows as { id: number; status: string }[];
    assert.deepEqual(rows.map((r) => r.status), ["superseded", "published"]);
    const n = await one<{ lifecycle: string; current_version_id: number }>(api, `SELECT lifecycle, current_version_id FROM notice WHERE id = $1`, [live.noticeId]);
    assert.deepEqual([n.lifecycle, Number(n.current_version_id)], ["published", versionId]);
    assert.equal(await markerActive(live.noticeId), false);
    const audit = await one<{ details: { superseded_version_id: number; key_facts_changed: boolean } }>(api,
      `SELECT details FROM audit_log WHERE action = 'publish' AND entity_id = $1`, [versionId]);
    assert.equal(Number(audit.details.superseded_version_id), Number(live.versionId));
    assert.equal(audit.details.key_facts_changed, true);
  });

  test("a wording-only change re-checks just that language; unchanged languages carry forward", async () => {
    const live = await publishedNotice();
    const versionId = await newCorrection(live.noticeId);
    await api.query(`UPDATE notice_translation SET summary = 'synthetic, reworded' WHERE version_id = $1 AND language = 'en'`, [versionId]);
    await redetermineFields(versionId, live.documentId);
    await readAllGroups(versionId, live.documentId, 2);
    await secondPass(versionId, live.documentId);
    assert.equal(await errorCode(publish(versionId, admin.verifier)), CHECK_VIOLATION, "English changed and is not re-checked");
    await api.query(`SELECT verify_language($1, 'en', 'en', $2)`, [versionId, admin.verifier]);
    await publish(versionId, admin.verifier);
    const audit = await one<{ details: { key_facts_changed: boolean; languages_carried_forward: string[] } }>(api,
      `SELECT details FROM audit_log WHERE action = 'publish' AND entity_id = $1`, [versionId]);
    assert.equal(audit.details.key_facts_changed, false);
    assert.deepEqual(audit.details.languages_carried_forward, ["bn", "hi"]);
    const texts = (await api.query(`SELECT DISTINCT status::text FROM notice_translation WHERE version_id = $1`, [versionId])).rows;
    assert.deepEqual(texts, [{ status: "verified" }]);
  });

  test("a superseded version never changes; only the publish function can supersede", async () => {
    const live = await publishedNotice();
    const versionId = await newCorrection(live.noticeId);
    await redetermineFields(versionId, live.documentId);
    await readAllGroups(versionId, live.documentId, 2);
    await secondPass(versionId, live.documentId);
    await publish(versionId, admin.verifier);
    assert.equal(await errorCode(migrator.query(`UPDATE notice_version SET status = 'published' WHERE id = $1`, [live.versionId])), CHECK_VIOLATION);
    assert.equal(await errorCode(migrator.query(`UPDATE notice_version SET change_reason = 'x' WHERE id = $1`, [live.versionId])), CHECK_VIOLATION);
    assert.equal(await errorCode(api.query(`UPDATE notice_version SET status = 'superseded' WHERE id = $1`, [versionId])), PERMISSION_DENIED);
    assert.equal(await errorCode(migrator.query(
      `UPDATE notice_version SET status = 'superseded', change_reason = 'x' WHERE id = $1`, [versionId])), CHECK_VIOLATION, "nothing else may change with it");
  });

  test("an abandoned correction clears the banner, cannot be changed or published, and allows a new correction", async () => {
    const live = await publishedNotice();
    const versionId = await newCorrection(live.noticeId);
    assert.equal(await errorCode(api.query(`SELECT abandon_correction($1, $2, 'started by mistake')`, [versionId, admin.verifier])), PERMISSION_DENIED, "Owner only");
    assert.equal(await errorCode(api.query(`SELECT abandon_correction($1, $2, '')`, [versionId, admin.owner])), CHECK_VIOLATION, "needs a reason");
    await api.query(`SELECT abandon_correction($1, $2, 'started by mistake')`, [versionId, admin.owner]);
    assert.equal(await markerActive(live.noticeId), false);
    assert.equal((await one<{ lifecycle: string }>(api, `SELECT lifecycle FROM notice WHERE id = $1`, [live.noticeId])).lifecycle, "published");
    assert.equal(await errorCode(api.query(`UPDATE notice_version SET reference_number = 'x' WHERE id = $1`, [versionId])), CHECK_VIOLATION);
    assert.equal(await errorCode(api.query(`UPDATE notice_translation SET title = 'x' WHERE version_id = $1`, [versionId])), CHECK_VIOLATION);
    assert.equal(await errorCode(publish(versionId, admin.verifier)), CHECK_VIOLATION);
    assert.equal(await errorCode(api.query(`UPDATE notice_version SET abandoned_at = NULL WHERE id = $1`, [versionId])), PERMISSION_DENIED);
    const next = await newCorrection(live.noticeId);
    assert.equal((await one<{ version_no: number }>(api, `SELECT version_no FROM notice_version WHERE id = $1`, [next])).version_no, 3);
  });
});
