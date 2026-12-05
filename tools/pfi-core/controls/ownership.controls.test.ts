// D14 ownership controls: src/ownership.ts against the accepted fixtures and
// SQLite's answers in the accepted D6-B and D6-C2 oracles. No SQLite is run.
//
// Expected values come only from the oracles:
//   - rowids to trace: SQLite's rowid lists (control_rows; and sqlite_schema in
//     D6-C2), with root pages from sqlite_schema.rootpage and page 1;
//   - B-tree claims: dbstat tree pages, page type (internal/leaf), ncell, and
//     the position from the dbstat path (the child's hexadecimal index below the
//     parent's ncell is the left child of that cell; equal to ncell, the
//     right-most pointer), for the pages on the paths of non-empty leaves;
//   - overflow claims: the D6-C2 oracle's overflow groups (parent leaf, cell
//     index, pages in sequence order) and the rowid of the row in that cell.
// One derived case (labelled) changes F2's bytes in memory only, to make two
// chains share a page; no fixture file is changed.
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

interface TreePage {
  readonly path: string;
  readonly pageno: number;
  readonly pagetype: string | null;
  readonly ncell: number;
}

interface ExpectedBtree {
  readonly role: BtreePageClaim["role"];
  readonly position: BtreePageClaim["position"];
  readonly cellCount: number;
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
function expectedBtreeClaims(pages: readonly TreePage[]): Map<number, ExpectedBtree> {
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

/** The ledger's B-tree claims for one tree, in the same shape. */
function ledgerBtreeClaims(ledger: PageLedger, treeRoot: number): Map<number, ExpectedBtree> {
  const out = new Map<number, ExpectedBtree>();
  for (const claim of ledger.claims) {
    if (claim.role !== "overflow" && claim.treeRoot === treeRoot) {
      out.set(claim.pageNumber, { role: claim.role, position: { ...claim.position }, cellCount: claim.cellCount });
    }
  }
  return out;
}

function sorted<T>(map: Map<number, T>): [number, T][] {
  return [...map.entries()].sort((a, b) => a[0] - b[0]);
}

const summary: string[] = [];

// ---------------------------------------------------------------------------
// D6-A fixtures with the D6-B oracle.

interface D6BFixture {
  readonly name: string;
  readonly status: string;
  readonly sqlite?: {
    readonly tableRootPage: number;
    readonly rowids: readonly number[];
    readonly dbstat: { readonly pages?: readonly (TreePage & { readonly btree: string })[] };
  };
}

describe("D6-A fixtures: every rowid traced into one ledger per fixture (D6-B oracle)", () => {
  const oracleBytes = readFileSync(D6B_ORACLE);
  const oracle = JSON.parse(readFileSync(D6B_ORACLE, "utf8")) as { readonly fixtures: readonly D6BFixture[] };
  const manifest = JSON.parse(readFileSync(join(D6A_DIR, "manifest.json"), "utf8")) as {
    readonly controls: readonly { readonly name: string; readonly files: { readonly main: FileRecord; readonly wal: FileRecord | null } }[];
  };

  test("no conflict; the ledger equals SQLite's tree pages, roles, positions and cell counts", () => {
    assert.equal(sha256(oracleBytes), D6B_ORACLE_SHA256);
    let traced = 0;
    let claimed = 0;
    for (const f of oracle.fixtures) {
      if (f.status !== "recorded" || f.sqlite === undefined) continue;
      const control = manifest.controls.find((c) => c.name === f.name);
      if (control === undefined) throw new Error(`${f.name}: not in the manifest`);
      const source = expectValue(createPageSource(load(D6A_DIR, control.files.main), control.files.wal === null ? null : load(D6A_DIR, control.files.wal)));
      let ledger = emptyLedger();
      for (const id of f.sqlite.rowids) ledger = expectValue(traceRow(source, f.sqlite.tableRootPage, BigInt(id), ledger)).ledger;
      const expected = expectedBtreeClaims((f.sqlite.dbstat.pages ?? []).filter((p) => p.btree === "control_rows"));
      assert.deepEqual(sorted(ledgerBtreeClaims(ledger, f.sqlite.tableRootPage)), sorted(expected), f.name);
      assert.equal(ledger.claims.length, expected.size, `${f.name}: no other claims`);
      traced += f.sqlite.rowids.length;
      claimed += ledger.claims.length;
    }
    assert.equal(traced, 172);
    summary.push(`D6-A: ${String(traced)} rowids traced; ${String(claimed)} B-tree claims equal SQLite's; no overflow claims; no conflict`);
  });
});

// ---------------------------------------------------------------------------
// D6-C1 fixtures with the D6-C2 oracle.

interface OracleRow {
  readonly rowid: string;
  readonly leafPage: number;
  readonly cellIndex: number;
  readonly overflowPages: readonly number[];
}

interface D6C2Fixture {
  readonly name: string;
  readonly sqlite: {
    readonly dbstat: readonly (TreePage & { readonly name: string })[];
    readonly trees: readonly {
      readonly name: string;
      readonly schemaName: string;
      readonly rootPage: number;
      readonly overflowGroups: readonly { readonly parentPage: number; readonly cellIndex: number; readonly pages: readonly number[]; readonly payloads: readonly number[] }[];
    }[];
    readonly controlRows: { readonly rows: readonly OracleRow[] };
    readonly schemaRows: { readonly rows: readonly OracleRow[] };
  };
}

const d6c2Bytes = readFileSync(D6C2_ORACLE);
const d6c2 = JSON.parse(readFileSync(D6C2_ORACLE, "utf8")) as { readonly fixtures: readonly D6C2Fixture[] };
const d6c1ManifestBytes = readFileSync(join(D6C_DIR, "manifest.json"));
const d6c1 = JSON.parse(readFileSync(join(D6C_DIR, "manifest.json"), "utf8")) as {
  readonly fixtures: readonly { readonly name: string; readonly files: { readonly main: FileRecord; readonly wal: FileRecord | null } }[];
};

function d6cSource(name: string, mainOverride?: Uint8Array): PageSource {
  const m = d6c1.fixtures.find((f) => f.name === name);
  if (m === undefined) throw new Error(`no D6-C1 entry for ${name}`);
  return expectValue(createPageSource(mainOverride ?? load(D6C_DIR, m.files.main), m.files.wal === null ? null : load(D6C_DIR, m.files.wal)));
}

function treeOf(f: D6C2Fixture, schemaName: string): D6C2Fixture["sqlite"]["trees"][number] {
  const tree = f.sqlite.trees.find((t) => t.schemaName === schemaName);
  if (tree === undefined) throw new Error(`${f.name}: no tree ${schemaName}`);
  return tree;
}

describe("D6-C fixtures: control_rows and sqlite_schema traced into one ledger per fixture (D6-C2 oracle)", () => {
  test("no conflict; B-tree and overflow claims equal SQLite's for both trees", () => {
    assert.equal(sha256(d6c2Bytes), D6C2_ORACLE_SHA256);
    assert.equal(sha256(d6c1ManifestBytes), D6C1_MANIFEST_SHA256);
    let controlTraces = 0;
    let schemaTraces = 0;
    let overflowClaims = 0;
    let btreeClaims = 0;
    for (const f of d6c2.fixtures) {
      const source = d6cSource(f.name);
      const control = treeOf(f, "control_rows");
      const schema = treeOf(f, "sqlite_schema");
      assert.equal(schema.rootPage, 1);
      let ledger = emptyLedger();
      for (const row of f.sqlite.controlRows.rows) ledger = expectValue(traceRow(source, control.rootPage, BigInt(row.rowid), ledger)).ledger;
      for (const row of f.sqlite.schemaRows.rows) ledger = expectValue(traceRow(source, 1, BigInt(row.rowid), ledger)).ledger;
      controlTraces += f.sqlite.controlRows.rows.length;
      schemaTraces += f.sqlite.schemaRows.rows.length;

      let expectedCount = 0;
      for (const [tree, rows] of [
        [control, f.sqlite.controlRows.rows],
        [schema, f.sqlite.schemaRows.rows],
      ] as const) {
        const expected = expectedBtreeClaims(f.sqlite.dbstat.filter((p) => p.name === tree.name));
        assert.deepEqual(sorted(ledgerBtreeClaims(ledger, tree.rootPage)), sorted(expected), `${f.name} ${tree.schemaName} B-tree claims`);
        expectedCount += expected.size;
        btreeClaims += expected.size;
        const expectedOverflow: [number, string][] = [];
        for (const group of tree.overflowGroups) {
          const row = rows.find((r) => r.leafPage === group.parentPage && r.cellIndex === group.cellIndex);
          if (row === undefined) throw new Error(`${f.name}: no row for overflow group on page ${String(group.parentPage)}`);
          group.pages.forEach((page, i) => expectedOverflow.push([page, `${String(group.parentPage)}:${String(group.cellIndex)}:${row.rowid}:${String(i + 1)}`]));
        }
        const actualOverflow: [number, string][] = [];
        for (const claim of ledger.claims) {
          if (claim.role === "overflow" && expectedOverflow.some(([page]) => page === claim.pageNumber)) {
            actualOverflow.push([claim.pageNumber, `${String(claim.owner.leafPage)}:${String(claim.owner.cellIndex)}:${claim.owner.rowid.toString()}:${String(claim.sequence)}`]);
          }
        }
        assert.deepEqual(actualOverflow.sort((a, b) => a[0] - b[0]), expectedOverflow.sort((a, b) => a[0] - b[0]), `${f.name} ${tree.schemaName} overflow claims`);
        expectedCount += expectedOverflow.length;
        overflowClaims += expectedOverflow.length;
      }
      assert.equal(ledger.claims.length, expectedCount, `${f.name}: no other claims`);
    }
    assert.equal(controlTraces, 15122);
    assert.equal(schemaTraces, 220);
    assert.equal(overflowClaims, 278);
    summary.push(
      `D6-C: ${String(controlTraces)} control_rows and ${String(schemaTraces)} sqlite_schema rows traced; ${String(btreeClaims)} B-tree claims and ${String(overflowClaims)} overflow claims equal SQLite's; no conflict`,
    );
  });
});

describe("derived case (in memory only): two chains sharing a page in F2", () => {
  test("row 4's overflow pointer set to row 3's chain page: each row traces alone; together, page_owner_conflict", () => {
    const name = "d6c-overflow-4096-nowal";
    const f = d6c2.fixtures.find((x) => x.name === name);
    const m = d6c1.fixtures.find((x) => x.name === name);
    if (f === undefined || m === undefined) throw new Error(`no entry for ${name}`);
    const control = treeOf(f, "control_rows");
    // Rows with exactly one overflow page holding U - 4 = 4092 bytes (SQLite's answer).
    const oneFullPage = f.sqlite.controlRows.rows.filter((r) => {
      const group = control.overflowGroups.find((g) => g.parentPage === r.leafPage && g.cellIndex === r.cellIndex);
      return group !== undefined && group.pages.length === 1 && group.payloads[0] === 4092;
    });
    assert.deepEqual(oneFullPage.map((r) => r.rowid), ["3", "4", "7"]);
    // Rows 3 and 4 are used for the derived shared-chain conflict.
    const [a, b] = oneFullPage;
    if (a === undefined || b === undefined) throw new Error("two rows expected");

    const original = load(D6C_DIR, m.files.main);
    const originalHash = sha256(original);
    const derived = new Uint8Array(original);
    const cell = expectValue(readTableBtreePage(d6cSource(name), b.leafPage)).cells[b.cellIndex];
    if (cell === undefined || cell.kind !== "table-leaf") throw new Error("no leaf cell");
    const at = (b.leafPage - 1) * 4096 + cell.offset + cell.length - 4;
    const view = new DataView(derived.buffer);
    assert.equal(view.getUint32(at, false), b.overflowPages[0]);
    view.setUint32(at, a.overflowPages[0] ?? 0, false);

    const source = d6cSource(name, derived);
    const alone = expectValue(traceRow(source, control.rootPage, BigInt(b.rowid)));
    assert.deepEqual(alone.chain.pages.map((p) => p.pageNumber), a.overflowPages);
    const afterA = expectValue(traceRow(source, control.rootPage, BigInt(a.rowid))).ledger;
    assert.equal(expectReason(traceRow(source, control.rootPage, BigInt(b.rowid), afterA)), "page_owner_conflict");
    assert.equal(expectReason(traceRow(source, control.rootPage, BigInt(a.rowid), alone.ledger)), "page_owner_conflict");
    assert.equal(sha256(load(D6C_DIR, m.files.main)), originalHash);
    summary.push(`derived: F2 rows ${a.rowid} and ${b.rowid} sharing page ${String(a.overflowPages[0])}: page_owner_conflict in both orders; fixture unchanged`);
  });
});

describe("ownership controls summary", () => {
  test("summary", () => {
    for (const line of summary) console.log(`  ${line}`);
  });
});
