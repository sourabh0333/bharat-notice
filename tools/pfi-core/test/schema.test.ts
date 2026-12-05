import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { lookupTable, walkSchema, type TableLookup } from "../src/schema.ts";
import { claimPage, emptyLedger, traceRow, type PageLedger } from "../src/ownership.ts";
import { createPageSource, type PageSource } from "../src/page-source.ts";
import { readTableBtreePage } from "../src/btree.ts";
import { expectReason, expectValue } from "./helpers.ts";
import {
  NULL,
  buildSchemaDatabase,
  encodeValues,
  int,
  leafCellBytes,
  schemaRecord,
  text,
  type Cell,
  type PageSpec,
} from "./schema-builder.ts";

function sourceOf(pageCount: number, pages: Readonly<Record<number, PageSpec>>): PageSource {
  return expectValue(createPageSource(buildSchemaDatabase({ pageCount, pages }), null));
}

const row = (rowid: number, payload: Uint8Array, extra: Partial<Cell> = {}): Cell => ({ rowid: BigInt(rowid), payload, ...extra });
const emptyRoot: PageSpec = { kind: "type-only", type: 13 };

function lookup(source: PageSource, name: string, ledger: PageLedger = emptyLedger()): TableLookup {
  return expectValue(lookupTable(source, name, ledger));
}

function lookupReason(source: PageSource, name: string, ledger: PageLedger = emptyLedger()): string {
  return expectReason(lookupTable(source, name, ledger));
}

// ---------------------------------------------------------------------------

describe("lookupTable: a single-leaf schema", () => {
  const source = sourceOf(4, {
    1: {
      kind: "leaf",
      cells: [
        row(1, schemaRecord("table", "alpha", "alpha", 2, "CREATE TABLE alpha(x)")),
        row(2, schemaRecord("index", "alpha_idx", "alpha", 3, "CREATE INDEX alpha_idx ON alpha(x)")),
        row(3, schemaRecord("view", "v", "v", 0, "CREATE VIEW v AS SELECT 1")),
        row(4, schemaRecord("table", "beta", "beta", 4, "CREATE TABLE beta(y)")),
      ],
    },
    2: emptyRoot,
    3: { kind: "type-only", type: 10 },
    4: emptyRoot,
  });

  test("finds a table: root page, its type, the schema row, the row count and the ledger", () => {
    const found = lookup(source, "alpha");
    assert.deepEqual(
      { rootPage: found.rootPage, rootPageType: found.rootPageType, schemaRowid: found.schemaRowid, schemaLeafPage: found.schemaLeafPage, schemaCellIndex: found.schemaCellIndex, schemaRowCount: found.schemaRowCount },
      { rootPage: 2, rootPageType: 13, schemaRowid: 1n, schemaLeafPage: 1, schemaCellIndex: 0, schemaRowCount: 4 },
    );
    assert.deepEqual(found.ledger.claims, [
      { pageNumber: 1, role: "table-leaf", treeRoot: 1, position: { kind: "root" }, cellCount: 4 },
      { pageNumber: 2, role: "table-leaf", treeRoot: 2, position: { kind: "root" }, cellCount: 0 },
    ]);
    assert.equal(lookup(source, "beta").rootPage, 4);
  });

  test("G3: case, prefixes and trailing spaces do not match", () => {
    for (const name of ["Alpha", "ALPHA", "alph", "alphab", "alpha ", " alpha"]) {
      assert.equal(lookupReason(source, name), "schema_table_not_found", name);
    }
  });

  test("only rows of type 'table' match: an index or view with the exact name is not found", () => {
    assert.equal(lookupReason(source, "alpha_idx"), "schema_table_not_found");
    assert.equal(lookupReason(source, "v"), "schema_table_not_found");
  });

  test("results are frozen; the lookup result holds no names; failure details do not repeat the name", () => {
    const found = lookup(source, "alpha");
    assert.equal(Object.isFrozen(found), true);
    assert.deepEqual(Object.keys(found).sort(), ["ledger", "rootPage", "rootPageType", "schemaCellIndex", "schemaLeafPage", "schemaRowCount", "schemaRowid"]);
    const missing = lookupTable(source, "secret_name", emptyLedger());
    assert.equal(missing.ok, false);
    if (!missing.ok) assert.equal(missing.detail.includes("secret_name"), false);
  });

  test("walkSchema: every row's identity, in order, frozen, with only rowid, leafPage and cellIndex", () => {
    const walk = expectValue(walkSchema(source, emptyLedger()));
    assert.deepEqual(walk.rows, [
      { rowid: 1n, leafPage: 1, cellIndex: 0 },
      { rowid: 2n, leafPage: 1, cellIndex: 1 },
      { rowid: 3n, leafPage: 1, cellIndex: 2 },
      { rowid: 4n, leafPage: 1, cellIndex: 3 },
    ]);
    assert.equal(Object.isFrozen(walk), true);
    assert.equal(Object.isFrozen(walk.rows), true);
    for (const r of walk.rows) {
      assert.equal(Object.isFrozen(r), true);
      assert.deepEqual(Object.keys(r), ["rowid", "leafPage", "cellIndex"]);
    }
    assert.deepEqual(walk.ledger.claims, [{ pageNumber: 1, role: "table-leaf", treeRoot: 1, position: { kind: "root" }, cellCount: 4 }]);
  });
});

