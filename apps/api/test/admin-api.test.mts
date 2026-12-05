// Admin API tests (Phase 2; MVP spec S7-S12 and the Phase 2 completion path).
// The API runs in-process against its own throw-away database on the LOCAL
// server (bharat_notice_test_admin), connected as the restricted `api` role.
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { connect, resetTestDatabase } from "./db-harness.mts";
import { createAdminApp } from "../src/admin/app.ts";

const DB = "bharat_notice_test_admin";
const SECRETS = process.env["BN_DB_SECRETS"] ?? "C:/Projects/bharat-notice-local-db/secrets";
const EMAIL = { owner: "owner@test.invalid", editor: "editor@test.invalid", verifier: "verifier@test.invalid", viewer: "viewer@test.invalid", inactive: "inactive@test.invalid" };
type Who = keyof typeof EMAIL;

let migrator: pg.Client;
let pool: pg.Pool;
let app: ReturnType<typeof createAdminApp>;
const logs: string[] = [];
const evidenceDir = mkdtempSync(join(tmpdir(), "bn-evidence-test-"));

const key = (): string => randomUUID().replaceAll("-", "");

interface Call { as?: Who; body?: unknown; form?: FormData; key?: string | null; host?: string; method?: string }
async function call(path: string, options: Call = {}): Promise<{ status: number; body: Record<string, unknown>; headers: Headers }> {
  const headers: Record<string, string> = {};
  if (options.as !== undefined) headers["x-dev-admin-email"] = EMAIL[options.as];
  const method = options.method ?? (options.body !== undefined || options.form !== undefined ? "POST" : "GET");
  if (method !== "GET" && options.key !== null) headers["idempotency-key"] = options.key ?? key();
  let body: BodyInit | undefined;
  if (options.form !== undefined) body = options.form;
  else if (options.body !== undefined) { body = JSON.stringify(options.body); headers["content-type"] = "application/json"; }
  const init: RequestInit = { method, headers };
  if (body !== undefined) init.body = body;
  const response = await app.request(`http://${options.host ?? "admin.test"}${path}`, init);
  const type = response.headers.get("content-type") ?? "";
  const parsed = type.includes("json") ? await response.json() as Record<string, unknown> : {};
  return { status: response.status, body: parsed, headers: response.headers };
}

function pdf(text: string): Blob {
  return new Blob([`%PDF-1.4\n% synthetic test file: ${text}\n%%EOF\n`], { type: "application/pdf" });
}

before(async () => {
  await resetTestDatabase(DB);
  migrator = await connect("migrator", DB);
  await migrator.query(`INSERT INTO admin_user (email, display_name, role) VALUES
    ('owner@test.invalid', 'Synthetic Owner', 'owner'), ('editor@test.invalid', 'Synthetic Editor', 'editor'),
    ('verifier@test.invalid', 'Synthetic Verifier', 'verifier'), ('viewer@test.invalid', 'Synthetic Viewer', 'viewer'),
    ('inactive@test.invalid', 'Synthetic Inactive', 'verifier')`);
  await migrator.query(`UPDATE admin_user SET active = false WHERE email = 'inactive@test.invalid'`);
  pool = new pg.Pool({ host: "localhost", port: 5433, database: DB, user: "api", password: readFileSync(join(SECRETS, "api.txt"), "utf8"), max: 3 });
  app = createAdminApp({
    db: drizzle(pool),
    config: { adminHost: "admin.test", devAuth: true, evidenceDir, maxUploadBytes: 64 * 1024 },
    log: (line) => logs.push(line),
  });
});

after(async () => {
  await pool?.end();
  await migrator?.end();
});

describe("admin API: surface, sign-in and logging (S7, S10)", () => {
  test("the admin API does not answer on any other hostname (S7)", async () => {
    const r = await call("/v1/admin/me", { as: "owner", host: "api.test" });
    assert.equal(r.status, 404);
  });

  test("only an active admin is let in", async () => {
    assert.equal((await call("/v1/admin/me")).status, 401);
    const stranger = await app.request("http://admin.test/v1/admin/me", { headers: { "x-dev-admin-email": "nobody@test.invalid" } });
    assert.equal(stranger.status, 403);
    assert.equal((await call("/v1/admin/me", { as: "inactive" })).status, 403);
    const me = await call("/v1/admin/me", { as: "verifier" });
    assert.equal(me.status, 200);
    assert.equal((me.body["admin"] as { role: string }).role, "verifier");
  });

  test("log lines carry no query string, e-mail address or body (S10)", async () => {
    logs.length = 0;
    await call("/v1/admin/notices?lifecycle=published&q=secret", { as: "owner" });
    assert.equal(logs.length, 1);
    assert.match(logs[0] ?? "", /^GET \/v1\/admin\/notices 200 \d+ms$/);
  });
});

