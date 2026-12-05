/**
 * D6-A control generator: real-SQLite control files containing invented data.
 *
 * Authorised by the founder on 2026-11-28 for D6-A only: Node's built-in
 * `node:sqlite` (SQLite 3.54.1 in Node v22.23.5) instead of the `sqlite3`
 * command-line tool; files only inside tools/pfi-core/controls/.
 *
 * What it does, for each control:
 *   1. creates a new database in controls/work/ with invented rows;
 *   2. captures the main file and the WAL into memory with `fs` WHILE the
 *      connection is still open (closing the last connection would checkpoint
 *      and delete the WAL);
 *   3. records SQLite's own answers (the oracle): PRAGMA page_count, and for
 *      WAL controls `PRAGMA wal_checkpoint(PASSIVE)` (SQLite's frame count up
 *      to the last commit) and the main file after `wal_checkpoint(TRUNCATE)`
 *      (SQLite's own reconstruction of every page);
 *   4. after every control has succeeded, writes the captures, unchanged, to
 *      controls/fixtures/ with a manifest of SHA-256 hashes, and deletes
 *      controls/work/.
 *
 * Every fixture written here is genuine SQLite output ("sqlite-generated").
 * Derived fixtures (bytes changed or cut in memory) are made only inside the
 * control checks, never stored, and labelled there.
 *
 * Safeguards:
 *   - every path is checked to lie inside controls/;
 *   - `PRAGMA temp_store = MEMORY`, and no ATTACH, so SQLite writes no
 *     temporary or super-journal file anywhere else;
 *   - fixtures are immutable evidence: if controls/fixtures/ exists the
 *     generator refuses to run; files are written with flag "wx" (fail if the
 *     file exists) and then made read-only;
 *   - the generator never imports the inspector (src/) or the synthetic test
 *     builders, so nothing here depends on the code under test.
 *
 * Run from tools/pfi-core:  node controls/generate.ts
 */
import { DatabaseSync } from "node:sqlite";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { endianness } from "node:os";

const GENERATOR_FILE = fileURLToPath(import.meta.url);
const CONTROLS_DIR = dirname(GENERATOR_FILE);
const FIXTURES_DIR = insideControls(join(CONTROLS_DIR, "fixtures"));
const WORK_DIR = insideControls(join(CONTROLS_DIR, "work"));

type JournalMode = "wal" | "delete";
type OracleValue = number | boolean | string | null;

