/**
 * D6-C1 fixture generator: 11 real-SQLite databases with invented,
 * deterministic data, for overflow, negative and 9-byte rowids, WITHOUT ROWID
 * tables, deeper table B-trees and multi-page schemas.
 *
 * Authorised by the founder for D6-C1 only: Node v22.23.5, built-in
 * `node:sqlite` (SQLite 3.54.1), invented data, databases built in
 * controls/work/, fixtures written to controls/fixtures-d6c/ only after every
 * scenario condition has passed. Run exactly once.
 *
 * For each fixture:
 *   1. a new database is built in controls/work/;
 *   2. the main file (and the WAL, in WAL mode) is read with `fs` WHILE the
 *      connection is open, before any checkpoint;
 *   3. SQLite's own answers are queried on the same connection (PRAGMAs,
 *      integrity_check, sqlite_schema, pragma_table_list, dbstat, rowid counts)
 *      and the scenario's conditions are checked against them. Any failed
 *      condition stops the run before anything is written.
 *
 * The manifest keeps two kinds of value apart:
 *   - `sqliteEvidence` and `conditions`: SQLite's answers;
 *   - `generatorFacts`: what this script chose or computed (inputs, inserted
 *     blob hashes, and the Revision 6 section 1.8 expectations for each row).
 *     These are not SQLite answers; D6-C2 is to check them against SQLite.
 *
 * Safeguards:
 *   - every path is checked to lie inside controls/;
 *   - the existing D6-A fixtures and D6-B oracle are only read with `fs` (to
 *     hash them), never opened by SQLite; their hashes are checked before the
 *     run, before writing and after writing;
 *   - refuses to run if controls/fixtures-d6c/ or controls/work/ exists;
 *     files are written with flag "wx" and then made read-only;
 *   - `PRAGMA temp_store = MEMORY`, no ATTACH; controls/work/ (created by this
 *     run) is deleted at the end;
 *   - never imports the inspector (src/) or the test builders.
 *
 * Run once from tools/pfi-core:  node controls/generate-d6c.ts
 */
import { DatabaseSync } from "node:sqlite";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { endianness } from "node:os";

const GENERATOR_FILE = fileURLToPath(import.meta.url);
const CONTROLS_DIR = dirname(GENERATOR_FILE);
const OUTPUT_DIR = insideControls(join(CONTROLS_DIR, "fixtures-d6c"));
const WORK_DIR = insideControls(join(CONTROLS_DIR, "work"));
const D6A_DIR = insideControls(join(CONTROLS_DIR, "fixtures"));
const D6B_DIR = insideControls(join(CONTROLS_DIR, "oracles"));
const D6A_MANIFEST = insideControls(join(D6A_DIR, "manifest.json"));
const D6B_ORACLE = insideControls(join(D6B_DIR, "oracle-btree.json"));
/** SHA-256 of the accepted D6-B oracle output. */
const D6B_ORACLE_SHA256 = "dcf80354e2c57eaf3107982ff0a6e3b5bf4516c542b2eb98aeb2af8bb72acca3";
const REQUIRED_NODE = "v22.23.5";
const REQUIRED_SQLITE = "3.54.1";

const INT64_MIN = -(1n << 63n);
const INT64_MAX = (1n << 63n) - 1n;

type Json = string | number | boolean | null | readonly Json[] | { readonly [key: string]: Json };
type JournalMode = "wal" | "delete";
type Row = Record<string, unknown>;

interface Condition {
  readonly id: string;
  readonly description: string;
  readonly passed: boolean;
  readonly evidence: Json;
}

interface Built {
  readonly name: string;
  readonly description: string;
  readonly scenarios: readonly string[];
  readonly pageSize: number;
  readonly journalMode: JournalMode;
  readonly main: Uint8Array;
  readonly wal: Uint8Array | null;
  readonly sqliteEvidence: Record<string, Json>;
  readonly conditions: readonly Condition[];
  readonly generatorFacts: Record<string, Json>;
}

interface FileRecord {
  readonly file: string;
  readonly bytes: number;
  readonly sha256: string;
}

/** Throws unless `path` lies strictly inside controls/. */
function insideControls(path: string): string {
  const absolute = resolve(path);
  const rel = relative(CONTROLS_DIR, absolute);
  if (rel === "" || rel.startsWith("..") || isAbsolute(rel)) {
    throw new Error(`refusing a path outside controls/: ${absolute}`);
  }
  return absolute;
}

function sha256(data: Uint8Array): string {
  return createHash("sha256").update(data).digest("hex");
}

/** A plain Uint8Array copy (fs returns Node Buffers, whose slice() is a view). */
function plainCopy(data: Uint8Array): Uint8Array {
  return new Uint8Array(data);
}

function all(db: DatabaseSync, sql: string): Row[] {
  const statement = db.prepare(sql) as unknown as { all(): Row[] };
  return statement.all();
}

function one(db: DatabaseSync, sql: string): Row {
  const row = db.prepare(sql).get();
  if (row === undefined) throw new Error(`no result from: ${sql}`);
  return row;
}

function num(value: unknown, what: string): number {
  if (typeof value === "number") return value;
  if (typeof value === "bigint") return Number(value);
  throw new Error(`${what} is not a number: ${String(value)}`);
}

function text(value: unknown, what: string): string {
  if (typeof value === "string") return value;
  throw new Error(`${what} is not text: ${String(value)}`);
}

// ---------------------------------------------------------------------------
// Existing D6-A / D6-B evidence: hashed with fs only, never opened by SQLite.

function snapshotExisting(): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [dir, label] of [
    [D6A_DIR, "fixtures"],
    [D6B_DIR, "oracles"],
  ] as const) {
    for (const file of readdirSync(dir).sort()) {
      result[`controls/${label}/${file}`] = sha256(readFileSync(insideControls(join(dir, file))));
    }
  }
  return result;
}

/** Checks the existing evidence against the D6-A manifest and the accepted D6-B hash. */
function verifyExisting(): Record<string, string> {
  const snapshot = snapshotExisting();
  const manifest = JSON.parse(readFileSync(D6A_MANIFEST, "utf8")) as {
    readonly controls: readonly { readonly files: Readonly<Record<string, FileRecord | null>> }[];
  };
  for (const control of manifest.controls) {
    for (const record of Object.values(control.files)) {
      if (record === null) continue;
      if (snapshot[`controls/fixtures/${record.file}`] !== record.sha256) {
        throw new Error(`existing D6-A fixture ${record.file} does not match its manifest; nothing was written`);
      }
    }
  }
  if (sha256(readFileSync(D6B_ORACLE)) !== D6B_ORACLE_SHA256) {
    throw new Error("the existing D6-B oracle does not match its accepted hash; nothing was written");
  }
  const oracle = JSON.parse(readFileSync(D6B_ORACLE, "utf8")) as { readonly fixturesManifest: { readonly sha256: string } };
  if (oracle.fixturesManifest.sha256 !== snapshot["controls/fixtures/manifest.json"]) {
    throw new Error("the D6-A manifest does not match the hash recorded in the D6-B oracle; nothing was written");
  }
  return snapshot;
}