describe("lookupTable: G3 UTF-8 bytes, no normalisation, invalid input", () => {
  const source = sourceOf(5, {
    1: {
      kind: "leaf",
      cells: [
        row(1, schemaRecord("table", "inbøx", "inbøx", 2, null)),
        row(2, schemaRecord("table", "收件箱", "收件箱", 3, null)),
        row(3, schemaRecord("table", "\u{1F4E5}inbox", "\u{1F4E5}inbox", 4, null)),
        row(4, schemaRecord("table", "café", "café", 5, null)),
      ],
    },
    2: emptyRoot,
    3: emptyRoot,
    4: emptyRoot,
    5: emptyRoot,
  });

  test("2-, 3- and 4-byte UTF-8 names are found by exact bytes", () => {
    assert.equal(lookup(source, "inbøx").rootPage, 2);
    assert.equal(lookup(source, "收件箱").rootPage, 3);
    assert.equal(lookup(source, "\u{1F4E5}inbox").rootPage, 4);
  });

  test("NFC and NFD forms: only the exact stored form matches (no normalisation)", () => {
    assert.equal(lookup(source, "café").rootPage, 5);
    assert.equal(lookupReason(source, "café"), "schema_table_not_found");
  });

  test("an unpaired high or low surrogate, or an empty name, is invalid_argument", () => {
    assert.equal(lookupReason(source, "\ud800abc"), "invalid_argument");
    assert.equal(lookupReason(source, "abc\ud800"), "invalid_argument");
    assert.equal(lookupReason(source, "abc\udc00"), "invalid_argument");
    assert.equal(lookupReason(source, ""), "invalid_argument");
  });
});

describe("lookupTable: duplicates and other row types", () => {
  test("two table rows with the exact name are schema_table_ambiguous", () => {
    const source = sourceOf(3, {
      1: { kind: "leaf", cells: [row(1, schemaRecord("table", "dup", "dup", 2, null)), row(2, schemaRecord("table", "dup", "dup", 3, null))] },
      2: emptyRoot,
      3: emptyRoot,
    });
    assert.equal(lookupReason(source, "dup"), "schema_table_ambiguous");
  });

  test("a trigger with the same name as a table does not count", () => {
    const source = sourceOf(2, {
      1: { kind: "leaf", cells: [row(1, schemaRecord("table", "t", "t", 2, null)), row(2, schemaRecord("trigger", "t", "t", 0, "CREATE TRIGGER t ..."))] },
      2: emptyRoot,
    });
    assert.equal(lookup(source, "t").rootPage, 2);
  });
});