describe("admin API: idempotency and roles (S12, layer 5)", () => {
  test("a mutation without an Idempotency-Key is refused; a retry changes nothing and returns the same answer", async () => {
    assert.equal((await call("/v1/admin/notices", { as: "editor", body: { category_code: "jobs_recruitment" }, key: null })).status, 428);
    const k = key();
    const first = await call("/v1/admin/notices", { as: "editor", body: { category_code: "jobs_recruitment" }, key: k });
    const again = await call("/v1/admin/notices", { as: "editor", body: { category_code: "jobs_recruitment" }, key: k });
    assert.equal(first.status, 201);
    assert.deepEqual(again.body, first.body);
    assert.equal(again.headers.get("idempotent-replay"), "true");
    const count = await migrator.query(`SELECT count(*)::int AS n FROM notice WHERE id = $1`, [first.body["notice_id"]]);
    assert.equal(count.rows[0].n, 1);
    const reused = await call("/v1/admin/notices", { as: "editor", body: { category_code: "schemes_benefits" }, key: k });
    assert.equal(reused.status, 422);
  });

  test("each role can do only its own work, before the database is asked", async () => {
    assert.equal((await call("/v1/admin/notices", { as: "viewer", body: { category_code: "jobs_recruitment" } })).status, 403);
    const created = await call("/v1/admin/notices", { as: "editor", body: { category_code: "jobs_recruitment" } });
    const versionId = created.body["version_id"] as number;
    const noticeId = created.body["notice_id"] as number;
    assert.equal((await call(`/v1/admin/versions/${versionId}/fields/fees`, { as: "editor", method: "PUT", body: { status: "unverified" } })).status, 200);
    assert.equal((await call(`/v1/admin/versions/${versionId}/fields/fees`, { as: "editor", method: "PUT", body: { status: "verified" } })).status, 403);
    assert.equal((await call(`/v1/admin/versions/${versionId}/fields/fees`, { as: "verifier", method: "PUT", body: { status: "not_stated", note: "Not in the notice" } })).status, 200);
    assert.equal((await call(`/v1/admin/versions/${versionId}/fields/not_a_field`, { as: "verifier", method: "PUT", body: { status: "unverified" } })).status, 422);
    assert.equal((await call(`/v1/admin/versions/${versionId}/publish`, { as: "editor", body: {} })).status, 403);
    assert.equal((await call(`/v1/admin/notices/${noticeId}/transitions`, { as: "verifier", body: { to: "in_review" } })).status, 403);
    assert.equal((await call("/v1/admin/users", { as: "editor" })).status, 403);
    assert.equal((await call("/v1/admin/users", { as: "owner" })).status, 200);
  });
});

