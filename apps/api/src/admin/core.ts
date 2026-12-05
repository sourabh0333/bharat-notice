// Admin API core (Phase 2; docs/FOUNDER_DECISIONS.md §4.2). Shared by every
// route: problem responses (RFC 9457), database error mapping, role checks,
// idempotent mutations (S12), audit rows and the official-domain check (S8).
//
// The database is the authority (architecture §14.3 layers 1-4). The API is
// layer 5: it checks roles and input early, and maps refusals to clear answers.
import { createHash } from "node:crypto";
import type { Context } from "hono";
import { sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type { z } from "zod";

export type Role = "owner" | "editor" | "verifier" | "viewer";
export interface Admin { id: number; email: string; displayName: string; role: Role }

export interface AdminConfig {
  /** The only Host header the admin API answers (S7). */
  adminHost: string;
  /** Development login stand-in instead of Cloudflare Access (Phase 2 scope). */
  devAuth: boolean;
  /** Folder for stored evidence files, outside the repository. */
  evidenceDir: string;
  maxUploadBytes: number;
}

export type Db = NodePgDatabase<Record<string, never>>;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
export interface Deps { db: Db; config: AdminConfig; log: (line: string) => void }
export type Env = { Variables: { admin: Admin } };
export type Ctx = Context<Env>;

export const EDITORS: Role[] = ["owner", "editor", "verifier"];
export const VERIFIERS: Role[] = ["owner", "verifier"];
export const OWNER: Role[] = ["owner"];

export class Problem extends Error {
  readonly status: number;
  readonly title: string;
  readonly detail: string | undefined;
  constructor(status: number, title: string, detail?: string) {
    super(title);
    this.status = status;
    this.title = title;
    this.detail = detail;
  }
}

export function problemResponse(p: Problem): Response {
  const body: Record<string, unknown> = { type: "about:blank", title: p.title, status: p.status };
  if (p.detail !== undefined) body["detail"] = p.detail;
  return new Response(JSON.stringify(body), { status: p.status, headers: { "content-type": "application/problem+json" } });
}

/** The PostgreSQL error code, through Drizzle's wrapping. */
export function dbErrorCode(error: unknown): string | undefined {
  let e: unknown = error;
  for (let depth = 0; depth < 5 && e !== null && typeof e === "object"; depth += 1) {
    const code = (e as { code?: unknown }).code;
    if (typeof code === "string" && /^[0-9A-Z]{5}$/.test(code)) return code;
    e = (e as { cause?: unknown }).cause;
  }
  return undefined;
}

function dbMessage(error: unknown): string | undefined {
  let e: unknown = error;
  for (let depth = 0; depth < 5 && e !== null && typeof e === "object"; depth += 1) {
    if (typeof (e as { code?: unknown }).code === "string") return (e as { message?: string }).message;
    e = (e as { cause?: unknown }).cause;
  }
  return undefined;
}

/** Database refusals become problems. Only our own check messages are shown. */
export function toProblem(error: unknown): Problem {
  if (error instanceof Problem) return error;
  switch (dbErrorCode(error)) {
    case "42501": return new Problem(403, "Not allowed", dbMessage(error));
    case "23514": return new Problem(422, "Refused by a rule", dbMessage(error));
    case "23505": return new Problem(409, "Already exists");
    case "23503": return new Problem(422, "Refers to something that does not exist");
    case "22P02": case "22007": case "22008": return new Problem(422, "Invalid value");
    default: return new Problem(500, "Internal error");
  }
}

export function requireRole(admin: Admin, roles: Role[]): void {
  if (!roles.includes(admin.role)) throw new Problem(403, "Not allowed", `This needs one of: ${roles.join(", ")}`);
}

export async function parseJson<S extends z.ZodType>(c: Ctx, schema: S): Promise<z.output<S>> {
  let raw: unknown;
  try {
    raw = await c.req.json();
  } catch {
    throw new Problem(400, "The body must be JSON");
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    throw new Problem(422, "Invalid request", result.error.issues.map((i) => `${i.path.join(".") || "body"}: ${i.message}`).join("; "));
  }
  return result.data;
}

export function idParam(c: Ctx, name: string): number {
  const value = Number(c.req.param(name));
  if (!Number.isSafeInteger(value) || value <= 0) throw new Problem(404, "Not found");
  return value;
}

export async function rows<T>(tx: Db | Tx, query: ReturnType<typeof sql>): Promise<T[]> {
  const result = await tx.execute(query);
  return result.rows as T[];
}

export async function audit(tx: Tx, admin: Admin, action: string, entity: string, entityId: number | null, details: Record<string, unknown>, requestId: string): Promise<void> {
  await tx.execute(sql`INSERT INTO app.audit_log (admin_id, action, entity, entity_id, details, request_id)
                       VALUES (${admin.id}, ${action}, ${entity}, ${entityId}, ${JSON.stringify(details)}::jsonb, ${requestId})`);
}

/**
 * S8: a source or application link must be https and on the official-domain
 * list (the domain itself or a subdomain of it). An Owner may override with a
 * recorded reason; the override is audit-logged.
 */
export async function checkOfficialUrl(tx: Tx, admin: Admin, url: string, field: string, overrideReason: string | undefined, requestId: string): Promise<void> {
  const host = new URL(url).hostname.toLowerCase();
  const allowed = await rows<{ ok: boolean }>(tx, sql`
    SELECT EXISTS (SELECT 1 FROM app.official_domain WHERE ${host} = domain OR ${host} LIKE '%.' || domain) AS ok`);
  if (allowed[0]?.ok === true) return;
  if (overrideReason === undefined) {
    throw new Problem(422, "Not an official domain", `${field}: ${host} is not on the official-domain list`);
  }
  requireRole(admin, OWNER);
  await audit(tx, admin, "url_override", "url", null, { field, host, reason: overrideReason }, requestId);
}

/**
 * S12: every mutation carries an Idempotency-Key. The key, the request
 * fingerprint and the response are stored in the same transaction as the
 * change; a retry gets the stored response and changes nothing.
 */
export async function mutation(
  c: Ctx, deps: Deps, fingerprint: unknown,
  run: (tx: Tx, admin: Admin, key: string) => Promise<{ status: 200 | 201; body: Record<string, unknown> }>,
): Promise<Response> {
  const key = c.req.header("idempotency-key");
  if (key === undefined || !/^[A-Za-z0-9_-]{16,128}$/.test(key)) {
    throw new Problem(428, "Idempotency-Key required", "Send an Idempotency-Key header of 16-128 letters, digits, '-' or '_'");
  }
  const admin = c.get("admin");
  const method = c.req.method;
  const path = new URL(c.req.url).pathname;
  const hash = createHash("sha256").update(JSON.stringify({ method, path, fingerprint })).digest("hex");
  try {
    const result = await deps.db.transaction(async (tx) => {
      const stored = await rows<{ method: string; path: string; request_hash: string; response_status: number; response_body: Record<string, unknown> }>(tx, sql`
        SELECT method, path, request_hash, response_status, response_body FROM app.idempotency_key
        WHERE admin_id = ${admin.id} AND key = ${key}`);
      const previous = stored[0];
      if (previous !== undefined) {
        if (previous.method !== method || previous.path !== path || previous.request_hash !== hash) {
          throw new Problem(422, "Idempotency-Key reused", "This key was used for a different request");
        }
        return { status: previous.response_status as 200 | 201, body: previous.response_body, replayed: true };
      }
      const outcome = await run(tx, admin, key);
      await tx.execute(sql`INSERT INTO app.idempotency_key (key, admin_id, method, path, request_hash, response_status, response_body)
                           VALUES (${key}, ${admin.id}, ${method}, ${path}, ${hash}, ${outcome.status}, ${JSON.stringify(outcome.body)}::jsonb)`);
      return { ...outcome, replayed: false };
    });
    return c.json(result.body, result.status, result.replayed ? { "idempotent-replay": "true" } : {});
  } catch (error) {
    if (dbErrorCode(error) === "23505" && String(dbMessage(error)).includes("idempotency_key")) {
      throw new Problem(409, "Request in progress", "The same Idempotency-Key is being processed; retry shortly");
    }
    throw error;
  }
}