describe("lookupTable: every schema row is checked, also after a match", () => {
  const withRow = (bad: Uint8Array): PageSource =>
    sourceOf(2, {
      1: { kind: "leaf", cells: [row(1, schemaRecord("table", "first", "first", 2, null)), row(2, bad)] },
      2: emptyRoot,
    });

  test("a later row with 4 columns is schema_row_invalid, after the match was found", () => {
    assert.equal(lookupReason(withRow(encodeValues([text("table"), text("x"), text("x"), int(2)])), "first"), "schema_row_invalid");
  });

  test("an integer name, a text rootpage, or a blob sql is schema_row_invalid", () => {
    assert.equal(lookupReason(withRow(encodeValues([text("table"), int(5), text("x"), int(2), NULL])), "first"), "schema_row_invalid");
    assert.equal(lookupReason(withRow(encodeValues([text("table"), text("x"), text("x"), text("2"), NULL])), "first"), "schema_row_invalid");
    assert.equal(lookupReason(withRow(encodeValues([text("table"), text("x"), text("x"), int(2), { kind: "blob", length: 3 }])), "first"), "schema_row_invalid");
  });

  test("a NULL sql is accepted", () => {
    assert.equal(lookup(withRow(schemaRecord("index", "sqlite_autoindex_x_1", "x", 2, null)), "first").rootPage, 2);
  });

  test("a record failure in any row is passed on (reserved serial type)", () => {
    assert.equal(lookupReason(withRow(Uint8Array.from([0x03, 0x0b, 0x00])), "first"), "reserved_serial_type");
  });

  test("walkSchema applies the same row checks", () => {
    assert.equal(expectReason(walkSchema(withRow(encodeValues([text("table"), text("x"), text("x"), int(2)])), emptyLedger())), "schema_row_invalid");
  });
});

describe("lookupTable: the matched table's root page", () => {
  const source = sourceOf(5, {
    1: {
      kind: "leaf",
      cells: [
        row(1, schemaRecord("table", "z0", "z0", 0, null)),
        row(2, schemaRecord("table", "z1", "z1", 1, null)),
        row(3, schemaRecord("table", "zN", "zN", 6, null)),
        row(4, schemaRecord("table", "zi", "zi", 3, null)),
        row(5, schemaRecord("table", "zf", "zf", 4, null)),
        row(6, schemaRecord("table", "ok", "ok", 2, null)),
      ],
    },
    2: emptyRoot,
    3: { kind: "type-only", type: 10 },
    5: emptyRoot,
  });

  test("rootpage 0, 1 or N + 1 is schema_root_out_of_range", () => {
    for (const name of ["z0", "z1", "zN"]) assert.equal(lookupReason(source, name), "schema_root_out_of_range", name);
  });

  test("a root of type 10 (WITHOUT ROWID) and a root that is not a B-tree page use the existing reasons", () => {
    assert.equal(lookupReason(source, "zi"), "index_btree_page_unsupported");
    assert.equal(lookupReason(source, "zf"), "invalid_btree_page_type");
    assert.equal(lookup(source, "ok").rootPage, 2);
  });
});

// ---------------------------------------------------------------------------

