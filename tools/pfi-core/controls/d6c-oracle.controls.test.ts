// D6-C2 control checks: the inspector (src/page-source.ts, src/btree.ts,
// src/rowid-search.ts) and the D6-C1 generator facts against SQLite's own
// answers in the D6-C2 oracle (controls/oracles-d6c/oracle-d6c.json).
//
// Expected values come only from the oracle, except in block H, which
// deliberately compares the generator's facts with SQLite's answers. The
// oracle's mapping (rows to leaf cells, overflow pages to cells) and payload
// accounting were checked when it was written; see controls/oracle-d6c.ts.
//
// This file never imports node:sqlite, src/wal-checksum.ts or the test
// builders, and it changes no fixture or oracle file.
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

import { createPageSource, type PageSource } from "../src/page-source.ts";
import { readTableBtreePage, type TableBtreePage, type TableLeafCell } from "../src/btree.ts";
import { searchRowid } from "../src/rowid-search.ts";
import { expectReason, expectValue } from "../test/helpers.ts";

const CONTROLS_DIR = dirname(fileURLToPath(import.meta.url));
const D6C_DIR = join(CONTROLS_DIR, "fixtures-d6c");
const ORACLE_FILE = join(CONTROLS_DIR, "oracles-d6c", "oracle-d6c.json");
/** SHA-256 of the D6-C2 oracle output (pinned after its single run). */
const ORACLE_SHA256 = "b1186d5bbae13f138ba4b7dc322bed79510743222877734a1b96905589e55853";
/** SHA-256 of the accepted D6-C1 manifest. */
const D6C1_MANIFEST_SHA256 = "446d63c8c95c6bd9fcf60f9f8ee0202c2818137d617c3b42161d55f0c04473b2";
const INT64_MIN = -(1n << 63n);
const INT64_MAX = (1n << 63n) - 1n;

interface FileRecord {
  readonly file: string;
  readonly bytes: number;
  readonly sha256: string;
}

interface DbstatRow {
  readonly name: string;
  readonly path: string;
  readonly pageno: number;
  readonly pagetype: string;
  readonly ncell: number;
}

interface OracleTree {
  readonly name: string;
  readonly schemaName: string;
  readonly rootPage: number;
  readonly kind: "table" | "without-rowid" | "index";
  readonly pageOrder: readonly number[];
  readonly interiorChildren: readonly { readonly parentPage: number; readonly childPages: readonly number[] }[];
  readonly overflowGroups: readonly { readonly parentPage: number; readonly cellIndex: number; readonly pages: readonly number[] }[];
}

interface OracleRow {
  readonly rowid: string;
  readonly leafPage: number;
  readonly cellIndex: number;
  readonly payloadSize: number;
  readonly localSize: number;
  readonly overflowBytes: number;
  readonly overflowPages: readonly number[];
}

interface OracleControlRow extends OracleRow {
  readonly blobOffset: number;
  readonly blobLength: number;
  readonly location: string;
  readonly bodySha256: string | null;
}

interface OracleSchemaRow extends OracleRow {
  readonly name: string;
}

interface OracleFixture {
  readonly name: string;
  readonly fixtureFiles: { readonly main: FileRecord; readonly wal: FileRecord | null };
  readonly sqlite: {
    readonly pageSize: number;
    readonly pageCount: number;
    readonly dbstat: readonly DbstatRow[];
    readonly trees: readonly OracleTree[];
    readonly schemaObjects: readonly { readonly type: string; readonly name: string; readonly rootpage: string }[];
    readonly controlRows: { readonly rows: readonly OracleControlRow[] };
    readonly schemaRows: { readonly rows: readonly OracleSchemaRow[] };
  };
}

interface Oracle {
  readonly d6c1Manifest: { readonly sha256: string };
  readonly originalFiles: { readonly unchanged: boolean };
  readonly environment: { readonly node: string; readonly sqliteFromSql: string };
  readonly fixtures: readonly OracleFixture[];
}

