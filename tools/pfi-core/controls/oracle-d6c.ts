/**
 * D6-C2: SQLite oracle on temporary copies of the 11 D6-C1 fixtures.
 *
 * Authorised by the founder on 2026-11-30 for this script and one execution
 * only (Node v22.23.5, built-in `node:sqlite`, SQLite 3.54.1), as specified in
 * the corrected D6-C2 plan.
 *
 * Records SQLite's own answers about each fixture, so that the D6-C2 control
 * checks never use the inspector to decide what they expect: PRAGMAs,
 * integrity_check, sqlite_schema, pragma_table_list, every dbstat row, each
 * B-tree's pages in left-to-right order with interior children, overflow pages
 * grouped by owning cell, and for every row of control_rows and sqlite_schema
 * its leaf, cell, payload size P, local size L and overflow pages.
 *
 * Mapping and accounting (each is checked; any failure stops the run and
 * nothing is written):
 *   - Ordering: dbstat is read with ORDER BY name, path COLLATE BINARY. Every
 *     tree path must be "/" or 3-digit lowercase hex segments ending in "/".
 *     The BINARY order of each tree's pages must equal an independent sort by
 *     hexadecimal segment values (parents before children).
 *   - Trees: each dbstat tree is identified by its root page ("/") and matched
 *     to sqlite_schema.rootpage (page 1 is sqlite_schema); its kind (table,
 *     WITHOUT ROWID, index) comes from sqlite_schema.type and
 *     pragma_table_list.wr. An interior page's children are the pages one
 *     segment below it, in that order, and must number ncell + 1.
 *   - Overflow paths: "<parent path><cell index, 3 hex digits>+<sequence, 6 hex
 *     digits>". The parent must be a page of the same tree (a leaf, for table
 *     trees); the cell index must be below its ncell; each cell's sequence
 *     numbers must run 0, 1, 2, ... The page number always comes from dbstat's
 *     pageno column, never from the path. Every overflow page but the last of a
 *     chain must hold U - 4 payload bytes (U = page size; the fixtures have no
 *     reserved bytes); the last must hold 1 to U - 4.
 *   - Pages: dbstat page numbers are distinct, lie from 1 to N, and tree pages
 *     + overflow pages + freelist_count = page_count.
 *   - Rows to cells: the leaves in that order each take the next ncell rowids
 *     of SQLite's rowid list (ORDER BY rowid); cell i of a leaf is its i-th
 *     row. The leaves' ncell must add up to the row count.
 *   - Payload: P is derived from SQLite's column values with the documented
 *     record format (labelled "derived"): header = header-size varint plus one
 *     serial-type varint per stored column; control_rows.id is an INTEGER
 *     PRIMARY KEY alias, stored as NULL (serial type 0, no content). O = sum of
 *     dbstat payload over the row's overflow pages; L = P - O. For every leaf,
 *     the sum of its rows' L must equal dbstat's payload for that leaf. Two
 *     alternatives are allowed and recorded per leaf: control_rows records with
 *     a NULL `extra` stored with 3 or 4 columns (F10/F11), and sqlite_schema
 *     integer 0/1 stored as serial type 8/9 or as a 1-byte integer.
 *   - Blob location (control_rows): offset = header size + 0 (id) + label
 *     bytes; length = body bytes; compared with L.
 *   - Observation only: dbstat mx_payload against the largest P on each leaf.
 *
 * Safeguards:
 *   - SQLite opens only ":memory:" and copies inside controls/work/ (checked
 *     before every open); no ATTACH; temp_store = MEMORY; query_only = 1; no
 *     checkpoint or write statement is issued;
 *   - the 16 D6-C1 fixture files and their manifest are hashed with fs before
 *     the run, after every connection is closed, and after the output is
 *     written, and checked against the manifest (SHA-256 446d63c8...); the D6-A
 *     fixtures and the D6-B oracle are hashed with fs too and never opened by
 *     SQLite;
 *   - refuses to run if controls/oracles-d6c/ or controls/work/ exists; the
 *     output is written with flag "wx" and made read-only; controls/work/
 *     (created by this run) is deleted after the post-close hash check.
 *
 * Run once from tools/pfi-core:  node controls/oracle-d6c.ts
 */
import { DatabaseSync } from "node:sqlite";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { endianness } from "node:os";

const SCRIPT_FILE = fileURLToPath(import.meta.url);
const CONTROLS_DIR = dirname(SCRIPT_FILE);
const D6C_DIR = insideDir(CONTROLS_DIR, join(CONTROLS_DIR, "fixtures-d6c"));
const D6C_MANIFEST = insideDir(D6C_DIR, join(D6C_DIR, "manifest.json"));
const D6C_MANIFEST_SHA256 = "446d63c8c95c6bd9fcf60f9f8ee0202c2818137d617c3b42161d55f0c04473b2";
const D6A_DIR = insideDir(CONTROLS_DIR, join(CONTROLS_DIR, "fixtures"));
const D6B_DIR = insideDir(CONTROLS_DIR, join(CONTROLS_DIR, "oracles"));
const D6B_ORACLE_SHA256 = "dcf80354e2c57eaf3107982ff0a6e3b5bf4516c542b2eb98aeb2af8bb72acca3";
const WORK_DIR = insideDir(CONTROLS_DIR, join(CONTROLS_DIR, "work"));
const OUTPUT_DIR = insideDir(CONTROLS_DIR, join(CONTROLS_DIR, "oracles-d6c"));
const OUTPUT_FILE = insideDir(OUTPUT_DIR, join(OUTPUT_DIR, "oracle-d6c.json"));
const REQUIRED_NODE = "v22.23.5";
const REQUIRED_SQLITE = "3.54.1";