describe("G4: walking an interior schema tree", () => {
  const leafRows = (rowids: number[], names: string[]): PageSpec => ({
    kind: "leaf",
    cells: rowids.map((r, i) => row(r, schemaRecord("table", names[i] ?? `t${String(r)}`, names[i] ?? `t${String(r)}`, 5, null))),
  });
  const source = sourceOf(5, {
    1: { kind: "interior", cells: [{ child: 2, key: 10n }, { child: 3, key: 20n }], rightMost: 4 },
    2: leafRows([1, 2, 3], ["a1", "a2", "a3"]),
    3: leafRows([11, 12], ["b1", "b2"]),
    4: leafRows([21, 22], ["c1", "c2"]),
    5: emptyRoot,
  });

  test("rows in key order; positions: left children of cells 0 and 1, then the right-most pointer", () => {
    const walk = expectValue(walkSchema(source, emptyLedger()));
    assert.deepEqual(
      walk.rows.map((r) => [r.rowid, r.leafPage, r.cellIndex]),
      [
        [1n, 2, 0], [2n, 2, 1], [3n, 2, 2], [11n, 3, 0], [12n, 3, 1], [21n, 4, 0], [22n, 4, 1],
      ],
    );
    assert.deepEqual(walk.ledger.claims, [
      { pageNumber: 1, role: "table-interior", treeRoot: 1, position: { kind: "root" }, cellCount: 2 },
      { pageNumber: 2, role: "table-leaf", treeRoot: 1, position: { kind: "left-child", parentPage: 1, cellIndex: 0 }, cellCount: 3 },
      { pageNumber: 3, role: "table-leaf", treeRoot: 1, position: { kind: "left-child", parentPage: 1, cellIndex: 1 }, cellCount: 2 },
      { pageNumber: 4, role: "table-leaf", treeRoot: 1, position: { kind: "right-most", parentPage: 1 }, cellCount: 2 },
    ]);
  });

  test("a row below an interior page 1 is found", () => {
    const found = lookup(source, "b1");
    assert.deepEqual([found.rootPage, found.schemaRowid, found.schemaLeafPage, found.schemaCellIndex, found.schemaRowCount], [5, 11n, 3, 0, 7]);
  });

  test("walking twice with the same ledger repeats identical claims (one visited set per walk)", () => {
    const first = expectValue(walkSchema(source, emptyLedger()));
    const second = expectValue(walkSchema(source, first.ledger));
    assert.equal(second.ledger, first.ledger);
  });

  test("a leaf rowid above its inherited upper bound is key_outside_bounds", () => {
    const bad = sourceOf(5, { ...{ 1: { kind: "interior", cells: [{ child: 2, key: 10n }, { child: 3, key: 20n }], rightMost: 4 } as PageSpec }, 2: leafRows([1], ["a1"]), 3: leafRows([11, 25], ["b1", "b2"]), 4: leafRows([30], ["c1"]), 5: emptyRoot });
    assert.equal(expectReason(walkSchema(bad, emptyLedger())), "key_outside_bounds");
  });

  test("an interior page with 0 cells is empty_interior_page (D19)", () => {
    const bad = sourceOf(2, { 1: { kind: "interior", cells: [], rightMost: 2 }, 2: leafRows([1], ["a1"]) });
    assert.equal(expectReason(walkSchema(bad, emptyLedger())), "empty_interior_page");
  });

  test("a page reached twice is btree_cycle, even when its second arrival would also break its bounds", () => {
    // Page 2 (rowid 5) is the left child of cell 0 (bounds up to 10) and the right-most child (bounds above 10).
    const bad = sourceOf(2, { 1: { kind: "interior", cells: [{ child: 2, key: 10n }], rightMost: 2 }, 2: leafRows([5], ["a1"]) });
    assert.equal(expectReason(walkSchema(bad, emptyLedger())), "btree_cycle");
  });

  test("a page reached through two cells of the same parent is btree_cycle", () => {
    const bad = sourceOf(3, { 1: { kind: "interior", cells: [{ child: 2, key: 10n }, { child: 2, key: 20n }], rightMost: 3 }, 2: leafRows([5], ["a1"]), 3: leafRows([25], ["c1"]) });
    assert.equal(expectReason(walkSchema(bad, emptyLedger())), "btree_cycle");
  });
});