interface ManifestFixture {
  readonly name: string;
  readonly files: { readonly main: FileRecord; readonly wal: FileRecord | null };
  readonly sqliteEvidence: {
    readonly tables: Readonly<Record<string, { readonly overflowPages: number }>>;
    readonly schema: { readonly overflowPages: number };
  };
  readonly generatorFacts: {
    readonly rows?: readonly GeneratorRow[];
    readonly committedRows?: readonly GeneratorRow[];
  };
}

interface GeneratorRow {
  readonly id: string;
  readonly insertedBodySha256: string;
  readonly deleted?: boolean;
  readonly revision6Expectation: {
    readonly payloadSize: number;
    readonly local: number;
    readonly overflowPages: number;
    readonly blobOffset: number;
    readonly blobLength: number;
    readonly location: string;
  };
}

function sha256(data: Uint8Array): string {
  return createHash("sha256").update(data).digest("hex");
}

const oracleBytes = readFileSync(ORACLE_FILE);
const oracle = JSON.parse(readFileSync(ORACLE_FILE, "utf8")) as Oracle;
const manifestBytes = readFileSync(join(D6C_DIR, "manifest.json"));
const manifest = JSON.parse(readFileSync(join(D6C_DIR, "manifest.json"), "utf8")) as { readonly fixtures: readonly ManifestFixture[] };

function load(record: FileRecord): Uint8Array {
  const data = new Uint8Array(readFileSync(join(D6C_DIR, record.file)));
  if (data.length !== record.bytes || sha256(data) !== record.sha256) throw new Error(`fixture ${record.file} does not match the manifest`);
  return data;
}

function oracleFixture(name: string): OracleFixture {
  const found = oracle.fixtures.find((f) => f.name === name);
  if (found === undefined) throw new Error(`no oracle entry for ${name}`);
  return found;
}

function manifestFixture(name: string): ManifestFixture {
  const found = manifest.fixtures.find((f) => f.name === name);
  if (found === undefined) throw new Error(`no manifest entry for ${name}`);
  return found;
}

function treeOf(f: OracleFixture, schemaName: string): OracleTree {
  const tree = f.sqlite.trees.find((t) => t.schemaName === schemaName);
  if (tree === undefined) throw new Error(`${f.name}: no tree ${schemaName}`);
  return tree;
}

/** Root-to-page list from the oracle's dbstat paths for one tree. */
function ancestry(f: OracleFixture, tree: OracleTree, page: number): number[] {
  const rows = f.sqlite.dbstat.filter((r) => r.name === tree.name && !r.path.includes("+"));
  const byPath = new Map(rows.map((r) => [r.path, r.pageno]));
  const path = rows.find((r) => r.pageno === page)?.path;
  if (path === undefined) throw new Error(`${f.name}: page ${String(page)} not in ${tree.name}`);
  const segments = path.split("/").filter((s) => s.length > 0);
  const out: number[] = [];
  for (let depth = 0; depth <= segments.length; depth += 1) {
    const prefix = depth === 0 ? "/" : `/${segments.slice(0, depth).join("/")}/`;
    const at = byPath.get(prefix);
    if (at === undefined) throw new Error(`${f.name}: no page at ${prefix}`);
    out.push(at);
  }
  return out;
}

const summary: string[] = [];
const sources = new Map<string, PageSource>();

function sourceFor(name: string): PageSource {
  const cached = sources.get(name);
  if (cached !== undefined) return cached;
  const m = manifestFixture(name);
  const source = expectValue(createPageSource(load(m.files.main), m.files.wal === null ? null : load(m.files.wal)));
  sources.set(name, source);
  return source;
}