function sameSnapshot(a: Record<string, string>, b: Record<string, string>): boolean {
  const keys = Object.keys(a).sort();
  const otherKeys = Object.keys(b).sort();
  return keys.length === otherKeys.length && keys.every((k, i) => k === otherKeys[i] && a[k] === b[k]);
}

// ---------------------------------------------------------------------------
// Invented data.

/** Invented blob content: a fixed pattern of a seed, the length and a version. */
function inventedBody(seed: number, size: number, version: number): Uint8Array {
  const body = new Uint8Array(size);
  for (let j = 0; j < size; j += 1) body[j] = (seed * 131 + j * 17 + version * 29 + 7) & 0xff;
  return body;
}

/** Invented ASCII text of exactly `length` bytes. */
function inventedLabel(seed: number, length: number): string {
  const letters = "abcdefghijklmnopqrstuvwxyz";
  let out = "";
  for (let j = 0; j < length; j += 1) out += letters[(seed * 7 + j * 3) % 26];
  return out;
}

/** Deterministic pseudo-random numbers (mulberry32), for a fixed shuffled insert order. */
function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(items: readonly T[], seed: number): T[] {
  const out = [...items];
  const next = prng(seed);
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(next() * (i + 1));
    const a = out[i];
    const b = out[j];
    if (a === undefined || b === undefined) throw new Error("shuffle index");
    out[i] = b;
    out[j] = a;
  }
  return out;
}

function compareBigint(a: bigint, b: bigint): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

// ---------------------------------------------------------------------------
// Generator facts: record size and Revision 6 section 1.8 expectations for a
// row of (id INTEGER PRIMARY KEY, label TEXT, body BLOB). Not SQLite answers.

function varintLength(value: number): number {
  let length = 1;
  let v = value;
  while (v >= 128 && length < 9) {
    v = Math.floor(v / 128);
    length += 1;
  }
  return length;
}

/** Record header size: header-size varint, serial types 0 (id alias), 2t+13 (text), 2b+12 (blob). */
function recordHeaderSize(labelBytes: number, bodyBytes: number): number {
  const serialTypes = 1 + varintLength(2 * labelBytes + 13) + varintLength(2 * bodyBytes + 12);
  return serialTypes + varintLength(serialTypes + 1);
}

function recordPayloadSize(labelBytes: number, bodyBytes: number): number {
  return recordHeaderSize(labelBytes, bodyBytes) + labelBytes + bodyBytes;
}

/** The body length giving a record payload size of exactly `target` bytes. */
function bodyForPayload(target: number, labelBytes: number): number {
  for (let body = Math.max(0, target - labelBytes - 12); body <= target - labelBytes; body += 1) {
    if (recordPayloadSize(labelBytes, body) === target) return body;
  }
  throw new Error(`no body length gives payload ${String(target)} with a ${String(labelBytes)}-byte label`);
}

function rev6Expectation(labelBytes: number, bodyBytes: number, usable: number): Json {
  const p = recordPayloadSize(labelBytes, bodyBytes);
  const x = usable - 35;
  const m = Math.floor(((usable - 12) * 32) / 255) - 23;
  let local = p;
  if (p > x) {
    const k = m + ((p - m) % (usable - 4));
    local = k <= x ? k : m;
  }
  const overflowPages = Math.ceil((p - local) / (usable - 4));
  const blobOffset = recordHeaderSize(labelBytes, bodyBytes) + labelBytes;
  const location =
    blobOffset + bodyBytes <= local ? "entirely local" : blobOffset >= local ? "entirely in overflow" : "crosses the local/overflow boundary";
  return { usableSize: usable, x, m, payloadSize: p, local, overflowPages, blobOffset, blobLength: bodyBytes, location };
}

// ---------------------------------------------------------------------------
// SQLite connections.

const openDatabases: DatabaseSync[] = [];

function closeAll(): void {
  while (openDatabases.length > 0) {
    const db = openDatabases.pop();
    try {
      db?.close();
    } catch {
      // Already closed.
    }
  }
}

interface Open {
  readonly db: DatabaseSync;
  readonly dbPath: string;
}

function openDatabase(name: string, pageSize: number, journalMode: JournalMode): Open {
  const dbPath = insideControls(join(WORK_DIR, `${name}.db`));
  if (existsSync(dbPath)) throw new Error(`work file already exists: ${dbPath}`);
  const db = new DatabaseSync(dbPath);
  openDatabases.push(db);
  db.exec("PRAGMA temp_store = MEMORY");
  db.exec(`PRAGMA page_size = ${String(pageSize)}`);
  db.exec("PRAGMA auto_vacuum = NONE");
  const mode = one(db, `PRAGMA journal_mode = ${journalMode === "wal" ? "WAL" : "DELETE"}`)["journal_mode"];
  if (mode !== journalMode) throw new Error(`${name}: journal_mode returned ${String(mode)}, expected ${journalMode}`);
  if (journalMode === "wal") {
    db.exec("PRAGMA wal_autocheckpoint = 0");
    if (num(one(db, "PRAGMA wal_autocheckpoint")["wal_autocheckpoint"], "wal_autocheckpoint") !== 0) {
      throw new Error(`${name}: wal_autocheckpoint is not 0`);
    }
  }
  return { db, dbPath };
}

function transaction(db: DatabaseSync, work: () => void): void {
  db.exec("BEGIN");
  work();
  db.exec("COMMIT");
}

function createControlRows(db: DatabaseSync): void {
  db.exec("CREATE TABLE control_rows (id INTEGER PRIMARY KEY, label TEXT NOT NULL, body BLOB NOT NULL)");
}

function insertRow(db: DatabaseSync, id: bigint, label: string, body: Uint8Array): void {
  db.prepare("INSERT INTO control_rows (id, label, body) VALUES (?, ?, ?)").run(id, label, body);
}

interface Captured {
  readonly main: Uint8Array;
  readonly wal: Uint8Array | null;
}