describe("G8 and R3: schema rows with overflow", () => {
  test("a long sql in overflow: the chain is followed and claimed; the sql is never compared", () => {
    // Header 7 bytes; P = 7 + 5 + 4 + 4 + 1 + 979 = 1000: local 39, overflow pages of 508 and 453.
    const long = schemaRecord("table", "long", "long", 2, "s".repeat(979));
    assert.equal(long.length, 1000);
    const source = sourceOf(5, {
      1: { kind: "leaf", cells: [row(1, long, { localLength: 39, overflowPages: [3, 4] }), row(2, schemaRecord("table", "short", "short", 5, null))] },
      2: emptyRoot,
      5: emptyRoot,
    });
    const walk = expectValue(walkSchema(source, emptyLedger()));
    const overflow = walk.ledger.claims.filter((c) => c.role === "overflow");
    assert.deepEqual(
      overflow.map((c) => (c.role === "overflow" ? [c.pageNumber, c.owner.leafPage, c.owner.cellIndex, c.sequence] : [])),
      [[3, 1, 0, 1], [4, 1, 0, 2]],
    );
    assert.equal(lookup(source, "short").rootPage, 5);
    assert.equal(lookup(source, "long").rootPage, 2);
  });

  test("a name crossing the local part and two overflow pages is compared piece by piece", () => {
    // name 1200 bytes; header 7; P = 7 + 5 + 1200 + 1 + 1 = 1214: local 198, overflow pages of 508 and 508.
    // The name occupies payload [12, 1212): local [12, 198), page 3 [198, 706), page 4 [706, 1212).
    const name = `${"n".repeat(1199)}A`;
    const payload = schemaRecord("table", name, "x", 2, null);
    assert.equal(payload.length, 1214);
    const source = sourceOf(4, {
      1: { kind: "leaf", cells: [row(1, payload, { localLength: 198, overflowPages: [3, 4] })] },
      2: emptyRoot,
    });
    assert.equal(lookup(source, name).rootPage, 2);
    assert.equal(lookupReason(source, `${"n".repeat(1199)}B`), "schema_table_not_found");
    assert.equal(lookupReason(source, `m${"n".repeat(1198)}A`), "schema_table_not_found");
    assert.equal(lookupReason(source, "n".repeat(1199)), "schema_table_not_found");
  });
});

