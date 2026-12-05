// B-tree page-structure controls: the B-tree parser (src/btree.ts) against the
// accepted D6-A fixtures and SQLite's own answers in the accepted D6-B oracle
// (controls/oracles/oracle-btree.json).
//
// Expected values come only from the oracle (SQLite 3.54.1 on temporary copies
// of the same fixtures): root pages from sqlite_schema.rootpage, rowids from
// SELECT id ... ORDER BY id, page types, cell counts and ordered child pages
// from dbstat. The B-tree parser is never used to decide what to expect; the
// tree is walked with the oracle's child lists, not the parser's pointers.
// Schema parsing and rowid search are not used (they are later stages).
//
// This file never imports node:sqlite, src/wal-checksum.ts or
// test/wal-builder.ts, and it changes no fixture or oracle file.
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

import { createPageSource, type PageSource } from "../src/page-source.ts";
import { readTableBtreePage, type TableBtreePage } from "../src/btree.ts";
import { expectValue } from "../test/helpers.ts";

const CONTROLS_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(CONTROLS_DIR, "fixtures");
const ORACLE_FILE = join(CONTROLS_DIR, "oracles", "oracle-btree.json");
/** SHA-256 of the accepted D6-B oracle output (reported to the founder, 2026-11-28). */
const ORACLE_SHA256 = "dcf80354e2c57eaf3107982ff0a6e3b5bf4516c542b2eb98aeb2af8bb72acca3";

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
  readonly parentNcell: number;
  readonly childPages: readonly number[];
  readonly childCountEqualsNcellPlusOne: boolean;
}

interface Comparison {
  readonly check: string;
  readonly status: "available" | "skipped";
  readonly reason?: string;
}