/** Reads the main file and (if present) the WAL while the connection is open. */
function capture(dbPath: string, journalMode: JournalMode): Captured {
  if (existsSync(`${dbPath}-journal`)) throw new Error(`a rollback journal exists at capture: ${dbPath}-journal`);
  const main = plainCopy(readFileSync(insideControls(dbPath)));
  const walPath = insideControls(`${dbPath}-wal`);
  const wal = existsSync(walPath) ? plainCopy(readFileSync(walPath)) : null;
  if (main.length < 100) throw new Error(`main file is ${String(main.length)} bytes at capture`);
  if (journalMode === "delete" && wal !== null) throw new Error("a WAL exists in rollback-journal mode");
  if (journalMode === "wal" && (wal === null || wal.length <= 32)) throw new Error("the WAL is missing or has no frames at capture");
  return { main, wal };
}

// ---------------------------------------------------------------------------
// SQLite evidence and conditions.

class Conditions {
  readonly list: Condition[] = [];
  check(id: string, description: string, passed: boolean, evidence: Json): void {
    this.list.push({ id, description, passed, evidence });
  }
}

interface DbstatRow {
  readonly name: string;
  readonly path: string;
  readonly pageno: number;
  readonly pagetype: string;
}

function dbstat(db: DatabaseSync): DbstatRow[] {
  return all(db, "SELECT name, path, pageno, pagetype FROM dbstat").map((r) => ({
    name: text(r["name"], "dbstat name"),
    path: text(r["path"], "dbstat path"),
    pageno: num(r["pageno"], "dbstat pageno"),
    pagetype: text(r["pagetype"], "dbstat pagetype"),
  }));
}

function segmentCount(path: string): number {
  return path.split("/").filter((s) => s.length > 0).length;
}

/** File-level answers, and the conditions every fixture must meet. */
function commonEvidence(db: DatabaseSync, c: Conditions, pageSize: number, journalMode: JournalMode): Record<string, Json> {
  const evidence = {
    pageSize: num(one(db, "PRAGMA page_size")["page_size"], "page_size"),
    pageCount: num(one(db, "PRAGMA page_count")["page_count"], "page_count"),
    freelistCount: num(one(db, "PRAGMA freelist_count")["freelist_count"], "freelist_count"),
    autoVacuum: num(one(db, "PRAGMA auto_vacuum")["auto_vacuum"], "auto_vacuum"),
    encoding: text(one(db, "PRAGMA encoding")["encoding"], "encoding"),
    journalMode: text(one(db, "PRAGMA journal_mode")["journal_mode"], "journal_mode"),
    integrityCheck: all(db, "PRAGMA integrity_check").map((r) => text(r["integrity_check"], "integrity_check")),
  };
  c.check("page-size", `PRAGMA page_size is ${String(pageSize)}`, evidence.pageSize === pageSize, evidence.pageSize);
  c.check("journal-mode", `PRAGMA journal_mode is ${journalMode}`, evidence.journalMode === journalMode, evidence.journalMode);
  c.check("integrity", "PRAGMA integrity_check is ok", evidence.integrityCheck.length === 1 && evidence.integrityCheck[0] === "ok", evidence.integrityCheck);
  c.check("auto-vacuum-none", "PRAGMA auto_vacuum is 0 (NONE)", evidence.autoVacuum === 0, evidence.autoVacuum);
  c.check("encoding-utf8", "PRAGMA encoding is UTF-8", evidence.encoding === "UTF-8", evidence.encoding);
  return evidence;
}

/** One table's answers: root from sqlite_schema, root type and depth from dbstat, counts. */
function tableEvidence(db: DatabaseSync, pages: readonly DbstatRow[], table: string, rowidTable: boolean): Record<string, Json> {
  const schemaRow = db.prepare("SELECT rootpage FROM sqlite_schema WHERE type = 'table' AND name = ?").get(table);
  if (schemaRow === undefined) throw new Error(`table ${table} is not in sqlite_schema`);
  const rootPage = num(schemaRow["rootpage"], "rootpage");
  const root = pages.find((p) => p.pageno === rootPage && p.path === "/");
  const treePages = pages.filter((p) => p.name === table && p.pagetype !== "overflow" && !p.path.includes("+"));
  const evidence: Record<string, Json> = {
    rootPage,
    rootPageType: root === undefined ? null : root.pagetype,
    depth: treePages.length === 0 ? 0 : Math.max(...treePages.map((p) => segmentCount(p.path) + 1)),
    btreePages: treePages.length,
    interiorPages: treePages.filter((p) => p.pagetype === "internal").length,
    overflowPages: pages.filter((p) => p.name === table && p.pagetype === "overflow").length,
    rowCount: num(one(db, `SELECT count(*) AS n FROM "${table}"`)["n"], "count"),
  };
  if (rowidTable) {
    const range = one(db, `SELECT CAST(min(rowid) AS TEXT) AS lo, CAST(max(rowid) AS TEXT) AS hi FROM "${table}"`);
    evidence["minRowid"] = range["lo"] === null ? null : text(range["lo"], "min rowid");
    evidence["maxRowid"] = range["hi"] === null ? null : text(range["hi"], "max rowid");
  }
  return evidence;
}

function schemaEvidence(db: DatabaseSync, pages: readonly DbstatRow[]): Record<string, Json> {
  const root = pages.find((p) => p.pageno === 1 && p.path === "/");
  return {
    rootPageType: root === undefined ? null : root.pagetype,
    rootName: root === undefined ? null : root.name,
    overflowPages: pages.filter((p) => p.name === "sqlite_schema" && p.pagetype === "overflow").length,
    rowCount: num(one(db, "SELECT count(*) AS n FROM sqlite_schema")["n"], "schema count"),
  };
}

function rowidTexts(db: DatabaseSync, table: string): string[] {
  return all(db, `SELECT CAST(rowid AS TEXT) AS id FROM "${table}" ORDER BY rowid`).map((r) => text(r["id"], "rowid"));
}

function walLength(dbPath: string): number {
  return statSync(insideControls(`${dbPath}-wal`)).size;
}

const GENERATOR_FACTS_NOTE =
  "Generator facts: inputs chosen and values computed by controls/generate-d6c.ts (including Revision 6 section 1.8 expectations). They are NOT SQLite answers; D6-C2 is to check them against SQLite's answers.";

// ---------------------------------------------------------------------------
// Overflow fixtures F1-F4.

interface OverflowRowSpec {
  readonly labelBytes: number;
  /** Either an exact record payload size or an explicit body length. */
  readonly payloadSize?: number;
  readonly bodyBytes?: number;
  readonly purpose: string;
}

