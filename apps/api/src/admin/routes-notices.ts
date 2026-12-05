// Notices, versions, field statuses, translations and list items (drafts).
import type { Hono } from "hono";
import { sql, type SQL } from "drizzle-orm";
import {
  createNoticeBody, fieldStatusBody, itemBody, itemUpdateBody, linkDocumentBody, translationBody, versionFactsBody,
} from "../../../../packages/shared/src/admin-api.ts";
import { audit, checkOfficialUrl, EDITORS, idParam, mutation, parseJson, Problem, requireRole, rows, VERIFIERS, type Deps, type Env } from "./core.ts";

const JSON_FACTS = new Set(["age_criteria", "fees", "benefits", "later_key_dates", "where_applies", "correction_info", "category_fields"]);
const LANGS = new Set(["bn", "hi", "en"]);

export function noticeRoutes(app: Hono<Env>, deps: Deps): void {
  app.get("/v1/admin/notices", async (c) => {
    const lifecycle = c.req.query("lifecycle");
    const list = await rows(deps.db, sql`
      SELECT n.id, n.category_code, n.lifecycle, n.public_access, n.current_version_id, n.created_at, n.last_checked_at,
             (SELECT t.title FROM app.notice_translation t
               WHERE t.version_id = coalesce(n.current_version_id, (SELECT max(v.id) FROM app.notice_version v WHERE v.notice_id = n.id))
                 AND t.language = 'en') AS title_en,
             EXISTS (SELECT 1 FROM app.notice_marker m WHERE m.notice_id = n.id AND m.cleared_at IS NULL) AS under_correction
      FROM app.notice n
      WHERE ${lifecycle === undefined ? sql`true` : sql`n.lifecycle::text = ${lifecycle}`}
      ORDER BY n.id DESC LIMIT 200`);
    return c.json({ notices: list });
  });

  app.post("/v1/admin/notices", async (c) => {
    requireRole(c.get("admin"), EDITORS);
    const body = await parseJson(c, createNoticeBody);
    return mutation(c, deps, body, async (tx, admin, key) => {
      const notice = await rows<{ id: string }>(tx, sql`
        INSERT INTO app.notice (category_code, created_by) VALUES (${body.category_code}, ${admin.id}) RETURNING id`);
      const noticeId = Number(notice[0]?.id);
      const version = await rows<{ id: string }>(tx, sql`
        INSERT INTO app.notice_version (notice_id, version_no, created_by) VALUES (${noticeId}, 1, ${admin.id}) RETURNING id`);
      const versionId = Number(version[0]?.id);
      await audit(tx, admin, "create_notice", "notice", noticeId, { version_id: versionId, category_code: body.category_code }, key);
      return { status: 201, body: { notice_id: noticeId, version_id: versionId } };
    });
  });

  app.get("/v1/admin/notices/:id", async (c) => {
    const noticeId = idParam(c, "id");
    const notice = (await rows<Record<string, unknown>>(deps.db, sql`SELECT * FROM app.notice WHERE id = ${noticeId}`))[0];
    if (notice === undefined) throw new Problem(404, "Not found");
    const versions = await rows<{ id: string; status: string; abandoned_at: string | null }>(deps.db, sql`
      SELECT id, version_no, status, change_reason, is_correction_by_bharat_notice, published_at, abandoned_at, created_at
      FROM app.notice_version WHERE notice_id = ${noticeId} ORDER BY version_no`);
    const requested = c.req.query("version");
    const working = requested !== undefined
      ? versions.find((v) => Number(v.id) === Number(requested))
      : versions.find((v) => v.status === "draft" && v.abandoned_at === null) ?? versions.find((v) => v.status === "published");
    if (working === undefined) throw new Problem(404, "Not found", "no such version of this notice");
    const versionId = Number(working.id);
    const [version, items, translations, fields, documents, readings, languageChecks, markers, rules] = await Promise.all([
      rows(deps.db, sql`SELECT * FROM app.notice_version WHERE id = ${versionId}`),
      rows(deps.db, sql`SELECT * FROM app.notice_item WHERE version_id = ${versionId} ORDER BY kind, position`),
      rows(deps.db, sql`SELECT * FROM app.notice_translation WHERE version_id = ${versionId} ORDER BY language`),
      rows(deps.db, sql`SELECT * FROM app.field_status WHERE version_id = ${versionId} ORDER BY field_name`),
      rows(deps.db, sql`SELECT d.* FROM app.document d JOIN app.notice_document nd ON nd.document_id = d.id WHERE nd.version_id = ${versionId} ORDER BY d.id`),
      rows(deps.db, sql`SELECT * FROM app.verification_record WHERE version_id = ${versionId} ORDER BY verified_at`),
      rows(deps.db, sql`SELECT * FROM app.language_verification_record WHERE version_id = ${versionId} ORDER BY verified_at`),
      rows(deps.db, sql`SELECT * FROM app.notice_marker WHERE notice_id = ${noticeId} ORDER BY set_at`),
      rows(deps.db, sql`SELECT field_name, level FROM app.category_field_rule WHERE category_code = ${notice["category_code"] as string} ORDER BY field_name`),
    ]);
    return c.json({ notice, versions, version: version[0], items, translations, field_statuses: fields, documents, readings, language_checks: languageChecks, markers, field_rules: rules });
  });

  app.patch("/v1/admin/versions/:id", async (c) => {
    requireRole(c.get("admin"), EDITORS);
    const versionId = idParam(c, "id");
    const body = await parseJson(c, versionFactsBody);
    return mutation(c, deps, body, async (tx, admin, key) => {
      for (const field of ["source_url", "apply_url"] as const) {
        const url = body[field];
        if (typeof url === "string") await checkOfficialUrl(tx, admin, url, field, body.url_override_reason, key);
      }
      const sets: SQL[] = [];
      for (const [field, value] of Object.entries(body)) {
        if (field === "url_override_reason" || value === undefined) continue;
        const column = sql.identifier(field);
        sets.push(JSON_FACTS.has(field) && value !== null ? sql`${column} = ${JSON.stringify(value)}::jsonb` : sql`${column} = ${value as string | number | null}`);
      }
      const updated = await rows<{ id: string }>(tx, sql`UPDATE app.notice_version SET ${sql.join(sets, sql`, `)} WHERE id = ${versionId} RETURNING id`);
      if (updated.length === 0) throw new Problem(404, "Not found");
      await audit(tx, admin, "update_version", "notice_version", versionId, { fields: Object.keys(body).filter((k) => k !== "url_override_reason") }, key);
      return { status: 200, body: { version_id: versionId } };
    });
  });

  app.put("/v1/admin/versions/:id/fields/:field", async (c) => {
    const admin = c.get("admin");
    requireRole(admin, EDITORS);
    const versionId = idParam(c, "id");
    const field = c.req.param("field");
    const body = await parseJson(c, fieldStatusBody);
    // A determination (verified, not stated, not applicable) is a Verifier's
    // statement (architecture §14.7); an Editor can only record a value as unverified.
    if (body.status !== "unverified") requireRole(admin, VERIFIERS);
    return mutation(c, deps, { field, body }, async (tx, actor, key) => {
      const known = await rows<{ ok: boolean }>(tx, sql`
        SELECT EXISTS (SELECT 1 FROM app.category_field_rule r JOIN app.notice n ON n.category_code = r.category_code
                       JOIN app.notice_version v ON v.notice_id = n.id WHERE v.id = ${versionId} AND r.field_name = ${field}) AS ok`);
      if (known[0]?.ok !== true) throw new Problem(422, "Unknown field", `${field} has no rule for this notice's category`);
      await tx.execute(sql`
        INSERT INTO app.field_status (version_id, field_name, status, note, document_id, set_by)
        VALUES (${versionId}, ${field}, ${body.status}, ${body.note ?? null}, ${body.document_id ?? null}, ${actor.id})
        ON CONFLICT (version_id, field_name) DO UPDATE
          SET status = EXCLUDED.status, note = EXCLUDED.note, document_id = EXCLUDED.document_id, set_by = EXCLUDED.set_by`);
      await audit(tx, actor, "set_field_status", "notice_version", versionId, { field, status: body.status }, key);
      return { status: 200, body: { version_id: versionId, field, status: body.status } };
    });
  });

  app.put("/v1/admin/versions/:id/translations/:lang", async (c) => {
    requireRole(c.get("admin"), EDITORS);
    const versionId = idParam(c, "id");
    const lang = c.req.param("lang");
    if (!LANGS.has(lang)) throw new Problem(404, "Not found");
    const body = await parseJson(c, translationBody);
    return mutation(c, deps, { lang, body }, async (tx, admin, key) => {
      const saved = await rows<{ status: string }>(tx, sql`
        INSERT INTO app.notice_translation (version_id, language, title, summary, details, search_keywords)
        VALUES (${versionId}, ${lang}, ${body.title}, ${body.summary}, ${body.details}, ${body.search_keywords})
        ON CONFLICT (version_id, language) DO UPDATE
          SET title = EXCLUDED.title, summary = EXCLUDED.summary, details = EXCLUDED.details, search_keywords = EXCLUDED.search_keywords
        RETURNING status`);
      await audit(tx, admin, "update_translation", "notice_version", versionId, { language: lang }, key);
      return { status: 200, body: { version_id: versionId, language: lang, status: saved[0]?.status ?? "draft" } };
    });
  });

  app.post("/v1/admin/versions/:id/items", async (c) => {
    requireRole(c.get("admin"), EDITORS);
    const versionId = idParam(c, "id");
    const body = await parseJson(c, itemBody);
    return mutation(c, deps, body, async (tx, admin, key) => {
      const item = await rows<{ id: string }>(tx, sql`
        INSERT INTO app.notice_item (version_id, kind, position, text_bn, text_hi, text_en)
        VALUES (${versionId}, ${body.kind}, ${body.position}, ${body.text_bn}, ${body.text_hi}, ${body.text_en}) RETURNING id`);
      const itemId = Number(item[0]?.id);
      await audit(tx, admin, "add_item", "notice_version", versionId, { item_id: itemId, kind: body.kind }, key);
      return { status: 201, body: { item_id: itemId } };
    });
  });

  app.patch("/v1/admin/items/:id", async (c) => {
    requireRole(c.get("admin"), EDITORS);
    const itemId = idParam(c, "id");
    const body = await parseJson(c, itemUpdateBody);
    return mutation(c, deps, body, async (tx, admin, key) => {
      const sets = Object.entries(body).filter(([, v]) => v !== undefined).map(([k, v]) => sql`${sql.identifier(k)} = ${v as string | number}`);
      const updated = await rows<{ version_id: string }>(tx, sql`UPDATE app.notice_item SET ${sql.join(sets, sql`, `)} WHERE id = ${itemId} RETURNING version_id`);
      if (updated.length === 0) throw new Problem(404, "Not found");
      await audit(tx, admin, "update_item", "notice_item", itemId, { fields: Object.keys(body) }, key);
      return { status: 200, body: { item_id: itemId } };
    });
  });

  app.post("/v1/admin/versions/:id/documents", async (c) => {
    requireRole(c.get("admin"), EDITORS);
    const versionId = idParam(c, "id");
    const body = await parseJson(c, linkDocumentBody);
    return mutation(c, deps, body, async (tx, admin, key) => {
      await tx.execute(sql`INSERT INTO app.notice_document (version_id, document_id) VALUES (${versionId}, ${body.document_id})`);
      await audit(tx, admin, "link_document", "notice_version", versionId, { document_id: body.document_id }, key);
      return { status: 201, body: { version_id: versionId, document_id: body.document_id } };
    });
  });
}
