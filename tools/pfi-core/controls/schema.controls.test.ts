// Schema-lookup controls: src/schema.ts against the accepted fixtures and
// SQLite's answers in the accepted D6-B and D6-C2 oracles. No SQLite is run.
//
// Expected values come only from the oracles:
//   - walkSchema's rows (rowid, leaf page, cell index, in order) must equal the
//     oracle's sqlite_schema rows (SQLite's rowids in rowid order, placed on
//     leaves with SQLite's dbstat leaf order and ncell);
//   - the walk's ledger must equal SQLite's dbstat pages, roles, positions and
//     ncell for the sqlite_schema tree, and the oracle's overflow groups;
//   - every table interior page has dbstat payload 0 (no records on table
//     interior pages);
//   - every sqlite_schema row of type 'table' is looked up by its name: the root
//     must equal SQLite's rootpage and the root's page type its dbstat type;
//     WITHOUT ROWID tables (pragma_table_list.wr = 1) give
//     index_btree_page_unsupported; each lookup's ledger equals the walk's
//     ledger plus exactly the table root's claim;
//   - names that are not tables (other case, indexes, views, triggers, absent)
//     are schema_table_not_found;
//   - the schema and every control_rows row share one ledger without conflict;
//   - D6-A (D6-B oracle): the single schema cell and control_rows' root.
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
import { readTableBtreePage } from "../src/btree.ts";
import { lookupTable, walkSchema } from "../src/schema.ts";
import { emptyLedger, traceRow, type BtreePageClaim, type PageLedger } from "../src/ownership.ts";
import { expectReason, expectValue } from "../test/helpers.ts";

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

interface DbstatRow {
  readonly name: string;
  readonly path: string;
  readonly pageno: number;
  readonly pagetype: string;
  readonly ncell: number;
  readonly payload: number;
}

interface ExpectedBtree {
  readonly role: BtreePageClaim["role"];
  readonly position: BtreePageClaim["position"];
  readonly cellCount: number;
}

interface D6C2Fixture {
  readonly name: string;
  readonly sqlite: {
    readonly dbstat: readonly DbstatRow[];
    readonly tableList: readonly { readonly name: string; readonly wr: number }[];
    readonly schemaObjects: readonly { readonly rowid: string; readonly type: string; readonly name: string; readonly rootpage: string }[];
    readonly trees: readonly {
      readonly name: string;
      readonly schemaName: string;
      readonly rootPage: number;
      readonly kind: "table" | "without-rowid" | "index";
      readonly overflowGroups: readonly { readonly parentPage: number; readonly cellIndex: number; readonly pages: readonly number[] }[];
    }[];
    readonly controlRows: { readonly rows: readonly { readonly rowid: string }[] };
    readonly schemaRows: { readonly rows: readonly { readonly rowid: string; readonly leafPage: number; readonly cellIndex: number }[] };
  };
}

function sha256(data: Uint8Array): string {
  return createHash("sha256").update(data).digest("hex");
}

function load(dir: string, record: FileRecord): Uint8Array {
  const data = new Uint8Array(readFileSync(join(dir, record.file)));
  if (data.length !== record.bytes || sha256(data) !== record.sha256) throw new Error(`fixture ${record.file} does not match its manifest`);
  return data;
}

