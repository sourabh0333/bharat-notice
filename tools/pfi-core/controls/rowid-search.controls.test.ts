// Rowid-search controls: src/rowid-search.ts against the accepted D6-A
// fixtures and SQLite's own answers in the accepted D6-B oracle
// (controls/oracles/oracle-btree.json). No SQLite is run here.
//
// Expected values come only from the oracle:
//   - the root page is sqlite_schema.rootpage (oracle `tableRootPage`);
//   - the rowids are SQLite's SELECT id ... ORDER BY id;
//   - the expected search path is the leaf's ancestry in SQLite's dbstat paths
//     ("/" is the root; each child adds a 3-digit hex segment);
//   - the expected leaf of each rowid comes only from SQLite's data: the leaves
//     in SQLite's dbstat child order, each taking the next `ncell` rowids (its
//     dbstat cell count) from SQLite's ordered rowid list. No parser or search
//     function is used to build it. The parser's own leaf-by-leaf walk (along
//     its own child pointers) is then checked against this mapping.
// Missing rowids are values absent from SQLite's rowid list. Schema parsing,
// record decoding and overflow pages are not used.
//
// This file never imports node:sqlite, src/wal-checksum.ts or
// test/wal-builder.ts, and it changes no fixture or oracle file.
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

import { createPageSource } from "../src/page-source.ts";
import { parseTableBtreePage, readTableBtreePage } from "../src/btree.ts";
import { searchRowid } from "../src/rowid-search.ts";
import { expectReason, expectValue } from "../test/helpers.ts";

const CONTROLS_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(CONTROLS_DIR, "fixtures");
const ORACLE_FILE = join(CONTROLS_DIR, "oracles", "oracle-btree.json");
/** SHA-256 of the accepted D6-B oracle output. */
const ORACLE_SHA256 = "dcf80354e2c57eaf3107982ff0a6e3b5bf4516c542b2eb98aeb2af8bb72acca3";
const TABLE = "control_rows";
const INT64_MIN = -(1n << 63n);
const INT64_MAX = (1n << 63n) - 1n;

interface FileRecord {
  readonly file: string;
  readonly bytes: number;
  readonly sha256: string;
}

interface ManifestControl {
  readonly name: string;
  readonly files: { readonly main: FileRecord; readonly wal: FileRecord | null };
}

interface DbstatPage {
  readonly btree: string;
  readonly pageno: number;
  readonly path: string;
  readonly pagetype: string | null;
  readonly ncell: number;
}

interface InteriorChildren {
  readonly btree: string;
  readonly parentPage: number;
  readonly childPages: readonly number[];
}

interface OracleFixture {
  readonly name: string;
  readonly status: "recorded" | "skipped";
  readonly fixtureFiles?: { readonly main: { readonly sha256: string }; readonly wal: { readonly sha256: string } | null };
  readonly sqlite?: {
    readonly pageCount: number;
    readonly tableRootPage: number;
    readonly rowids: readonly number[];
    readonly dbstat: {
      readonly available: boolean;
      readonly pages?: readonly DbstatPage[];
      readonly interiorChildren?: readonly InteriorChildren[];
    };
  };
}

interface Oracle {
  readonly fixturesManifest: { readonly sha256: string };
  readonly fixtures: readonly OracleFixture[];
}

function sha256(data: Uint8Array): string {
  return createHash("sha256").update(data).digest("hex");
}

const oracleBytes = readFileSync(ORACLE_FILE);
const oracle = JSON.parse(readFileSync(ORACLE_FILE, "utf8")) as Oracle;
const manifestBytes = readFileSync(join(FIXTURES_DIR, "manifest.json"));
const manifest = JSON.parse(readFileSync(join(FIXTURES_DIR, "manifest.json"), "utf8")) as {
  readonly controls: readonly ManifestControl[];
};

/** Reads a fixture, checks its length and hash, and returns a plain Uint8Array copy. */
function load(record: FileRecord): Uint8Array {
  const data = new Uint8Array(readFileSync(join(FIXTURES_DIR, record.file)));
  if (data.length !== record.bytes || sha256(data) !== record.sha256) {
    throw new Error(`fixture ${record.file} does not match the manifest`);
  }
  return data;
}

const summary: string[] = [];
let totalFound = 0;
let totalMissing = 0;

describe("oracle and fixture integrity", () => {
  test("the D6-B oracle is the accepted, unchanged output and refers to the unchanged D6-A manifest", () => {
    assert.equal(sha256(oracleBytes), ORACLE_SHA256);
    assert.equal(oracle.fixturesManifest.sha256, sha256(manifestBytes));
  });
});