type Json = string | number | boolean | null | readonly Json[] | { readonly [key: string]: Json };
type Row = Record<string, unknown>;

interface FileRecord {
  readonly file: string;
  readonly bytes: number;
  readonly sha256: string;
}

interface ManifestFixture {
  readonly name: string;
  readonly pageSize: number;
  readonly journalMode: "wal" | "delete";
  readonly files: { readonly main: FileRecord; readonly wal: FileRecord | null };
  readonly sqliteEvidence: {
    readonly pageCount: number;
    readonly pageSize: number;
    readonly freelistCount: number;
    readonly journalMode: string;
    readonly tables: Readonly<Record<string, { readonly rowCount: number }>>;
    readonly schema: { readonly rowCount: number };
  };
}

interface Manifest {
  readonly fixtures: readonly ManifestFixture[];
}

/** Stops the run: nothing is written. */
class Stop extends Error {}

function stop(message: string): never {
  throw new Stop(message);
}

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
  if (row === undefined) stop(`no result from: ${sql}`);
  return row;
}

function num(value: unknown, what: string): number {
  if (typeof value === "number") return value;
  if (typeof value === "bigint") return Number(value);
  return stop(`${what} is not a number: ${String(value)}`);
}

function text(value: unknown, what: string): string {
  if (typeof value === "string") return value;
  return stop(`${what} is not text: ${String(value)}`);
}

// ---------------------------------------------------------------------------
// Hashes of existing evidence (fs only).

function readManifest(): Manifest {
  return JSON.parse(readFileSync(D6C_MANIFEST, "utf8")) as Manifest;
}

/** All D6-C1 files: checked against the manifest; returns file -> SHA-256. */
function hashD6C1(): Record<string, string> {
  const manifestHash = sha256(readFileSync(D6C_MANIFEST));
  if (manifestHash !== D6C_MANIFEST_SHA256) stop(`the D6-C1 manifest hash is ${manifestHash}, not the accepted one`);
  const manifest = readManifest();
  const result: Record<string, string> = { "manifest.json": manifestHash };
  for (const fixture of manifest.fixtures) {
    for (const record of [fixture.files.main, fixture.files.wal]) {
      if (record === null) continue;
      const data = readFileSync(insideDir(D6C_DIR, join(D6C_DIR, record.file)));
      const hash = sha256(data);
      if (data.length !== record.bytes || hash !== record.sha256) stop(`D6-C1 fixture ${record.file} does not match its manifest`);
      result[record.file] = hash;
    }
  }
  const listed = Object.keys(result).sort();
  const present = readdirSync(D6C_DIR).sort();
  if (listed.length !== 17 || JSON.stringify(listed) !== JSON.stringify(present)) {
    stop(`controls/fixtures-d6c/ holds ${String(present.length)} files; expected the 16 listed fixtures and the manifest`);
  }
  return result;
}

/** D6-A fixtures and the D6-B oracle (fs only). */
function hashD6AB(): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [dir, label] of [
    [D6A_DIR, "fixtures"],
    [D6B_DIR, "oracles"],
  ] as const) {
    for (const file of readdirSync(dir).sort()) {
      result[`controls/${label}/${file}`] = sha256(readFileSync(insideDir(dir, join(dir, file))));
    }
  }
  if (result["controls/oracles/oracle-btree.json"] !== D6B_ORACLE_SHA256) stop("the D6-B oracle does not have its accepted hash");
  return result;
}

function same(a: Record<string, string>, b: Record<string, string>): boolean {
  return JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());
}

// ---------------------------------------------------------------------------
// SQLite connections: ":memory:" or copies inside controls/work/ only.

const openDatabases: DatabaseSync[] = [];

function openCopy(path: string): DatabaseSync {
  const checked = insideDir(WORK_DIR, path);
  const db = new DatabaseSync(checked);
  openDatabases.push(db);
  db.exec("PRAGMA temp_store = MEMORY");
  db.exec("PRAGMA query_only = 1");
  return db;
}

function openMemory(): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  openDatabases.push(db);
  return db;
}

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

// ---------------------------------------------------------------------------
// Record format (derived values).

function varintLength(value: number): number {
  let length = 1;
  let v = value;
  while (v >= 128 && length < 9) {
    v = Math.floor(v / 128);
    length += 1;
  }
  return length;
}

/** Header size for the given serial types: serial-type varints plus the self-counting header-size varint. */
function headerSize(serialTypes: readonly number[]): number {
  const types = serialTypes.reduce((sum, t) => sum + varintLength(t), 0);
  let h = types + 1;
  while (types + varintLength(h) !== h) h += 1;
  return h;
}

interface Field {
  readonly serialType: number;
  readonly contentBytes: number;
}

function textField(bytes: number): Field {
  return { serialType: 2 * bytes + 13, contentBytes: bytes };
}

function blobField(bytes: number): Field {
  return { serialType: 2 * bytes + 12, contentBytes: bytes };
}

const NULL_FIELD: Field = { serialType: 0, contentBytes: 0 };

