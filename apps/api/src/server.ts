// Local admin API server (Phase 2: this computer only; founder scope §4.2).
// Connects to the local Bharat Notice database as the restricted `api` role and
// listens on 127.0.0.1. The password is read from the secrets folder outside
// the repository and is never logged.
//
//   node apps/api/src/server.ts
//
// Settings (environment): BN_DB_SECRETS (default C:/Projects/bharat-notice-local-db/secrets),
// BN_EVIDENCE_DIR (default C:/Projects/bharat-notice-local-db/evidence-files),
// BN_ADMIN_PORT (default 8787), BN_DEV_AUTH (must be "1" to sign in with the stand-in),
// BN_DATABASE (default bharat_notice; or a bharat_notice_test_* throw-away database).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { serve } from "@hono/node-server";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { createAdminApp } from "./admin/app.ts";

const secrets = process.env["BN_DB_SECRETS"] ?? "C:/Projects/bharat-notice-local-db/secrets";
const port = Number(process.env["BN_ADMIN_PORT"] ?? 8787);

// Only the local Bharat Notice database or a throw-away test database.
const database = process.env["BN_DATABASE"] ?? "bharat_notice";
if (!/^bharat_notice(_test(_[a-z]+)?)?$/.test(database)) throw new Error("BN_DATABASE must be bharat_notice or a bharat_notice_test database");

const pool = new pg.Pool({
  host: "localhost",
  port: 5433,
  database,
  user: "api",
  password: readFileSync(join(secrets, "api.txt"), "utf8"),
  max: 5,
});

const app = createAdminApp({
  db: drizzle(pool),
  config: {
    adminHost: `localhost:${port}`,
    devAuth: process.env["BN_DEV_AUTH"] === "1",
    evidenceDir: process.env["BN_EVIDENCE_DIR"] ?? "C:/Projects/bharat-notice-local-db/evidence-files",
    maxUploadBytes: 20 * 1024 * 1024,
  },
  log: (line) => console.log(line),
});

serve({ fetch: app.fetch, hostname: "127.0.0.1", port }, (info) => {
  console.log(`Bharat Notice admin API on http://localhost:${info.port} (local only)`);
});
