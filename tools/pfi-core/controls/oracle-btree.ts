/**
 * D6-B: SQLite B-tree oracle on temporary copies of the accepted D6-A fixtures.
 *
 * Authorised by the founder on 2026-11-28 for this script and its one-time
 * execution only (Node v22.23.5, built-in `node:sqlite`, SQLite 3.54.1).
 *
 * Purpose: record SQLite's own answers about each fixture's B-tree structure,
 * so that the later B-tree control checks never use the B-tree parser to
 * decide what they expect:
 *   - the table's root page (sqlite_schema.rootpage);
 *   - the expected rowids, in key order (SELECT id ... ORDER BY id);
 *   - page count, page size, freelist page count, journal mode, integrity_check;
 *   - per page, when the `dbstat` virtual table is available: owning b-tree,
 *     page type, cell count and path; and from the paths, each interior page's
 *     child pages in left-to-right order.
 *
 * Safeguards:
 *   - the original fixtures are only read with `fs`, never opened by SQLite;
 *     their SHA-256 hashes are checked against the D6-A manifest before any
 *     copy and again after the run (the run aborts, writing nothing, on any
 *     mismatch);
 *   - SQLite opens only copies, written to controls/work/ (which must not exist
 *     beforehand); that folder holds nothing but this run's temporary files and
 *     is deleted at the end;
 *   - `PRAGMA temp_store = MEMORY`; no ATTACH; no checkpoint or write statement
 *     is issued;
 *   - the output, controls/oracles/oracle-btree.json, is written once ("wx")
 *     and made read-only; the script refuses to run if it already exists.
 *
 * dbstat path mapping (source: https://www.sqlite.org/dbstat.html, read
 * 2026-11-28): the root page of each b-tree has path "/". A child page's path
 * is its parent's path followed by a 3-digit hexadecimal index, numbered left
 * to right from 000 (the page's examples: "/000/", "/1c2/000/", "/1c2/001/").
 * Overflow pages append "+" and a 6-digit hexadecimal value to the path of the
 * cell they belong to; they are not child pages. Mapping used here: split the
 * path on "/" and drop empty segments (the page writes some paths with and
 * some without a trailing "/"); a segment containing "+" marks an overflow
 * page; the parent path is every segment but the last; children are ordered
 * by their hexadecimal index. The page does not say how the right-most child
 * pointer is numbered, so nothing assumes it: each interior page's child count
 * is compared with ncell + 1 and the result is recorded.
 *
 * Run once from tools/pfi-core:  node controls/oracle-btree.ts
 */
import { DatabaseSync } from "node:sqlite";
import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const SCRIPT_FILE = fileURLToPath(import.meta.url);
const CONTROLS_DIR = dirname(SCRIPT_FILE);
const FIXTURES_DIR = insideDir(CONTROLS_DIR, join(CONTROLS_DIR, "fixtures"));
const WORK_DIR = insideDir(CONTROLS_DIR, join(CONTROLS_DIR, "work"));
const ORACLES_DIR = insideDir(CONTROLS_DIR, join(CONTROLS_DIR, "oracles"));
const OUTPUT_FILE = insideDir(ORACLES_DIR, join(ORACLES_DIR, "oracle-btree.json"));
const MANIFEST_FILE = insideDir(FIXTURES_DIR, join(FIXTURES_DIR, "manifest.json"));

const TABLE_NAME = "control_rows";

/** Fixtures for which no B-tree comparison is possible, with the reason. */
const SKIPPED_FIXTURES: Readonly<Record<string, string>> = {
  "wal-65536-d1":
    "D1: the inspector refuses a non-empty WAL declaring 65,536-byte pages (wal_page_size_65536_unsupported), so no B-tree comparison is possible",
};

interface FileRecord {
  readonly file: string;
  readonly bytes: number;
  readonly sha256: string;
}

interface ControlRecord {
  readonly name: string;
  readonly files: {
    readonly main: FileRecord;
    readonly wal: FileRecord | null;
    readonly checkpointed: FileRecord | null;
  };
}

interface Manifest {
  readonly controls: readonly ControlRecord[];
}

type Row = Record<string, unknown>;

/** Throws unless `path` lies strictly inside `dir`. */
function insideDir(dir: string, path: string): string {
  const absolute = resolve(path);
  const rel = relative(resolve(dir), absolute);
  if (rel === "" || rel.startsWith("..") || isAbsolute(rel)) {
    throw new Error(`refusing a path outside ${dir}: ${absolute}`);
  }
  return absolute;
}