function integerField(value: bigint, smallAsZeroBytes: boolean): Field {
  if (smallAsZeroBytes && (value === 0n || value === 1n)) return { serialType: value === 0n ? 8 : 9, contentBytes: 0 };
  if (value >= -128n && value <= 127n) return { serialType: 1, contentBytes: 1 };
  if (value >= -32768n && value <= 32767n) return { serialType: 2, contentBytes: 2 };
  if (value >= -8388608n && value <= 8388607n) return { serialType: 3, contentBytes: 3 };
  if (value >= -2147483648n && value <= 2147483647n) return { serialType: 4, contentBytes: 4 };
  if (value >= -(1n << 47n) && value < 1n << 47n) return { serialType: 5, contentBytes: 6 };
  return { serialType: 6, contentBytes: 8 };
}

function payloadOf(fields: readonly Field[]): { readonly header: number; readonly payload: number } {
  const header = headerSize(fields.map((f) => f.serialType));
  return { header, payload: header + fields.reduce((sum, f) => sum + f.contentBytes, 0) };
}

// ---------------------------------------------------------------------------
// dbstat trees.

interface DbstatRow {
  readonly name: string;
  readonly path: string;
  readonly pageno: number;
  readonly pagetype: string;
  readonly ncell: number;
  readonly payload: number;
  readonly unused: number;
  readonly mxPayload: number;
}

const TREE_PATH = /^\/(?:[0-9a-f]{3}\/)*$/;
const OVERFLOW_PATH = /^(\/(?:[0-9a-f]{3}\/)*)([0-9a-f]{3})\+([0-9a-f]{6})$/;

function segments(path: string): number[] {
  return path
    .split("/")
    .filter((s) => s.length > 0)
    .map((s) => Number.parseInt(s, 16));
}

function compareSegments(a: readonly number[], b: readonly number[]): number {
  for (let i = 0; i < Math.min(a.length, b.length); i += 1) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    if (x !== y) return x - y;
  }
  return a.length - b.length;
}

interface OverflowGroup {
  readonly parentPage: number;
  readonly cellIndex: number;
  readonly pages: number[];
  readonly payloads: number[];
  totalPayload: number;
}

interface Tree {
  readonly name: string;
  readonly rootPage: number;
  readonly kind: "table" | "without-rowid" | "index";
  readonly schemaName: string;
  /** Tree pages in the agreed left-to-right (pre-order) order. */
  readonly pages: DbstatRow[];
  readonly interiorChildren: { readonly parentPage: number; readonly childPages: number[] }[];
  readonly leaves: DbstatRow[];
  readonly overflowGroups: OverflowGroup[];
}

interface SchemaObject {
  readonly rowid: string;
  readonly type: string;
  readonly name: string;
  readonly nameHex: string;
  readonly tblName: string;
  readonly rootpage: bigint;
  readonly typeBytes: number;
  readonly nameBytes: number;
  readonly tblNameBytes: number;
  readonly sqlType: string;
  readonly sqlBytes: number;
}