interface Capture {
  readonly name: string;
  readonly description: string;
  readonly pageSize: number;
  readonly journalMode: JournalMode;
  readonly main: Uint8Array;
  /** null: no WAL file existed at capture (not listed). */
  readonly wal: Uint8Array | null;
  /** The main file after SQLite's own TRUNCATE checkpoint (WAL controls). */
  readonly checkpointed: Uint8Array | null;
  readonly oracle: Readonly<Record<string, OracleValue>>;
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

function pragma(db: DatabaseSync, sql: string): Record<string, unknown> {
  const row = db.prepare(sql).get();
  if (row === undefined) throw new Error(`no result from: ${sql}`);
  return row;
}

function numberField(row: Record<string, unknown>, field: string): number {
  const value = row[field];
  if (typeof value === "number") return value;
  if (typeof value === "bigint") return Number(value);
  throw new Error(`field ${field} is not a number: ${String(value)}`);
}

/** Invented blob content: a fixed pattern of the row id, length and version. */
function inventedBody(id: number, size: number, version: number): Uint8Array {
  const body = new Uint8Array(size);
  for (let j = 0; j < size; j += 1) body[j] = (id * 131 + j * 17 + version * 29 + 7) & 0xff;
  return body;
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

interface OpenControl {
  readonly db: DatabaseSync;
  readonly dbPath: string;
}

/** A new database with the given page size and journal mode, and one invented table. */
function openControl(name: string, pageSize: number, journalMode: JournalMode): OpenControl {
  const dbPath = insideControls(join(WORK_DIR, `${name}.db`));
  if (existsSync(dbPath)) throw new Error(`work file already exists: ${dbPath}`);
  const db = new DatabaseSync(dbPath);
  openDatabases.push(db);
  db.exec("PRAGMA temp_store = MEMORY");
  db.exec(`PRAGMA page_size = ${String(pageSize)}`);
  const mode = pragma(db, `PRAGMA journal_mode = ${journalMode === "wal" ? "WAL" : "DELETE"}`)[
    "journal_mode"
  ];
  if (mode !== journalMode) {
    throw new Error(`precondition failed: journal_mode returned ${String(mode)}, expected ${journalMode}`);
  }
  if (journalMode === "wal") {
    db.exec("PRAGMA wal_autocheckpoint = 0");
    const autocheckpoint = numberField(pragma(db, "PRAGMA wal_autocheckpoint"), "wal_autocheckpoint");
    if (autocheckpoint !== 0) {
      throw new Error(`precondition failed: wal_autocheckpoint is ${String(autocheckpoint)}, expected 0`);
    }
  }
  db.exec("CREATE TABLE control_rows (id INTEGER PRIMARY KEY, label TEXT NOT NULL, body BLOB NOT NULL)");
  const actualPageSize = numberField(pragma(db, "PRAGMA page_size"), "page_size");
  if (actualPageSize !== pageSize) {
    throw new Error(`precondition failed: page_size is ${String(actualPageSize)}, expected ${String(pageSize)}`);
  }
  return { db, dbPath };
}

function insertRows(db: DatabaseSync, firstId: number, count: number, size: number): void {
  const insert = db.prepare("INSERT INTO control_rows (id, label, body) VALUES (?, ?, ?)");
  for (let id = firstId; id < firstId + count; id += 1) {
    insert.run(id, `invented row ${String(id)}`, inventedBody(id, size, 0));
  }
}

function updateBody(db: DatabaseSync, id: number, size: number, version: number): void {
  db.prepare("UPDATE control_rows SET body = ? WHERE id = ?").run(inventedBody(id, size, version), id);
}

function transaction(db: DatabaseSync, work: () => void): void {
  db.exec("BEGIN");
  work();
  db.exec("COMMIT");
}

function fileLength(path: string): number {
  return statSync(insideControls(path)).size;
}

interface Captured {
  readonly main: Uint8Array;
  readonly wal: Uint8Array | null;
}

/** Reads the main file and (if present) the WAL while the connection is open. */
function capture(dbPath: string): Captured {
  if (existsSync(`${dbPath}-journal`)) {
    throw new Error(`a rollback journal exists at capture: ${dbPath}-journal`);
  }
  const main = plainCopy(readFileSync(insideControls(dbPath)));
  const walPath = insideControls(`${dbPath}-wal`);
  const wal = existsSync(walPath) ? plainCopy(readFileSync(walPath)) : null;
  if (main.length < 100) {
    throw new Error(`precondition failed: main file is ${String(main.length)} bytes at capture`);
  }
  return { main, wal };
}

interface WalOracle {
  readonly sqliteCommittedFrames: number;
  readonly passiveCheckpointedFrames: number;
  readonly checkpointed: Uint8Array;
}

/**
 * After capture: SQLite's own frame count (PASSIVE reports the WAL's frames
 * up to its last commit), then SQLite's own reconstruction of the database
 * (the main file after a TRUNCATE checkpoint).
 */
function walOracle(db: DatabaseSync, dbPath: string): WalOracle {
  const passive = pragma(db, "PRAGMA wal_checkpoint(PASSIVE)");
  if (numberField(passive, "busy") !== 0) throw new Error("PASSIVE checkpoint was busy");
  const truncate = pragma(db, "PRAGMA wal_checkpoint(TRUNCATE)");
  if (numberField(truncate, "busy") !== 0) throw new Error("TRUNCATE checkpoint was busy");
  return {
    sqliteCommittedFrames: numberField(passive, "log"),
    passiveCheckpointedFrames: numberField(passive, "checkpointed"),
    checkpointed: plainCopy(readFileSync(insideControls(dbPath))),
  };
}

function pageCount(db: DatabaseSync): number {
  return numberField(pragma(db, "PRAGMA page_count"), "page_count");
}

/** Committed WAL: schema change (page 1 in the WAL) and three insert transactions. */
function walCommitted(name: string, pageSize: number): Capture {
  const { db, dbPath } = openControl(name, pageSize, "wal");
  transaction(db, () => insertRows(db, 1, 12, 700));
  transaction(db, () => insertRows(db, 13, 12, 700));
  transaction(db, () => insertRows(db, 25, 6, 700));
  const sqlitePageCount = pageCount(db);
  const files = capture(dbPath);
  const oracle = walOracle(db, dbPath);
  return {
    name,
    description: `WAL mode, ${String(pageSize)}-byte pages: CREATE TABLE then three committed insert transactions; captured with no checkpoint`,
    pageSize,
    journalMode: "wal",
    main: files.main,
    wal: files.wal,
    checkpointed: oracle.checkpointed,
    oracle: {
      sqlitePageCount,
      sqliteCommittedFrames: oracle.sqliteCommittedFrames,
      passiveCheckpointedFrames: oracle.passiveCheckpointedFrames,
    },
  };
}

/** The same row updated in three later transactions: one page, several versions. */
function walRepeatedVersions(): Capture {
  const name = "wal-repeated-versions";
  const { db, dbPath } = openControl(name, 4096, "wal");
  transaction(db, () => insertRows(db, 1, 1, 200));
  transaction(db, () => updateBody(db, 1, 200, 2));
  transaction(db, () => updateBody(db, 1, 200, 3));
  transaction(db, () => updateBody(db, 1, 200, 4));
  const sqlitePageCount = pageCount(db);
  const files = capture(dbPath);
  const oracle = walOracle(db, dbPath);
  return {
    name,
    description: "WAL mode, 4096-byte pages: one row inserted, then its blob updated in three separate committed transactions",
    pageSize: 4096,
    journalMode: "wal",
    main: files.main,
    wal: files.wal,
    checkpointed: oracle.checkpointed,
    oracle: {
      sqlitePageCount,
      sqliteCommittedFrames: oracle.sqliteCommittedFrames,
      passiveCheckpointedFrames: oracle.passiveCheckpointedFrames,
    },
  };
}

/** A completed PASSIVE checkpoint before capture: the WAL frames remain. */
function walAfterPassiveCheckpoint(): Capture {
  const name = "wal-after-passive-checkpoint";
  const { db, dbPath } = openControl(name, 4096, "wal");
  transaction(db, () => insertRows(db, 1, 10, 700));
  transaction(db, () => insertRows(db, 11, 10, 700));
  const before = pragma(db, "PRAGMA wal_checkpoint(PASSIVE)");
  const beforeLog = numberField(before, "log");
  const beforeCheckpointed = numberField(before, "checkpointed");
  if (numberField(before, "busy") !== 0 || beforeLog !== beforeCheckpointed) {
    throw new Error("precondition failed: the PASSIVE checkpoint before capture did not complete");
  }
  const sqlitePageCount = pageCount(db);
  const files = capture(dbPath);
  const oracle = walOracle(db, dbPath);
  return {
    name,
    description: "WAL mode, 4096-byte pages: two committed transactions, then a completed PASSIVE checkpoint (frames stay in the WAL); captured before any further write",
    pageSize: 4096,
    journalMode: "wal",
    main: files.main,
    wal: files.wal,
    checkpointed: oracle.checkpointed,
    oracle: {
      sqlitePageCount,
      checkpointBeforeCaptureLog: beforeLog,
      checkpointBeforeCaptureCheckpointed: beforeCheckpointed,
      sqliteCommittedFrames: oracle.sqliteCommittedFrames,
      passiveCheckpointedFrames: oracle.passiveCheckpointedFrames,
    },
  };
}

/** RESTART checkpoint, then a short transaction: the WAL restarts and old frames remain after it. */
function walAfterReset(): Capture {
  const name = "wal-after-reset";
  const { db, dbPath } = openControl(name, 4096, "wal");
  transaction(db, () => insertRows(db, 1, 30, 700));
  const walLengthBeforeReset = fileLength(`${dbPath}-wal`);
  const restart = pragma(db, "PRAGMA wal_checkpoint(RESTART)");
  if (numberField(restart, "busy") !== 0) throw new Error("RESTART checkpoint was busy");
  transaction(db, () => insertRows(db, 31, 1, 100));
  const sqlitePageCount = pageCount(db);
  const files = capture(dbPath);
  const oracle = walOracle(db, dbPath);
  return {
    name,
    description: "WAL mode, 4096-byte pages: a 30-row transaction, a RESTART checkpoint, then a 1-row transaction that restarts the WAL from frame 1; older frames remain in the file after it",
    pageSize: 4096,
    journalMode: "wal",
    main: files.main,
    wal: files.wal,
    checkpointed: oracle.checkpointed,
    oracle: {
      sqlitePageCount,
      walLengthBeforeReset,
      restartLog: numberField(restart, "log"),
      restartCheckpointed: numberField(restart, "checkpointed"),
      sqliteCommittedFrames: oracle.sqliteCommittedFrames,
      passiveCheckpointedFrames: oracle.passiveCheckpointedFrames,
    },
  };
}

/** TRUNCATE checkpoint while the connection stays open: a real zero-byte WAL. */
function walEmptyAfterTruncate(): Capture {
  const name = "wal-empty-after-truncate";
  const { db, dbPath } = openControl(name, 4096, "wal");
  transaction(db, () => insertRows(db, 1, 10, 700));
  const truncate = pragma(db, "PRAGMA wal_checkpoint(TRUNCATE)");
  if (numberField(truncate, "busy") !== 0) throw new Error("TRUNCATE checkpoint was busy");
  const sqlitePageCount = pageCount(db);
  const files = capture(dbPath);
  if (files.wal === null || files.wal.length !== 0) {
    throw new Error("precondition failed: the WAL is not a zero-byte file after TRUNCATE");
  }
  return {
    name,
    description: "WAL mode, 4096-byte pages: one committed transaction, then a TRUNCATE checkpoint; captured while open, so the WAL file exists with 0 bytes",
    pageSize: 4096,
    journalMode: "wal",
    main: files.main,
    wal: files.wal,
    checkpointed: null,
    oracle: { sqlitePageCount },
  };
}

/** Uncommitted frames: a large open transaction with a small page cache, captured before ROLLBACK. */
function walUncommittedTail(): Capture {
  const name = "wal-uncommitted-tail";
  const { db, dbPath } = openControl(name, 4096, "wal");
  transaction(db, () => insertRows(db, 1, 10, 700));
  const committedWalLength = fileLength(`${dbPath}-wal`);
  const sqlitePageCount = pageCount(db);
  db.exec("PRAGMA cache_size = 16");
  db.exec("BEGIN");
  insertRows(db, 1001, 200, 1000);
  const files = capture(dbPath);
  db.exec("ROLLBACK");
  const oracle = walOracle(db, dbPath);
  const capturedWalLength = files.wal === null ? 0 : files.wal.length;
  return {
    name,
    description: "WAL mode, 4096-byte pages: one committed transaction, then a large open transaction with cache_size = 16 (to make SQLite spill uncommitted frames); captured before ROLLBACK",
    pageSize: 4096,
    journalMode: "wal",
    main: files.main,
    wal: files.wal,
    checkpointed: oracle.checkpointed,
    oracle: {
      sqlitePageCount,
      committedWalLength,
      capturedWalLength,
      spillObserved: capturedWalLength > committedWalLength,
      sqliteCommittedFrames: oracle.sqliteCommittedFrames,
      passiveCheckpointedFrames: oracle.passiveCheckpointedFrames,
    },
  };
}

/** D1: 65,536-byte pages with a non-empty WAL (expected Not established in the checks). */
function wal65536(): Capture {
  const name = "wal-65536-d1";
  const { db, dbPath } = openControl(name, 65536, "wal");
  transaction(db, () => insertRows(db, 1, 2, 500));
  const sqlitePageCount = pageCount(db);
  const files = capture(dbPath);
  return {
    name,
    description: "WAL mode, 65,536-byte pages: CREATE TABLE and one committed transaction (D1: expected Not established)",
    pageSize: 65536,
    journalMode: "wal",
    main: files.main,
    wal: files.wal,
    checkpointed: null,
    oracle: { sqlitePageCount },
  };
}

/** Rollback-journal mode (no WAL). */
function noWal(name: string, pageSize: number): Capture {
  const { db, dbPath } = openControl(name, pageSize, "delete");
  transaction(db, () => insertRows(db, 1, 10, 700));
  transaction(db, () => insertRows(db, 11, 10, 700));
  const sqlitePageCount = pageCount(db);
  const files = capture(dbPath);
  if (files.wal !== null) throw new Error("precondition failed: a WAL exists in rollback-journal mode");
  return {
    name,
    description: `Rollback-journal (DELETE) mode, ${String(pageSize)}-byte pages: CREATE TABLE and two committed transactions; no WAL`,
    pageSize,
    journalMode: "delete",
    main: files.main,
    wal: null,
    checkpointed: null,
    oracle: { sqlitePageCount },
  };
}

const CONTROLS: readonly (() => Capture)[] = [
  () => walCommitted("wal-committed-4096", 4096),
  () => walCommitted("wal-committed-1024", 1024),
  walRepeatedVersions,
  walAfterPassiveCheckpoint,
  walAfterReset,
  walEmptyAfterTruncate,
  walUncommittedTail,
  wal65536,
  () => noWal("no-wal-4096", 4096),
  () => noWal("no-wal-65536", 65536),
];

function writeFixture(file: string, data: Uint8Array): FileRecord {
  const path = insideControls(join(FIXTURES_DIR, file));
  writeFileSync(path, data, { flag: "wx" });
  chmodSync(path, 0o444);
  return { file, bytes: data.length, sha256: sha256(data) };
}

function main(): void {
  if (existsSync(FIXTURES_DIR)) {
    throw new Error("controls/fixtures/ already exists: captured fixtures are immutable evidence; refusing to overwrite");
  }
  if (existsSync(WORK_DIR)) {
    throw new Error("controls/work/ already exists from an earlier run; inspect and remove it by hand first");
  }

  mkdirSync(WORK_DIR);
  const captures: Capture[] = [];
  let sqliteVersionFromSql = "";
  try {
    const probe = new DatabaseSync(":memory:");
    openDatabases.push(probe);
    const version = pragma(probe, "SELECT sqlite_version() AS version")["version"];
    sqliteVersionFromSql = String(version);
    for (const build of CONTROLS) {
      captures.push(build());
      closeAll();
    }
  } finally {
    closeAll();
    rmSync(WORK_DIR, { recursive: true, force: true });
  }

  mkdirSync(FIXTURES_DIR);
  const controls = captures.map((c) => ({
    name: c.name,
    provenance: "sqlite-generated",
    description: c.description,
    pageSize: c.pageSize,
    journalMode: c.journalMode,
    files: {
      main: writeFixture(`${c.name}.main.bin`, c.main),
      wal: c.wal === null ? null : writeFixture(`${c.name}.wal.bin`, c.wal),
      checkpointed:
        c.checkpointed === null ? null : writeFixture(`${c.name}.checkpointed.bin`, c.checkpointed),
    },
    oracle: c.oracle,
  }));

  const manifest = {
    manifestVersion: 1,
    task: "D6-A real-SQLite controls (invented data only)",
    generatedAt: new Date().toISOString(),
    generator: {
      file: "controls/generate.ts",
      sha256: sha256(readFileSync(GENERATOR_FILE)),
    },
    environment: {
      node: process.version,
      sqliteFromProcessVersions: process.versions["sqlite"] ?? null,
      sqliteFromSql: sqliteVersionFromSql,
      platform: process.platform,
      arch: process.arch,
      endianness: endianness(),
    },
    notes: [
      "Every file listed here is unchanged SQLite output captured by controls/generate.ts (provenance: sqlite-generated).",
      "*.main.bin and *.wal.bin were read with fs while the SQLite connection was open, before any checkpoint run for the oracle.",
      "*.checkpointed.bin is the main file after SQLite's own PRAGMA wal_checkpoint(TRUNCATE): SQLite's reconstruction of every page.",
      "sqliteCommittedFrames is the 'log' column of PRAGMA wal_checkpoint(PASSIVE), run after capture.",
      "Derived fixtures (bytes changed or cut in memory) exist only inside controls/controls.test.ts and are never stored.",
    ],
    controls,
  };
  writeFixture("manifest.json", new TextEncoder().encode(`${JSON.stringify(manifest, null, 2)}\n`));
  console.log(`D6-A: wrote ${String(controls.length)} controls to controls/fixtures/`);
}

main();
