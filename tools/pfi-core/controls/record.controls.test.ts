// Record-decoding controls: src/record.ts against the accepted fixtures and
// SQLite's answers in the accepted D6-B and D6-C2 oracles. No SQLite is run.
//
// Expected values come only from the oracles:
//   - D6-C2 control_rows rows: SQLite's column types and byte lengths (label,
//     body, extra), and the derived header size, payload size and blob offset
//     that the oracle accepted through SQLite's per-leaf totals; the column
//     count (3, or 4 where extra is stored), with F10/F11 rows 1-10 as 3-column
//     records as those totals showed;
//   - D6-C2 sqlite_schema rows: SQLite's type, name, tbl_name and sql values
//     (byte lengths), and SQLite's rootpage value, compared with the decoded
//     integer (a fully independent check);
//   - D6-B: each D6-A fixture's single schema row decodes with rootpage equal
//     to SQLite's sqlite_schema.rootpage.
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
import { readOverflowChain } from "../src/overflow.ts";
import { decodeRecord, readIntegerColumn, type DecodedRecord, type RecordColumn } from "../src/record.ts";
import { expectValue } from "../test/helpers.ts";

const CONTROLS_DIR = dirname(fileURLToPath(import.meta.url));
const D6A_DIR = join(CONTROLS_DIR, "fixtures");
const D6C_DIR = join(CONTROLS_DIR, "fixtures-d6c");
const D6B_ORACLE = join(CONTROLS_DIR, "oracles", "oracle-btree.json");
const D6C2_ORACLE = join(CONTROLS_DIR, "oracles-d6c", "oracle-d6c.json");
const D6B_ORACLE_SHA256 = "dcf80354e2c57eaf3107982ff0a6e3b5bf4516c542b2eb98aeb2af8bb72acca3";
const D6C2_ORACLE_SHA256 = "b1186d5bbae13f138ba4b7dc322bed79510743222877734a1b96905589e55853";
const D6C1_MANIFEST_SHA256 = "446d63c8c95c6bd9fcf60f9f8ee0202c2818137d617c3b42161d55f0c04473b2";

interface FileRecord {
  readonly file: string;
  readonly bytes: number;
  readonly sha256: string;
}

function sha256(data: Uint8Array): string {
  return createHash("sha256").update(data).digest("hex");
}

function load(dir: string, record: FileRecord): Uint8Array {
  const data = new Uint8Array(readFileSync(join(dir, record.file)));
  if (data.length !== record.bytes || sha256(data) !== record.sha256) throw new Error(`fixture ${record.file} does not match its manifest`);
  return data;
}

function utf8Length(text: string): number {
  return new TextEncoder().encode(text).length;
}

/** Leaf cell -> chain -> decoded record. */
function decodeCell(source: PageSource, leafPage: number, cell: TableLeafCell): { readonly record: DecodedRecord; readonly integer: (c: RecordColumn) => bigint } {
  const chain = expectValue(readOverflowChain(source, leafPage, cell));
  const record = expectValue(decodeRecord(source, chain));
  return { record, integer: (c) => expectValue(readIntegerColumn(source, chain, record, c)) };
}

function column(record: DecodedRecord, index: number): RecordColumn {
  const c = record.columns[index];
  if (c === undefined) throw new Error(`no column ${String(index)}`);
  return c;
}

const summary: string[] = [];

// ---------------------------------------------------------------------------

interface OracleRowBase {
  readonly rowid: string;
  readonly leafPage: number;
  readonly cellIndex: number;
  readonly headerSize: number;
  readonly payloadSize: number;
}

interface ControlRow extends OracleRowBase {
  readonly labelBytes: number;
  readonly bodyBytes: number;
  readonly extra: "text" | "null" | null;
  readonly extraBytes: number;
  readonly recordHypothesis: string;
  readonly blobOffset: number;
}

interface SchemaRow extends OracleRowBase {
  readonly type: string;
  readonly name: string;
  readonly nameHex: string;
  readonly tblName: string;
  readonly rootpage: string;
  readonly sqlBytes: number;
}

interface D6C2Fixture {
  readonly name: string;
  readonly sqlite: {
    readonly schemaObjects: readonly { readonly rowid: string; readonly type: string }[];
    readonly controlRows: { readonly columns: number; readonly rows: readonly ControlRow[] };
    readonly schemaRows: { readonly rows: readonly SchemaRow[] };
  };
}