describe("admin API: links, uploads and personal data (S8, S9, S11)", () => {
  test("source and application links must be on the official-domain list; only the Owner may override, and it is logged (S8)", async () => {
    const created = await call("/v1/admin/notices", { as: "editor", body: { category_code: "jobs_recruitment" } });
    const v = created.body["version_id"] as number;
    const patch = (who: Who, body: unknown) => call(`/v1/admin/versions/${v}`, { as: who, method: "PATCH", body });
    assert.equal((await patch("editor", { source_url: "http://psc.wb.gov.in/x.pdf" })).status, 422, "http is refused");
    assert.equal((await patch("editor", { source_url: "https://psc.wb.gov.in/x.pdf" })).status, 422, "not yet on the list");
    assert.equal((await call("/v1/admin/official-domains", { as: "editor", body: { domain: "psc.wb.gov.in", reuse_level: 0 } })).status, 403);
    assert.equal((await call("/v1/admin/official-domains", { as: "owner", body: { domain: "psc.wb.gov.in", reuse_level: 0 } })).status, 201);
    assert.equal((await patch("editor", { source_url: "https://psc.wb.gov.in/x.pdf" })).status, 200);
    assert.equal((await patch("editor", { apply_url: "https://pscwb.example.com/apply", url_override_reason: "Vendor portal linked from psc.wb.gov.in" })).status, 403);
    assert.equal((await patch("owner", { apply_url: "https://pscwb.example.com/apply", url_override_reason: "Vendor portal linked from psc.wb.gov.in" })).status, 200);
    const logged = await migrator.query(`SELECT count(*)::int AS n FROM audit_log WHERE action = 'url_override'`);
    assert.equal(logged.rows[0].n, 1);
  });

  test("uploads must be PDFs within the size limit; the stored copy is served back unchanged, with safe headers (S9)", async () => {
    await call("/v1/admin/official-domains", { as: "owner", body: { domain: "wb.gov.in", reuse_level: 1 } });
    const fields = (file: Blob, name = "notice.pdf") => {
      const form = new FormData();
      form.set("file", file, name);
      form.set("source_page_url", "https://wb.gov.in/documents-notification.aspx");
      form.set("retrieved_at", "2026-12-05");
      return form;
    };
    assert.equal((await call("/v1/admin/documents", { as: "editor", form: fields(new Blob(["hello"], { type: "text/plain" })) })).status, 415);
    assert.equal((await call("/v1/admin/documents", { as: "editor", form: fields(new Blob(["not a pdf"], { type: "application/pdf" })) })).status, 415);
    assert.equal((await call("/v1/admin/documents", { as: "editor", form: fields(new Blob([`%PDF-${"x".repeat(70 * 1024)}`], { type: "application/pdf" })) })).status, 413);
    const file = pdf("upload check");
    const bytes = Buffer.from(await file.arrayBuffer());
    const sha = createHash("sha256").update(bytes).digest("hex");
    const stored = await call("/v1/admin/documents", { as: "editor", form: fields(file) });
    assert.equal(stored.status, 201);
    assert.equal(stored.body["sha256"], sha);
    assert.ok(readdirSync(evidenceDir).includes(`${sha}.pdf`));
    const served = await app.request(`http://admin.test/v1/admin/documents/${stored.body["document_id"]}/file`, { headers: { "x-dev-admin-email": EMAIL.viewer } });
    assert.equal(served.status, 200);
    assert.equal(served.headers.get("content-type"), "application/pdf");
    assert.equal(served.headers.get("x-content-type-options"), "nosniff");
    assert.match(served.headers.get("content-disposition") ?? "", /^attachment;/);
    assert.equal(createHash("sha256").update(Buffer.from(await served.arrayBuffer())).digest("hex"), sha);
    assert.equal((await call("/v1/admin/documents", { as: "editor", form: fields(pdf("upload check")) })).status, 409);
  });

  test("JSON facts cannot carry personal-data field names (S11)", async () => {
    const created = await call("/v1/admin/notices", { as: "editor", body: { category_code: "schemes_benefits" } });
    const r = await call(`/v1/admin/versions/${created.body["version_id"]}`, { as: "editor", method: "PATCH", body: { fees: { bank_account_number: "x" } } });
    assert.equal(r.status, 422);
  });
});