for (const fixture of oracle.fixtures) {
  if (fixture.status !== "recorded") continue;
  const sqlite = fixture.sqlite;
  if (sqlite === undefined || fixture.fixtureFiles === undefined) throw new Error(`${fixture.name}: incomplete oracle entry`);
  const control = manifest.controls.find((c) => c.name === fixture.name);
  if (control === undefined) throw new Error(`${fixture.name}: not in the manifest`);

  describe(`rowid search vs SQLite oracle: ${fixture.name}`, () => {
    const main = load(control.files.main);
    const wal = control.files.wal === null ? null : load(control.files.wal);
    const source = expectValue(createPageSource(main, wal));
    const root = sqlite.tableRootPage;
    const tablePages = (sqlite.dbstat.pages ?? []).filter((p) => p.btree === TABLE);
    const pageByPath = new Map(tablePages.map((p) => [p.path, p.pageno]));
    const pathByPage = new Map(tablePages.map((p) => [p.pageno, p.path]));

    const pageAtPath = (path: string): number => {
      const page = pageByPath.get(path);
      if (page === undefined) throw new Error(`no dbstat page with path ${path}`);
      return page;
    };
    /** The expected root-to-leaf page list from SQLite's dbstat path of the leaf. */
    const ancestry = (leafPage: number): number[] => {
      const path = pathByPage.get(leafPage);
      if (path === undefined) throw new Error(`page ${String(leafPage)} is not in dbstat for ${TABLE}`);
      const segments = path.split("/").filter((s) => s.length > 0);
      const pages: number[] = [];
      for (let depth = 0; depth <= segments.length; depth += 1) {
        pages.push(pageAtPath(depth === 0 ? "/" : `/${segments.slice(0, depth).join("/")}/`));
      }
      return pages;
    };

    // Expected rowid -> leaf page, from SQLite's data only: SQLite's child
    // order gives the leaves left to right; each leaf takes the next `ncell`
    // (SQLite's dbstat cell count) rowids from SQLite's ordered rowid list.
    const children = new Map<number, readonly number[]>();
    for (const entry of sqlite.dbstat.interiorChildren ?? []) {
      if (entry.btree === TABLE) children.set(entry.parentPage, entry.childPages);
    }
    const ncellByPage = new Map(tablePages.map((p) => [p.pageno, p.ncell]));
    const typeByPage = new Map(tablePages.map((p) => [p.pageno, p.pagetype]));
    const sqliteLeaves: number[] = [];
    const sqliteLeafOrder = (page: number, depth: number): void => {
      if (depth > sqlite.pageCount) throw new Error(`${fixture.name}: dbstat child lists do not form a tree`);
      const below = children.get(page);
      if (below === undefined) {
        sqliteLeaves.push(page);
        return;
      }
      for (const child of below) sqliteLeafOrder(child, depth + 1);
    };
    sqliteLeafOrder(root, 1);
    const expectedLeaf = new Map<number, number>();
    let consumed = 0;
    for (const leafPage of sqliteLeaves) {
      const count = ncellByPage.get(leafPage) ?? 0;
      for (const id of sqlite.rowids.slice(consumed, consumed + count)) expectedLeaf.set(id, leafPage);
      consumed += count;
    }

    test("preconditions: dbstat is available, the root is SQLite's, and SQLite's leaves hold exactly SQLite's rowids", () => {
      assert.equal(sqlite.dbstat.available, true);
      assert.equal(pathByPage.get(root), "/");
      for (const leafPage of sqliteLeaves) {
        assert.equal(typeByPage.get(leafPage), "leaf", `page ${String(leafPage)} is a dbstat leaf`);
        assert.equal(ncellByPage.has(leafPage), true, `page ${String(leafPage)} has a dbstat cell count`);
      }
      assert.equal(consumed, sqlite.rowids.length);
      assert.deepEqual([...expectedLeaf.keys()], sqlite.rowids);
    });

    test("the parser's own leaf-by-leaf walk gives the SQLite-derived rowid-to-leaf mapping", () => {
      // Follows the parser's child pointers (left children, then the right-most
      // pointer), not SQLite's child lists; used only for this comparison.
      const parserLeaf: [number, number][] = [];
      const visited = new Set<number>();
      const parserWalk = (page: number): void => {
        assert.equal(visited.has(page), false, `page ${String(page)} visited twice`);
        visited.add(page);
        const parsed = expectValue(readTableBtreePage(source, page));
        if (parsed.header.rightMostPointer === null) {
          for (const cell of parsed.cells) {
            if (cell.kind === "table-leaf") parserLeaf.push([Number(cell.rowid), page]);
          }
          return;
        }
        for (const cell of parsed.cells) {
          if (cell.kind === "table-interior") parserWalk(cell.leftChild);
        }
        parserWalk(parsed.header.rightMostPointer);
      };
      parserWalk(root);
      assert.deepEqual(parserLeaf, [...expectedLeaf.entries()]);
    });

    test("every SQLite rowid is found, on SQLite's leaf, through the leaf's dbstat ancestry", () => {
      const depths = new Map<number, number>();
      for (const id of sqlite.rowids) {
        const leafPage = expectedLeaf.get(id);
        if (leafPage === undefined) throw new Error(`rowid ${String(id)} has no SQLite-derived leaf`);
        const expectedPath = ancestry(leafPage);
        const result = expectValue(searchRowid(source, root, BigInt(id)));
        assert.equal(result.cell.rowid, BigInt(id));
        assert.equal(result.leafPage, leafPage, `rowid ${String(id)} leaf`);
        assert.deepEqual(result.path, expectedPath, `rowid ${String(id)} path`);
        depths.set(result.path.length, (depths.get(result.path.length) ?? 0) + 1);
      }
      totalFound += sqlite.rowids.length;
      const depthText = [...depths.entries()].map(([d, n]) => `${String(n)} at depth ${String(d)}`).join(", ");
      summary.push(`${fixture.name}: ${String(sqlite.rowids.length)} found (${depthText})`);
    });

    test("rowids absent from SQLite's answer are row_not_found", () => {
      const present = new Set(sqlite.rowids.map((id) => BigInt(id)));
      const max = sqlite.rowids.reduce((a, b) => Math.max(a, b), 0);
      const min = sqlite.rowids.reduce((a, b) => Math.min(a, b), Number.MAX_SAFE_INTEGER);
      const probes = [0n, -1n, BigInt(min) - 1n, BigInt(max) + 1n, INT64_MIN, INT64_MAX];
      if (fixture.name === "wal-uncommitted-tail") {
        for (let id = 1001n; id <= 1200n; id += 1n) probes.push(id);
      }
      const unique = [...new Set(probes)].filter((r) => !present.has(r));
      for (const rowid of unique) {
        assert.equal(expectReason(searchRowid(source, root, rowid)), "row_not_found", `rowid ${String(rowid)}`);
      }
      totalMissing += unique.length;
      summary.push(`${fixture.name}: ${String(unique.length)} absent rowids not found`);
    });

    if (fixture.name === "wal-uncommitted-tail") {
      test("rowid 1001 is in the WAL's uncommitted frames (C+1 to V), but not found in the state", () => {
        assert.equal(source.wal.kind, "with-header");
        if (source.wal.kind !== "with-header" || wal === null) return;
        const commit = source.commitBoundary;
        const framesWith1001: number[] = [];
        for (const frame of source.wal.validFrames) {
          if (frame.index <= commit) continue;
          const image = wal.subarray(frame.dataOffset, frame.dataOffset + source.pageSize);
          // N here is only for the child-range check on interior pages; leaf rowids are what matter.
          const page = parseTableBtreePage(image, {
            pageNumber: frame.pageNumber,
            pageSize: source.pageSize,
            usableSize: source.header.usableSize,
            pageCount: 4294967294,
          });
          if (page.ok && page.value.cells.some((c) => c.kind === "table-leaf" && c.rowid === 1001n)) {
            framesWith1001.push(frame.index);
          }
        }
        assert.equal(sqlite.rowids.includes(1001), false);
        assert.equal(framesWith1001.length > 0, true);
        assert.equal(expectReason(searchRowid(source, root, 1001n)), "row_not_found");
        summary.push(
          `${fixture.name}: rowid 1001 present in uncommitted frame(s) ${framesWith1001.join(", ")} (C = ${String(commit)}, V = ${String(source.wal.validPrefixLength)}); search: row_not_found`,
        );
      });
    }
  });
}

describe("rowid search control summary", () => {
  test("totals", () => {
    console.log(`Rowid search controls: ${String(totalFound)} SQLite rowids found; ${String(totalMissing)} absent rowids not found`);
    for (const line of summary) console.log(`  ${line}`);
    assert.equal(totalFound, 172);
  });
});