function overflowFixture(
  name: string,
  pageSize: number,
  journalMode: JournalMode,
  specs: readonly OverflowRowSpec[],
  transactions: readonly (readonly number[])[],
  deleteIds: readonly number[],
  description: string,
  scenarios: readonly string[],
): Built {
  const { db, dbPath } = openDatabase(name, pageSize, journalMode);
  createControlRows(db);
  const facts: Json[] = [];
  const rows = specs.map((spec, index) => {
    const id = index + 1;
    const bodyBytes = spec.bodyBytes ?? bodyForPayload(spec.payloadSize ?? 0, spec.labelBytes);
    const body = inventedBody(id, bodyBytes, 0);
    const label = inventedLabel(id, spec.labelBytes);
    facts.push({
      id: String(id),
      purpose: spec.purpose,
      labelBytes: spec.labelBytes,
      bodyBytes,
      insertedBodySha256: sha256(body),
      deleted: deleteIds.includes(id),
      revision6Expectation: rev6Expectation(spec.labelBytes, bodyBytes, pageSize),
    });
    return { id, label, body };
  });
  for (const ids of transactions) {
    transaction(db, () => {
      for (const id of ids) {
        const row = rows[id - 1];
        if (row === undefined) throw new Error(`${name}: no row ${String(id)}`);
        insertRow(db, BigInt(row.id), row.label, row.body);
      }
    });
  }
  if (deleteIds.length > 0) {
    transaction(db, () => {
      for (const id of deleteIds) db.prepare("DELETE FROM control_rows WHERE id = ?").run(id);
    });
  }
  const files = capture(dbPath, journalMode);
  const c = new Conditions();
  const common = commonEvidence(db, c, pageSize, journalMode);
  const pages = dbstat(db);
  const table = tableEvidence(db, pages, "control_rows", true);
  const overflowPages = num(table["overflowPages"], "overflowPages");
  c.check("overflow-present", "dbstat lists overflow pages for control_rows", overflowPages > 0, overflowPages);
  c.check(
    "row-count",
    "SQLite's row count equals the rows inserted and not deleted",
    table["rowCount"] === specs.length - deleteIds.length,
    table["rowCount"] ?? null,
  );
  const expectedOverflowTotal = facts.reduce<number>((sum, f) => {
    const record = f as { readonly deleted: boolean; readonly revision6Expectation: { readonly overflowPages: number } };
    return record.deleted ? sum : sum + record.revision6Expectation.overflowPages;
  }, 0);
  if (deleteIds.length > 0) {
    const freelist = num(common["freelistCount"], "freelistCount");
    c.check("freelist-present", "PRAGMA freelist_count is above 0 after the deletes", freelist > 0, freelist);
  }
  return {
    name,
    description,
    scenarios,
    pageSize,
    journalMode,
    main: files.main,
    wal: files.wal,
    sqliteEvidence: { ...common, tables: { control_rows: table }, schema: schemaEvidence(db, pages), walBytesAtCapture: files.wal === null ? null : files.wal.length },
    conditions: c.list,
    generatorFacts: {
      note: GENERATOR_FACTS_NOTE,
      table: "control_rows (id INTEGER PRIMARY KEY, label TEXT NOT NULL, body BLOB NOT NULL); labels are ASCII, so text bytes = characters",
      transactions: transactions.map((ids) => ids.map((id) => String(id))),
      deletedIds: deleteIds.map((id) => String(id)),
      revision6ExpectedOverflowPagesForRemainingRows: expectedOverflowTotal,
      rows: facts,
    },
  };
}

function f1(): Built {
  return overflowFixture(
    "d6c-overflow-1024-wal",
    1024,
    "wal",
    [
      { labelBytes: 20, payloadSize: 989, purpose: "P = X: entirely local" },
      { labelBytes: 20, payloadSize: 990, purpose: "P = X + 1: first overflow" },
      { labelBytes: 20, payloadSize: 1123, purpose: "K = M: one full overflow page" },
      { labelBytes: 20, payloadSize: 1124, purpose: "K = M + 1 <= X" },
      { labelBytes: 20, payloadSize: 2009, purpose: "K = X" },
      { labelBytes: 20, payloadSize: 2010, purpose: "K = X + 1: local falls back to M" },
      { labelBytes: 20, payloadSize: 50000, purpose: "long chain" },
      { labelBytes: 2500, bodyBytes: 64, purpose: "blob entirely in overflow" },
      { labelBytes: 50, bodyBytes: 3000, purpose: "blob crosses the local/overflow boundary" },
      { labelBytes: 20, bodyBytes: 100, purpose: "small local row" },
    ],
    [
      [1, 2, 3, 4, 5],
      [6, 7, 8, 9, 10],
    ],
    [],
    "WAL mode, 1024-byte pages: rows at the section 1.8 local-size boundaries, a long chain, a blob entirely in overflow and a crossing blob; two committed transactions; captured with no checkpoint",
    ["overflow", "local-size boundaries", "overflow in WAL frames", "blob location classes"],
  );
}

function f2(): Built {
  return overflowFixture(
    "d6c-overflow-4096-nowal",
    4096,
    "delete",
    [
      { labelBytes: 20, payloadSize: 4061, purpose: "P = X: entirely local" },
      { labelBytes: 20, payloadSize: 4062, purpose: "P = X + 1: first overflow" },
      { labelBytes: 20, payloadSize: 4581, purpose: "K = M: one full overflow page" },
      { labelBytes: 20, payloadSize: 8153, purpose: "K = X" },
      { labelBytes: 20, payloadSize: 8154, purpose: "K = X + 1: local falls back to M" },
      { labelBytes: 20, payloadSize: 100000, purpose: "long chain" },
      { labelBytes: 6000, bodyBytes: 64, purpose: "blob entirely in overflow" },
      { labelBytes: 50, bodyBytes: 9000, purpose: "blob crosses the local/overflow boundary" },
      { labelBytes: 20, bodyBytes: 100, purpose: "small local row" },
    ],
    [
      [1, 2, 3, 4, 5],
      [6, 7, 8, 9],
    ],
    [],
    "Rollback-journal (DELETE) mode, 4096-byte pages: rows at the section 1.8 local-size boundaries, a long chain, a blob entirely in overflow and a crossing blob; no WAL",
    ["overflow", "local-size boundaries", "overflow in the main file", "blob location classes"],
  );
}