/** Expected B-tree claims for one tree: every page on the dbstat path of a non-empty leaf. */
function expectedBtreeClaims(pages: readonly DbstatRow[]): Map<number, ExpectedBtree> {
  const tree = pages.filter((p) => !p.path.includes("+"));
  const byPath = new Map(tree.map((p) => [p.path, p]));
  const out = new Map<number, ExpectedBtree>();
  for (const leaf of tree.filter((p) => p.pagetype === "leaf" && p.ncell > 0)) {
    const segments = leaf.path.split("/").filter((s) => s.length > 0);
    for (let depth = 0; depth <= segments.length; depth += 1) {
      const path = depth === 0 ? "/" : `/${segments.slice(0, depth).join("/")}/`;
      const page = byPath.get(path);
      if (page === undefined) throw new Error(`no dbstat page at ${path}`);
      let position: BtreePageClaim["position"] = { kind: "root" };
      if (depth > 0) {
        const parentPath = depth === 1 ? "/" : `/${segments.slice(0, depth - 1).join("/")}/`;
        const parent = byPath.get(parentPath);
        if (parent === undefined) throw new Error(`no dbstat page at ${parentPath}`);
        const childIndex = Number.parseInt(segments[depth - 1] ?? "", 16);
        if (childIndex < parent.ncell) position = { kind: "left-child", parentPage: parent.pageno, cellIndex: childIndex };
        else if (childIndex === parent.ncell) position = { kind: "right-most", parentPage: parent.pageno };
        else throw new Error(`dbstat child index ${String(childIndex)} above ncell ${String(parent.ncell)}`);
      }
      out.set(page.pageno, { role: page.pagetype === "internal" ? "table-interior" : "table-leaf", position, cellCount: page.ncell });
    }
  }
  return out;
}

function ledgerBtreeClaims(ledger: PageLedger, treeRoot: number): [number, ExpectedBtree][] {
  const out: [number, ExpectedBtree][] = [];
  for (const claim of ledger.claims) {
    if (claim.role !== "overflow" && claim.treeRoot === treeRoot) {
      out.push([claim.pageNumber, { role: claim.role, position: { ...claim.position }, cellCount: claim.cellCount }]);
    }
  }
  return out.sort((a, b) => a[0] - b[0]);
}

function sorted<T>(map: Map<number, T>): [number, T][] {
  return [...map.entries()].sort((a, b) => a[0] - b[0]);
}

const summary: string[] = [];

const d6c2Bytes = readFileSync(D6C2_ORACLE);
const d6c2 = JSON.parse(readFileSync(D6C2_ORACLE, "utf8")) as { readonly fixtures: readonly D6C2Fixture[] };
const d6c1ManifestBytes = readFileSync(join(D6C_DIR, "manifest.json"));
const d6c1 = JSON.parse(readFileSync(join(D6C_DIR, "manifest.json"), "utf8")) as {
  readonly fixtures: readonly { readonly name: string; readonly files: { readonly main: FileRecord; readonly wal: FileRecord | null } }[];
};

function d6cSource(name: string): PageSource {
  const m = d6c1.fixtures.find((f) => f.name === name);
  if (m === undefined) throw new Error(`no D6-C1 entry for ${name}`);
  return expectValue(createPageSource(load(D6C_DIR, m.files.main), m.files.wal === null ? null : load(D6C_DIR, m.files.wal)));
}

function schemaTree(f: D6C2Fixture): D6C2Fixture["sqlite"]["trees"][number] {
  const tree = f.sqlite.trees.find((t) => t.rootPage === 1);
  if (tree === undefined) throw new Error(`${f.name}: no sqlite_schema tree`);
  return tree;
}

describe("schema controls: oracle integrity", () => {
  test("the D6-C2 oracle and the D6-C1 manifest have their accepted hashes", () => {
    assert.equal(sha256(d6c2Bytes), D6C2_ORACLE_SHA256);
    assert.equal(sha256(d6c1ManifestBytes), D6C1_MANIFEST_SHA256);
    assert.equal(d6c2.fixtures.length, 11);
  });
});

