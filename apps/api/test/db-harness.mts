// Test harness for the publishing-core database tests (MVP spec S5).
//
// Builds a throw-away database `bharat_notice_test` on the LOCAL development
// server only (localhost, port 5433; founder decision FD-7, 2 Dec 2026), with
// the same steps as setup-database.sql, then applies every migration as
// `migrator`. Passwords are read from the secrets folder outside the
// repository; nothing secret is stored here.
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

export const TEST_DB = "bharat_notice_test";
const HOST = "localhost";
const PORT = 5433;
const SECRETS = process.env["BN_DB_SECRETS"] ?? "C:/Projects/bharat-notice-local-db/secrets";
const MIGRATIONS = join(dirname(fileURLToPath(import.meta.url)), "..", "db", "migrations");

export type Role = "postgres" | "migrator" | "api" | "backup";

function password(role: Role): string {
  const file = role === "postgres" ? "postgres-superuser.txt" : `${role}.txt`;
  return readFileSync(join(SECRETS, file), "utf8");
}

export async function connect(role: Role, database: string = TEST_DB): Promise<pg.Client> {
  if (HOST !== "localhost" || PORT !== 5433) throw new Error("tests may only use the local server");
  const client = new pg.Client({ host: HOST, port: PORT, user: role, password: password(role), database });
  await client.connect();
  return client;
}

/** Each test file uses its own throw-away database, so files can run in parallel. */
export async function resetTestDatabase(database: string = TEST_DB): Promise<string[]> {
  if (!/^bharat_notice_test(_[a-z]+)?$/.test(database)) throw new Error("tests may only use bharat_notice_test databases");
  const server = await connect("postgres", "postgres");
  try {
    await server.query(`DROP DATABASE IF EXISTS ${database} WITH (FORCE)`);
    await server.query(`CREATE DATABASE ${database} OWNER migrator TEMPLATE template0 ENCODING 'UTF8'`);
    await server.query(`REVOKE ALL ON DATABASE ${database} FROM PUBLIC`);
    await server.query(`GRANT CONNECT ON DATABASE ${database} TO migrator, api, backup`);
    for (const role of ["migrator", "api", "backup"]) {
      await server.query(`ALTER ROLE ${role} IN DATABASE ${database} SET search_path = app`);
    }
  } finally {
    await server.end();
  }
  const db = await connect("postgres", database);
  try {
    await db.query("ALTER SCHEMA public OWNER TO CURRENT_USER");
    await db.query("REVOKE ALL ON SCHEMA public FROM PUBLIC");
    await db.query("CREATE SCHEMA app AUTHORIZATION migrator");
  } finally {
    await db.end();
  }
  const applied: string[] = [];
  const migrator = await connect("migrator", database);
  try {
    for (const file of readdirSync(MIGRATIONS).filter((f) => f.endsWith(".sql")).sort()) {
      await migrator.query(readFileSync(join(MIGRATIONS, file), "utf8"));
      applied.push(file);
    }
  } finally {
    await migrator.end();
  }
  return applied;
}

/** Resolves to the PostgreSQL error code if the promise rejects; throws if it succeeds. */
export async function errorCode(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    const code = (error as { code?: string }).code;
    return code ?? "no-code";
  }
  throw new Error("expected the statement to fail, but it succeeded");
}