function f3(): Built {
  return overflowFixture(
    "d6c-overflow-512-freelist-nowal",
    512,
    "delete",
    [
      { labelBytes: 20, bodyBytes: 20000, purpose: "long chain" },
      { labelBytes: 20, bodyBytes: 20000, purpose: "long chain, deleted" },
      { labelBytes: 20, bodyBytes: 20000, purpose: "long chain" },
      { labelBytes: 20, bodyBytes: 20000, purpose: "long chain" },
      { labelBytes: 20, bodyBytes: 20000, purpose: "long chain, deleted" },
      { labelBytes: 20, bodyBytes: 20000, purpose: "long chain" },
      { labelBytes: 20, bodyBytes: 40, purpose: "small local row" },
      { labelBytes: 20, bodyBytes: 40, purpose: "small local row" },
    ],
    [[1, 2, 3, 4, 5, 6, 7, 8]],
    [2, 5],
    "Rollback-journal (DELETE) mode, 512-byte pages: six 20,000-byte blobs (long chains), then rows 2 and 5 deleted so that free pages remain (auto_vacuum NONE); no WAL",
    ["overflow", "long chains", "freelist pages"],
  );
}

function f4(): Built {
  return overflowFixture(
    "d6c-overflow-65536-nowal",
    65536,
    "delete",
    [
      { labelBytes: 20, payloadSize: 65501, purpose: "P = X: entirely local" },
      { labelBytes: 20, payloadSize: 65502, purpose: "P = X + 1: first overflow" },
      { labelBytes: 20, payloadSize: 200000, purpose: "chain at 65,536-byte pages" },
      { labelBytes: 20, bodyBytes: 100, purpose: "small local row" },
    ],
    [[1, 2, 3, 4]],
    [],
    "Rollback-journal (DELETE) mode, 65,536-byte pages (no WAL, allowed by D1): rows at the local-size boundary and a multi-page chain",
    ["overflow", "65,536-byte pages", "local-size boundaries"],
  );
}

// ---------------------------------------------------------------------------
// F5: uncommitted overflow frames.

function f5(): Built {
  const name = "d6c-overflow-wal-uncommitted";
  const pageSize = 1024;
  const { db, dbPath } = openDatabase(name, pageSize, "wal");
  createControlRows(db);
  const committedFacts: Json[] = [];
  transaction(db, () => {
    for (let id = 1; id <= 5; id += 1) {
      const body = inventedBody(id, 3000, 0);
      insertRow(db, BigInt(id), inventedLabel(id, 20), body);
      committedFacts.push({ id: String(id), labelBytes: 20, bodyBytes: 3000, insertedBodySha256: sha256(body), revision6Expectation: rev6Expectation(20, 3000, pageSize) });
    }
  });
  const committedWalBytes = walLength(dbPath);
  db.exec("PRAGMA cache_size = 16");
  db.exec("BEGIN");
  for (let id = 1001; id <= 1060; id += 1) insertRow(db, BigInt(id), inventedLabel(id, 20), inventedBody(id, 5000, 0));
  const files = capture(dbPath, "wal");
  db.exec("ROLLBACK");
  const c = new Conditions();
  const common = commonEvidence(db, c, pageSize, "wal");
  const pages = dbstat(db);
  const table = tableEvidence(db, pages, "control_rows", true);
  const capturedWalBytes = files.wal === null ? 0 : files.wal.length;
  c.check("spill", "the captured WAL is longer than the WAL after the last commit (uncommitted frames spilled)", capturedWalBytes > committedWalBytes, { committedWalBytes, capturedWalBytes });
  c.check("overflow-present", "dbstat lists overflow pages for control_rows (committed state)", num(table["overflowPages"], "overflowPages") > 0, table["overflowPages"] ?? null);
  c.check("committed-rows-only", "after ROLLBACK, SQLite holds only the 5 committed rows (ids 1 to 5)", table["rowCount"] === 5 && table["minRowid"] === "1" && table["maxRowid"] === "5", { rowCount: table["rowCount"] ?? null, minRowid: table["minRowid"] ?? null, maxRowid: table["maxRowid"] ?? null });
  return {
    name,
    description: "WAL mode, 1024-byte pages: 5 committed rows with 3,000-byte blobs (overflow), then an open transaction inserting 60 rows with 5,000-byte blobs under cache_size = 16 (spill); captured before ROLLBACK",
    scenarios: ["overflow", "uncommitted overflow frames", "overflow in WAL frames"],
    pageSize,
    journalMode: "wal",
    main: files.main,
    wal: files.wal,
    sqliteEvidence: { ...common, tables: { control_rows: table }, schema: schemaEvidence(db, pages), walBytesAtCapture: capturedWalBytes, walBytesAfterLastCommit: committedWalBytes },
    conditions: c.list,
    generatorFacts: {
      note: GENERATOR_FACTS_NOTE,
      committedRows: committedFacts,
      uncommittedRows: { ids: "1001 to 1060", labelBytes: 20, bodyBytes: 5000, state: "inserted in the open transaction, captured before ROLLBACK, then rolled back" },
    },
  };
}

// ---------------------------------------------------------------------------
// F6: rowid extremes.

const EXTREME_ROWIDS: readonly bigint[] = [
  INT64_MIN, INT64_MIN + 1n, -(1n << 56n), -(1n << 31n), -129n, -128n, -2n, -1n, 0n, 1n, 127n, 128n, 16383n, 16384n,
  (1n << 21n) - 1n, 1n << 21n, (1n << 28n) - 1n, 1n << 28n, (1n << 35n) - 1n, 1n << 35n, (1n << 42n) - 1n, 1n << 42n,
  (1n << 49n) - 1n, 1n << 49n, (1n << 53n) + 1n, (1n << 56n) - 1n, 1n << 56n, INT64_MAX,
];

function f6(): Built {
  const name = "d6c-rowid-extremes-wal";
  const pageSize = 4096;
  const { db, dbPath } = openDatabase(name, pageSize, "wal");
  createControlRows(db);
  const order = shuffled(EXTREME_ROWIDS, 6);
  transaction(db, () => {
    order.forEach((id, index) => insertRow(db, id, inventedLabel(index, 10), inventedBody(index, 16, 0)));
  });
  const files = capture(dbPath, "wal");
  const c = new Conditions();
  const common = commonEvidence(db, c, pageSize, "wal");
  const pages = dbstat(db);
  const table = tableEvidence(db, pages, "control_rows", true);
  const sqliteRowids = rowidTexts(db, "control_rows");
  const expected = [...EXTREME_ROWIDS].sort(compareBigint).map((r) => r.toString());
  c.check("rowids", "SQLite's rowids (CAST AS TEXT, in rowid order) are exactly the 28 extreme values", JSON.stringify(sqliteRowids) === JSON.stringify(expected), sqliteRowids);
  return {
    name,
    description: "WAL mode, 4096-byte pages: 28 rows whose rowids cover every varint length (1 to 9 bytes) and both signs, including -2^63, -2, -1 and 2^63-1; inserted in a fixed shuffled order",
    scenarios: ["negative rowids", "9-byte rowids", "every varint length"],
    pageSize,
    journalMode: "wal",
    main: files.main,
    wal: files.wal,
    sqliteEvidence: { ...common, tables: { control_rows: table }, schema: schemaEvidence(db, pages), rowids: sqliteRowids, walBytesAtCapture: files.wal === null ? null : files.wal.length },
    conditions: c.list,
    generatorFacts: { note: GENERATOR_FACTS_NOTE, insertOrder: order.map((r) => r.toString()), labelBytes: 10, bodyBytes: 16 },
  };
}