describe("D6-C records against SQLite's answers (D6-C2 oracle)", () => {
  const oracleBytes = readFileSync(D6C2_ORACLE);
  const oracle = JSON.parse(readFileSync(D6C2_ORACLE, "utf8")) as { readonly fixtures: readonly D6C2Fixture[] };
  const manifestBytes = readFileSync(join(D6C_DIR, "manifest.json"));
  const manifest = JSON.parse(readFileSync(join(D6C_DIR, "manifest.json"), "utf8")) as {
    readonly fixtures: readonly { readonly name: string; readonly files: { readonly main: FileRecord; readonly wal: FileRecord | null } }[];
  };

  const sourceFor = (name: string): PageSource => {
    const m = manifest.fixtures.find((f) => f.name === name);
    if (m === undefined) throw new Error(`no manifest entry for ${name}`);
    return expectValue(createPageSource(load(D6C_DIR, m.files.main), m.files.wal === null ? null : load(D6C_DIR, m.files.wal)));
  };
  const cellOf = (source: PageSource, cache: Map<number, TableBtreePage>, row: OracleRowBase): TableLeafCell => {
    let page = cache.get(row.leafPage);
    if (page === undefined) {
      page = expectValue(readTableBtreePage(source, row.leafPage));
      cache.set(row.leafPage, page);
    }
    const cell = page.cells[row.cellIndex];
    if (cell === undefined || cell.kind !== "table-leaf") throw new Error(`page ${String(row.leafPage)} cell ${String(row.cellIndex)} is not a leaf cell`);
    return cell;
  };

  test("oracle and manifest hashes", () => {
    assert.equal(sha256(oracleBytes), D6C2_ORACLE_SHA256);
    assert.equal(sha256(manifestBytes), D6C1_MANIFEST_SHA256);
    assert.equal(oracle.fixtures.length, 11);
  });

  test("control_rows: header size, payload size, column count, types, lengths and blob offset", () => {
    let records = 0;
    let threeColumnShort = 0;
    for (const f of oracle.fixtures) {
      const source = sourceFor(f.name);
      const cache = new Map<number, TableBtreePage>();
      for (const row of f.sqlite.controlRows.rows) {
        const label = `${f.name} rowid ${row.rowid}`;
        const { record } = decodeCell(source, row.leafPage, cellOf(source, cache, row));
        assert.equal(record.headerSize, row.headerSize, `${label}: header size`);
        assert.equal(record.payloadSize, row.payloadSize, `${label}: payload size`);
        const expectedColumns = row.extra === null ? 3 : row.extra === "text" ? 4 : row.recordHypothesis.startsWith("3-column") ? 3 : 4;
        assert.equal(record.columns.length, expectedColumns, `${label}: column count`);
        assert.equal(column(record, 0).kind, "null", `${label}: id (INTEGER PRIMARY KEY) stored as NULL`);
        assert.equal(column(record, 1).kind, "text", `${label}: label kind`);
        assert.equal(column(record, 1).length, row.labelBytes, `${label}: label bytes`);
        assert.equal(column(record, 2).kind, "blob", `${label}: body kind`);
        assert.equal(column(record, 2).length, row.bodyBytes, `${label}: body bytes`);
        assert.equal(column(record, 2).payloadOffset, row.blobOffset, `${label}: blob offset`);
        if (expectedColumns === 4) {
          const extra = column(record, 3);
          assert.equal(extra.kind, row.extra === "text" ? "text" : "null", `${label}: extra kind`);
          assert.equal(extra.length, row.extraBytes, `${label}: extra bytes`);
        } else if (row.extra === "null") {
          threeColumnShort += 1;
        }
        records += 1;
      }
    }
    assert.equal(records, 15122);
    assert.equal(threeColumnShort, 20);
    summary.push(`control_rows: ${String(records)} records equal SQLite's answers (header and payload sizes, column count, types, lengths, blob offset); ${String(threeColumnShort)} short 3-column records (F10/F11 rows 1-10)`);
  });

  test("sqlite_schema: five columns, SQLite's value lengths, and the rootpage integer equal to SQLite's", () => {
    let records = 0;
    let zeroRootpages = 0;
    for (const f of oracle.fixtures) {
      const source = sourceFor(f.name);
      const cache = new Map<number, TableBtreePage>();
      for (const row of f.sqlite.schemaRows.rows) {
        const label = `${f.name} schema ${row.name}`;
        const { record, integer } = decodeCell(source, row.leafPage, cellOf(source, cache, row));
        assert.equal(record.headerSize, row.headerSize, `${label}: header size`);
        assert.equal(record.payloadSize, row.payloadSize, `${label}: payload size`);
        assert.equal(record.columns.length, 5, `${label}: column count`);
        assert.deepEqual([0, 1, 2].map((i) => column(record, i).kind), ["text", "text", "text"], label);
        assert.equal(column(record, 0).length, utf8Length(row.type), `${label}: type bytes`);
        assert.equal(column(record, 1).length, row.nameHex.length / 2, `${label}: name bytes`);
        assert.equal(column(record, 2).length, utf8Length(row.tblName), `${label}: tbl_name bytes`);
        const rootpage = column(record, 3);
        assert.equal(["integer", "integer-zero", "integer-one"].includes(rootpage.kind), true, `${label}: rootpage kind`);
        assert.equal(integer(rootpage), BigInt(row.rootpage), `${label}: rootpage value`);
        if (row.rootpage === "0") {
          assert.equal(rootpage.serialType, 8, `${label}: rootpage 0 as serial type 8`);
          zeroRootpages += 1;
        }
        const sql = column(record, 4);
        assert.equal(sql.kind, "text", `${label}: sql kind`);
        assert.equal(sql.length, row.sqlBytes, `${label}: sql bytes`);
        records += 1;
      }
    }
    assert.equal(records, 220);
    assert.equal(zeroRootpages, 4);
    summary.push(`sqlite_schema: ${String(records)} records equal SQLite's answers; all ${String(records)} rootpage values equal SQLite's (${String(zeroRootpages)} stored as serial type 8)`);
  });
});