/** The parsed leaf cell for an oracle row (parsed pages cached per fixture). */
function cellFor(name: string, cache: Map<number, TableBtreePage>, row: OracleRow): TableLeafCell {
  let page = cache.get(row.leafPage);
  if (page === undefined) {
    page = expectValue(readTableBtreePage(sourceFor(name), row.leafPage));
    cache.set(row.leafPage, page);
  }
  const cell = page.cells[row.cellIndex];
  if (cell === undefined || cell.kind !== "table-leaf") throw new Error(`${name}: page ${String(row.leafPage)} cell ${String(row.cellIndex)} is not a leaf cell`);
  return cell;
}

const FIXTURES = oracle.fixtures.map((f) => f.name);
const OVERFLOW_ROWS_EXPECTED: Readonly<Record<string, number>> = {
  "d6c-overflow-1024-wal": 8,
  "d6c-overflow-4096-nowal": 7,
  "d6c-overflow-512-freelist-nowal": 4,
  "d6c-overflow-65536-nowal": 2,
  "d6c-overflow-wal-uncommitted": 5,
};
const ROWID_COUNTS: Readonly<Record<string, number>> = {
  "d6c-overflow-1024-wal": 10,
  "d6c-overflow-4096-nowal": 9,
  "d6c-overflow-512-freelist-nowal": 6,
  "d6c-overflow-65536-nowal": 4,
  "d6c-overflow-wal-uncommitted": 5,
  "d6c-rowid-extremes-wal": 28,
  "d6c-deep-tree-512-nowal": 6000,
  "d6c-deep-tree-1024-wal": 9000,
  "d6c-without-rowid-nowal": 20,
  "d6c-schema-interior-wal": 20,
  "d6c-schema-interior-nowal": 20,
};
const PAGE_COUNTS: Readonly<Record<string, number>> = {
  "d6c-overflow-1024-wal": 66,
  "d6c-overflow-4096-nowal": 39,
  "d6c-overflow-512-freelist-nowal": 240,
  "d6c-overflow-65536-nowal": 8,
  "d6c-overflow-wal-uncommitted": 17,
  "d6c-rowid-extremes-wal": 2,
  "d6c-deep-tree-512-nowal": 260,
  "d6c-deep-tree-1024-wal": 190,
  "d6c-without-rowid-nowal": 36,
  "d6c-schema-interior-wal": 125,
  "d6c-schema-interior-nowal": 125,
};

describe("A. oracle integrity", () => {
  test("the oracle has its pinned hash and refers to the accepted D6-C1 manifest", () => {
    assert.equal(sha256(oracleBytes), ORACLE_SHA256);
    assert.equal(sha256(manifestBytes), D6C1_MANIFEST_SHA256);
    assert.equal(oracle.d6c1Manifest.sha256, D6C1_MANIFEST_SHA256);
    assert.equal(oracle.originalFiles.unchanged, true);
    assert.equal(oracle.environment.node, "v22.23.5");
    assert.equal(oracle.environment.sqliteFromSql, "3.54.1");
  });

  test("the oracle covers the 11 fixtures, with the manifest's file hashes", () => {
    assert.deepEqual(FIXTURES, manifest.fixtures.map((f) => f.name));
    assert.equal(FIXTURES.length, 11);
    for (const f of oracle.fixtures) {
      const m = manifestFixture(f.name);
      assert.deepEqual(f.fixtureFiles, m.files, f.name);
    }
  });
});

describe("B. page source: N and S equal SQLite's", () => {
  test("all 11 fixtures", () => {
    for (const name of FIXTURES) {
      const f = oracleFixture(name);
      const source = sourceFor(name);
      assert.equal(source.databaseSize.pageCount, f.sqlite.pageCount, name);
      assert.equal(source.pageSize, f.sqlite.pageSize, name);
      assert.equal(f.sqlite.pageCount, PAGE_COUNTS[name], name);
    }
  });
});