// ---------------------------------------------------------------------------
// F7, F8: deep table B-trees.

function bandRowids(perBand: number): bigint[] {
  const out: bigint[] = [];
  for (let k = 0n; k < BigInt(perBand); k += 1n) {
    out.push(INT64_MIN + k * 1_000_003n);
    out.push(3n * k + 1n);
    out.push(INT64_MAX - 7n * k);
  }
  return out;
}

function deepTree(name: string, pageSize: number, journalMode: JournalMode, perBand: number, transactions: number): Built {
  const { db, dbPath } = openDatabase(name, pageSize, journalMode);
  createControlRows(db);
  const order = shuffled(bandRowids(perBand), pageSize + perBand);
  const chunk = Math.ceil(order.length / transactions);
  for (let t = 0; t < transactions; t += 1) {
    transaction(db, () => {
      order.slice(t * chunk, (t + 1) * chunk).forEach((id, i) => insertRow(db, id, "r", inventedBody(t * chunk + i, 4, 0)));
    });
  }
  const files = capture(dbPath, journalMode);
  const c = new Conditions();
  const common = commonEvidence(db, c, pageSize, journalMode);
  const pages = dbstat(db);
  const table = tableEvidence(db, pages, "control_rows", true);
  const depth = num(table["depth"], "depth");
  c.check("depth", "the control_rows B-tree has depth 3 or more (dbstat paths)", depth >= 3, depth);
  c.check("row-count", `SQLite holds ${String(order.length)} rows`, table["rowCount"] === order.length, table["rowCount"] ?? null);
  c.check(
    "rowid-range",
    "SQLite's smallest and largest rowids are -2^63 and 2^63-1",
    table["minRowid"] === INT64_MIN.toString() && table["maxRowid"] === INT64_MAX.toString(),
    { minRowid: table["minRowid"] ?? null, maxRowid: table["maxRowid"] ?? null },
  );
  return {
    name,
    description: `${journalMode === "wal" ? "WAL" : "Rollback-journal (DELETE)"} mode, ${String(pageSize)}-byte pages: ${String(order.length)} small rows in three rowid bands (from -2^63 upwards in steps of 1,000,003; 3k+1 with gaps; from 2^63-1 downwards in steps of 7), inserted in a fixed shuffled order in ${String(transactions)} transaction(s)`,
    scenarios: ["deep table B-tree", "negative and 9-byte interior keys", "rowid gaps"],
    pageSize,
    journalMode,
    main: files.main,
    wal: files.wal,
    sqliteEvidence: { ...common, tables: { control_rows: table }, schema: schemaEvidence(db, pages), walBytesAtCapture: files.wal === null ? null : files.wal.length },
    conditions: c.list,
    generatorFacts: {
      note: GENERATOR_FACTS_NOTE,
      rowidBands: [
        `-2^63 + 1,000,003k for k = 0 to ${String(perBand - 1)}`,
        `3k + 1 for k = 0 to ${String(perBand - 1)}`,
        `2^63 - 1 - 7k for k = 0 to ${String(perBand - 1)}`,
      ],
      rowCount: order.length,
      shuffleSeed: pageSize + perBand,
      transactions,
      labelBytes: 1,
      bodyBytes: 4,
    },
  };
}

// ---------------------------------------------------------------------------
// F9: WITHOUT ROWID tables and an index.