// ---------------------------------------------------------------------------

describe("D6-A schema rows against SQLite's answers (D6-B oracle)", () => {
  test("each fixture's single schema row decodes with rootpage equal to SQLite's", () => {
    const oracleBytes = readFileSync(D6B_ORACLE);
    assert.equal(sha256(oracleBytes), D6B_ORACLE_SHA256);
    const oracle = JSON.parse(readFileSync(D6B_ORACLE, "utf8")) as {
      readonly fixtures: readonly {
        readonly name: string;
        readonly status: string;
        readonly sqlite?: { readonly tableRootPage: number; readonly schema: readonly { readonly type: string; readonly name: string; readonly rootpage: number }[] };
      }[];
    };
    const manifest = JSON.parse(readFileSync(join(D6A_DIR, "manifest.json"), "utf8")) as {
      readonly controls: readonly { readonly name: string; readonly files: { readonly main: FileRecord; readonly wal: FileRecord | null } }[];
    };
    let checked = 0;
    for (const f of oracle.fixtures) {
      if (f.status !== "recorded" || f.sqlite === undefined) continue;
      const control = manifest.controls.find((c) => c.name === f.name);
      if (control === undefined) throw new Error(`${f.name}: not in the manifest`);
      const source = expectValue(createPageSource(load(D6A_DIR, control.files.main), control.files.wal === null ? null : load(D6A_DIR, control.files.wal)));
      const page1 = expectValue(readTableBtreePage(source, 1));
      assert.equal(page1.cells.length, f.sqlite.schema.length, f.name);
      assert.equal(page1.cells.length, 1, f.name);
      const cell = page1.cells[0];
      if (cell === undefined || cell.kind !== "table-leaf") throw new Error(`${f.name}: no schema cell`);
      const { record, integer } = decodeCell(source, 1, cell);
      assert.equal(record.columns.length, 5, f.name);
      assert.equal(column(record, 1).length, utf8Length(f.sqlite.schema[0]?.name ?? ""), `${f.name}: name bytes`);
      assert.equal(integer(column(record, 3)), BigInt(f.sqlite.tableRootPage), `${f.name}: rootpage`);
      checked += 1;
    }
    assert.equal(checked, 9);
    summary.push(`D6-A: ${String(checked)} schema rows decode with rootpage equal to SQLite's`);
  });
});

describe("record controls summary", () => {
  test("summary", () => {
    for (const line of summary) console.log(`  ${line}`);
  });
});
