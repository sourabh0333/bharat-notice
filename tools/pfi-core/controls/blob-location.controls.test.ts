// Blob-location controls: src/blob-location.ts against the accepted D6-C1
// fixtures and SQLite's answers in the accepted D6-C2 oracle. No SQLite is run.
//
// Inputs: the table root from lookupTable(source, "control_rows", ...); the
// blob column position 2 (control_rows: id, label, body; a fact about these
// fixtures, not D22); the expected length from SQLite's length(body).
//
// Expected values come only from the oracle. blobPageCount is worked out here
// from the oracle's own values, without src/ code: the leaf piece [0,
// localSize), then each of the row's overflow pages in SQLite's dbstat order
// covering [start, start + payload) with payload from dbstat; the expected count
// is the number of distinct pages overlapping [blobOffset, blobOffset +
// blobLength). Page payloads, page order, page numbers and L are direct SQLite
// answers; localSize, payloadSize and blobOffset are the oracle's derived
// values (accepted through SQLite's per-leaf totals).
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
import { lookupTable } from "../src/schema.ts";
import { locateBlob, type BlobLocation } from "../src/blob-location.ts";
import { emptyLedger } from "../src/ownership.ts";
import { expectReason, expectValue } from "../test/helpers.ts";

const CONTROLS_DIR = dirname(fileURLToPath(import.meta.url));
const D6C_DIR = join(CONTROLS_DIR, "fixtures-d6c");
const D6C2_ORACLE = join(CONTROLS_DIR, "oracles-d6c", "oracle-d6c.json");
const D6C2_ORACLE_SHA256 = "b1186d5bbae13f138ba4b7dc322bed79510743222877734a1b96905589e55853";
const D6C1_MANIFEST_SHA256 = "446d63c8c95c6bd9fcf60f9f8ee0202c2818137d617c3b42161d55f0c04473b2";
const BODY_COLUMN = 2;

interface FileRecord {
  readonly file: string;
  readonly bytes: number;
  readonly sha256: string;
}

interface OracleRow {
  readonly rowid: string;
  readonly leafPage: number;
  readonly cellIndex: number;
  readonly bodyBytes: number;
  readonly extra: "text" | "null" | null;
  readonly recordHypothesis: string;
  readonly payloadSize: number;
  readonly localSize: number;
  readonly overflowPages: readonly number[];
  readonly blobOffset: number;
  readonly blobLength: number;
  readonly location: string;
}

interface D6C2Fixture {
  readonly name: string;
  readonly sqlite: {
    readonly pageSize: number;
    readonly trees: readonly {
      readonly schemaName: string;
      readonly overflowGroups: readonly { readonly parentPage: number; readonly cellIndex: number; readonly pages: readonly number[]; readonly payloads: readonly number[] }[];
    }[];
    readonly controlRows: { readonly rows: readonly OracleRow[] };
  };
}