describe("C. B-tree pages: table trees parse with SQLite's type and cell count; index trees are refused", () => {
  test("every tree page of every fixture", () => {
    let tablePages = 0;
    let indexPages = 0;
    for (const name of FIXTURES) {
      const f = oracleFixture(name);
      const source = sourceFor(name);
      for (const tree of f.sqlite.trees) {
        for (const pageno of tree.pageOrder) {
          const row = f.sqlite.dbstat.find((r) => r.pageno === pageno);
          if (row === undefined) throw new Error(`${name}: page ${String(pageno)} missing from dbstat`);
          if (tree.kind === "table") {
            const page = expectValue(readTableBtreePage(source, pageno));
            assert.equal(page.header.pageType, row.pagetype === "internal" ? 5 : 13, `${name} page ${String(pageno)}`);
            assert.equal(page.header.cellCount, row.ncell, `${name} page ${String(pageno)}`);
            tablePages += 1;
          } else {
            assert.equal(expectReason(readTableBtreePage(source, pageno)), "index_btree_page_unsupported", `${name} page ${String(pageno)}`);
            indexPages += 1;
          }
        }
      }
    }
    assert.equal(indexPages, 74);
    summary.push(`C: ${String(tablePages)} table-tree pages parsed with SQLite's type and cell count; ${String(indexPages)} index-tree pages refused`);
  });
});

describe("D. interior children equal SQLite's ordered children", () => {
  test("every interior page of every table tree", () => {
    let interiors = 0;
    for (const name of FIXTURES) {
      const f = oracleFixture(name);
      const source = sourceFor(name);
      for (const tree of f.sqlite.trees.filter((t) => t.kind === "table")) {
        for (const expected of tree.interiorChildren) {
          const page = expectValue(readTableBtreePage(source, expected.parentPage));
          const actual = [...page.cells.map((c) => (c.kind === "table-interior" ? c.leftChild : -1)), page.header.rightMostPointer];
          assert.deepEqual(actual, expected.childPages, `${name} page ${String(expected.parentPage)}`);
          interiors += 1;
        }
      }
    }
    summary.push(`D: ${String(interiors)} interior pages' children equal SQLite's`);
  });
});

describe("E. rowid search: every SQLite rowid, on SQLite's leaf, through its dbstat path", () => {
  test("control_rows in all 11 fixtures", () => {
    let total = 0;
    for (const name of FIXTURES) {
      const f = oracleFixture(name);
      const source = sourceFor(name);
      const tree = treeOf(f, "control_rows");
      const rows = f.sqlite.controlRows.rows;
      assert.equal(rows.length, ROWID_COUNTS[name], name);
      for (const row of rows) {
        const expectedPath = ancestry(f, tree, row.leafPage);
        const result = expectValue(searchRowid(source, tree.rootPage, BigInt(row.rowid)));
        assert.equal(result.cell.rowid, BigInt(row.rowid));
        assert.equal(result.leafPage, row.leafPage, `${name} rowid ${row.rowid}`);
        assert.equal(result.cell.index, row.cellIndex, `${name} rowid ${row.rowid}`);
        assert.deepEqual(result.path, expectedPath, `${name} rowid ${row.rowid}`);
      }
      total += rows.length;
    }
    assert.equal(total, 15122);
    summary.push(`E: ${String(total)} control_rows rowids found on SQLite's leaf and cell, through SQLite's path`);
  });

  test("E2. sqlite_schema rowids from root page 1 (page 1 interior)", () => {
    let total = 0;
    for (const name of ["d6c-schema-interior-wal", "d6c-schema-interior-nowal"]) {
      const f = oracleFixture(name);
      const source = sourceFor(name);
      const tree = treeOf(f, "sqlite_schema");
      assert.equal(tree.rootPage, 1);
      for (const row of f.sqlite.schemaRows.rows) {
        const result = expectValue(searchRowid(source, 1, BigInt(row.rowid)));
        assert.equal(result.leafPage, row.leafPage, `${name} schema rowid ${row.rowid}`);
        assert.equal(result.cell.index, row.cellIndex);
        assert.deepEqual(result.path, ancestry(f, tree, row.leafPage));
      }
      total += f.sqlite.schemaRows.rows.length;
    }
    assert.equal(total, 208);
    summary.push(`E2: ${String(total)} sqlite_schema rowids found from page 1`);
  });
});

