// Verification, language checks, publishing, lifecycle and corrections. The
// decisions are made by the database functions (layer 2); the API checks the
// role first and passes the Idempotency-Key as the audit request id.
import type { Hono } from "hono";
import { sql } from "drizzle-orm";
import { abandonBody, correctionBody, readingBody, transitionBody, verifyLanguageBody } from "../../../../packages/shared/src/admin-api.ts";
import { audit, EDITORS, idParam, mutation, OWNER, parseJson, Problem, requireRole, rows, VERIFIERS, type Deps, type Env } from "./core.ts";

const LANGS = new Set(["bn", "hi", "en"]);

export function verificationRoutes(app: Hono<Env>, deps: Deps): void {
  app.post("/v1/admin/versions/:id/readings", async (c) => {
    requireRole(c.get("admin"), VERIFIERS);
    const versionId = idParam(c, "id");
    const body = await parseJson(c, readingBody);
    return mutation(c, deps, body, async (tx, admin, key) => {
      const linked = await rows<{ ok: boolean }>(tx, sql`
        SELECT EXISTS (SELECT 1 FROM app.notice_document WHERE version_id = ${versionId} AND document_id = ${body.document_id}) AS ok`);
      if (linked[0]?.ok !== true) throw new Problem(422, "Document not linked", "Link the document to this version before reading against it");
      const fieldGroup = body.kind === "first_reading" ? body.field_group : null;
      const record = await rows<{ id: string; verified_at: string }>(tx, sql`
        INSERT INTO app.verification_record (version_id, kind, field_group, document_id, verified_by, note)
        VALUES (${versionId}, ${body.kind}, ${fieldGroup}, ${body.document_id}, ${admin.id}, ${body.note ?? null})
        RETURNING id, verified_at`);
      await audit(tx, admin, "record_reading", "notice_version", versionId, { kind: body.kind, field_group: fieldGroup }, key);
      return { status: 201, body: { reading_id: Number(record[0]?.id), verified_at: record[0]?.verified_at } };
    });
  });

  app.post("/v1/admin/versions/:id/languages/:lang/verify", async (c) => {
    requireRole(c.get("admin"), VERIFIERS);
    const versionId = idParam(c, "id");
    const lang = c.req.param("lang");
    if (!LANGS.has(lang)) throw new Problem(404, "Not found");
    const body = await parseJson(c, verifyLanguageBody);
    return mutation(c, deps, { lang, body }, async (tx, admin, key) => {
      await tx.execute(sql`SELECT app.verify_language(${versionId}, ${lang}::app.language, ${body.reference_language}::app.language, ${admin.id}, ${key})`);
      return { status: 200, body: { version_id: versionId, language: lang, status: "verified" } };
    });
  });

  app.post("/v1/admin/versions/:id/publish", async (c) => {
    requireRole(c.get("admin"), VERIFIERS);
    const versionId = idParam(c, "id");
    return mutation(c, deps, {}, async (tx, admin, key) => {
      await tx.execute(sql`SELECT app.publish_notice_version(${versionId}, ${admin.id}, ${key})`);
      return { status: 200, body: { version_id: versionId, status: "published" } };
    });
  });

  app.post("/v1/admin/notices/:id/transitions", async (c) => {
    requireRole(c.get("admin"), OWNER);
    const noticeId = idParam(c, "id");
    const body = await parseJson(c, transitionBody);
    return mutation(c, deps, body, async (tx, admin, key) => {
      await tx.execute(sql`SELECT app.transition_notice(${noticeId}, ${body.to}::app.notice_lifecycle, ${admin.id}, ${body.reason ?? null}, ${key})`);
      return { status: 200, body: { notice_id: noticeId, lifecycle: body.to } };
    });
  });

  app.post("/v1/admin/notices/:id/corrections", async (c) => {
    requireRole(c.get("admin"), EDITORS);
    const noticeId = idParam(c, "id");
    const body = await parseJson(c, correctionBody);
    return mutation(c, deps, body, async (tx, admin, key) => {
      const started = await rows<{ id: string }>(tx, sql`SELECT app.start_correction(${noticeId}, ${admin.id}, ${body.reason}, ${body.by_bharat_notice}, ${key}) AS id`);
      return { status: 201, body: { notice_id: noticeId, version_id: Number(started[0]?.id) } };
    });
  });

  app.post("/v1/admin/versions/:id/abandon", async (c) => {
    requireRole(c.get("admin"), OWNER);
    const versionId = idParam(c, "id");
    const body = await parseJson(c, abandonBody);
    return mutation(c, deps, body, async (tx, admin, key) => {
      await tx.execute(sql`SELECT app.abandon_correction(${versionId}, ${admin.id}, ${body.reason}, ${key})`);
      return { status: 200, body: { version_id: versionId, abandoned: true } };
    });
  });
}