describe("G4: interior cells hold no records (decoys in valid free space)", () => {
  // Page 1 (S = U = 512): B-tree header at 100-111 (type 5, first freeblock 405,
  // 2 cells, content start 400, 0 fragmented bytes, right-most 4); pointers at
  // 112-115; unallocated region 116-399 (decoy B at 200); cell 0 at 400-404
  // (child 2, key 10); freeblock 405-506 (next 0, size 102; decoy A from 409);
  // cell 1 at 507-511 (child 3, key 20).
  const decoy = (rowid: number, name: string): Uint8Array => {
    const payload = schemaRecord("table", name, name, 6, "x");
    return leafCellBytes({ rowid: BigInt(rowid), payload, localLength: payload.length - 1, overflowPages: [6] });
  };
  const decoyA = decoy(99, "t_decoy");
  const decoyB = decoy(98, "t_decoy2");
  const leaf = (from: number): PageSpec => ({
    kind: "leaf",
    cells: Array.from({ length: 10 }, (_, i) => {
      const r = from + i;
      return row(r, r === 15 ? schemaRecord("table", "t_real", "t_real", 5, null) : schemaRecord("view", `v${String(r)}`, `v${String(r)}`, 0, null));
    }),
  });
  const database = (withDecoys: boolean): PageSource =>
    sourceOf(6, {
      1: {
        kind: "interior-layout",
        cells: [
          { child: 2, key: 10n, offset: 400 },
          { child: 3, key: 20n, offset: 507 },
        ],
        rightMost: 4,
        freeblock: { offset: 405, size: 102, contents: withDecoys ? decoyA : new Uint8Array(decoyA.length) },
        unallocated: [{ offset: 200, bytes: withDecoys ? decoyB : new Uint8Array(decoyB.length) }],
      },
      2: leaf(1),
      3: leaf(11),
      4: leaf(21),
      5: emptyRoot,
      6: emptyRoot,
    });

  function results(source: PageSource): unknown {
    const walk = expectValue(walkSchema(source, emptyLedger()));
    const real = lookup(source, "t_real");
    return {
      rows: walk.rows.map((r) => [r.rowid, r.leafPage, r.cellIndex]),
      decoyA: lookupReason(source, "t_decoy"),
      decoyB: lookupReason(source, "t_decoy2"),
      real: [real.rootPage, real.schemaRowid, real.schemaLeafPage, real.schemaCellIndex, real.schemaRowCount],
      claims: real.ledger.claims,
    };
  }

  test("page 1 parses with the intended layout; the decoys lie outside every cell", () => {
    const page = expectValue(readTableBtreePage(database(true), 1));
    assert.deepEqual(page.cells.map((c) => (c.kind === "table-interior" ? [c.leftChild, c.key, c.offset, c.length] : [])), [
      [2, 10n, 400, 5],
      [3, 20n, 507, 5],
    ]);
    assert.deepEqual([page.header.firstFreeblock, page.header.fragmentedBytes, page.header.contentAreaStart], [405, 0, 400]);
    assert.equal(409 + decoyA.length <= 507, true, "decoy A inside the freeblock's contents");
    assert.equal(200 >= 116 && 200 + decoyB.length <= 400, true, "decoy B inside the unallocated region");
  });

  test("only the 30 leaf rows; neither decoy is found; t_real is; no claim for the decoys' overflow page", () => {
    const r = results(database(true)) as {
      readonly rows: unknown[];
      readonly decoyA: string;
      readonly decoyB: string;
      readonly real: unknown[];
      readonly claims: readonly { readonly pageNumber: number }[];
    };
    assert.deepEqual(
      r.rows,
      Array.from({ length: 30 }, (_, i) => [BigInt(i + 1), 2 + Math.floor(i / 10), i % 10]),
    );
    assert.equal(r.decoyA, "schema_table_not_found");
    assert.equal(r.decoyB, "schema_table_not_found");
    assert.deepEqual(r.real, [5, 15n, 3, 4, 30]);
    assert.deepEqual(r.claims, [
      { pageNumber: 1, role: "table-interior", treeRoot: 1, position: { kind: "root" }, cellCount: 2 },
      { pageNumber: 2, role: "table-leaf", treeRoot: 1, position: { kind: "left-child", parentPage: 1, cellIndex: 0 }, cellCount: 10 },
      { pageNumber: 3, role: "table-leaf", treeRoot: 1, position: { kind: "left-child", parentPage: 1, cellIndex: 1 }, cellCount: 10 },
      { pageNumber: 4, role: "table-leaf", treeRoot: 1, position: { kind: "right-most", parentPage: 1 }, cellCount: 10 },
      { pageNumber: 5, role: "table-leaf", treeRoot: 5, position: { kind: "root" }, cellCount: 0 },
    ]);
    assert.equal(r.claims.some((c) => c.pageNumber === 6), false);
  });

  test("the same database with the decoy bytes zeroed gives identical results", () => {
    assert.deepEqual(results(database(false)), results(database(true)));
  });
});

describe("lookupTable: the shared ownership ledger", () => {
  const source = sourceOf(2, {
    1: { kind: "leaf", cells: [row(1, schemaRecord("table", "alpha", "alpha", 2, null))] },
    2: { kind: "leaf", cells: [row(7, encodeValues([NULL, text("x")]))] },
  });

  test("a root page already claimed as an overflow page is page_role_conflict", () => {
    const ledger = expectValue(claimPage(emptyLedger(), { pageNumber: 2, role: "overflow", owner: { leafPage: 9, cellIndex: 0, cellOffset: 0, rowid: 1n }, sequence: 1 }));
    assert.equal(lookupReason(source, "alpha", ledger), "page_role_conflict");
  });

  test("page 1 already claimed in another tree is page_owner_conflict", () => {
    const ledger = expectValue(claimPage(emptyLedger(), { pageNumber: 1, role: "table-leaf", treeRoot: 7, position: { kind: "left-child", parentPage: 7, cellIndex: 0 }, cellCount: 1 }));
    assert.equal(lookupReason(source, "alpha", ledger), "page_owner_conflict");
  });

  test("tracing a row of the table afterwards claims the same root identically", () => {
    const found = lookup(source, "alpha");
    const traced = expectValue(traceRow(source, found.rootPage, 7n, found.ledger));
    assert.deepEqual(traced.ledger.claims, found.ledger.claims);
    assert.equal(lookup(source, "alpha", found.ledger).ledger, found.ledger);
  });
});