function buildTrees(
  fixture: string,
  rows: readonly DbstatRow[],
  usable: number,
  schema: readonly SchemaObject[],
  withoutRowid: ReadonlySet<string>,
): Tree[] {
  const names = [...new Set(rows.map((r) => r.name))];
  const trees: Tree[] = [];
  for (const name of names) {
    const own = rows.filter((r) => r.name === name);
    const treeRows: DbstatRow[] = [];
    const overflowRows: DbstatRow[] = [];
    for (const r of own) {
      if (r.path.includes("+")) {
        if (!OVERFLOW_PATH.test(r.path)) stop(`${fixture}: dbstat path "${r.path}" (${name}) is not <path><3 hex>+<6 hex>`);
        if (r.pagetype !== "overflow") stop(`${fixture}: dbstat path "${r.path}" has page type ${r.pagetype}`);
        overflowRows.push(r);
      } else {
        if (!TREE_PATH.test(r.path)) stop(`${fixture}: dbstat tree path "${r.path}" (${name}) is not "/" plus 3-digit hex segments`);
        if (r.pagetype !== "internal" && r.pagetype !== "leaf") stop(`${fixture}: tree path "${r.path}" has page type ${r.pagetype}`);
        treeRows.push(r);
      }
    }
    // BINARY order (from the query) must equal the hexadecimal segment order.
    const hexOrder = [...treeRows].sort((a, b) => compareSegments(segments(a.path), segments(b.path)));
    if (JSON.stringify(hexOrder.map((r) => r.pageno)) !== JSON.stringify(treeRows.map((r) => r.pageno))) {
      stop(`${fixture}: ${name}: BINARY path order differs from hexadecimal segment order`);
    }
    const root = treeRows.find((r) => r.path === "/");
    if (root === undefined || treeRows[0]?.path !== "/") stop(`${fixture}: ${name}: no root page with path "/"`);
    const byPath = new Map(treeRows.map((r) => [r.path, r]));
    if (byPath.size !== treeRows.length) stop(`${fixture}: ${name}: duplicate tree paths`);

    // Kind, from sqlite_schema and pragma_table_list.
    let kind: Tree["kind"];
    let schemaName: string;
    if (root.pageno === 1) {
      kind = "table";
      schemaName = "sqlite_schema";
    } else {
      const objects = schema.filter((o) => o.rootpage === BigInt(root.pageno));
      const object = objects[0];
      if (objects.length !== 1 || object === undefined) stop(`${fixture}: ${name}: root page ${String(root.pageno)} matches ${String(objects.length)} sqlite_schema rows`);
      schemaName = object.name;
      if (object.type === "index") kind = "index";
      else if (object.type === "table") kind = withoutRowid.has(object.name) ? "without-rowid" : "table";
      else return stop(`${fixture}: ${name}: root page belongs to a ${object.type}`);
    }

    // Children: pages one segment below, in order; must number ncell + 1.
    const interiorChildren: { parentPage: number; childPages: number[] }[] = [];
    for (const page of treeRows) {
      const depth = segments(page.path).length;
      const children = treeRows.filter((r) => r.path.startsWith(page.path) && segments(r.path).length === depth + 1);
      if (page.pagetype === "internal") {
        if (children.length !== page.ncell + 1) stop(`${fixture}: ${name}: page ${String(page.pageno)} has ${String(children.length)} children for ncell ${String(page.ncell)}`);
        interiorChildren.push({ parentPage: page.pageno, childPages: children.map((c) => c.pageno) });
      } else if (children.length !== 0) {
        stop(`${fixture}: ${name}: leaf page ${String(page.pageno)} has child paths`);
      }
    }
    const leaves = treeRows.filter((r) => r.pagetype === "leaf");

    // Overflow groups by (parent page, cell index), sequences 0, 1, 2, ...
    const groups = new Map<string, OverflowGroup & { readonly sequences: number[] }>();
    for (const r of overflowRows) {
      const match = OVERFLOW_PATH.exec(r.path);
      if (match === null) return stop(`${fixture}: unparsable overflow path ${r.path}`);
      const parent = byPath.get(match[1] ?? "");
      if (parent === undefined) stop(`${fixture}: ${name}: overflow path "${r.path}" has no parent page in the same tree`);
      if (kind === "table" && parent.pagetype !== "leaf") stop(`${fixture}: ${name}: overflow path "${r.path}" hangs from a table interior page`);
      const cellIndex = Number.parseInt(match[2] ?? "", 16);
      const sequence = Number.parseInt(match[3] ?? "", 16);
      if (cellIndex >= parent.ncell) stop(`${fixture}: ${name}: overflow path "${r.path}" names cell ${String(cellIndex)} of ${String(parent.ncell)}`);
      const key = `${String(parent.pageno)}:${String(cellIndex)}`;
      let group = groups.get(key);
      if (group === undefined) {
        group = { parentPage: parent.pageno, cellIndex, pages: [], payloads: [], totalPayload: 0, sequences: [] };
        groups.set(key, group);
      }
      group.sequences.push(sequence);
      group.pages.push(r.pageno);
      group.payloads.push(r.payload);
    }
    const overflowGroups: OverflowGroup[] = [];
    for (const group of groups.values()) {
      const order = group.sequences.map((s, i) => ({ s, i })).sort((a, b) => a.s - b.s);
      if (order.some((entry, position) => entry.s !== position)) stop(`${fixture}: ${name}: overflow sequences of page ${String(group.parentPage)} cell ${String(group.cellIndex)} are not 0, 1, 2, ...`);
      const pages = order.map((entry) => group.pages[entry.i] ?? -1);
      const payloads = order.map((entry) => group.payloads[entry.i] ?? -1);
      payloads.forEach((p, position) => {
        const last = position === payloads.length - 1;
        if (last ? p < 1 || p > usable - 4 : p !== usable - 4) {
          stop(`${fixture}: ${name}: overflow page ${String(pages[position])} holds ${String(p)} payload bytes (U - 4 = ${String(usable - 4)}, last: ${String(last)})`);
        }
      });
      overflowGroups.push({ parentPage: group.parentPage, cellIndex: group.cellIndex, pages, payloads, totalPayload: payloads.reduce((a, b) => a + b, 0) });
    }
    overflowGroups.sort((a, b) => a.parentPage - b.parentPage || a.cellIndex - b.cellIndex);
    trees.push({ name, rootPage: root.pageno, kind, schemaName, pages: treeRows, interiorChildren, leaves, overflowGroups });
  }
  return trees;
}

// ---------------------------------------------------------------------------
// Rows to cells, payload accounting.

interface RowPlacement {
  readonly leaf: DbstatRow;
  readonly cellIndex: number;
  readonly group: OverflowGroup | undefined;
}

function placeRows(fixture: string, tree: Tree, rowCount: number): RowPlacement[] {
  const placements: RowPlacement[] = [];
  for (const leaf of tree.leaves) {
    for (let cell = 0; cell < leaf.ncell; cell += 1) {
      placements.push({ leaf, cellIndex: cell, group: tree.overflowGroups.find((g) => g.parentPage === leaf.pageno && g.cellIndex === cell) });
    }
  }
  if (placements.length !== rowCount) stop(`${fixture}: ${tree.name}: leaves hold ${String(placements.length)} cells, SQLite returned ${String(rowCount)} rows`);
  return placements;
}

interface Derived {
  readonly header: number;
  readonly payload: number;
}

interface Hypothesis<T> {
  readonly label: string;
  readonly derive: (row: T) => Derived;
}

/**
 * For each leaf, finds the hypotheses under which the sum of the rows' local
 * sizes equals dbstat's payload for that leaf. Stops if none does.
 */