describe("walkSchema against SQLite's answers (D6-C2 oracle)", () => {
  test("rows (rowid, leaf page, cell index) in order equal SQLite's; the ledger equals dbstat and the overflow groups", () => {
    let rows = 0;
    let overflowClaims = 0;
    for (const f of d6c2.fixtures) {
      const source = d6cSource(f.name);
      const walk = expectValue(walkSchema(source, emptyLedger()));
      assert.deepEqual(
        walk.rows.map((r) => [r.rowid.toString(), r.leafPage, r.cellIndex]),
        f.sqlite.schemaRows.rows.map((r) => [r.rowid, r.leafPage, r.cellIndex]),
        `${f.name}: rows`,
      );
      rows += walk.rows.length;
      const tree = schemaTree(f);
      const expected = expectedBtreeClaims(f.sqlite.dbstat.filter((p) => p.name === tree.name));
      assert.deepEqual(ledgerBtreeClaims(walk.ledger, 1), sorted(expected), `${f.name}: B-tree claims`);
      const expectedOverflow: [number, number, number, number][] = [];
      for (const group of tree.overflowGroups) {
        group.pages.forEach((page, i) => expectedOverflow.push([page, group.parentPage, group.cellIndex, i + 1]));
      }
      const actualOverflow: [number, number, number, number][] = [];
      for (const claim of walk.ledger.claims) {
        if (claim.role === "overflow") actualOverflow.push([claim.pageNumber, claim.owner.leafPage, claim.owner.cellIndex, claim.sequence]);
      }
      assert.deepEqual(actualOverflow.sort((a, b) => a[0] - b[0]), expectedOverflow.sort((a, b) => a[0] - b[0]), `${f.name}: overflow claims`);
      assert.equal(walk.ledger.claims.length, expected.size + expectedOverflow.length, `${f.name}: no other claims`);
      overflowClaims += expectedOverflow.length;
    }
    assert.equal(rows, 220);
    assert.equal(overflowClaims, 16);
    summary.push(`walk: ${String(rows)} schema rows equal SQLite's (rowid, leaf, cell, order); ledgers equal dbstat; ${String(overflowClaims)} schema overflow claims`);
  });

  test("every interior page of every table tree has dbstat payload 0", () => {
    let interiors = 0;
    for (const f of d6c2.fixtures) {
      for (const tree of f.sqlite.trees.filter((t) => t.kind === "table")) {
        for (const page of f.sqlite.dbstat.filter((p) => p.name === tree.name && p.pagetype === "internal" && !p.path.includes("+"))) {
          assert.equal(page.payload, 0, `${f.name} ${tree.schemaName} page ${String(page.pageno)}`);
          interiors += 1;
        }
      }
    }
    assert.equal(interiors > 0, true);
    summary.push(`interior: ${String(interiors)} table interior pages have dbstat payload 0`);
  });
});