function f9(): Built {
  const name = "d6c-without-rowid-nowal";
  const pageSize = 4096;
  const { db, dbPath } = openDatabase(name, pageSize, "delete");
  createControlRows(db);
  db.exec("CREATE INDEX control_rows_label ON control_rows(label)");
  db.exec("CREATE TABLE wr_small (k TEXT PRIMARY KEY, v BLOB NOT NULL) WITHOUT ROWID");
  db.exec("CREATE TABLE wr_large (k TEXT PRIMARY KEY, v BLOB NOT NULL) WITHOUT ROWID");
  transaction(db, () => {
    for (let id = 1; id <= 20; id += 1) insertRow(db, BigInt(id), inventedLabel(id, 20), inventedBody(id, 100, 0));
    for (let i = 1; i <= 5; i += 1) db.prepare("INSERT INTO wr_small (k, v) VALUES (?, ?)").run(`small-${String(i).padStart(4, "0")}`, inventedBody(i, 40, 1));
    for (let i = 1; i <= 2000; i += 1) db.prepare("INSERT INTO wr_large (k, v) VALUES (?, ?)").run(`key-${String(i).padStart(6, "0")}`, inventedBody(i, 40, 2));
  });
  const files = capture(dbPath, "delete");
  const c = new Conditions();
  const common = commonEvidence(db, c, pageSize, "delete");
  const pages = dbstat(db);
  const tableList = all(db, "SELECT name, type, ncol, wr FROM pragma_table_list WHERE schema = 'main' ORDER BY name").map((r) => ({
    name: text(r["name"], "table_list name"),
    type: text(r["type"], "table_list type"),
    ncol: num(r["ncol"], "ncol"),
    wr: num(r["wr"], "wr"),
  }));
  const wr = (table: string): number | null => tableList.find((t) => t.name === table)?.wr ?? null;
  const control = tableEvidence(db, pages, "control_rows", true);
  const small = tableEvidence(db, pages, "wr_small", false);
  const large = tableEvidence(db, pages, "wr_large", false);
  const indexRow = db.prepare("SELECT rootpage FROM sqlite_schema WHERE type = 'index' AND name = 'control_rows_label'").get();
  const indexRoot = indexRow === undefined ? null : num(indexRow["rootpage"], "index rootpage");
  c.check("wr-flags", "pragma_table_list: wr = 1 for wr_small and wr_large, wr = 0 for control_rows", wr("wr_small") === 1 && wr("wr_large") === 1 && wr("control_rows") === 0, { wr_small: wr("wr_small"), wr_large: wr("wr_large"), control_rows: wr("control_rows") });
  c.check("wr-small-root-leaf", "dbstat: wr_small's root page (sqlite_schema.rootpage) is a leaf", small["rootPageType"] === "leaf", small["rootPageType"] ?? null);
  c.check("wr-large-root-internal", "dbstat: wr_large's root page (sqlite_schema.rootpage) is an interior page", large["rootPageType"] === "internal", large["rootPageType"] ?? null);
  c.check("index-present", "sqlite_schema has the index control_rows_label with a root page", indexRoot !== null && indexRoot >= 2, indexRoot);
  c.check("row-counts", "SQLite holds 20, 5 and 2,000 rows", control["rowCount"] === 20 && small["rowCount"] === 5 && large["rowCount"] === 2000, { control_rows: control["rowCount"] ?? null, wr_small: small["rowCount"] ?? null, wr_large: large["rowCount"] ?? null });
  return {
    name,
    description: "Rollback-journal (DELETE) mode, 4096-byte pages: control_rows (20 rows) with an index on label; WITHOUT ROWID tables wr_small (5 rows) and wr_large (2,000 rows); no WAL",
    scenarios: ["WITHOUT ROWID tables", "index B-tree", "schema with several roots"],
    pageSize,
    journalMode: "delete",
    main: files.main,
    wal: files.wal,
    sqliteEvidence: {
      ...common,
      tableList,
      tables: { control_rows: control, wr_small: small, wr_large: large },
      indexRootPage: indexRoot,
      indexRootPageType: pages.find((p) => p.pageno === indexRoot && p.path === "/")?.pagetype ?? null,
      schema: schemaEvidence(db, pages),
    },
    conditions: c.list,
    generatorFacts: {
      note: GENERATOR_FACTS_NOTE,
      statements: [
        "CREATE TABLE control_rows (id INTEGER PRIMARY KEY, label TEXT NOT NULL, body BLOB NOT NULL)",
        "CREATE INDEX control_rows_label ON control_rows(label)",
        "CREATE TABLE wr_small (k TEXT PRIMARY KEY, v BLOB NOT NULL) WITHOUT ROWID",
        "CREATE TABLE wr_large (k TEXT PRIMARY KEY, v BLOB NOT NULL) WITHOUT ROWID",
      ],
      rows: { control_rows: "ids 1 to 20, 20-byte labels, 100-byte bodies", wr_small: "keys small-0001 to small-0005, 40-byte values", wr_large: "keys key-000001 to key-002000, 40-byte values" },
    },
  };
}

// ---------------------------------------------------------------------------
// F10, F11: multi-page schema.

function longSqlColumns(): string {
  const columns: string[] = [];
  for (let i = 0; i < 300; i += 1) columns.push(`invented_column_${String(i).padStart(3, "0")} INTEGER`);
  return columns.join(", ");
}

function schemaInterior(name: string, journalMode: JournalMode): Built {
  const pageSize = 1024;
  const { db, dbPath } = openDatabase(name, pageSize, journalMode);
  transaction(db, () => {
    for (let i = 0; i < 80; i += 1) {
      db.exec(`CREATE TABLE t${String(i).padStart(3, "0")} (id INTEGER PRIMARY KEY, a TEXT, b BLOB, c INTEGER)`);
    }
    for (let i = 0; i < 20; i += 1) {
      db.exec(`CREATE INDEX i${String(i).padStart(3, "0")} ON t${String(i).padStart(3, "0")}(a)`);
    }
    db.exec("CREATE VIEW v_all AS SELECT id FROM t000");
    db.exec("CREATE TRIGGER trg_t001 AFTER INSERT ON t001 BEGIN SELECT 1; END");
    db.exec(`CREATE TABLE t_long_sql (${longSqlColumns()})`);
  });
  transaction(db, () => createControlRows(db));
  transaction(db, () => {
    for (let id = 1; id <= 10; id += 1) insertRow(db, BigInt(id), inventedLabel(id, 20), inventedBody(id, 100, 0));
  });
  transaction(db, () => db.exec("ALTER TABLE control_rows ADD COLUMN extra TEXT"));
  transaction(db, () => {
    for (let id = 11; id <= 20; id += 1) {
      db.prepare("INSERT INTO control_rows (id, label, body, extra) VALUES (?, ?, ?, ?)").run(BigInt(id), inventedLabel(id, 20), inventedBody(id, 100, 0), inventedLabel(id + 500, 12));
    }
  });
  const files = capture(dbPath, journalMode);
  const c = new Conditions();
  const common = commonEvidence(db, c, pageSize, journalMode);
  const pages = dbstat(db);
  const schema = schemaEvidence(db, pages);
  const table = tableEvidence(db, pages, "control_rows", true);
  const longSqlBytes = num(one(db, "SELECT length(CAST(sql AS BLOB)) AS n FROM sqlite_schema WHERE name = 't_long_sql'")["n"], "sql length");
  const columns = num(one(db, "SELECT count(*) AS n FROM pragma_table_info('control_rows')")["n"], "columns");
  c.check("schema-root-internal", "dbstat: page 1 (sqlite_schema root) is an interior page", schema["rootPageType"] === "internal" && schema["rootName"] === "sqlite_schema", { rootPageType: schema["rootPageType"] ?? null, rootName: schema["rootName"] ?? null });
  c.check("schema-overflow", "dbstat lists overflow pages for sqlite_schema", num(schema["overflowPages"], "schema overflow") > 0, schema["overflowPages"] ?? null);
  c.check("long-sql", "t_long_sql's sql is longer than X = 989 bytes (length of the UTF-8 text)", longSqlBytes > 989, longSqlBytes);
  c.check("schema-rows", "sqlite_schema holds 104 rows (82 tables: t000-t079, t_long_sql and control_rows; 20 indexes; 1 view; 1 trigger)", num(schema["rowCount"], "schema rows") === 104, schema["rowCount"] ?? null);
  c.check("added-column", "pragma_table_info: control_rows has 4 columns after ADD COLUMN", columns === 4, columns);
  c.check("row-count", "SQLite holds 20 control_rows rows (ids 1 to 20)", table["rowCount"] === 20 && table["minRowid"] === "1" && table["maxRowid"] === "20", { rowCount: table["rowCount"] ?? null, minRowid: table["minRowid"] ?? null, maxRowid: table["maxRowid"] ?? null });
  return {
    name,
    description: `${journalMode === "wal" ? "WAL" : "Rollback-journal (DELETE)"} mode, 1024-byte pages: 80 tables, 20 indexes, a view, a trigger and t_long_sql (300 columns, so its schema row overflows), then control_rows with 10 rows, ALTER TABLE ADD COLUMN extra, and 10 more rows`,
    scenarios: ["multi-page schema (page 1 interior)", "schema row overflow", "records with fewer columns after ADD COLUMN"],
    pageSize,
    journalMode,
    main: files.main,
    wal: files.wal,
    sqliteEvidence: { ...common, schema, tables: { control_rows: table }, longSqlBytes, controlRowsColumns: columns, walBytesAtCapture: files.wal === null ? null : files.wal.length },
    conditions: c.list,
    generatorFacts: {
      note: GENERATOR_FACTS_NOTE,
      idsInsertedBeforeAddColumn: "1 to 10 (records written with 3 columns)",
      idsInsertedAfterAddColumn: "11 to 20 (records written with 4 columns, extra = a 12-byte invented label)",
      objects: "t000-t079 (id INTEGER PRIMARY KEY, a TEXT, b BLOB, c INTEGER); i000-i019 on t000-t019(a); view v_all; trigger trg_t001; t_long_sql (300 INTEGER columns); control_rows",
    },
  };
}

