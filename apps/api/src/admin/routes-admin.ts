// Who am I, reference data, evidence documents, official domains, admin users
// and the audit log.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Hono } from "hono";
import { sql } from "drizzle-orm";
import { createAdminBody, officialDomainBody, referenceDocumentBody, updateAdminBody, uploadFields } from "../../../../packages/shared/src/admin-api.ts";
import { audit, checkOfficialUrl, EDITORS, idParam, mutation, OWNER, parseJson, Problem, requireRole, rows, type Deps, type Env } from "./core.ts";

export function adminRoutes(app: Hono<Env>, deps: Deps): void {
  app.get("/v1/admin/me", (c) => c.json({ admin: c.get("admin") }));

  app.get("/v1/admin/reference", async (c) => {
    const [categories, rules, districts, bodies, domains] = await Promise.all([
      rows(deps.db, sql`SELECT code, label_en FROM app.category ORDER BY code`),
      rows(deps.db, sql`SELECT category_code, field_name, level FROM app.category_field_rule ORDER BY category_code, field_name`),
      rows(deps.db, sql`SELECT code, name_en FROM app.district ORDER BY name_en`),
      rows(deps.db, sql`SELECT id, name, jurisdiction, district_code, parent_body_id FROM app.issuing_body ORDER BY name`),
      rows(deps.db, sql`SELECT domain, reuse_level, added_at FROM app.official_domain ORDER BY domain`),
    ]);
    return c.json({ categories, field_rules: rules, districts, issuing_bodies: bodies, official_domains: domains });
  });

  // ------------------------------------------------------------ documents ---

  // S9: a stored copy must be a PDF, within the size limit; its SHA-256 is
  // computed here, and the file is kept content-addressed outside the repository.
  app.post("/v1/admin/documents", async (c) => {
    requireRole(c.get("admin"), EDITORS);
    const form = await c.req.parseBody();
    const file = form["file"];
    if (!(file instanceof File)) throw new Problem(422, "Invalid request", "file: a PDF file is required");
    if (file.size === 0 || file.size > deps.config.maxUploadBytes) {
      throw new Problem(413, "File too large or empty", `The limit is ${deps.config.maxUploadBytes} bytes`);
    }
    const bytes = Buffer.from(await file.arrayBuffer());
    if (file.type !== "application/pdf" || bytes.subarray(0, 5).toString("latin1") !== "%PDF-") {
      throw new Problem(415, "Only PDF files are accepted");
    }
    const fields = uploadFields.safeParse(Object.fromEntries(Object.entries(form).filter(([k]) => k !== "file")));
    if (!fields.success) throw new Problem(422, "Invalid request", fields.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    const meta = fields.data;
    return mutation(c, deps, { sha256, meta }, async (tx, admin, key) => {
      await checkOfficialUrl(tx, admin, meta.source_page_url, "source_page_url", meta.url_override_reason, key);
      if (meta.file_url !== undefined) await checkOfficialUrl(tx, admin, meta.file_url, "file_url", meta.url_override_reason, key);
      const existing = await rows<{ id: string }>(tx, sql`SELECT id FROM app.document WHERE sha256 = ${sha256}`);
      if (existing[0] !== undefined) throw new Problem(409, "Already registered", `document ${existing[0].id}`);
      await mkdir(deps.config.evidenceDir, { recursive: true });
      await writeFile(join(deps.config.evidenceDir, `${sha256}.pdf`), bytes);
      const doc = await rows<{ id: string }>(tx, sql`
        INSERT INTO app.document (sha256, size_bytes, page_count, media_type, source_page_url, file_url, retrieved_at, form, storage_key, created_by)
        VALUES (${sha256}, ${bytes.length}, ${meta.page_count ?? null}, 'application/pdf', ${meta.source_page_url}, ${meta.file_url ?? null},
                ${meta.retrieved_at}, 'stored', ${sha256}, ${admin.id}) RETURNING id`);
      const documentId = Number(doc[0]?.id);
      await audit(tx, admin, "register_document", "document", documentId, { form: "stored", sha256 }, key);
      return { status: 201, body: { document_id: documentId, sha256, size_bytes: bytes.length } };
    });
  });

  // The reference-only form: the hash, address and time viewed, no file kept.
  app.post("/v1/admin/documents/reference", async (c) => {
    requireRole(c.get("admin"), EDITORS);
    const body = await parseJson(c, referenceDocumentBody);
    return mutation(c, deps, body, async (tx, admin, key) => {
      await checkOfficialUrl(tx, admin, body.source_page_url, "source_page_url", body.url_override_reason, key);
      if (typeof body.file_url === "string") await checkOfficialUrl(tx, admin, body.file_url, "file_url", body.url_override_reason, key);
      const existing = await rows<{ id: string }>(tx, sql`SELECT id FROM app.document WHERE sha256 = ${body.sha256}`);
      if (existing[0] !== undefined) throw new Problem(409, "Already registered", `document ${existing[0].id}`);
      const doc = await rows<{ id: string }>(tx, sql`
        INSERT INTO app.document (sha256, size_bytes, page_count, media_type, source_page_url, file_url, retrieved_at, form, created_by)
        VALUES (${body.sha256}, ${body.size_bytes}, ${body.page_count ?? null}, 'application/pdf', ${body.source_page_url}, ${body.file_url ?? null},
                ${body.retrieved_at}, 'reference_only', ${admin.id}) RETURNING id`);
      const documentId = Number(doc[0]?.id);
      await audit(tx, admin, "register_document", "document", documentId, { form: "reference_only", sha256: body.sha256 }, key);
      return { status: 201, body: { document_id: documentId } };
    });
  });

  app.get("/v1/admin/documents", async (c) => {
    const list = await rows(deps.db, sql`
      SELECT id, sha256, size_bytes, page_count, form, source_page_url, file_url, retrieved_at, created_at
      FROM app.document ORDER BY id DESC LIMIT 200`);
    return c.json({ documents: list });
  });

  app.get("/v1/admin/documents/:id", async (c) => {
    const doc = (await rows(deps.db, sql`SELECT * FROM app.document WHERE id = ${idParam(c, "id")}`))[0];
    if (doc === undefined) throw new Problem(404, "Not found");
    return c.json({ document: doc });
  });

  // Originals are served only to admins, as downloads, with safe headers (S9).
  app.get("/v1/admin/documents/:id/file", async (c) => {
    const doc = (await rows<{ sha256: string; form: string; storage_key: string | null }>(deps.db,
      sql`SELECT sha256, form, storage_key FROM app.document WHERE id = ${idParam(c, "id")}`))[0];
    if (doc === undefined || doc.form !== "stored" || doc.storage_key === null) throw new Problem(404, "Not found");
    let bytes: Buffer;
    try {
      bytes = await readFile(join(deps.config.evidenceDir, `${doc.storage_key}.pdf`));
    } catch {
      throw new Problem(404, "File missing", "The stored copy is not on this computer");
    }
    if (createHash("sha256").update(bytes).digest("hex") !== doc.sha256) throw new Problem(500, "Stored file does not match its fingerprint");
    return new Response(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "content-type": "application/pdf",
        "content-disposition": `attachment; filename="${doc.sha256}.pdf"`,
        "x-content-type-options": "nosniff",
        "content-security-policy": "sandbox; default-src 'none'",
        "cache-control": "no-store",
      },
    });
  });

  // ------------------------------------------------- domains, users, audit ---

  // Each domain is added by the Owner after reading the site's terms (§13.6;
  // founder decision "Add one by one").
  app.post("/v1/admin/official-domains", async (c) => {
    requireRole(c.get("admin"), OWNER);
    const body = await parseJson(c, officialDomainBody);
    return mutation(c, deps, body, async (tx, admin, key) => {
      await tx.execute(sql`INSERT INTO app.official_domain (domain, reuse_level, added_by) VALUES (${body.domain}, ${body.reuse_level}, ${admin.id})`);
      await audit(tx, admin, "add_official_domain", "official_domain", null, { domain: body.domain, reuse_level: body.reuse_level }, key);
      return { status: 201, body: { domain: body.domain, reuse_level: body.reuse_level } };
    });
  });

  app.get("/v1/admin/users", async (c) => {
    requireRole(c.get("admin"), OWNER);
    return c.json({ users: await rows(deps.db, sql`SELECT id, email, display_name, role, active, created_at FROM app.admin_user ORDER BY id`) });
  });

  app.post("/v1/admin/users", async (c) => {
    requireRole(c.get("admin"), OWNER);
    const body = await parseJson(c, createAdminBody);
    return mutation(c, deps, body, async (tx, admin, key) => {
      const created = await rows<{ id: string }>(tx, sql`
        SELECT app.create_admin_user(${admin.id}, ${body.email}, ${body.display_name}, ${body.role}::app.admin_role, ${key}) AS id`);
      return { status: 201, body: { user_id: Number(created[0]?.id) } };
    });
  });

  app.patch("/v1/admin/users/:id", async (c) => {
    requireRole(c.get("admin"), OWNER);
    const userId = idParam(c, "id");
    const body = await parseJson(c, updateAdminBody);
    return mutation(c, deps, body, async (tx, admin, key) => {
      await tx.execute(sql`SELECT app.set_admin_user(${admin.id}, ${userId}, ${body.role}::app.admin_role, ${body.active}, ${key})`);
      return { status: 200, body: { user_id: userId, role: body.role, active: body.active } };
    });
  });

  app.get("/v1/admin/audit", async (c) => {
    const entity = c.req.query("entity");
    const entityId = c.req.query("entity_id");
    const limit = Math.min(Math.max(Number(c.req.query("limit") ?? 100) || 100, 1), 500);
    const list = await rows(deps.db, sql`
      SELECT a.id, a.at, a.action, a.entity, a.entity_id, a.details, a.request_id, u.email AS admin_email
      FROM app.audit_log a LEFT JOIN app.admin_user u ON u.id = a.admin_id
      WHERE ${entity === undefined ? sql`true` : sql`a.entity = ${entity}`}
        AND ${entityId === undefined ? sql`true` : sql`a.entity_id = ${Number(entityId)}`}
      ORDER BY a.id DESC LIMIT ${limit}`);
    return c.json({ entries: list });
  });
}
