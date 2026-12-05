// Overflow-chain controls: src/overflow.ts against the accepted D6-C1 fixtures
// and SQLite's answers in the accepted D6-C2 oracle
// (controls/oracles-d6c/oracle-d6c.json). No SQLite is run here.
//
// Expected values come only from the oracle: each row's leaf page and cell
// (SQLite's leaf order, ncell and rowid order), its overflow pages in chain
// order (dbstat pageno ordered by the dbstat sequence number), each overflow
// page's payload bytes (dbstat payload), and the derived payload, local and
// overflow sizes and blob range accepted by the oracle's per-leaf totals. The
// reassembly check hashes the blob range read through the chain's pieces and
// compares it with the SHA-256 of the blob value SQLite returned and with the
// generator's inserted hash.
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
import { readOverflowChain, type OverflowChain } from "../src/overflow.ts";
import { expectValue } from "../test/helpers.ts";

const CONTROLS_DIR = dirname(fileURLToPath(import.meta.url));
const D6C_DIR = join(CONTROLS_DIR, "fixtures-d6c");
const ORACLE_FILE = join(CONTROLS_DIR, "oracles-d6c", "oracle-d6c.json");
/** SHA-256 of the accepted D6-C2 oracle. */
const ORACLE_SHA256 = "b1186d5bbae13f138ba4b7dc322bed79510743222877734a1b96905589e55853";
/** SHA-256 of the accepted D6-C1 manifest. */
const D6C1_MANIFEST_SHA256 = "446d63c8c95c6bd9fcf60f9f8ee0202c2818137d617c3b42161d55f0c04473b2";

interface FileRecord {
  readonly file: string;
  readonly bytes: number;
  readonly sha256: string;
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
  readonly bodySha256: string | null;
}

interface OracleSchemaRow extends OracleRow {
  readonly name: string;
}

interface OracleTree {
  readonly schemaName: string;
  readonly overflowGroups: readonly {
    readonly parentPage: number;
    readonly cellIndex: number;
    readonly pages: readonly number[];
    readonly payloads: readonly number[];
  }[];
}

interface OracleFixture {
  readonly name: string;
  readonly sqlite: {
    readonly trees: readonly OracleTree[];
    readonly controlRows: { readonly rows: readonly OracleControlRow[] };
    readonly schemaRows: { readonly rows: readonly OracleSchemaRow[] };
  };
}

interface ManifestFixture {
  readonly name: string;
  readonly files: { readonly main: FileRecord; readonly wal: FileRecord | null };
  readonly generatorFacts: {
    readonly rows?: readonly { readonly id: string; readonly insertedBodySha256: string; readonly deleted?: boolean }[];
    readonly committedRows?: readonly { readonly id: string; readonly insertedBodySha256: string }[];
  };
}

function sha256(data: Uint8Array): string {
  return createHash("sha256").update(data).digest("hex");
}

const oracleBytes = readFileSync(ORACLE_FILE);
const oracle = JSON.parse(readFileSync(ORACLE_FILE, "utf8")) as { readonly fixtures: readonly OracleFixture[] };
const manifestBytes = readFileSync(join(D6C_DIR, "manifest.json"));
const manifest = JSON.parse(readFileSync(join(D6C_DIR, "manifest.json"), "utf8")) as { readonly fixtures: readonly ManifestFixture[] };

function load(record: FileRecord): Uint8Array {
  const data = new Uint8Array(readFileSync(join(D6C_DIR, record.file)));
  if (data.length !== record.bytes || sha256(data) !== record.sha256) throw new Error(`fixture ${record.file} does not match the manifest`);
  return data;
}

function manifestFixture(name: string): ManifestFixture {
  const found = manifest.fixtures.find((f) => f.name === name);
  if (found === undefined) throw new Error(`no manifest entry for ${name}`);
  return found;
}

const sources = new Map<string, PageSource>();
function sourceFor(name: string): PageSource {
  const cached = sources.get(name);
  if (cached !== undefined) return cached;
  const m = manifestFixture(name);
  const source = expectValue(createPageSource(load(m.files.main), m.files.wal === null ? null : load(m.files.wal)));
  sources.set(name, source);
  return source;
}

function cellFor(source: PageSource, cache: Map<number, TableBtreePage>, row: OracleRow): TableLeafCell {
  let page = cache.get(row.leafPage);
  if (page === undefined) {
    page = expectValue(readTableBtreePage(source, row.leafPage));
    cache.set(row.leafPage, page);
  }
  const cell = page.cells[row.cellIndex];
  if (cell === undefined || cell.kind !== "table-leaf") throw new Error(`page ${String(row.leafPage)} cell ${String(row.cellIndex)} is not a leaf cell`);
  return cell;
}

/** The payload bytes read through the chain's pieces (test-side reassembly). */
function reassemble(source: PageSource, chain: OverflowChain): Uint8Array {
  const out = new Uint8Array(chain.payloadSize);
  for (const segment of chain.segments) {
    const image = expectValue(source.readPage(segment.pageNumber)).bytes();
    out.set(image.subarray(segment.pageOffset, segment.pageOffset + segment.length), segment.payloadStart);
  }
  return out;
}