// ---------------------------------------------------------------------------

const FIXTURES: readonly (() => Built)[] = [
  f1,
  f2,
  f3,
  f4,
  f5,
  f6,
  () => deepTree("d6c-deep-tree-512-nowal", 512, "delete", 2000, 1),
  () => deepTree("d6c-deep-tree-1024-wal", 1024, "wal", 3000, 2),
  f9,
  () => schemaInterior("d6c-schema-interior-wal", "wal"),
  () => schemaInterior("d6c-schema-interior-nowal", "delete"),
];

function writeOutput(file: string, data: Uint8Array): FileRecord {
  const path = insideControls(join(OUTPUT_DIR, file));
  writeFileSync(path, data, { flag: "wx" });
  chmodSync(path, 0o444);
  return { file, bytes: data.length, sha256: sha256(data) };
}

function main(): void {
  if (existsSync(OUTPUT_DIR)) {
    throw new Error("controls/fixtures-d6c/ already exists: fixtures are immutable evidence; refusing to overwrite");
  }
  if (existsSync(WORK_DIR)) {
    throw new Error("controls/work/ already exists; refusing to run (it is not this run's to remove)");
  }
  if (process.version !== REQUIRED_NODE) throw new Error(`Node ${process.version} is not the authorised ${REQUIRED_NODE}`);
  const existingBefore = verifyExisting();

  mkdirSync(WORK_DIR);
  const built: Built[] = [];
  let sqliteVersion = "";
  try {
    const probe = new DatabaseSync(":memory:");
    openDatabases.push(probe);
    sqliteVersion = text(one(probe, "SELECT sqlite_version() AS v")["v"], "sqlite_version");
    if (sqliteVersion !== REQUIRED_SQLITE) throw new Error(`SQLite ${sqliteVersion} is not the authorised ${REQUIRED_SQLITE}`);
    one(probe, "SELECT count(*) AS n FROM dbstat");
    closeAll();
    for (const build of FIXTURES) {
      const fixture = build();
      closeAll();
      const failed = fixture.conditions.filter((cond) => !cond.passed);
      if (failed.length > 0) {
        throw new Error(
          `${fixture.name}: scenario condition(s) failed; nothing was written: ${failed.map((f) => `${f.id} (${JSON.stringify(f.evidence)})`).join("; ")}`,
        );
      }
      built.push(fixture);
      console.log(`D6-C1: ${fixture.name} built; ${String(fixture.conditions.length)} conditions passed`);
    }
  } finally {
    closeAll();
    rmSync(WORK_DIR, { recursive: true, force: true });
  }

  const existingMiddle = verifyExisting();
  if (!sameSnapshot(existingBefore, existingMiddle)) throw new Error("existing D6-A/D6-B files changed during the run; nothing was written");

  mkdirSync(OUTPUT_DIR);
  const fixtures = built.map((f) => ({
    name: f.name,
    provenance: "sqlite-generated",
    description: f.description,
    scenarios: f.scenarios,
    pageSize: f.pageSize,
    journalMode: f.journalMode,
    files: {
      main: writeOutput(`${f.name}.main.bin`, f.main),
      wal: f.wal === null ? null : writeOutput(`${f.name}.wal.bin`, f.wal),
    },
    sqliteEvidence: f.sqliteEvidence,
    conditions: f.conditions,
    generatorFacts: f.generatorFacts,
  }));
  const existingAfterFixtures = verifyExisting();
  const manifest = {
    manifestVersion: 1,
    task: "D6-C1 real-SQLite fixtures (invented data only)",
    generatedAt: new Date().toISOString(),
    generator: { file: "controls/generate-d6c.ts", sha256: sha256(readFileSync(GENERATOR_FILE)) },
    environment: {
      node: process.version,
      sqliteFromProcessVersions: process.versions["sqlite"] ?? null,
      sqliteFromSql: sqliteVersion,
      platform: process.platform,
      arch: process.arch,
      endianness: endianness(),
    },
    existingEvidence: {
      note: "SHA-256 of every file in controls/fixtures/ (D6-A) and controls/oracles/ (D6-B), read with fs only, before the run and after the fixtures were written",
      before: existingBefore,
      after: existingAfterFixtures,
      unchanged: sameSnapshot(existingBefore, existingAfterFixtures),
    },
    notes: [
      "Every .bin file is unchanged SQLite output captured by controls/generate-d6c.ts while the connection was open, before any checkpoint (provenance: sqlite-generated).",
      "sqliteEvidence and conditions are SQLite's answers on the same connection after capture (for d6c-overflow-wal-uncommitted, after ROLLBACK).",
      "generatorFacts are inputs and values computed by the generator, not SQLite answers.",
    ],
    fixtures,
  };
  if (!manifest.existingEvidence.unchanged) throw new Error("existing D6-A/D6-B files changed; the manifest was not written");
  writeOutput("manifest.json", new TextEncoder().encode(`${JSON.stringify(manifest, null, 2)}\n`));
  const existingFinal = verifyExisting();
  if (!sameSnapshot(existingBefore, existingFinal)) throw new Error("existing D6-A/D6-B files changed after writing the manifest");
  console.log(`D6-C1: wrote ${String(fixtures.length)} fixtures to controls/fixtures-d6c/; existing D6-A/D6-B files unchanged`);
}

main();