interface OracleFixture {
  readonly name: string;
  readonly status: "recorded" | "skipped";
  readonly reason?: string;
  readonly fixtureFiles?: { readonly main: { readonly sha256: string }; readonly wal: { readonly sha256: string } | null };
  readonly sqlite?: {
    readonly pageSize: number;
    readonly pageCount: number;
    readonly freelistCount: number;
    readonly integrityCheck: readonly string[];
    readonly schema: readonly { readonly type: string; readonly name: string; readonly rootpage: number }[];
    readonly tableRootPage: number;
    readonly rowids: readonly number[];
    readonly dbstat: {
      readonly available: boolean;
      readonly pages?: readonly DbstatPage[];
      readonly roots?: readonly { readonly btree: string; readonly pageno: number }[];
      readonly pagesNotInDbstat?: readonly number[];
      readonly interiorChildren?: readonly InteriorChildren[];
    };
  };
  readonly comparisons?: readonly Comparison[];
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

const passed: string[] = [];
const skipped: string[] = [];

function pageTypeFor(dbstatType: string | null): number {
  if (dbstatType === "internal") return 5;
  if (dbstatType === "leaf") return 13;
  throw new Error(`unexpected dbstat page type ${String(dbstatType)}`);
}

function parsed(source: PageSource, page: number): TableBtreePage {
  return expectValue(readTableBtreePage(source, page));
}

describe("oracle and fixture integrity", () => {
  test("the D6-B oracle is the accepted, unchanged output and refers to the unchanged D6-A manifest", () => {
    assert.equal(sha256(oracleBytes), ORACLE_SHA256);
    assert.equal(oracle.fixturesManifest.sha256, sha256(manifestBytes));
  });

  test("only the D1 fixture is skipped by the oracle, with its reason", () => {
    const skippedFixtures = oracle.fixtures.filter((f) => f.status === "skipped");
    assert.deepEqual(
      skippedFixtures.map((f) => f.name),
      ["wal-65536-d1"],
    );
    for (const f of skippedFixtures) skipped.push(`${f.name}: ${f.reason ?? ""}`);
  });
});

for (const fixture of oracle.fixtures) {
  if (fixture.status !== "recorded") continue;
  const sqlite = fixture.sqlite;
  const comparisons = fixture.comparisons ?? [];
  if (sqlite === undefined || fixture.fixtureFiles === undefined) throw new Error(`${fixture.name}: incomplete oracle entry`);
  const control = manifest.controls.find((c) => c.name === fixture.name);
  if (control === undefined) throw new Error(`${fixture.name}: not in the manifest`);

  const available = (prefix: string): boolean => {
    const comparison = comparisons.find((c) => c.check.startsWith(prefix));
    if (comparison === undefined || comparison.status !== "available") {
      skipped.push(`${fixture.name}: ${prefix} (${comparison?.reason ?? "no evidence recorded"})`);
      return false;
    }
    return true;
  };

  describe(`B-tree vs SQLite oracle: ${fixture.name}`, () => {
    const main = load(control.files.main);
    const wal = control.files.wal === null ? null : load(control.files.wal);
    const source = expectValue(createPageSource(main, wal));
    const dbstatPages = sqlite.dbstat.pages ?? [];

    test("the oracle describes these exact fixture bytes; N and S equal SQLite's", () => {
      assert.equal(fixture.fixtureFiles?.main.sha256, control.files.main.sha256);
      assert.equal(fixture.fixtureFiles?.wal?.sha256 ?? null, control.files.wal?.sha256 ?? null);
      assert.equal(source.databaseSize.pageCount, sqlite.pageCount);
      assert.equal(source.pageSize, sqlite.pageSize);
      assert.deepEqual(sqlite.integrityCheck, ["ok"]);
      passed.push(`${fixture.name}: N and S`);
    });

    test("every page from 1 to N is a B-tree page in SQLite's answers (no freelist pages)", () => {
      if (!available("no freelist pages") || !available("page type and cell count")) return;
      assert.equal(sqlite.freelistCount, 0);
      assert.deepEqual(sqlite.dbstat.pagesNotInDbstat, []);
      assert.equal(dbstatPages.length, sqlite.pageCount);
      passed.push(`${fixture.name}: every page is a B-tree page`);
    });

    test("every page parses, with SQLite's page type and cell count", () => {
      if (!available("page type and cell count")) return;
      for (const expected of dbstatPages) {
        const page = parsed(source, expected.pageno);
        assert.equal(page.header.pageType, pageTypeFor(expected.pagetype), `page ${String(expected.pageno)} type`);
        assert.equal(page.header.cellCount, expected.ncell, `page ${String(expected.pageno)} cell count`);
        assert.equal(page.cells.length, expected.ncell);
      }
      passed.push(`${fixture.name}: types and cell counts of ${String(dbstatPages.length)} pages`);
    });

    test("page 1 is the schema root: header at offset 100, one cell per schema row", () => {
      if (!available("which b-tree owns each page")) return;
      assert.deepEqual(
        sqlite.dbstat.roots?.find((r) => r.btree === "sqlite_schema")?.pageno,
        1,
      );
      const page1 = parsed(source, 1);
      assert.equal(page1.header.headerOffset, 100);
      assert.equal(page1.cells.length, sqlite.schema.length);
      passed.push(`${fixture.name}: page 1`);
    });

    test("the table root page from sqlite_schema parses as a table B-tree page", () => {
      if (!available("root page of")) return;
      assert.equal(
        sqlite.dbstat.roots?.find((r) => r.btree === "control_rows")?.pageno,
        sqlite.tableRootPage,
      );
      const root = parsed(source, sqlite.tableRootPage);
      assert.equal([5, 13].includes(root.header.pageType), true);
      passed.push(`${fixture.name}: root page ${String(sqlite.tableRootPage)}`);
    });

    test("each interior page's child pointers equal SQLite's ordered children", () => {
      if (!available("child pages of each interior page")) return;
      const interiors = sqlite.dbstat.interiorChildren ?? [];
      for (const expected of interiors) {
        assert.equal(expected.childCountEqualsNcellPlusOne, true);
        const page = parsed(source, expected.parentPage);
        const actual = [
          ...page.cells.map((c) => (c.kind === "table-interior" ? c.leftChild : -1)),
          page.header.rightMostPointer,
        ];
        assert.deepEqual(actual, expected.childPages, `page ${String(expected.parentPage)}`);
      }
      passed.push(`${fixture.name}: children of ${String(interiors.length)} interior page(s)`);
    });

    test("the table's rowids, read leaf by leaf in SQLite's child order, equal SQLite's rowids", () => {
      if (!available("rowids in key order") || !available("child pages of each interior page")) return;
      const children = new Map<number, readonly number[]>();
      for (const entry of sqlite.dbstat.interiorChildren ?? []) {
        if (entry.btree === "control_rows") children.set(entry.parentPage, entry.childPages);
      }
      const rowids: number[] = [];
      const visit = (page: number): void => {
        const below = children.get(page);
        if (below !== undefined) {
          for (const child of below) visit(child);
          return;
        }
        for (const cell of parsed(source, page).cells) {
          if (cell.kind !== "table-leaf") throw new Error(`page ${String(page)} is not a leaf`);
          rowids.push(Number(cell.rowid));
        }
      };
      visit(sqlite.tableRootPage);
      assert.deepEqual(rowids, sqlite.rowids);
      passed.push(`${fixture.name}: ${String(rowids.length)} rowids`);
    });

    test("observation (not a rule): every real cell starts at or after the recorded content-area start", () => {
      for (let p = 1; p <= sqlite.pageCount; p += 1) {
        const page = parsed(source, p);
        for (const cell of page.cells) {
          assert.equal(cell.offset >= page.header.contentAreaStart, true, `page ${String(p)} cell ${String(cell.index)}`);
        }
      }
      passed.push(`${fixture.name}: content-area observation`);
    });
  });
}

describe("B-tree oracle comparison summary", () => {
  test("comparisons passed and skipped", () => {
    console.log(`B-tree oracle comparisons passed (${String(passed.length)}): ${passed.join("; ")}`);
    console.log(`B-tree oracle checks skipped (${String(skipped.length)}): ${skipped.join("; ")}`);
    assert.equal(skipped.length, 1);
  });
});