function account<T>(
  fixture: string,
  tree: Tree,
  rows: readonly T[],
  placements: readonly RowPlacement[],
  hypotheses: readonly Hypothesis<T>[],
): { readonly perRow: { readonly derived: Derived; readonly local: number; readonly overflow: number; readonly hypothesis: string }[]; readonly leafChecks: Json[] } {
  const perRow: { derived: Derived; local: number; overflow: number; hypothesis: string }[] = [];
  const leafChecks: Json[] = [];
  let start = 0;
  for (const leaf of tree.leaves) {
    const indexes = Array.from({ length: leaf.ncell }, (_, i) => start + i);
    start += leaf.ncell;
    const holding: string[] = [];
    let chosen: { derived: Derived; local: number; overflow: number }[] | null = null;
    for (const hypothesis of hypotheses) {
      const values = indexes.map((index) => {
        const row = rows[index];
        const placement = placements[index];
        if (row === undefined || placement === undefined) return stop(`${fixture}: row ${String(index)} missing`);
        const derived = hypothesis.derive(row);
        const overflow = placement.group?.totalPayload ?? 0;
        return { derived, local: derived.payload - overflow, overflow };
      });
      const valid = values.every((v) => v.local >= 0 && (v.overflow === 0 || v.local >= 0));
      const sum = values.reduce((total, v) => total + v.local, 0);
      if (valid && sum === leaf.payload) {
        holding.push(hypothesis.label);
        if (chosen === null) chosen = values;
      }
    }
    if (chosen === null) {
      stop(`${fixture}: ${tree.name}: leaf ${String(leaf.pageno)} payload ${String(leaf.payload)} matches no hypothesis (${hypotheses.map((h) => h.label).join(", ")})`);
    }
    chosen.forEach((v) => perRow.push({ ...v, hypothesis: holding[0] ?? "" }));
    const maxP = chosen.reduce((m, v) => Math.max(m, v.derived.payload), 0);
    leafChecks.push({
      leafPage: leaf.pageno,
      ncell: leaf.ncell,
      dbstatPayload: leaf.payload,
      sumOfLocal: chosen.reduce((total, v) => total + v.local, 0),
      hypothesesHolding: holding,
      mxPayload: leaf.mxPayload,
      maxDerivedPayload: maxP,
      mxPayloadEqualsMaxDerivedPayload: leaf.ncell === 0 ? null : leaf.mxPayload === maxP,
    });
  }
  return { perRow, leafChecks };
}

// ---------------------------------------------------------------------------
// One fixture.

interface ControlRow {
  readonly rowid: string;
  readonly labelBytes: number;
  readonly bodyBytes: number;
  readonly extraType: string | null;
  readonly extraBytes: number;
  readonly bodySha256: string | null;
}