describe("F. rowids absent from SQLite's answer are row_not_found", () => {
  test("probes in all 11 fixtures", () => {
    let total = 0;
    for (const name of FIXTURES) {
      const f = oracleFixture(name);
      const source = sourceFor(name);
      const tree = treeOf(f, "control_rows");
      const present = new Set(f.sqlite.controlRows.rows.map((r) => BigInt(r.rowid)));
      const ids = [...present].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
      const min = ids[0] ?? 0n;
      const max = ids[ids.length - 1] ?? 0n;
      const probes: bigint[] = [0n, -1n, INT64_MIN, INT64_MAX];
      if (min > INT64_MIN) probes.push(min - 1n);
      if (max < INT64_MAX) probes.push(max + 1n);
      if (name === "d6c-overflow-512-freelist-nowal") probes.push(2n, 5n);
      if (name === "d6c-overflow-wal-uncommitted") for (let id = 1001n; id <= 1060n; id += 1n) probes.push(id);
      if (name === "d6c-rowid-extremes-wal") for (const id of ids) probes.push(id - 1n, id + 1n);
      if (name.startsWith("d6c-deep-tree")) for (let k = 0n; k < 100n; k += 1n) probes.push(3n * k + 2n);
      const unique = [...new Set(probes)].filter((r) => r >= INT64_MIN && r <= INT64_MAX && !present.has(r));
      for (const rowid of unique) {
        assert.equal(expectReason(searchRowid(source, tree.rootPage, rowid)), "row_not_found", `${name} rowid ${String(rowid)}`);
      }
      total += unique.length;
      summary.push(`F: ${name}: ${String(unique.length)} absent rowids not found`);
    }
    summary.push(`F: ${String(total)} absent rowids in total`);
  });
});

describe("G. leaf cells: payload size, local size and first overflow page equal SQLite's", () => {
  test("G. control_rows rows in all 11 fixtures", () => {
    let overflowRowsTotal = 0;
    for (const name of FIXTURES) {
      const f = oracleFixture(name);
      const cache = new Map<number, TableBtreePage>();
      let overflowRows = 0;
      for (const row of f.sqlite.controlRows.rows) {
        const cell = cellFor(name, cache, row);
        assert.equal(cell.rowid, BigInt(row.rowid));
        assert.equal(cell.payloadSize, BigInt(row.payloadSize), `${name} rowid ${row.rowid} payload`);
        assert.equal(cell.localPayloadLength, row.localSize, `${name} rowid ${row.rowid} local`);
        assert.equal(cell.overflowPage, row.overflowPages[0] ?? null, `${name} rowid ${row.rowid} first overflow page`);
        if (row.overflowPages.length > 0) overflowRows += 1;
      }
      assert.equal(overflowRows, OVERFLOW_ROWS_EXPECTED[name] ?? 0, name);
      overflowRowsTotal += overflowRows;
    }
    assert.equal(overflowRowsTotal, 26);
    summary.push(`G: all control_rows cells match; ${String(overflowRowsTotal)} rows with overflow`);
  });

  test("G2. sqlite_schema rows in all 11 fixtures; only t_long_sql overflows (8 pages) in F10 and F11", () => {
    for (const name of FIXTURES) {
      const f = oracleFixture(name);
      const cache = new Map<number, TableBtreePage>();
      const overflowing: OracleSchemaRow[] = [];
      for (const row of f.sqlite.schemaRows.rows) {
        const cell = cellFor(name, cache, row);
        assert.equal(cell.payloadSize, BigInt(row.payloadSize), `${name} schema ${row.name} payload`);
        assert.equal(cell.localPayloadLength, row.localSize, `${name} schema ${row.name} local`);
        assert.equal(cell.overflowPage, row.overflowPages[0] ?? null, `${name} schema ${row.name} first overflow page`);
        if (row.overflowPages.length > 0) overflowing.push(row);
      }
      if (name.startsWith("d6c-schema-interior")) {
        assert.deepEqual(overflowing.map((r) => [r.name, r.overflowPages.length]), [["t_long_sql", 8]], name);
      } else {
        assert.equal(overflowing.length, 0, name);
      }
    }
    summary.push("G2: all sqlite_schema cells match; t_long_sql is the only overflowing schema row (8 pages) in each schema fixture");
  });

  test("P = X rows: no overflow pages and local size = payload size = U - 35", () => {
    for (const [name, usable] of [
      ["d6c-overflow-1024-wal", 1024],
      ["d6c-overflow-4096-nowal", 4096],
      ["d6c-overflow-65536-nowal", 65536],
    ] as const) {
      const row = oracleFixture(name).sqlite.controlRows.rows.find((r) => r.rowid === "1");
      if (row === undefined) throw new Error(`${name}: no row 1`);
      assert.equal(row.payloadSize, usable - 35, name);
      assert.deepEqual(row.overflowPages, [], name);
      assert.equal(row.overflowBytes, 0, name);
      assert.equal(row.localSize, row.payloadSize, name);
    }
    summary.push("P = X: rows 1 of F1, F2 and F4 have no overflow pages (local = P = U - 35)");
  });
});