/** Compares one row's chain with the oracle; returns the number of overflow pages. */
function checkRow(name: string, f: OracleFixture, schemaName: string, row: OracleRow, chain: OverflowChain): number {
  const label = `${name} ${schemaName} rowid ${row.rowid}`;
  assert.deepEqual(
    chain.pages.map((p) => p.pageNumber),
    row.overflowPages,
    `${label}: chain pages`,
  );
  assert.equal(chain.payloadSize, row.payloadSize, `${label}: payload size`);
  assert.equal(chain.localLength, row.localSize, `${label}: local size`);
  assert.equal(chain.overflowLength, row.overflowBytes, `${label}: overflow bytes`);
  assert.equal(chain.owner.leafPage, row.leafPage, `${label}: owner leaf page`);
  assert.equal(chain.owner.cellIndex, row.cellIndex, `${label}: owner cell index`);
  assert.equal(chain.owner.rowid, BigInt(row.rowid), `${label}: owner rowid`);
  if (row.overflowPages.length > 0) {
    const tree = f.sqlite.trees.find((t) => t.schemaName === schemaName);
    const group = tree?.overflowGroups.find((g) => g.parentPage === row.leafPage && g.cellIndex === row.cellIndex);
    if (group === undefined) throw new Error(`${label}: no oracle overflow group`);
    assert.deepEqual(chain.pages.map((p) => p.pageNumber), group.pages, `${label}: group pages`);
    assert.deepEqual(chain.pages.map((p) => p.contentLength), group.payloads, `${label}: bytes per page`);
    for (const page of chain.pages) {
      assert.equal(page.role, "overflow");
      assert.deepEqual(page.owner, chain.owner);
    }
  }
  return chain.pages.length;
}

const summary: string[] = [];

describe("overflow controls: oracle integrity", () => {
  test("the D6-C2 oracle and the D6-C1 manifest have their accepted hashes", () => {
    assert.equal(sha256(oracleBytes), ORACLE_SHA256);
    assert.equal(sha256(manifestBytes), D6C1_MANIFEST_SHA256);
    assert.equal(oracle.fixtures.length, 11);
  });
});

describe("overflow chains against SQLite's answers", () => {
  test("every control_rows and sqlite_schema row in the 11 fixtures", () => {
    let chains = 0;
    let pages = 0;
    let emptyControl = 0;
    let emptySchema = 0;
    for (const f of oracle.fixtures) {
      const source = sourceFor(f.name);
      const cache = new Map<number, TableBtreePage>();
      for (const row of f.sqlite.controlRows.rows) {
        const chain = expectValue(readOverflowChain(source, row.leafPage, cellFor(source, cache, row)));
        const count = checkRow(f.name, f, "control_rows", row, chain);
        if (count === 0) emptyControl += 1;
        else {
          chains += 1;
          pages += count;
        }
      }
      for (const row of f.sqlite.schemaRows.rows) {
        const chain = expectValue(readOverflowChain(source, row.leafPage, cellFor(source, cache, row)));
        const count = checkRow(f.name, f, "sqlite_schema", row, chain);
        if (count === 0) emptySchema += 1;
        else {
          chains += 1;
          pages += count;
        }
      }
    }
    assert.equal(chains, 28);
    assert.equal(pages, 278);
    assert.equal(emptyControl, 15096);
    assert.equal(emptySchema, 218);
    summary.push(`chains: ${String(chains)} chains, ${String(pages)} overflow pages equal SQLite's (pages, order, bytes per page, owner); ${String(emptyControl)} control_rows and ${String(emptySchema)} sqlite_schema rows without overflow give empty chains`);
  });
});

describe("reassembly (D3, for this SQLite build)", () => {
  test("the blob range read through each chain hashes to the value SQLite returned and to the inserted value", () => {
    let compared = 0;
    for (const name of [
      "d6c-overflow-1024-wal",
      "d6c-overflow-4096-nowal",
      "d6c-overflow-512-freelist-nowal",
      "d6c-overflow-65536-nowal",
      "d6c-overflow-wal-uncommitted",
    ]) {
      const f = oracle.fixtures.find((x) => x.name === name);
      if (f === undefined) throw new Error(`no oracle entry for ${name}`);
      const source = sourceFor(name);
      const cache = new Map<number, TableBtreePage>();
      const m = manifestFixture(name);
      const facts = m.generatorFacts.rows ?? m.generatorFacts.committedRows ?? [];
      for (const row of f.sqlite.controlRows.rows) {
        const chain = expectValue(readOverflowChain(source, row.leafPage, cellFor(source, cache, row)));
        const payload = reassemble(source, chain);
        const blob = payload.subarray(row.blobOffset, row.blobOffset + row.blobLength);
        assert.equal(blob.length, row.blobLength);
        assert.equal(sha256(blob), row.bodySha256, `${name} rowid ${row.rowid}: SQLite's blob`);
        const fact = facts.find((x) => x.id === row.rowid);
        if (fact === undefined) throw new Error(`${name}: no generator fact for row ${row.rowid}`);
        assert.equal(sha256(blob), fact.insertedBodySha256, `${name} rowid ${row.rowid}: inserted blob`);
        compared += 1;
      }
    }
    assert.equal(compared, 34);
    summary.push(`reassembly: ${String(compared)} blobs read through their chains equal SQLite's returned and the inserted values (SHA-256)`);
  });
});

describe("overflow controls summary", () => {
  test("summary", () => {
    for (const line of summary) console.log(`  ${line}`);
  });
});