function oracleFor(fixture: ManifestFixture): Json {
  const name = fixture.name;
  // Copies: read the originals with fs, check, write, check the copies.
  const mainData = new Uint8Array(readFileSync(insideDir(D6C_DIR, join(D6C_DIR, fixture.files.main.file))));
  if (sha256(mainData) !== fixture.files.main.sha256) stop(`${name}: main file hash differs from the manifest`);
  const copyPath = insideDir(WORK_DIR, join(WORK_DIR, `${name}.db`));
  writeFileSync(copyPath, mainData, { flag: "wx" });
  if (sha256(readFileSync(copyPath)) !== fixture.files.main.sha256) stop(`${name}: main-file copy hash differs`);
  if (fixture.files.wal !== null) {
    const walData = new Uint8Array(readFileSync(insideDir(D6C_DIR, join(D6C_DIR, fixture.files.wal.file))));
    if (sha256(walData) !== fixture.files.wal.sha256) stop(`${name}: WAL hash differs from the manifest`);
    const walCopy = insideDir(WORK_DIR, join(WORK_DIR, `${name}.db-wal`));
    writeFileSync(walCopy, walData, { flag: "wx" });
    if (sha256(readFileSync(walCopy)) !== fixture.files.wal.sha256) stop(`${name}: WAL copy hash differs`);
  }

  const db = openCopy(copyPath);
  const pageSize = num(one(db, "PRAGMA page_size")["page_size"], "page_size");
  const pageCount = num(one(db, "PRAGMA page_count")["page_count"], "page_count");
  const freelistCount = num(one(db, "PRAGMA freelist_count")["freelist_count"], "freelist_count");
  const journalMode = text(one(db, "PRAGMA journal_mode")["journal_mode"], "journal_mode");
  const encoding = text(one(db, "PRAGMA encoding")["encoding"], "encoding");
  const autoVacuum = num(one(db, "PRAGMA auto_vacuum")["auto_vacuum"], "auto_vacuum");
  const integrityCheck = all(db, "PRAGMA integrity_check").map((r) => text(r["integrity_check"], "integrity_check"));

  const schema: SchemaObject[] = all(
    db,
    "SELECT CAST(rowid AS TEXT) AS rid, type, name, tbl_name, hex(name) AS name_hex, CAST(rootpage AS TEXT) AS rp, typeof(rootpage) AS rp_type, " +
      "length(CAST(type AS BLOB)) AS type_bytes, length(CAST(name AS BLOB)) AS name_bytes, length(CAST(tbl_name AS BLOB)) AS tbl_bytes, " +
      "typeof(sql) AS sql_type, length(CAST(sql AS BLOB)) AS sql_bytes FROM sqlite_schema ORDER BY rowid",
  ).map((r) => {
    if (r["rp_type"] !== "integer") stop(`${name}: a sqlite_schema rootpage is ${String(r["rp_type"])}`);
    const sqlType = text(r["sql_type"], "sql type");
    if (sqlType !== "text" && sqlType !== "null") stop(`${name}: a sqlite_schema sql is ${sqlType}`);
    return {
      rowid: text(r["rid"], "schema rowid"),
      type: text(r["type"], "type"),
      name: text(r["name"], "name"),
      nameHex: text(r["name_hex"], "name hex"),
      tblName: text(r["tbl_name"], "tbl_name"),
      rootpage: BigInt(text(r["rp"], "rootpage")),
      typeBytes: num(r["type_bytes"], "type bytes"),
      nameBytes: num(r["name_bytes"], "name bytes"),
      tblNameBytes: num(r["tbl_bytes"], "tbl_name bytes"),
      sqlType,
      sqlBytes: sqlType === "null" ? 0 : num(r["sql_bytes"], "sql bytes"),
    };
  });
  const tableList = all(db, "SELECT name, type, ncol, wr FROM pragma_table_list WHERE schema = 'main' ORDER BY name").map((r) => ({
    name: text(r["name"], "table_list name"),
    type: text(r["type"], "table_list type"),
    ncol: num(r["ncol"], "ncol"),
    wr: num(r["wr"], "wr"),
  }));
  const withoutRowid = new Set(tableList.filter((t) => t.wr === 1).map((t) => t.name));

  const dbstatRows: DbstatRow[] = all(
    db,
    "SELECT name, path, pageno, pagetype, ncell, payload, unused, mx_payload FROM dbstat ORDER BY name, path COLLATE BINARY",
  ).map((r) => ({
    name: text(r["name"], "dbstat name"),
    path: text(r["path"], "dbstat path"),
    pageno: num(r["pageno"], "pageno"),
    pagetype: text(r["pagetype"], "pagetype"),
    ncell: num(r["ncell"], "ncell"),
    payload: num(r["payload"], "payload"),
    unused: num(r["unused"], "unused"),
    mxPayload: num(r["mx_payload"], "mx_payload"),
  }));

  // control_rows rows.
  const columns = num(one(db, "SELECT count(*) AS n FROM pragma_table_info('control_rows')")["n"], "columns");
  if (columns !== 3 && columns !== 4) stop(`${name}: control_rows has ${String(columns)} columns`);
  const controlCount = num(one(db, "SELECT count(*) AS n FROM control_rows")["n"], "count");
  const withBody = controlCount <= 1000;
  const controlRows: ControlRow[] = all(
    db,
    "SELECT CAST(rowid AS TEXT) AS rid, typeof(id) AS id_type, typeof(label) AS label_type, length(CAST(label AS BLOB)) AS label_bytes, " +
      "typeof(body) AS body_type, length(body) AS body_bytes" +
      (withBody ? ", body" : "") +
      (columns === 4 ? ", typeof(extra) AS extra_type, length(CAST(extra AS BLOB)) AS extra_bytes" : "") +
      " FROM control_rows ORDER BY rowid",
  ).map((r) => {
    if (r["id_type"] !== "integer" || r["label_type"] !== "text" || r["body_type"] !== "blob") {
      stop(`${name}: control_rows column types are ${String(r["id_type"])}, ${String(r["label_type"])}, ${String(r["body_type"])}`);
    }
    const extraType = columns === 4 ? text(r["extra_type"], "extra type") : null;
    if (extraType !== null && extraType !== "text" && extraType !== "null") stop(`${name}: extra is ${extraType}`);
    const body = r["body"];
    return {
      rowid: text(r["rid"], "rowid"),
      labelBytes: num(r["label_bytes"], "label bytes"),
      bodyBytes: num(r["body_bytes"], "body bytes"),
      extraType,
      extraBytes: extraType === "text" ? num(r["extra_bytes"], "extra bytes") : 0,
      bodySha256: withBody ? (body instanceof Uint8Array ? sha256(body) : stop(`${name}: body is not a blob value`)) : null,
    };
  });

  // Consistency with D6-C1's recorded answers.
  const c1 = fixture.sqliteEvidence;
  const c1Control = c1.tables["control_rows"];
  if (
    pageSize !== c1.pageSize ||
    pageCount !== c1.pageCount ||
    freelistCount !== c1.freelistCount ||
    journalMode !== c1.journalMode ||
    integrityCheck.length !== 1 ||
    integrityCheck[0] !== "ok" ||
    c1Control === undefined ||
    controlCount !== c1Control.rowCount ||
    schema.length !== c1.schema.rowCount
  ) {
    stop(`${name}: SQLite's answers on the copy differ from D6-C1's (page count ${String(pageCount)}/${String(c1.pageCount)}, rows ${String(controlCount)})`);
  }

  // Pages: distinct, 1 to N, tree + overflow + freelist = N.
  const pagenos = dbstatRows.map((r) => r.pageno);
  if (new Set(pagenos).size !== pagenos.length || pagenos.some((p) => p < 1 || p > pageCount)) stop(`${name}: dbstat page numbers are not distinct within 1 to N`);
  const overflowCount = dbstatRows.filter((r) => r.pagetype === "overflow").length;
  const treeCount = dbstatRows.length - overflowCount;
  if (treeCount + overflowCount + freelistCount !== pageCount) {
    stop(`${name}: ${String(treeCount)} tree + ${String(overflowCount)} overflow + ${String(freelistCount)} free pages is not ${String(pageCount)}`);
  }

  const usable = pageSize;
  const trees = buildTrees(name, dbstatRows, usable, schema, withoutRowid);
  const controlTree = trees.find((t) => t.schemaName === "control_rows");
  const schemaTree = trees.find((t) => t.rootPage === 1);
  if (controlTree === undefined || controlTree.kind !== "table" || schemaTree === undefined) stop(`${name}: control_rows or sqlite_schema tree not found`);

  // control_rows accounting.
  const controlPlacements = placeRows(name, controlTree, controlRows.length);
  const controlFields = (row: ControlRow, extraStored: boolean): Field[] => {
    const fields = [NULL_FIELD, textField(row.labelBytes), blobField(row.bodyBytes)];
    if (extraStored) fields.push(row.extraType === "text" ? textField(row.extraBytes) : NULL_FIELD);
    return fields;
  };
  const controlHypotheses: Hypothesis<ControlRow>[] =
    columns === 4
      ? [
          { label: "4-column records", derive: (r) => payloadOf(controlFields(r, true)) },
          { label: "3-column records where extra is NULL", derive: (r) => payloadOf(controlFields(r, r.extraType !== "null")) },
        ]
      : [{ label: "3-column records", derive: (r) => payloadOf(controlFields(r, false)) }];
  const controlAccounting = account(name, controlTree, controlRows, controlPlacements, controlHypotheses);

  // sqlite_schema accounting.
  const schemaPlacements = placeRows(name, schemaTree, schema.length);
  const schemaFields = (o: SchemaObject, smallZeroBytes: boolean): Field[] => [
    textField(o.typeBytes),
    textField(o.nameBytes),
    textField(o.tblNameBytes),
    integerField(o.rootpage, smallZeroBytes),
    o.sqlType === "null" ? NULL_FIELD : textField(o.sqlBytes),
  ];
  const schemaAccounting = account(name, schemaTree, schema, schemaPlacements, [
    { label: "integers 0 and 1 as serial types 8 and 9", derive: (o) => payloadOf(schemaFields(o, true)) },
    { label: "integers 0 and 1 as 1-byte integers", derive: (o) => payloadOf(schemaFields(o, false)) },
  ]);

  const controlRowsOut: Json[] = controlRows.map((row, i) => {
    const placement = controlPlacements[i];
    const acc = controlAccounting.perRow[i];
    if (placement === undefined || acc === undefined) return stop(`${name}: row ${String(i)} unplaced`);
    const blobOffset = acc.derived.header + 0 + row.labelBytes;
    const location =
      blobOffset + row.bodyBytes <= acc.local ? "entirely local" : blobOffset >= acc.local ? "entirely in overflow" : "crosses the local/overflow boundary";
    return {
      rowid: row.rowid,
      leafPage: placement.leaf.pageno,
      cellIndex: placement.cellIndex,
      labelBytes: row.labelBytes,
      bodyBytes: row.bodyBytes,
      extra: row.extraType,
      extraBytes: row.extraBytes,
      recordHypothesis: acc.hypothesis,
      headerSize: acc.derived.header,
      payloadSize: acc.derived.payload,
      localSize: acc.local,
      overflowBytes: acc.overflow,
      overflowPages: placement.group?.pages ?? [],
      blobOffset,
      blobLength: row.bodyBytes,
      location,
      bodySha256: row.bodySha256,
    };
  });
  const schemaRowsOut: Json[] = schema.map((o, i) => {
    const placement = schemaPlacements[i];
    const acc = schemaAccounting.perRow[i];
    if (placement === undefined || acc === undefined) return stop(`${name}: schema row ${String(i)} unplaced`);
    return {
      rowid: o.rowid,
      type: o.type,
      name: o.name,
      nameHex: o.nameHex,
      tblName: o.tblName,
      rootpage: o.rootpage.toString(),
      sqlBytes: o.sqlBytes,
      leafPage: placement.leaf.pageno,
      cellIndex: placement.cellIndex,
      recordHypothesis: acc.hypothesis,
      headerSize: acc.derived.header,
      payloadSize: acc.derived.payload,
      localSize: acc.local,
      overflowBytes: acc.overflow,
      overflowPages: placement.group?.pages ?? [],
    };
  });

  return {
    name,
    fixtureFiles: { main: { ...fixture.files.main }, wal: fixture.files.wal === null ? null : { ...fixture.files.wal } },
    copiesMatchedManifest: true,
    sqlite: {
      pageSize,
      pageCount,
      freelistCount,
      journalMode,
      encoding,
      autoVacuum,
      integrityCheck,
      usableSizeUsed: usable,
      consistentWithD6C1: true,
      pageAccounting: { treePages: treeCount, overflowPages: overflowCount, freelistPages: freelistCount, pageCount },
      schemaObjects: schema.map((o) => ({ rowid: o.rowid, type: o.type, name: o.name, nameHex: o.nameHex, tblName: o.tblName, rootpage: o.rootpage.toString(), sqlBytes: o.sqlBytes })),
      tableList,
      dbstat: dbstatRows.map((r) => ({ ...r })),
      trees: trees.map((t) => ({
        name: t.name,
        schemaName: t.schemaName,
        rootPage: t.rootPage,
        kind: t.kind,
        pageOrder: t.pages.map((p) => p.pageno),
        leafOrder: t.leaves.map((p) => p.pageno),
        interiorChildren: t.interiorChildren,
        overflowGroups: t.overflowGroups.map((g) => ({ parentPage: g.parentPage, cellIndex: g.cellIndex, pages: g.pages, payloads: g.payloads, totalPayload: g.totalPayload })),
      })),
      controlRows: { columns, rowCount: controlRows.length, rows: controlRowsOut, leafChecks: controlAccounting.leafChecks },
      schemaRows: { rows: schemaRowsOut, leafChecks: schemaAccounting.leafChecks },
    },
  };
}