function sha256(data: Uint8Array): string {
  return createHash("sha256").update(data).digest("hex");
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

/** Reads and checks every fixture file listed in the manifest; returns file -> SHA-256. */
function verifyFixtures(manifest: Manifest): Map<string, string> {
  const hashes = new Map<string, string>();
  for (const control of manifest.controls) {
    for (const record of [control.files.main, control.files.wal, control.files.checkpointed]) {
      if (record === null) continue;
      const data = readFileSync(insideDir(FIXTURES_DIR, join(FIXTURES_DIR, record.file)));
      const hash = sha256(data);
      if (data.length !== record.bytes || hash !== record.sha256) {
        throw new Error(`fixture ${record.file} does not match the D6-A manifest; nothing was written`);
      }
      hashes.set(record.file, hash);
    }
  }
  return hashes;
}

interface DbstatPage {
  readonly btree: string;
  readonly pageno: number;
  readonly path: string;
  readonly pagetype: string | null;
  readonly ncell: number;
}

/** Path segments: split on "/", empty segments dropped. */
function segments(path: string): string[] {
  return path.split("/").filter((s) => s.length > 0);
}

interface InteriorChildren {
  readonly btree: string;
  readonly parentPage: number;
  readonly parentPath: string;
  readonly parentNcell: number;
  /** Child page numbers in left-to-right (hexadecimal index) order. */
  readonly childPages: number[];
  readonly childIndexes: string[];
  /** Recorded, not assumed: does the child count equal ncell + 1? */
  readonly childCountEqualsNcellPlusOne: boolean;
}

/** Interior page -> ordered child pages, from dbstat paths (overflow pages excluded). */
function childrenFromPaths(pages: readonly DbstatPage[]): InteriorChildren[] {
  const result: InteriorChildren[] = [];
  const btrees = [...new Set(pages.map((p) => p.btree))].sort();
  for (const btree of btrees) {
    const treePages = pages.filter((p) => p.btree === btree && !p.path.includes("+"));
    for (const parent of treePages) {
      if (parent.pagetype !== "internal") continue;
      const parentKey = segments(parent.path).join("/");
      const depth = segments(parent.path).length;
      const children = treePages
        .filter((p) => {
          const s = segments(p.path);
          return s.length === depth + 1 && s.slice(0, depth).join("/") === parentKey;
        })
        .map((p) => ({ page: p, index: segments(p.path)[depth] ?? "" }))
        .sort((a, b) => Number.parseInt(a.index, 16) - Number.parseInt(b.index, 16));
      result.push({
        btree,
        parentPage: parent.pageno,
        parentPath: parent.path,
        parentNcell: parent.ncell,
        childPages: children.map((c) => c.page.pageno),
        childIndexes: children.map((c) => c.index),
        childCountEqualsNcellPlusOne: children.length === parent.ncell + 1,
      });
    }
  }
  return result;
}

interface Comparison {
  readonly check: string;
  readonly status: "available" | "skipped";
  readonly evidence?: string;
  readonly reason?: string;
}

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

function oracleFor(control: ControlRecord, dbstatAvailable: boolean): Record<string, unknown> {
  // Copy the exact captured bytes into work/; SQLite opens only the copy.
  const dbPath = insideDir(WORK_DIR, join(WORK_DIR, `${control.name}.db`));
  const main = readFileSync(insideDir(FIXTURES_DIR, join(FIXTURES_DIR, control.files.main.file)));
  writeFileSync(dbPath, main, { flag: "wx" });
  if (control.files.wal !== null) {
    const wal = readFileSync(insideDir(FIXTURES_DIR, join(FIXTURES_DIR, control.files.wal.file)));
    writeFileSync(insideDir(WORK_DIR, `${dbPath}-wal`), wal, { flag: "wx" });
  }

  const db = new DatabaseSync(dbPath);
  openDatabases.push(db);
  db.exec("PRAGMA temp_store = MEMORY");

  const journalMode = text(one(db, "PRAGMA journal_mode")["journal_mode"], "journal_mode");
  const pageSize = num(one(db, "PRAGMA page_size")["page_size"], "page_size");
  const pageCount = num(one(db, "PRAGMA page_count")["page_count"], "page_count");
  const freelistCount = num(one(db, "PRAGMA freelist_count")["freelist_count"], "freelist_count");
  const integrityCheck = all(db, "PRAGMA integrity_check").map((r) => String(r["integrity_check"]));
  const schema = all(db, "SELECT type, name, tbl_name, rootpage FROM sqlite_schema ORDER BY rowid").map((r) => ({
    type: text(r["type"], "type"),
    name: text(r["name"], "name"),
    tblName: text(r["tbl_name"], "tbl_name"),
    rootpage: num(r["rootpage"], "rootpage"),
  }));
  const tableRow = schema.find((s) => s.type === "table" && s.name === TABLE_NAME);
  if (tableRow === undefined) throw new Error(`${control.name}: no table ${TABLE_NAME} in sqlite_schema`);
  const rowids = all(db, `SELECT id FROM ${TABLE_NAME} ORDER BY id`).map((r) => num(r["id"], "id"));

  let dbstatPages: DbstatPage[] | null = null;
  let dbstatError: string | null = null;
  if (dbstatAvailable) {
    try {
      dbstatPages = all(db, "SELECT name, path, pageno, pagetype, ncell FROM dbstat ORDER BY name, path").map((r) => ({
        btree: text(r["name"], "name"),
        pageno: num(r["pageno"], "pageno"),
        path: text(r["path"], "path"),
        pagetype: r["pagetype"] === null ? null : text(r["pagetype"], "pagetype"),
        ncell: num(r["ncell"], "ncell"),
      }));
    } catch (error) {
      dbstatError = error instanceof Error ? error.message : String(error);
    }
  }

  const interiorChildren = dbstatPages === null ? null : childrenFromPaths(dbstatPages);
  const dbstatRoots =
    dbstatPages === null
      ? null
      : dbstatPages.filter((p) => segments(p.path).length === 0).map((p) => ({ btree: p.btree, pageno: p.pageno }));
  const pagesInDbstat = dbstatPages === null ? null : [...new Set(dbstatPages.map((p) => p.pageno))].sort((a, b) => a - b);
  const pagesNotInDbstat =
    pagesInDbstat === null
      ? null
      : Array.from({ length: pageCount }, (_, i) => i + 1).filter((p) => !pagesInDbstat.includes(p));

  const dbstatReason =
    dbstatPages !== null
      ? undefined
      : dbstatError !== null
        ? `dbstat query failed: ${dbstatError}`
        : "dbstat is not available in this SQLite build";

  const comparisons: Comparison[] = [
    { check: `root page of ${TABLE_NAME}`, status: "available", evidence: "sqlite_schema.rootpage" },
    { check: "rowids in key order", status: "available", evidence: `SELECT id FROM ${TABLE_NAME} ORDER BY id (id is INTEGER PRIMARY KEY, the rowid)` },
    { check: "no freelist pages", status: "available", evidence: "PRAGMA freelist_count" },
    dbstatPages === null
      ? { check: "page type and cell count of every page", status: "skipped", reason: dbstatReason ?? "" }
      : { check: "page type and cell count of every page", status: "available", evidence: "dbstat pagetype and ncell, one row per page" },
    dbstatPages === null
      ? { check: "child pages of each interior page, in order", status: "skipped", reason: dbstatReason ?? "" }
      : { check: "child pages of each interior page, in order", status: "available", evidence: "dbstat paths (mapping documented in this file's header)" },
    dbstatPages === null
      ? { check: "which b-tree owns each page", status: "skipped", reason: dbstatReason ?? "" }
      : { check: "which b-tree owns each page", status: "available", evidence: "dbstat name" },
  ];

  db.close();
  openDatabases.pop();

  return {
    name: control.name,
    status: "recorded",
    fixtureFiles: {
      main: { file: control.files.main.file, sha256: control.files.main.sha256 },
      wal: control.files.wal === null ? null : { file: control.files.wal.file, sha256: control.files.wal.sha256 },
    },
    sqlite: {
      journalMode,
      pageSize,
      pageCount,
      freelistCount,
      integrityCheck,
      schema,
      tableRootPage: tableRow.rootpage,
      rowids,
      dbstat:
        dbstatPages === null
          ? { available: false, reason: dbstatReason }
          : { available: true, pages: dbstatPages, roots: dbstatRoots, pagesNotInDbstat, interiorChildren },
    },
    comparisons,
  };
}

function main(): void {
  if (existsSync(OUTPUT_FILE)) {
    throw new Error("controls/oracles/oracle-btree.json already exists: refusing to overwrite");
  }
  if (existsSync(WORK_DIR)) {
    throw new Error("controls/work/ already exists; inspect and remove it by hand first");
  }
  if (existsSync(ORACLES_DIR)) {
    throw new Error("controls/oracles/ already exists; refusing to write into it");
  }

  const manifestBytes = readFileSync(MANIFEST_FILE);
  const manifestHashBefore = sha256(manifestBytes);
  const manifest = JSON.parse(readFileSync(MANIFEST_FILE, "utf8")) as Manifest;
  const before = verifyFixtures(manifest);

  mkdirSync(WORK_DIR);
  const fixtures: Record<string, unknown>[] = [];
  let sqliteFromSql = "";
  let compileOptions: string[] = [];
  let dbstatCompiled = false;
  let dbstatAvailable = false;
  let dbstatProbe = "";
  try {
    const probe = new DatabaseSync(":memory:");
    openDatabases.push(probe);
    sqliteFromSql = text(one(probe, "SELECT sqlite_version() AS v")["v"], "sqlite_version");
    compileOptions = all(probe, "PRAGMA compile_options").map((r) => String(r["compile_options"]));
    dbstatCompiled = compileOptions.includes("ENABLE_DBSTAT_VTAB");
    try {
      one(probe, "SELECT count(*) AS n FROM dbstat");
      dbstatAvailable = true;
      dbstatProbe = "SELECT count(*) FROM dbstat succeeded on an in-memory database";
    } catch (error) {
      dbstatProbe = `SELECT count(*) FROM dbstat failed: ${error instanceof Error ? error.message : String(error)}`;
    }
    closeAll();

    for (const control of manifest.controls) {
      const skipReason = SKIPPED_FIXTURES[control.name];
      if (skipReason !== undefined) {
        fixtures.push({ name: control.name, status: "skipped", reason: skipReason });
        continue;
      }
      fixtures.push(oracleFor(control, dbstatAvailable));
      closeAll();
    }
  } finally {
    closeAll();
    rmSync(WORK_DIR, { recursive: true, force: true });
  }

  // The originals must be byte-for-byte unchanged.
  const manifestHashAfter = sha256(readFileSync(MANIFEST_FILE));
  const after = verifyFixtures(manifest);
  const unchanged =
    manifestHashAfter === manifestHashBefore &&
    after.size === before.size &&
    [...before].every(([file, hash]) => after.get(file) === hash);
  if (!unchanged) throw new Error("a fixture changed during the oracle run; nothing was written");

  const output = {
    oracleVersion: 1,
    task: "D6-B SQLite B-tree oracle on temporary copies of the D6-A fixtures",
    generatedAt: new Date().toISOString(),
    script: { file: "controls/oracle-btree.ts", sha256: sha256(readFileSync(SCRIPT_FILE)) },
    environment: {
      node: process.version,
      sqliteFromProcessVersions: process.versions["sqlite"] ?? null,
      sqliteFromSql,
      platform: process.platform,
      arch: process.arch,
    },
    dbstat: {
      compiledIn: dbstatCompiled,
      available: dbstatAvailable,
      probe: dbstatProbe,
      pathMapping:
        "Source: https://www.sqlite.org/dbstat.html. Root page path '/'; a child's path is its parent's path plus a 3-digit hexadecimal index, numbered left to right from 000; overflow pages add '+' and 6 hexadecimal digits to their cell's path and are excluded. Paths are split on '/', empty segments dropped; the parent is every segment but the last; children are ordered by their hexadecimal index. The right-most pointer's numbering is not stated by SQLite, so each interior page's child count is compared with ncell + 1 and recorded (childCountEqualsNcellPlusOne), not assumed.",
    },
    compileOptions,
    fixturesManifest: { file: "controls/fixtures/manifest.json", sha256: manifestHashBefore },
    hashVerification: {
      before: `all ${String(before.size)} fixture files matched the D6-A manifest before copying`,
      after: `all ${String(after.size)} fixture files and the manifest were unchanged after the run`,
    },
    notes: [
      "SQLite opened only temporary copies in controls/work/; the original fixtures were read with fs only.",
      "Opening a copy makes SQLite recover the copied WAL as a reader would, so these answers describe the committed state the inspector reconstructs.",
      "controls/work/ held only this run's copies and SQLite's own -shm/-wal files for them, and was deleted.",
    ],
    fixtures,
  };

  mkdirSync(ORACLES_DIR);
  writeFileSync(OUTPUT_FILE, new TextEncoder().encode(`${JSON.stringify(output, null, 2)}\n`), { flag: "wx" });
  chmodSync(OUTPUT_FILE, 0o444);
  console.log(`D6-B: oracle written for ${String(fixtures.length)} fixtures (dbstat available: ${String(dbstatAvailable)})`);
}

main();
