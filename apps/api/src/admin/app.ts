// The admin API application (Phase 2). Built as a factory so tests can run it
// in-process against a throw-away database, and the local server can run it
// against the development database.
import { Hono } from "hono";
import { sql } from "drizzle-orm";
import { Problem, problemResponse, rows, toProblem, type Admin, type Deps, type Env, type Role } from "./core.ts";
import { adminRoutes } from "./routes-admin.ts";
import { noticeRoutes } from "./routes-notices.ts";
import { verificationRoutes } from "./routes-verification.ts";

export function createAdminApp(deps: Deps): Hono<Env> {
  const app = new Hono<Env>();

  // S10: one line per request: method, path (no query string), status, time.
  // No headers, bodies, tokens or e-mail addresses are logged.
  app.use("*", async (c, next) => {
    const started = Date.now();
    await next();
    deps.log(`${c.req.method} ${new URL(c.req.url).pathname} ${c.res.status} ${Date.now() - started}ms`);
  });

  // S7: the admin API answers only on the admin hostname.
  app.use("*", async (c, next) => {
    const host = c.req.header("host") ?? new URL(c.req.url).host;
    if (host !== deps.config.adminHost) throw new Problem(404, "Not found");
    await next();
  });

  // Identity. Production uses Cloudflare Access (decision D33); Phase 2 runs on
  // this computer only, with a development stand-in (founder scope §4.2): the
  // X-Dev-Admin-Email header names an active admin. Without devAuth, refuse.
  app.use("/v1/admin/*", async (c, next) => {
    if (!deps.config.devAuth) throw new Problem(401, "Sign-in not configured", "Cloudflare Access verification is not built yet");
    const email = c.req.header("x-dev-admin-email")?.trim().toLowerCase();
    if (email === undefined || email === "") throw new Problem(401, "Not signed in");
    const found = (await rows<{ id: string; email: string; display_name: string; role: Role; active: boolean }>(deps.db,
      sql`SELECT id, email, display_name, role, active FROM app.admin_user WHERE email = ${email}`))[0];
    if (found === undefined || !found.active) throw new Problem(403, "Not an active admin");
    const admin: Admin = { id: Number(found.id), email: found.email, displayName: found.display_name, role: found.role };
    c.set("admin", admin);
    await next();
  });

  adminRoutes(app, deps);
  noticeRoutes(app, deps);
  verificationRoutes(app, deps);

  app.notFound(() => problemResponse(new Problem(404, "Not found")));
  app.onError((error) => {
    const p = toProblem(error);
    if (p.status === 500) deps.log(`internal error: ${error instanceof Error ? error.name : "unknown"}`);
    return problemResponse(p);
  });
  return app;
}