describe("H. generator facts against SQLite's answers", () => {
  test("payload, local size, overflow page count, blob offset and location, and blob hashes", () => {
    let compared = 0;
    for (const name of Object.keys(OVERFLOW_ROWS_EXPECTED)) {
      const f = oracleFixture(name);
      const m = manifestFixture(name);
      const facts = m.generatorFacts.rows ?? m.generatorFacts.committedRows ?? [];
      for (const fact of facts) {
        const row = f.sqlite.controlRows.rows.find((r) => r.rowid === fact.id);
        if (fact.deleted === true) {
          assert.equal(row, undefined, `${name} row ${fact.id} was deleted`);
          continue;
        }
        if (row === undefined) throw new Error(`${name}: SQLite has no row ${fact.id}`);
        const e = fact.revision6Expectation;
        assert.equal(row.payloadSize, e.payloadSize, `${name} row ${fact.id} P`);
        assert.equal(row.localSize, e.local, `${name} row ${fact.id} local`);
        assert.equal(row.overflowPages.length, e.overflowPages, `${name} row ${fact.id} overflow pages`);
        assert.equal(row.blobOffset, e.blobOffset, `${name} row ${fact.id} blob offset`);
        assert.equal(row.blobLength, e.blobLength, `${name} row ${fact.id} blob length`);
        assert.equal(row.location, e.location, `${name} row ${fact.id} location`);
        assert.equal(row.bodySha256, fact.insertedBodySha256, `${name} row ${fact.id} blob hash`);
        compared += 1;
      }
    }
    assert.equal(compared, 34);
    summary.push(`H: ${String(compared)} rows: generator facts equal SQLite's answers; deleted F3 rows 2 and 5 absent`);
  });
});

describe("I. overflow page totals equal D6-C1's recorded totals", () => {
  test("control_rows in F1-F5 and sqlite_schema in F10-F11", () => {
    for (const name of FIXTURES) {
      const f = oracleFixture(name);
      const m = manifestFixture(name);
      const count = (schemaName: string): number =>
        treeOf(f, schemaName).overflowGroups.reduce((sum, g) => sum + g.pages.length, 0);
      assert.equal(count("control_rows"), m.sqliteEvidence.tables["control_rows"]?.overflowPages, name);
      assert.equal(count("sqlite_schema"), m.sqliteEvidence.schema.overflowPages, name);
    }
    summary.push("I: overflow page totals equal D6-C1's (60, 32, 156, 4, 10; schema 8 and 8)");
  });
});

describe("D6-C2 summary", () => {
  test("summary", () => {
    for (const line of summary) console.log(`  ${line}`);
  });
});