// ---------------------------------------------------------------------------

function main(): void {
  if (existsSync(OUTPUT_DIR)) throw new Error("controls/oracles-d6c/ already exists; refusing to overwrite");
  if (existsSync(WORK_DIR)) throw new Error("controls/work/ already exists; refusing to run (it is not this run's to remove)");
  if (process.version !== REQUIRED_NODE) throw new Error(`Node ${process.version} is not the authorised ${REQUIRED_NODE}`);

  const d6c1Before = hashD6C1();
  const d6abBefore = hashD6AB();
  const manifest = readManifest();

  mkdirSync(WORK_DIR);
  const fixtures: Json[] = [];
  let failure: unknown = null;
  let sqliteVersion = "";
  let d6c1AfterClose: Record<string, string> = {};
  let d6abAfterClose: Record<string, string> = {};
  try {
    try {
      const probe = openMemory();
      sqliteVersion = text(one(probe, "SELECT sqlite_version() AS v")["v"], "sqlite_version");
      if (sqliteVersion !== REQUIRED_SQLITE) stop(`SQLite ${sqliteVersion} is not the authorised ${REQUIRED_SQLITE}`);
      one(probe, "SELECT count(*) AS n FROM dbstat");
      closeAll();
      for (const fixture of manifest.fixtures) {
        fixtures.push(oracleFor(fixture));
        closeAll();
        console.log(`D6-C2: ${fixture.name}: mapping and accounting checks passed`);
      }
    } catch (error) {
      failure = error;
    } finally {
      closeAll();
    }
    // After SQLite has closed every temporary copy: originals re-hashed.
    d6c1AfterClose = hashD6C1();
    d6abAfterClose = hashD6AB();
  } finally {
    rmSync(WORK_DIR, { recursive: true, force: true });
  }
  const preserved = same(d6c1Before, d6c1AfterClose) && same(d6abBefore, d6abAfterClose);
  console.log(`D6-C2: after closing every copy, D6-C1 files ${same(d6c1Before, d6c1AfterClose) ? "unchanged" : "CHANGED"}; D6-A/D6-B files ${same(d6abBefore, d6abAfterClose) ? "unchanged" : "CHANGED"}`);
  if (failure !== null) {
    console.error("D6-C2 stopped; nothing was written.");
    throw failure;
  }
  if (!preserved) throw new Error("existing evidence changed during the run; nothing was written");

  const oracle = {
    oracleVersion: 1,
    task: "D6-C2 SQLite oracle on temporary copies of the D6-C1 fixtures (invented data only)",
    generatedAt: new Date().toISOString(),
    script: { file: "controls/oracle-d6c.ts", sha256: sha256(readFileSync(SCRIPT_FILE)) },
    environment: {
      node: process.version,
      sqliteFromProcessVersions: process.versions["sqlite"] ?? null,
      sqliteFromSql: sqliteVersion,
      platform: process.platform,
      arch: process.arch,
      endianness: endianness(),
    },
    d6c1Manifest: { file: "controls/fixtures-d6c/manifest.json", sha256: D6C_MANIFEST_SHA256 },
    originalFiles: {
      note: "SHA-256 read with fs only. SQLite opened only ':memory:' and copies inside controls/work/; no original was opened by SQLite.",
      d6c1Before,
      d6c1AfterAllCopiesClosed: d6c1AfterClose,
      d6abBefore,
      d6abAfterAllCopiesClosed: d6abAfterClose,
      unchanged: preserved,
    },
    method: [
      "dbstat read with ORDER BY name, path COLLATE BINARY; each tree's BINARY order equals its hexadecimal segment order (checked).",
      "Overflow paths parsed as <parent path><3-hex cell index>+<6-hex sequence>; page numbers come only from dbstat pageno.",
      "Rows mapped to leaf cells by SQLite's leaf order, ncell and rowid order.",
      "payloadSize, headerSize, localSize, blobOffset and location are derived from SQLite's column values with the documented record format; localSize = payloadSize - overflow bytes (dbstat). They are accepted because every leaf's sum of localSize equals dbstat's payload for that leaf.",
      "blobOffset = headerSize + 0 (id, an INTEGER PRIMARY KEY alias stored as NULL) + label bytes.",
      "Usable size U is taken as the page size (the D6-C1 fixtures have no reserved bytes).",
      "mx_payload comparison is an observation only.",
    ],
    fixtures,
  };
  mkdirSync(OUTPUT_DIR);
  const bytes = new TextEncoder().encode(`${JSON.stringify(oracle, null, 1)}\n`);
  writeFileSync(OUTPUT_FILE, bytes, { flag: "wx" });
  chmodSync(OUTPUT_FILE, 0o444);

  const d6c1Final = hashD6C1();
  const d6abFinal = hashD6AB();
  const finalUnchanged = same(d6c1Before, d6c1Final) && same(d6abBefore, d6abFinal);
  console.log(`D6-C2: oracle written (${String(bytes.length)} bytes, SHA-256 ${sha256(bytes)}); after writing, existing evidence ${finalUnchanged ? "unchanged" : "CHANGED"}`);
  if (!finalUnchanged) throw new Error("existing evidence changed after the oracle was written");
}

main();