describe("lookupTable against SQLite's answers (D6-C2 oracle)", () => {
  test("every table row is found by name with SQLite's root page and type; WITHOUT ROWID is refused; ledger = walk + root", () => {
    let lookups = 0;
    let found = 0;
    let refused = 0;
    for (const f of d6c2.fixtures) {
      const source = d6cSource(f.name);
      const walk = expectValue(walkSchema(source, emptyLedger()));
      for (const object of f.sqlite.schemaObjects.filter((o) => o.type === "table")) {
        lookups += 1;
        const wr = f.sqlite.tableList.find((t) => t.name === object.name)?.wr;
        if (wr === 1) {
          assert.equal(expectReason(lookupTable(source, object.name, emptyLedger())), "index_btree_page_unsupported", `${f.name} ${object.name}`);
          refused += 1;
          continue;
        }
        const result = expectValue(lookupTable(source, object.name, emptyLedger()));
        const root = Number(object.rootpage);
        assert.equal(result.rootPage, root, `${f.name} ${object.name}: root`);
        assert.equal(result.schemaRowid.toString(), object.rowid, `${f.name} ${object.name}: schema rowid`);
        assert.equal(result.schemaRowCount, f.sqlite.schemaRows.rows.length);
        const rootRow = f.sqlite.dbstat.find((p) => p.pageno === root && p.path === "/");
        if (rootRow === undefined) throw new Error(`${f.name} ${object.name}: root not in dbstat`);
        assert.equal(result.rootPageType, rootRow.pagetype === "internal" ? 5 : 13, `${f.name} ${object.name}: root type`);
        const walkPages = new Set(walk.ledger.claims.map((c) => c.pageNumber));
        const extra = result.ledger.claims.filter((c) => !walkPages.has(c.pageNumber));
        assert.deepEqual(result.ledger.claims.filter((c) => walkPages.has(c.pageNumber)), walk.ledger.claims, `${f.name} ${object.name}: the walk's claims`);
        assert.equal(result.ledger.claims.length, walk.ledger.claims.length + 1, `${f.name} ${object.name}: one extra claim`);
        assert.deepEqual(extra, [
          { pageNumber: root, role: rootRow.pagetype === "internal" ? "table-interior" : "table-leaf", treeRoot: root, position: { kind: "root" }, cellCount: rootRow.ncell },
        ]);
        found += 1;
      }
    }
    assert.equal(lookups, 175);
    assert.equal(refused, 2);
    summary.push(`lookup: ${String(lookups)} table lookups: ${String(found)} found with SQLite's root page and type (ledger = walk + root), ${String(refused)} WITHOUT ROWID refused`);
  });

  test("names that are not tables are schema_table_not_found", () => {
    let checked = 0;
    for (const f of d6c2.fixtures) {
      const source = d6cSource(f.name);
      const names = ["control_rows_x", "CONTROL_ROWS", "Control_Rows"];
      for (const object of f.sqlite.schemaObjects.filter((o) => o.type !== "table")) names.push(object.name);
      for (const name of names) {
        assert.equal(expectReason(lookupTable(source, name, emptyLedger())), "schema_table_not_found", `${f.name} ${name}`);
        checked += 1;
      }
    }
    summary.push(`not found: ${String(checked)} non-table or absent names give schema_table_not_found`);
  });

  test("the schema and every control_rows row share one ledger without conflict", () => {
    let traced = 0;
    for (const f of d6c2.fixtures) {
      const source = d6cSource(f.name);
      const found = expectValue(lookupTable(source, "control_rows", emptyLedger()));
      let ledger = found.ledger;
      for (const r of f.sqlite.controlRows.rows) ledger = expectValue(traceRow(source, found.rootPage, BigInt(r.rowid), ledger)).ledger;
      traced += f.sqlite.controlRows.rows.length;
    }
    assert.equal(traced, 15122);
    summary.push(`shared ledger: control_rows lookup plus ${String(traced)} traced rows, no conflict`);
  });
});

describe("D6-A fixtures (D6-B oracle)", () => {
  test("the single schema cell is walked; control_rows' root equals SQLite's", () => {
    const oracleBytes = readFileSync(D6B_ORACLE);
    assert.equal(sha256(oracleBytes), D6B_ORACLE_SHA256);
    const oracle = JSON.parse(readFileSync(D6B_ORACLE, "utf8")) as {
      readonly fixtures: readonly { readonly name: string; readonly status: string; readonly sqlite?: { readonly tableRootPage: number; readonly schema: readonly unknown[] } }[];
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
      const walk = expectValue(walkSchema(source, emptyLedger()));
      const cell = expectValue(readTableBtreePage(source, 1)).cells[0];
      if (cell === undefined || cell.kind !== "table-leaf") throw new Error(`${f.name}: no schema cell`);
      assert.equal(walk.rows.length, f.sqlite.schema.length, f.name);
      assert.deepEqual(walk.rows.map((r) => [r.rowid, r.leafPage, r.cellIndex]), [[cell.rowid, 1, 0]], f.name);
      assert.equal(expectValue(lookupTable(source, "control_rows", emptyLedger())).rootPage, f.sqlite.tableRootPage, f.name);
      checked += 1;
    }
    assert.equal(checked, 9);
    summary.push(`D6-A: ${String(checked)} schema cells walked; control_rows root equals SQLite's`);
  });
});

describe("schema controls summary", () => {
  test("summary", () => {
    for (const line of summary) console.log(`  ${line}`);
  });
});