interface GeneratorRow {
  readonly id: string;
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

const oracleBytes = readFileSync(D6C2_ORACLE);
const oracle = JSON.parse(readFileSync(D6C2_ORACLE, "utf8")) as { readonly fixtures: readonly D6C2Fixture[] };
const manifestBytes = readFileSync(join(D6C_DIR, "manifest.json"));
const manifest = JSON.parse(readFileSync(join(D6C_DIR, "manifest.json"), "utf8")) as {
  readonly fixtures: readonly {
    readonly name: string;
    readonly files: { readonly main: FileRecord; readonly wal: FileRecord | null };
    readonly generatorFacts: { readonly rows?: readonly GeneratorRow[]; readonly committedRows?: readonly GeneratorRow[] };
  }[];
};

function load(record: FileRecord): Uint8Array {
  const data = new Uint8Array(readFileSync(join(D6C_DIR, record.file)));
  if (data.length !== record.bytes || sha256(data) !== record.sha256) throw new Error(`fixture ${record.file} does not match its manifest`);
  return data;
}

function manifestFixture(name: string): (typeof manifest.fixtures)[number] {
  const m = manifest.fixtures.find((f) => f.name === name);
  if (m === undefined) throw new Error(`no manifest entry for ${name}`);
  return m;
}

function sourceFor(name: string): PageSource {
  const m = manifestFixture(name);
  return expectValue(createPageSource(load(m.files.main), m.files.wal === null ? null : load(m.files.wal)));
}

/** Expected blobPageCount from the oracle's values only. */
function expectedBlobPageCount(f: D6C2Fixture, row: OracleRow): number {
  const pieces: { readonly page: number; readonly start: number; readonly end: number }[] = [{ page: row.leafPage, start: 0, end: row.localSize }];
  if (row.overflowPages.length > 0) {
    const tree = f.sqlite.trees.find((t) => t.schemaName === "control_rows");
    const group = tree?.overflowGroups.find((g) => g.parentPage === row.leafPage && g.cellIndex === row.cellIndex);
    if (group === undefined) throw new Error(`${f.name} rowid ${row.rowid}: no oracle overflow group`);
    assert.deepEqual(group.pages, row.overflowPages);
    let start = row.localSize;
    group.pages.forEach((page, i) => {
      const payload = group.payloads[i] ?? 0;
      pieces.push({ page, start, end: start + payload });
      start += payload;
    });
    assert.equal(start, row.payloadSize, `${f.name} rowid ${row.rowid}: pieces end at P`);
  } else {
    assert.equal(row.localSize, row.payloadSize, `${f.name} rowid ${row.rowid}: local row`);
  }
  if (row.blobLength === 0) return 0;
  const blobEnd = row.blobOffset + row.blobLength;
  const pages = new Set<number>();
  for (const piece of pieces) {
    if (Math.max(row.blobOffset, piece.start) < Math.min(blobEnd, piece.end)) pages.add(piece.page);
  }
  return pages.size;
}

const summary: string[] = [];
const roots = new Map<string, number>();

function rootFor(name: string, source: PageSource): number {
  const cached = roots.get(name);
  if (cached !== undefined) return cached;
  const root = expectValue(lookupTable(source, "control_rows", emptyLedger())).rootPage;
  roots.set(name, root);
  return root;
}

describe("blob-location controls: oracle integrity", () => {
  test("the D6-C2 oracle and the D6-C1 manifest have their accepted hashes", () => {
    assert.equal(sha256(oracleBytes), D6C2_ORACLE_SHA256);
    assert.equal(sha256(manifestBytes), D6C1_MANIFEST_SHA256);
    assert.equal(oracle.fixtures.length, 11);
  });
});

describe("locateBlob against SQLite's answers (D6-C2 oracle)", () => {
  const results = new Map<string, BlobLocation>();

  test("every control_rows row: figures, location, overflowPageCount and an independently derived blobPageCount", () => {
    const classes = new Map<string, number>();
    let rows = 0;
    let maxBlobPages = 0;
    const overflowOnly: string[] = [];
    for (const f of oracle.fixtures) {
      const source = sourceFor(f.name);
      const root = rootFor(f.name, source);
      for (const row of f.sqlite.controlRows.rows) {
        const label = `${f.name} rowid ${row.rowid}`;
        const r = expectValue(locateBlob(source, root, BigInt(row.rowid), BODY_COLUMN, row.bodyBytes, emptyLedger()));
        assert.equal(r.rowid, BigInt(row.rowid), label);
        assert.equal(r.leafPage, row.leafPage, `${label}: leaf page`);
        assert.equal(r.cellIndex, row.cellIndex, `${label}: cell index`);
        assert.equal(r.payloadSize, row.payloadSize, `${label}: P`);
        assert.equal(r.usableSize, f.sqlite.pageSize, `${label}: U`);
        assert.equal(r.maxLocal, f.sqlite.pageSize - 35, `${label}: X`);
        assert.equal(r.localLength, row.localSize, `${label}: local size`);
        assert.equal(r.blobOffset, row.blobOffset, `${label}: b_off`);
        assert.equal(r.blobLength, row.blobLength, `${label}: L`);
        assert.equal(r.blobLength, row.bodyBytes, `${label}: L equals SQLite's length(body)`);
        assert.equal(r.location, row.location, `${label}: location`);
        assert.equal(r.overflowPageCount, row.overflowPages.length, `${label}: overflow pages`);
        assert.equal(r.blobPageCount, expectedBlobPageCount(f, row), `${label}: blob pages`);
        classes.set(r.location, (classes.get(r.location) ?? 0) + 1);
        maxBlobPages = Math.max(maxBlobPages, r.blobPageCount);
        if (r.location === "entirely in overflow") overflowOnly.push(`${f.name} rowid ${row.rowid}: ${String(r.blobPageCount)} blob page(s)`);
        results.set(`${f.name}:${row.rowid}`, r);
        rows += 1;
      }
    }
    assert.equal(rows, 15122);
    assert.equal(classes.get("entirely local"), 15096);
    assert.equal(classes.get("crosses the local/overflow boundary"), 24);
    assert.equal(classes.get("entirely in overflow"), 2);
    summary.push(`rows: ${String(rows)} located equal to SQLite's answers; 15,096 entirely local, 24 crossing, 2 entirely in overflow; largest blobPageCount ${String(maxBlobPages)}`);
    summary.push(`entirely in overflow: ${overflowOnly.join("; ")}`);
  });

  test("the 34 rows of F1-F5: figures and class equal the generator facts; crossing rows meet the Tier 1 precondition", () => {
    let compared = 0;
    let crossing = 0;
    for (const name of ["d6c-overflow-1024-wal", "d6c-overflow-4096-nowal", "d6c-overflow-512-freelist-nowal", "d6c-overflow-65536-nowal", "d6c-overflow-wal-uncommitted"]) {
      const m = manifestFixture(name);
      for (const fact of m.generatorFacts.rows ?? m.generatorFacts.committedRows ?? []) {
        if (fact.deleted === true) continue;
        const r = results.get(`${name}:${fact.id}`);
        if (r === undefined) throw new Error(`${name}: no result for row ${fact.id}`);
        const e = fact.revision6Expectation;
        assert.deepEqual(
          [r.payloadSize, r.localLength, r.overflowPageCount, r.blobOffset, r.blobLength, r.location],
          [e.payloadSize, e.local, e.overflowPages, e.blobOffset, e.blobLength, e.location],
          `${name} row ${fact.id}`,
        );
        if (r.location === "crosses the local/overflow boundary") {
          assert.equal(r.blobOffset < r.localLength && r.localLength < r.blobOffset + r.blobLength, true, `${name} row ${fact.id}: b_off < local < b_off + L`);
          crossing += 1;
        }
        compared += 1;
      }
    }
    assert.equal(compared, 34);
    summary.push(`generator facts: ${String(compared)} rows equal; ${String(crossing)} crossing rows meet b_off < local < b_off + L`);
  });
});

describe("locateBlob negative controls (D6-C2 oracle)", () => {
  test("short records, non-blob columns and a wrong length give the approved reasons", () => {
    let missing = 0;
    let notBlob = 0;
    let mismatch = 0;
    for (const f of oracle.fixtures) {
      const source = sourceFor(f.name);
      const root = rootFor(f.name, source);
      const first = f.sqlite.controlRows.rows[0];
      if (first === undefined) throw new Error(`${f.name}: no rows`);
      const rowid = BigInt(first.rowid);
      assert.equal(expectReason(locateBlob(source, root, rowid, 0, first.bodyBytes, emptyLedger())), "blob_column_not_blob", `${f.name}: id`);
      assert.equal(expectReason(locateBlob(source, root, rowid, 1, first.bodyBytes, emptyLedger())), "blob_column_not_blob", `${f.name}: label`);
      assert.equal(expectReason(locateBlob(source, root, rowid, BODY_COLUMN, first.bodyBytes + 1, emptyLedger())), "blob_length_mismatch", `${f.name}: length`);
      notBlob += 2;
      mismatch += 1;
      for (const row of f.sqlite.controlRows.rows) {
        if (row.extra === "null" && row.recordHypothesis.startsWith("3-column")) {
          assert.equal(expectReason(locateBlob(source, root, BigInt(row.rowid), 3, row.bodyBytes, emptyLedger())), "blob_column_missing", `${f.name} rowid ${row.rowid}`);
          missing += 1;
        }
      }
    }
    assert.equal(missing, 20);
    summary.push(`negative: ${String(missing)} blob_column_missing (short records), ${String(notBlob)} blob_column_not_blob, ${String(mismatch)} blob_length_mismatch`);
  });
});

describe("locateBlob with a shared ledger (D6-C2 oracle)", () => {
  test("lookupTable then locateBlob for every row, in one ledger, without conflict", () => {
    let located = 0;
    for (const f of oracle.fixtures) {
      const source = sourceFor(f.name);
      const found = expectValue(lookupTable(source, "control_rows", emptyLedger()));
      let ledger = found.ledger;
      for (const row of f.sqlite.controlRows.rows) {
        ledger = expectValue(locateBlob(source, found.rootPage, BigInt(row.rowid), BODY_COLUMN, row.bodyBytes, ledger)).ledger;
        located += 1;
      }
    }
    assert.equal(located, 15122);
    summary.push(`shared ledger: ${String(located)} rows located after the schema lookup, no conflict`);
  });
});

describe("blob-location controls summary", () => {
  test("summary", () => {
    for (const line of summary) console.log(`  ${line}`);
  });
});