// The Phase 2 completion path (MVP spec: "A real West Bengal notice (from the
// golden set) entered, verified in three languages and published, with a
// complete audit trail"), here through the API with gs-schemes-01.
describe("admin API: a golden notice entered, verified and published end to end", () => {
  const GOLDEN = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "docs", "golden-set", "records", "gs-schemes-01.json");
  const record = JSON.parse(readFileSync(GOLDEN, "utf8")) as {
    category: string; issuing_body: { list_match: string }; source: { page_url: string; file_url: string; sha256: string; size_bytes: number; page_count: number; retrieved_at: string };
    fields: Record<string, { status: string; value?: unknown; note?: string }>;
  };

  test("Annapurna Yojana (gs-schemes-01) is published through the API, idempotently, with its audit trail", async () => {
    await call("/v1/admin/official-domains", { as: "owner", body: { domain: "wcdsw.wb.gov.in", reuse_level: 0 } });
    const reference = await call("/v1/admin/reference", { as: "editor" });
    const body = (reference.body["issuing_bodies"] as { id: string; name: string }[]).find((b) => b.name === record.issuing_body.list_match);
    assert.ok(body !== undefined);

    const doc = await call("/v1/admin/documents/reference", { as: "editor", body: {
      sha256: record.source.sha256, size_bytes: record.source.size_bytes, page_count: record.source.page_count,
      source_page_url: record.source.page_url, file_url: record.source.file_url, retrieved_at: record.source.retrieved_at } });
    assert.equal(doc.status, 201);
    const documentId = doc.body["document_id"] as number;

    const created = await call("/v1/admin/notices", { as: "editor", body: { category_code: record.category } });
    const noticeId = created.body["notice_id"] as number;
    const versionId = created.body["version_id"] as number;
    const f = record.fields;
    const facts = await call(`/v1/admin/versions/${versionId}`, { as: "editor", method: "PATCH", body: {
      issuing_body_id: Number(body.id), source_url: record.source.file_url, reference_number: f["reference_number"]?.value,
      publication_date: f["publication_date"]?.value, application_start_date: f["application_start_date"]?.value,
      age_criteria: f["age_criteria"]?.value, benefits: f["benefits"]?.value, where_applies: f["where_applies"]?.value,
      later_key_dates: f["later_key_dates"]?.value } });
    assert.equal(facts.status, 200, JSON.stringify(facts.body));
    assert.equal((await call(`/v1/admin/versions/${versionId}/documents`, { as: "editor", body: { document_id: documentId } })).status, 201);
    for (const [field, entry] of Object.entries(f)) {
      const r = await call(`/v1/admin/versions/${versionId}/fields/${field}`, { as: "verifier", method: "PUT",
        body: { status: entry.status, note: entry.status === "verified" ? null : entry.note, document_id: documentId } });
      assert.equal(r.status, 200, `${field}: ${JSON.stringify(r.body)}`);
    }
    for (const lang of ["bn", "hi", "en"]) {
      const r = await call(`/v1/admin/versions/${versionId}/translations/${lang}`, { as: "editor", method: "PUT",
        body: { title: `Annapurna Yojana (${lang}, test text)`, summary: "test placeholder", details: "", search_keywords: "" } });
      assert.equal(r.status, 200);
    }
    // Yesterday's first readings (the database allows backdating only to the
    // owner role, as in the publishing-core tests); today's second pass via the API.
    for (const group of ["source", "issuer_reference", "dates", "eligibility", "fees_benefits", "application", "category_tags"]) {
      await migrator.query(`INSERT INTO verification_record (version_id, kind, field_group, document_id, verified_by, verified_at)
                            SELECT $1, 'first_reading', $2, $3, id, now() - interval '2 days' FROM admin_user WHERE email = 'verifier@test.invalid'`,
        [versionId, group, documentId]);
    }
    assert.equal((await call(`/v1/admin/versions/${versionId}/readings`, { as: "verifier", body: { kind: "second_pass", document_id: documentId } })).status, 201);
    for (const lang of ["bn", "hi", "en"]) {
      assert.equal((await call(`/v1/admin/versions/${versionId}/languages/${lang}/verify`, { as: "verifier", body: { reference_language: "en" } })).status, 200);
    }
    assert.equal((await call(`/v1/admin/notices/${noticeId}/transitions`, { as: "owner", body: { to: "in_review" } })).status, 200);
    assert.equal((await call(`/v1/admin/notices/${noticeId}/transitions`, { as: "owner", body: { to: "awaiting_languages" } })).status, 200);

    const k = key();
    const published = await call(`/v1/admin/versions/${versionId}/publish`, { as: "verifier", body: {}, key: k });
    assert.equal(published.status, 200, JSON.stringify(published.body));
    const replay = await call(`/v1/admin/versions/${versionId}/publish`, { as: "verifier", body: {}, key: k });
    assert.equal(replay.status, 200, "a retried publish returns the same answer");
    assert.equal(replay.headers.get("idempotent-replay"), "true");
    const publishes = await migrator.query(`SELECT count(*)::int AS n FROM audit_log WHERE action = 'publish' AND entity_id = $1`, [versionId]);
    assert.equal(publishes.rows[0].n, 1, "published exactly once");

    const detail = await call(`/v1/admin/notices/${noticeId}`, { as: "viewer" });
    assert.equal((detail.body["notice"] as { lifecycle: string }).lifecycle, "published");
    const trail = await call(`/v1/admin/audit?entity=notice_version&entity_id=${versionId}`, { as: "viewer" });
    const actions = new Set((trail.body["entries"] as { action: string }[]).map((e) => e.action));
    for (const action of ["update_version", "link_document", "set_field_status", "update_translation", "record_reading", "verify_language", "publish"]) {
      assert.ok(actions.has(action), `audit trail has ${action}`);
    }

    // A correction can be started and abandoned through the API too.
    const correction = await call(`/v1/admin/notices/${noticeId}/corrections`, { as: "editor", body: { reason: "Test correction", by_bharat_notice: false } });
    assert.equal(correction.status, 201);
    assert.equal((await call(`/v1/admin/versions/${correction.body["version_id"]}/abandon`, { as: "verifier", body: { reason: "x" } })).status, 403);
    assert.equal((await call(`/v1/admin/versions/${correction.body["version_id"]}/abandon`, { as: "owner", body: { reason: "Test only" } })).status, 200);
  });
});
