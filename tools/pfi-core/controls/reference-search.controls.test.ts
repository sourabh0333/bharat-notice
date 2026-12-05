// Reference search controls (stage RS-2): the standalone search engine against
// the accepted D6-A and D6-C1 fixtures, with expectations from an independent
// oracle in this file. Specification: docs/REFERENCE_SEARCH_SPEC_REVISION_3.4.md,
// sections 2 and 12.3. No SQLite is run, and no fixture, manifest or oracle file
// is changed.
//
// Oracle independence: no search or classification code is used to decide
// what to expect. Units, V (from salts), frame page numbers and sel(p) are
// worked out here from the raw fixture bytes; N is SQLite's page count from the
// manifests; C comes from the provenance table (D6-A: SQLite's PASSIVE log;
// D6-C: the manifest lengths, Conditional). Hits and complete matches are byte
// comparisons at every position; no SHA-256 is used for matching. The accepted
// page source is used only for the V and C agreement checks, and the accepted
// schema, ownership and blob-location modules only for the D6-A byte
// cross-check. Neither changes any evidence label.
//
// Coverage: 53 search calls (A1-A13: 13; C1-C19: 19; NI-1 on every fixture: 21)
// on a selected subset of references across all 21 fixtures; not every
// eligible row is covered.
//
// Privacy: output is limited to fixture and reference IDs, counts, verdicts,
// reasons and evidence labels. Hashes, reference-window bytes, blob bytes and
// file bytes are never printed; hash and byte checks assert true or false.
//
// Oracle limitations (section 12.3): it assumes no SHA-256 collisions; V from
// salts checks only consistency with the parser's checksum rule; C's
// provenance varies (labels below); "The oracle has the same author as the
// search; its independence comes from using a different method."; D6-A
// reference bytes are conditional; only SQLite 3.54.1 is covered.
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

import { searchReference, type ReferenceInput, type ReferenceSearchResult, type SearchClass, type UnitWithHits } from "../src/reference-search.ts";
import { createPageSource, type PageSource } from "../src/page-source.ts";
import { lookupTable } from "../src/schema.ts";
import { emptyLedger, traceRow } from "../src/ownership.ts";
import { locateBlob } from "../src/blob-location.ts";
import type { NotEstablishedReason } from "../src/outcome.ts";
import { expectReason, expectValue } from "../test/helpers.ts";

const CONTROLS_DIR = dirname(fileURLToPath(import.meta.url));
const D6A_DIR = join(CONTROLS_DIR, "fixtures");
const D6C_DIR = join(CONTROLS_DIR, "fixtures-d6c");
const ORACLE_PATH = join(CONTROLS_DIR, "oracles-d6c", "oracle-d6c.json");
const D6C2_ORACLE_SHA256 = "b1186d5bbae13f138ba4b7dc322bed79510743222877734a1b96905589e55853";
const D6C1_MANIFEST_SHA256 = "446d63c8c95c6bd9fcf60f9f8ee0202c2818137d617c3b42161d55f0c04473b2";
const BODY_COLUMN = 2;

// The search module's file name, built from parts so that the only line of
// this file containing it is the permitted import above (section 2 check).
const MODULE = ["reference", "search"].join("-");
const ENTRY_POINT = `${MODULE}.controls.test.ts`;
const PERMITTED_IMPORT = `import { searchReference, type ReferenceInput, type ReferenceSearchResult, type SearchClass, type UnitWithHits } from "../src/${MODULE}.ts";`;
const SOURCE_EXTENSIONS: readonly string[] = [".ts", ".tsx", ".mts", ".cts", ".js", ".jsx", ".mjs", ".cjs"];
const ALLOWED_SOURCES: readonly string[] = [
  "blob-location.controls.test.ts",
  "btree.controls.test.ts",
  "controls.test.ts",
  "d6c-oracle.controls.test.ts",
  "d6c.controls.test.ts",
  "generate-d6c.ts",
  "generate.ts",
  "node-builtins.d.ts",
  "oracle-btree.ts",
  "oracle-d6c.ts",
  "overflow.controls.test.ts",
  "ownership.controls.test.ts",
  "record.controls.test.ts",
  ENTRY_POINT,
  "rowid-search.controls.test.ts",
  "schema.controls.test.ts",
];

// Evidence labels, in Revision 3.4's wording (section 12.3, lines 613-617 and 641-653).
const D6A_WAL_LABEL = "Verified (SQLite 3.54.1 output); D6-A checksum rule: Verified for the parser against that rule only";
const VERIFIED = "Verified";
const F5_LABEL = "C conditional; V = 307 unverified";
const CONDITIONAL_V_UNVERIFIED = "Conditional; V unverified";
const D6A_REFERENCE = "Conditional";
const D6C_REFERENCE = "Verified";
const D6C_ANY_ROW = "Verified (reproduced bytes match at least one oracle body hash; no row claimed)";
const F5_UNCOMMITTED = "Conditional (interpretation: a generator fact only)";
const F7_F8_FOUR_BYTE = "Conditional (interpretation: generator fact only; the oracle records SQLite length(body) = 4 for every row)";
const NI_LABEL = "Conditional (interpretation: never-inserted reference built by the test)";

const CLASS_ORDER: readonly SearchClass[] = [
  "main file",
  "WAL header/frame metadata",
  "WAL committed",
  "WAL valid uncommitted",
  "WAL beyond the valid prefix",
];

// ---------------------------------------------------------------------------
// Manifests, oracle and fixtures

interface FileRecord {
  readonly file: string;
  readonly bytes: number;
  readonly sha256: string;
}

interface D6AControl {
  readonly name: string;
  readonly files: { readonly main: FileRecord; readonly wal: FileRecord | null };
  readonly oracle: Readonly<Record<string, number | boolean | string | null>>;
}

interface D6CFixture {
  readonly name: string;
  readonly pageSize: number;
  readonly files: { readonly main: FileRecord; readonly wal: FileRecord | null };
  readonly sqliteEvidence: {
    readonly pageCount: number;
    readonly walBytesAtCapture?: number | null;
    readonly walBytesAfterLastCommit?: number;
  };
}

interface OracleRow {
  readonly rowid: string;
  readonly bodyBytes: number;
  readonly leafPage: number;
  readonly overflowPages: readonly number[];
  readonly bodySha256: string | null;
}

interface OracleFixture {
  readonly name: string;
  readonly sqlite: { readonly controlRows: { readonly rows: readonly OracleRow[] } };
}

function sha256Hex(data: Uint8Array): string {
  return createHash("sha256").update(data).digest("hex");
}

function sha256Bytes(data: Uint8Array): Uint8Array {
  return createHash("sha256").update(data).digest();
}

const d6aManifest = JSON.parse(readFileSync(join(D6A_DIR, "manifest.json"), "utf8")) as {
  readonly controls: readonly D6AControl[];
};
const d6cManifestBytes = readFileSync(join(D6C_DIR, "manifest.json"));
const d6cManifest = JSON.parse(readFileSync(join(D6C_DIR, "manifest.json"), "utf8")) as {
  readonly fixtures: readonly D6CFixture[];
};
const oracleBytes = readFileSync(ORACLE_PATH);
const oracle = JSON.parse(readFileSync(ORACLE_PATH, "utf8")) as { readonly fixtures: readonly OracleFixture[] };

function load(dir: string, record: FileRecord): Uint8Array {
  const data = new Uint8Array(readFileSync(join(dir, record.file)));
  if (data.length !== record.bytes || sha256Hex(data) !== record.sha256) {
    throw new Error(`fixture ${record.file} does not match its manifest`);
  }
  return data;
}

interface Fixture {
  /** Printed ID. */
  readonly id: string;
  readonly name: string;
  readonly main: Uint8Array;
  readonly wal: Uint8Array | null;
  /** N: SQLite's page count. */
  readonly pageCount: number;
  /** C from the provenance table (0 when no WAL frames are committed or there is no WAL). */
  readonly commitBoundary: number;
  readonly fixtureLabel: string;
  /** The page source's reason when the fixture is refused (D1), otherwise null. */
  readonly expectedFailure: NotEstablishedReason | null;
}

function oracleNumber(control: D6AControl, field: string): number {
  const value = control.oracle[field];
  if (typeof value !== "number") throw new Error(`manifest field ${field} missing for ${control.name}`);
  return value;
}

function d6aFixture(name: string, label: string, usesCommittedFrames: boolean, expectedFailure: NotEstablishedReason | null): Fixture {
  const control = d6aManifest.controls.find((candidate) => candidate.name === name);
  if (control === undefined) throw new Error(`no D6-A manifest entry for ${name}`);
  return {
    id: name,
    name,
    main: load(D6A_DIR, control.files.main),
    wal: control.files.wal === null ? null : load(D6A_DIR, control.files.wal),
    pageCount: oracleNumber(control, "sqlitePageCount"),
    commitBoundary: usesCommittedFrames ? oracleNumber(control, "sqliteCommittedFrames") : 0,
    fixtureLabel: label,
    expectedFailure,
  };
}

/** D6-C commit boundaries (section 12.3 provenance table): value, manifest field it is derived from, label. */
interface D6CBoundary {
  readonly id: string;
  readonly name: string;
  readonly commitBoundary: number;
  readonly source: "walBytesAtCapture" | "walBytesAfterLastCommit" | null;
  readonly label: string;
}

const D6C_BOUNDARIES: readonly D6CBoundary[] = [
  { id: "F1", name: "d6c-overflow-1024-wal", commitBoundary: 70, source: "walBytesAtCapture", label: CONDITIONAL_V_UNVERIFIED },
  { id: "F2", name: "d6c-overflow-4096-nowal", commitBoundary: 0, source: null, label: VERIFIED },
  { id: "F3", name: "d6c-overflow-512-freelist-nowal", commitBoundary: 0, source: null, label: VERIFIED },
  { id: "F4", name: "d6c-overflow-65536-nowal", commitBoundary: 0, source: null, label: VERIFIED },
  { id: "F5", name: "d6c-overflow-wal-uncommitted", commitBoundary: 19, source: "walBytesAfterLastCommit", label: F5_LABEL },
  { id: "F6", name: "d6c-rowid-extremes-wal", commitBoundary: 3, source: "walBytesAtCapture", label: CONDITIONAL_V_UNVERIFIED },
  { id: "F7", name: "d6c-deep-tree-512-nowal", commitBoundary: 0, source: null, label: VERIFIED },
  { id: "F8", name: "d6c-deep-tree-1024-wal", commitBoundary: 289, source: "walBytesAtCapture", label: CONDITIONAL_V_UNVERIFIED },
  { id: "F9", name: "d6c-without-rowid-nowal", commitBoundary: 0, source: null, label: VERIFIED },
  { id: "F10", name: "d6c-schema-interior-wal", commitBoundary: 134, source: "walBytesAtCapture", label: CONDITIONAL_V_UNVERIFIED },
  { id: "F11", name: "d6c-schema-interior-nowal", commitBoundary: 0, source: null, label: VERIFIED },
];

function d6cManifestFixture(name: string): D6CFixture {
  const found = d6cManifest.fixtures.find((candidate) => candidate.name === name);
  if (found === undefined) throw new Error(`no D6-C manifest entry for ${name}`);
  return found;
}

function d6cFixture(boundary: D6CBoundary): Fixture {
  const m = d6cManifestFixture(boundary.name);
  return {
    id: `${boundary.id} ${boundary.name}`,
    name: boundary.name,
    main: load(D6C_DIR, m.files.main),
    wal: m.files.wal === null ? null : load(D6C_DIR, m.files.wal),
    pageCount: m.sqliteEvidence.pageCount,
    commitBoundary: boundary.commitBoundary,
    fixtureLabel: boundary.label,
    expectedFailure: null,
  };
}

const FIXTURES: readonly Fixture[] = [
  d6aFixture("wal-committed-4096", D6A_WAL_LABEL, true, null),
  d6aFixture("wal-committed-1024", D6A_WAL_LABEL, true, null),
  d6aFixture("wal-repeated-versions", D6A_WAL_LABEL, true, null),
  d6aFixture("wal-after-passive-checkpoint", D6A_WAL_LABEL, true, null),
  d6aFixture("wal-after-reset", D6A_WAL_LABEL, true, null),
  d6aFixture("wal-empty-after-truncate", VERIFIED, false, null),
  d6aFixture("wal-uncommitted-tail", D6A_WAL_LABEL, true, null),
  d6aFixture("wal-65536-d1", VERIFIED, false, "wal_page_size_65536_unsupported"),
  d6aFixture("no-wal-4096", VERIFIED, false, null),
  d6aFixture("no-wal-65536", VERIFIED, false, null),
  ...D6C_BOUNDARIES.map(d6cFixture),
];

function fixture(name: string): Fixture {
  const found = FIXTURES.find((candidate) => candidate.name === name);
  if (found === undefined) throw new Error(`no fixture ${name}`);
  return found;
}

function oracleRows(name: string): readonly OracleRow[] {
  const found = oracle.fixtures.find((candidate) => candidate.name === name);
  if (found === undefined) throw new Error(`no D6-C2 oracle entry for ${name}`);
  return found.sqlite.controlRows.rows;
}

// ---------------------------------------------------------------------------
// Bytes

/** Invented blob content, as both generators write it (controls/generate.ts and controls/generate-d6c.ts). */
function inventedBody(seed: number, size: number, version: number): Uint8Array {
  const body = new Uint8Array(size);
  for (let j = 0; j < size; j += 1) body[j] = (seed * 131 + j * 17 + version * 29 + 7) & 0xff;
  return body;
}

/** NI-1: a step-37 run, which neither generator writes. */
function neverInserted(): Uint8Array {
  const bytes = new Uint8Array(64);
  for (let j = 0; j < 64; j += 1) bytes[j] = (0x5b + 37 * j) & 0xff;
  return bytes;
}

function bytesEqual(a: Uint8Array, aStart: number, b: Uint8Array, bStart: number, length: number): boolean {
  for (let j = 0; j < length; j += 1) {
    if (a[aStart + j] !== b[bStart + j]) return false;
  }
  return true;
}

/** A 16-byte window as a string key (one character per byte); compared, never printed. */
function windowKey(bytes: Uint8Array, start: number): string {
  let key = "";
  for (let j = 0; j < 16; j += 1) key += String.fromCharCode(bytes[start + j] ?? 0);
  return key;
}

function windowKeys(blob: Uint8Array): Set<string> {
  const keys = new Set<string>();
  for (let k = 0; k + 16 <= blob.length; k += 1) keys.add(windowKey(blob, k));
  return keys;
}

function u16(bytes: Uint8Array, offset: number): number {
  return (bytes[offset] ?? 0) * 256 + (bytes[offset + 1] ?? 0);
}

function u32(bytes: Uint8Array, offset: number): number {
  return (bytes[offset] ?? 0) * 16777216 + (bytes[offset + 1] ?? 0) * 65536 + (bytes[offset + 2] ?? 0) * 256 + (bytes[offset + 3] ?? 0);
}

function makeReference(bytes: Uint8Array, rowid: bigint): ReferenceInput {
  const windowCount = Math.max(0, bytes.length - 15);
  const windowHashes = new Uint8Array(32 * windowCount);
  for (let k = 0; k < windowCount; k += 1) windowHashes.set(sha256Bytes(bytes.subarray(k, k + 16)), 32 * k);
  return { rowid, length: bytes.length, wholeHash: sha256Bytes(bytes), windowHashes };
}

// ---------------------------------------------------------------------------
// The independent oracle (section 12.3)

type UnitKind = UnitWithHits["kind"];
type UnitStatus = UnitWithHits["status"];

interface OracleUnit {
  readonly file: "main" | "wal";
  readonly kind: UnitKind;
  readonly start: number;
  readonly length: number;
  readonly pageNumber: number | null;
  readonly frameIndex: number | null;
  readonly searchClass: SearchClass;
  readonly status: UnitStatus;
}

interface OracleLayout {
  readonly units: readonly OracleUnit[];
  /** V from salts: leading frames whose salts equal the WAL header's. */
  readonly saltPrefix: number;
  /** sel(p) for p <= N from frames 1..C. */
  readonly selection: ReadonlyMap<number, number>;
  readonly pageSize: number;
}

function oracleLayout(f: Fixture): OracleLayout {
  const field = u16(f.main, 16);
  const pageSize = field === 1 ? 65536 : field;
  const frameSize = 24 + pageSize;
  const wal = f.wal;
  const pages: number[] = [];
  let complete = 0;
  let tail = 0;
  let saltPrefix = 0;
  if (wal !== null && wal.length > 0) {
    complete = Math.floor((wal.length - 32) / frameSize);
    tail = wal.length - 32 - complete * frameSize;
    for (let index = 1; index <= complete; index += 1) pages.push(u32(wal, 32 + (index - 1) * frameSize));
    while (saltPrefix < complete && bytesEqual(wal, 32 + saltPrefix * frameSize + 8, wal, 16, 8)) saltPrefix += 1;
  }
  const selection = new Map<number, number>();
  for (let index = 1; index <= f.commitBoundary; index += 1) {
    const page = pages[index - 1];
    if (page !== undefined && page <= f.pageCount) selection.set(page, index);
  }

  const units: OracleUnit[] = [];
  const whole = Math.floor(f.main.length / pageSize);
  for (let page = 1; page <= whole; page += 1) {
    units.push({
      file: "main",
      kind: "main-page",
      start: (page - 1) * pageSize,
      length: pageSize,
      pageNumber: page,
      frameIndex: null,
      searchClass: "main file",
      status: page <= f.pageCount && !selection.has(page) ? "current" : "historical",
    });
  }
  if (f.main.length > whole * pageSize) {
    units.push({
      file: "main",
      kind: "main-tail",
      start: whole * pageSize,
      length: f.main.length - whole * pageSize,
      pageNumber: null,
      frameIndex: null,
      searchClass: "main file",
      status: "historical",
    });
  }
  if (wal !== null && wal.length > 0) {
    units.push({
      file: "wal",
      kind: "wal-header",
      start: 0,
      length: 32,
      pageNumber: null,
      frameIndex: null,
      searchClass: "WAL header/frame metadata",
      status: "historical",
    });
    for (let index = 1; index <= complete; index += 1) {
      const start = 32 + (index - 1) * frameSize;
      const valid = index <= saltPrefix;
      const page = valid ? (pages[index - 1] ?? null) : null;
      units.push({
        file: "wal",
        kind: "frame-header",
        start,
        length: 24,
        pageNumber: page,
        frameIndex: index,
        searchClass: valid ? "WAL header/frame metadata" : "WAL beyond the valid prefix",
        status: "historical",
      });
      const committed = index <= f.commitBoundary;
      const dataClass: SearchClass = committed ? "WAL committed" : valid ? "WAL valid uncommitted" : "WAL beyond the valid prefix";
      const current = committed && page !== null && selection.get(page) === index;
      units.push({
        file: "wal",
        kind: "frame-data",
        start: start + 24,
        length: pageSize,
        pageNumber: page,
        frameIndex: index,
        searchClass: dataClass,
        status: current ? "current" : "historical",
      });
    }
    if (tail > 0) {
      units.push({
        file: "wal",
        kind: "wal-partial-tail",
        start: wal.length - tail,
        length: tail,
        pageNumber: null,
        frameIndex: null,
        searchClass: "WAL beyond the valid prefix",
        status: "historical",
      });
    }
  }
  return { units, saltPrefix, selection, pageSize };
}

type PlainUnit = Omit<UnitWithHits, "completeMatchOffsets"> & { readonly offsets: readonly number[] };

interface PlainResult {
  readonly rowid: bigint;
  readonly referenceLength: number;
  readonly windowCount: number;
  readonly verdict: ReferenceSearchResult["verdict"];
  readonly classes: readonly PlainClass[];
  readonly units: readonly PlainUnit[];
}

interface PlainClass {
  readonly class: SearchClass;
  readonly unitsScanned: number;
  readonly unitsWithHits: number;
  readonly unitsWithoutHits: number;
  readonly windowsScanned: number;
  readonly hits: number;
  readonly completeMatches: number;
  readonly currentCompleteMatches: number;
}

function plain(result: ReferenceSearchResult): PlainResult {
  return {
    rowid: result.rowid,
    referenceLength: result.referenceLength,
    windowCount: result.windowCount,
    verdict: result.verdict,
    classes: result.classes.map(
      (summary): PlainClass => ({
        class: summary.class,
        unitsScanned: summary.unitsScanned,
        unitsWithHits: summary.unitsWithHits,
        unitsWithoutHits: summary.unitsWithoutHits,
        windowsScanned: summary.windowsScanned,
        hits: summary.hits,
        completeMatches: summary.completeMatches,
        currentCompleteMatches: summary.currentCompleteMatches,
      }),
    ),
    units: result.unitsWithHits.map(
      (unit): PlainUnit => ({
        file: unit.file,
        kind: unit.kind,
        pageNumber: unit.pageNumber,
        frameIndex: unit.frameIndex,
        fileOffset: unit.fileOffset,
        length: unit.length,
        class: unit.class,
        status: unit.status,
        windowsScanned: unit.windowsScanned,
        hits: unit.hits,
        verdict: unit.verdict,
        completeMatchCount: unit.completeMatchCount,
        offsets: Array.from(unit.completeMatchOffsets()),
      }),
    ),
  };
}

interface MutableTotals {
  unitsScanned: number;
  unitsWithHits: number;
  unitsWithoutHits: number;
  windowsScanned: number;
  hits: number;
  completeMatches: number;
  currentCompleteMatches: number;
}

function zeroTotals(): MutableTotals {
  return {
    unitsScanned: 0,
    unitsWithHits: 0,
    unitsWithoutHits: 0,
    windowsScanned: 0,
    hits: 0,
    completeMatches: 0,
    currentCompleteMatches: 0,
  };
}

/**
 * The oracle's expected result: a hit is a 16-byte window equal, byte for byte,
 * to one of the reference blob's windows; a complete match is a start position
 * where the unit's bytes equal the blob (every position checked, never skipping
 * ahead), counted only when the reference's H is the blob's hash.
 */
function expectedResult(f: Fixture, layout: OracleLayout, blob: Uint8Array, reference: ReferenceInput): PlainResult {
  const keys = windowKeys(blob);
  const hashMatches = reference.wholeHash.length === 32 && bytesEqual(sha256Bytes(blob), 0, reference.wholeHash, 0, 32);
  const totals: Record<SearchClass, MutableTotals> = {
    "main file": zeroTotals(),
    "WAL header/frame metadata": zeroTotals(),
    "WAL committed": zeroTotals(),
    "WAL valid uncommitted": zeroTotals(),
    "WAL beyond the valid prefix": zeroTotals(),
  };
  const units: PlainUnit[] = [];
  for (const unit of layout.units) {
    const bytes = unit.file === "main" ? f.main : f.wal;
    if (bytes === null) throw new Error("the oracle layout has WAL units but there is no WAL");
    const windowsScanned = Math.max(0, unit.length - 15);
    let hits = 0;
    for (let t = 0; t < windowsScanned; t += 1) {
      if (keys.has(windowKey(bytes, unit.start + t))) hits += 1;
    }
    const offsets: number[] = [];
    if (hashMatches) {
      for (let s = 0; s + blob.length <= unit.length; s += 1) {
        if (bytesEqual(bytes, unit.start + s, blob, 0, blob.length)) offsets.push(unit.start + s);
      }
    }
    const classTotals = totals[unit.searchClass];
    classTotals.unitsScanned += 1;
    if (hits > 0) {
      classTotals.unitsWithHits += 1;
    } else {
      classTotals.unitsWithoutHits += 1;
    }
    classTotals.windowsScanned += windowsScanned;
    classTotals.hits += hits;
    classTotals.completeMatches += offsets.length;
    if (unit.status === "current") classTotals.currentCompleteMatches += offsets.length;
    if (hits > 0) {
      units.push({
        file: unit.file,
        kind: unit.kind,
        pageNumber: unit.pageNumber,
        frameIndex: unit.frameIndex,
        fileOffset: unit.start,
        length: unit.length,
        class: unit.searchClass,
        status: unit.status,
        windowsScanned,
        hits,
        verdict: offsets.length > 0 ? "complete" : "partial",
        completeMatchCount: offsets.length,
        offsets,
      });
    }
  }
  const verdict: ReferenceSearchResult["verdict"] = units.some((unit) => unit.completeMatchCount > 0)
    ? "complete match"
    : units.length > 0
      ? "partial match"
      : "no detectable 16-byte reference segment";
  return {
    rowid: reference.rowid,
    referenceLength: reference.length,
    windowCount: reference.length - 15,
    verdict,
    classes: CLASS_ORDER.map((searchClass): PlainClass => ({ class: searchClass, ...totals[searchClass] })),
    units,
  };
}

/** The unit holding page p's selected image: frame sel(p)'s data, otherwise main page p. */
function unitOffsetForPage(layout: OracleLayout, page: number): { readonly file: "main" | "wal"; readonly offset: number } {
  const frame = layout.selection.get(page);
  if (frame !== undefined) return { file: "wal", offset: 32 + (frame - 1) * (24 + layout.pageSize) + 24 };
  return { file: "main", offset: (page - 1) * layout.pageSize };
}

// ---------------------------------------------------------------------------
// D6-A byte cross-check through the accepted record and chain code (precondition only)

function currentBody(f: Fixture, rowid: bigint, length: number): Uint8Array {
  const source: PageSource = expectValue(createPageSource(f.main, f.wal));
  const table = expectValue(lookupTable(source, "control_rows", emptyLedger()));
  const trace = expectValue(traceRow(source, table.rootPage, rowid, table.ledger));
  const location = expectValue(locateBlob(source, table.rootPage, rowid, BODY_COLUMN, length, table.ledger));
  const payload = new Uint8Array(trace.chain.payloadSize);
  for (const segment of trace.chain.segments) {
    const image = expectValue(source.readPage(segment.pageNumber)).bytes();
    payload.set(image.subarray(segment.pageOffset, segment.pageOffset + segment.length), segment.payloadStart);
  }
  return payload.subarray(location.blobOffset, location.blobOffset + length);
}

// ---------------------------------------------------------------------------
// The reference manifest (a selected subset)

type Verification =
  | { readonly kind: "d6a-current"; readonly rowid: bigint; readonly parent: Uint8Array }
  | { readonly kind: "d6c-row"; readonly rowid: string; readonly parent: Uint8Array }
  | { readonly kind: "d6c-any-row"; readonly parent: Uint8Array }
  /** C13, C14: every oracle row of the fixture has SQLite length(body) = bodyBytes (no body hash exists). */
  | { readonly kind: "sqlite-body-length"; readonly bodyBytes: number }
  | { readonly kind: "formula-only" };

type Expectation =
  | { readonly kind: "current" }
  | { readonly kind: "historical" }
  | { readonly kind: "complete" }
  | { readonly kind: "boundary"; readonly rowid: string }
  | { readonly kind: "refused-s2" }
  | { readonly kind: "refused-s10" };

interface ReferenceSpec {
  readonly id: string;
  readonly fixture: string;
  readonly description: string;
  readonly bytes: Uint8Array;
  readonly rowid: bigint;
  readonly category: 1 | 2 | 3;
  readonly referenceLabel: string;
  readonly verification: Verification;
  readonly expect: Expectation;
}

function d6a(id: string, name: string, description: string, parent: Uint8Array, range: readonly [number, number] | null, rowid: bigint, category: 1 | 2 | 3, verification: Verification, expect: Expectation): ReferenceSpec {
  return {
    id,
    fixture: name,
    description,
    bytes: range === null ? parent : parent.slice(range[0], range[1]),
    rowid,
    category,
    referenceLabel: D6A_REFERENCE,
    verification,
    expect,
  };
}

function d6c(id: string, name: string, description: string, parent: Uint8Array, range: readonly [number, number] | null, rowid: bigint, category: 1 | 2 | 3, referenceLabel: string, verification: Verification, expect: Expectation): ReferenceSpec {
  return {
    id,
    fixture: name,
    description,
    bytes: range === null ? parent : parent.slice(range[0], range[1]),
    rowid,
    category,
    referenceLabel,
    verification,
    expect,
  };
}

const A_ROW1_700 = inventedBody(1, 700, 0);
const A_ROW11_700 = inventedBody(11, 700, 0);
const A_V4 = inventedBody(1, 200, 4);
const A_ROW31 = inventedBody(31, 100, 0);

const REFERENCES: readonly ReferenceSpec[] = [
  d6a("A1", "wal-committed-4096", "row 1 (seed 1, version 0), bytes [0, 100)", A_ROW1_700, [0, 100], 1n, 2, { kind: "d6a-current", rowid: 1n, parent: A_ROW1_700 }, { kind: "current" }),
  d6a("A2", "wal-committed-4096", "row 1, whole body", A_ROW1_700, null, 1n, 3, { kind: "d6a-current", rowid: 1n, parent: A_ROW1_700 }, { kind: "refused-s10" }),
  d6a("A3", "wal-committed-1024", "row 1, bytes [0, 100)", A_ROW1_700, [0, 100], 1n, 2, { kind: "d6a-current", rowid: 1n, parent: A_ROW1_700 }, { kind: "current" }),
  d6a("A4", "wal-repeated-versions", "row 1, version 0, whole body", inventedBody(1, 200, 0), null, 1n, 1, { kind: "formula-only" }, { kind: "historical" }),
  d6a("A5", "wal-repeated-versions", "row 1, version 2, whole body", inventedBody(1, 200, 2), null, 1n, 1, { kind: "formula-only" }, { kind: "historical" }),
  d6a("A6", "wal-repeated-versions", "row 1, version 3, whole body", inventedBody(1, 200, 3), null, 1n, 1, { kind: "formula-only" }, { kind: "historical" }),
  d6a("A7", "wal-repeated-versions", "row 1, version 4, whole body", A_V4, null, 1n, 1, { kind: "d6a-current", rowid: 1n, parent: A_V4 }, { kind: "current" }),
  d6a("A8", "wal-after-passive-checkpoint", "row 11, bytes [0, 100)", A_ROW11_700, [0, 100], 11n, 2, { kind: "d6a-current", rowid: 11n, parent: A_ROW11_700 }, { kind: "current" }),
  d6a("A9", "wal-after-reset", "row 31, whole body", A_ROW31, null, 31n, 1, { kind: "d6a-current", rowid: 31n, parent: A_ROW31 }, { kind: "current" }),
  d6a("A10", "wal-empty-after-truncate", "row 1, bytes [0, 100)", A_ROW1_700, [0, 100], 1n, 2, { kind: "d6a-current", rowid: 1n, parent: A_ROW1_700 }, { kind: "current" }),
  d6a("A11", "wal-uncommitted-tail", "uncommitted row 1001, bytes [0, 100)", inventedBody(1001, 1000, 0), [0, 100], 1001n, 2, { kind: "formula-only" }, { kind: "current" }),
  d6a("A12", "no-wal-4096", "row 11, bytes [0, 100)", A_ROW11_700, [0, 100], 11n, 2, { kind: "d6a-current", rowid: 11n, parent: A_ROW11_700 }, { kind: "current" }),
  d6a("A13", "no-wal-65536", "row 1, bytes [0, 100)", A_ROW1_700, [0, 100], 1n, 2, { kind: "d6a-current", rowid: 1n, parent: A_ROW1_700 }, { kind: "current" }),

  d6c("C1", "d6c-overflow-1024-wal", "row 8, whole body", inventedBody(8, 64, 0), null, 8n, 1, D6C_REFERENCE, { kind: "d6c-row", rowid: "8", parent: inventedBody(8, 64, 0) }, { kind: "current" }),
  d6c("C2", "d6c-overflow-1024-wal", "row 10, whole body", inventedBody(10, 100, 0), null, 10n, 1, D6C_REFERENCE, { kind: "d6c-row", rowid: "10", parent: inventedBody(10, 100, 0) }, { kind: "current" }),
  d6c("C3", "d6c-overflow-1024-wal", "row 2, body bytes [50, 110), across the local/overflow boundary", inventedBody(2, 965, 0), [50, 110], 2n, 2, D6C_REFERENCE, { kind: "d6c-row", rowid: "2", parent: inventedBody(2, 965, 0) }, { kind: "boundary", rowid: "2" }),
  d6c("C4", "d6c-overflow-1024-wal", "row 9, whole body", inventedBody(9, 3000, 0), null, 9n, 3, D6C_REFERENCE, { kind: "d6c-row", rowid: "9", parent: inventedBody(9, 3000, 0) }, { kind: "refused-s10" }),
  d6c("C5", "d6c-overflow-4096-nowal", "row 7, whole body", inventedBody(7, 64, 0), null, 7n, 1, D6C_REFERENCE, { kind: "d6c-row", rowid: "7", parent: inventedBody(7, 64, 0) }, { kind: "current" }),
  d6c("C6", "d6c-overflow-4096-nowal", "row 9, whole body", inventedBody(9, 100, 0), null, 9n, 1, D6C_REFERENCE, { kind: "d6c-row", rowid: "9", parent: inventedBody(9, 100, 0) }, { kind: "current" }),
  d6c("C7", "d6c-overflow-512-freelist-nowal", "row 7, whole body", inventedBody(7, 40, 0), null, 7n, 1, D6C_REFERENCE, { kind: "d6c-row", rowid: "7", parent: inventedBody(7, 40, 0) }, { kind: "current" }),
  d6c("C8", "d6c-overflow-512-freelist-nowal", "row 8, whole body", inventedBody(8, 40, 0), null, 8n, 1, D6C_REFERENCE, { kind: "d6c-row", rowid: "8", parent: inventedBody(8, 40, 0) }, { kind: "current" }),
  d6c("C9", "d6c-overflow-65536-nowal", "row 4, whole body", inventedBody(4, 100, 0), null, 4n, 1, D6C_REFERENCE, { kind: "d6c-row", rowid: "4", parent: inventedBody(4, 100, 0) }, { kind: "current" }),
  d6c("C10", "d6c-overflow-wal-uncommitted", "committed row 1, bytes [0, 100)", inventedBody(1, 3000, 0), [0, 100], 1n, 2, D6C_REFERENCE, { kind: "d6c-row", rowid: "1", parent: inventedBody(1, 3000, 0) }, { kind: "current" }),
  d6c("C11", "d6c-overflow-wal-uncommitted", "uncommitted row 1001, bytes [0, 100)", inventedBody(1001, 5000, 0), [0, 100], 1001n, 2, F5_UNCOMMITTED, { kind: "formula-only" }, { kind: "complete" }),
  d6c("C12", "d6c-rowid-extremes-wal", "body with seed index 0", inventedBody(0, 16, 0), null, 0n, 1, D6C_ANY_ROW, { kind: "d6c-any-row", parent: inventedBody(0, 16, 0) }, { kind: "current" }),
  d6c("C13", "d6c-deep-tree-512-nowal", "body with seed 0", inventedBody(0, 4, 0), null, 0n, 3, F7_F8_FOUR_BYTE, { kind: "sqlite-body-length", bodyBytes: 4 }, { kind: "refused-s2" }),
  d6c("C14", "d6c-deep-tree-1024-wal", "body with seed 0", inventedBody(0, 4, 0), null, 0n, 3, F7_F8_FOUR_BYTE, { kind: "sqlite-body-length", bodyBytes: 4 }, { kind: "refused-s2" }),
  d6c("C15", "d6c-without-rowid-nowal", "control_rows row 1, whole body", inventedBody(1, 100, 0), null, 1n, 1, D6C_REFERENCE, { kind: "d6c-row", rowid: "1", parent: inventedBody(1, 100, 0) }, { kind: "current" }),
  d6c("C16", "d6c-schema-interior-wal", "row 1, whole body", inventedBody(1, 100, 0), null, 1n, 1, D6C_REFERENCE, { kind: "d6c-row", rowid: "1", parent: inventedBody(1, 100, 0) }, { kind: "current" }),
  d6c("C17", "d6c-schema-interior-wal", "row 11, whole body", inventedBody(11, 100, 0), null, 11n, 1, D6C_REFERENCE, { kind: "d6c-row", rowid: "11", parent: inventedBody(11, 100, 0) }, { kind: "current" }),
  d6c("C18", "d6c-schema-interior-nowal", "row 1, whole body", inventedBody(1, 100, 0), null, 1n, 1, D6C_REFERENCE, { kind: "d6c-row", rowid: "1", parent: inventedBody(1, 100, 0) }, { kind: "current" }),
  d6c("C19", "d6c-schema-interior-nowal", "row 11, whole body", inventedBody(11, 100, 0), null, 11n, 1, D6C_REFERENCE, { kind: "d6c-row", rowid: "11", parent: inventedBody(11, 100, 0) }, { kind: "current" }),
];

const NI_1 = neverInserted();

// ---------------------------------------------------------------------------
// Running one search call against the oracle

const summary: string[] = [];

function sumCurrent(result: ReferenceSearchResult): number {
  return result.classes.reduce((sum, summaryClass) => sum + summaryClass.currentCompleteMatches, 0);
}

function sumComplete(result: ReferenceSearchResult): number {
  return result.classes.reduce((sum, summaryClass) => sum + summaryClass.completeMatches, 0);
}

function sumHits(result: ReferenceSearchResult): number {
  return result.classes.reduce((sum, summaryClass) => sum + summaryClass.hits, 0);
}

/** Runs one scanning call, compares it with the oracle, checks separation, and returns the result. */
function runScanning(label: string, f: Fixture, bytes: Uint8Array, rowid: bigint): ReferenceSearchResult {
  const reference = makeReference(bytes, rowid);
  const layout = oracleLayout(f);
  const result = expectValue(searchReference(f.main, f.wal, reference));
  assert.deepEqual(plain(result), expectedResult(f, layout, bytes, reference), label);
  for (const unit of result.unitsWithHits) {
    const offsets = Array.from(unit.completeMatchOffsets());
    for (let i = 1; i < offsets.length; i += 1) {
      assert.equal((offsets[i] ?? 0) - (offsets[i - 1] ?? 0) >= result.windowCount, true, `${label}: separation`);
    }
  }
  return result;
}

function verify(spec: ReferenceSpec, f: Fixture): void {
  const v = spec.verification;
  if (v.kind === "d6a-current") {
    const read = currentBody(f, v.rowid, v.parent.length);
    assert.equal(read.length === v.parent.length && bytesEqual(read, 0, v.parent, 0, v.parent.length), true, `${spec.id}: D6-A cross-check`);
  } else if (v.kind === "d6c-row") {
    const row = oracleRows(f.name).find((candidate) => candidate.rowid === v.rowid);
    assert.equal(row !== undefined && row.bodySha256 === sha256Hex(v.parent), true, `${spec.id}: D6-C body hash`);
  } else if (v.kind === "d6c-any-row") {
    const hash = sha256Hex(v.parent);
    assert.equal(oracleRows(f.name).some((candidate) => candidate.bodySha256 === hash), true, `${spec.id}: D6-C body hash (any row)`);
  } else if (v.kind === "sqlite-body-length") {
    const rows = oracleRows(f.name);
    assert.equal(rows.length > 0, true, `${spec.id}: at least one oracle row`);
    assert.equal(rows.every((candidate) => candidate.bodyBytes === v.bodyBytes), true, `${spec.id}: SQLite length(body) for every oracle row`);
  }
}

function checkWindows(spec: ReferenceSpec): void {
  const windowCount = spec.bytes.length - 15;
  if (spec.category === 3) {
    if (spec.expect.kind === "refused-s10") {
      assert.equal(windowKeys(spec.bytes).size < windowCount, true, `${spec.id}: a duplicate window by bytes`);
    } else {
      assert.equal(spec.bytes.length < 16, true, `${spec.id}: shorter than 16 bytes`);
    }
  } else {
    assert.equal(windowKeys(spec.bytes).size, windowCount, `${spec.id}: distinct windows by bytes`);
  }
}

function runReference(spec: ReferenceSpec): void {
  const f = fixture(spec.fixture);
  verify(spec, f);
  checkWindows(spec);
  const prefix = `${spec.id} ${f.id}`;
  const labels = `reference label: ${spec.referenceLabel}; fixture label: ${f.fixtureLabel}`;

  if (spec.expect.kind === "refused-s2" || spec.expect.kind === "refused-s10") {
    const outcome = searchReference(f.main, f.wal, makeReference(spec.bytes, spec.rowid));
    assert.equal(outcome.ok, false, prefix);
    if (!outcome.ok) {
      assert.equal(outcome.reason, "invalid_reference", prefix);
      const step = spec.expect.kind === "refused-s2" ? "S2" : "S10";
      const detailPrefix = step === "S2" ? "reference length" : "window hashes at window positions";
      assert.equal(outcome.detail.startsWith(detailPrefix), true, `${prefix}: refused at ${step}`);
      summary.push(`${prefix} (L ${String(spec.bytes.length)}, category ${String(spec.category)}): Not established, invalid_reference at ${step}; ${labels}`);
    }
    return;
  }

  const result = runScanning(prefix, f, spec.bytes, spec.rowid);
  const expect = spec.expect;
  if (expect.kind === "current") {
    assert.equal(result.verdict, "complete match", prefix);
    assert.equal(sumCurrent(result) > 0, true, `${prefix}: includes a current complete match`);
  } else if (expect.kind === "historical") {
    assert.equal(result.verdict, "complete match", prefix);
    assert.equal(
      result.unitsWithHits.some((unit) => unit.status === "historical" && unit.completeMatchCount > 0),
      true,
      `${prefix}: includes a historical complete match`,
    );
  } else if (expect.kind === "complete") {
    assert.equal(result.verdict, "complete match", prefix);
  } else if (expect.kind === "boundary") {
    const row = oracleRows(f.name).find((candidate) => candidate.rowid === expect.rowid);
    const firstOverflow = row?.overflowPages[0];
    assert.equal(row !== undefined && firstOverflow !== undefined, true, `${prefix}: oracle row with overflow`);
    if (row !== undefined && firstOverflow !== undefined) {
      const layout = oracleLayout(f);
      for (const page of [row.leafPage, firstOverflow]) {
        const target = unitOffsetForPage(layout, page);
        const unit = result.unitsWithHits.find((candidate) => candidate.file === target.file && candidate.fileOffset === target.offset);
        assert.equal(unit !== undefined && unit.hits > 0, true, `${prefix}: hits in the unit holding page ${String(page)}`);
      }
    }
  }
  summary.push(
    `${prefix} (L ${String(spec.bytes.length)}, category ${String(spec.category)}): ${result.verdict}; complete ${String(sumComplete(result))}, current ${String(sumCurrent(result))}, hits ${String(sumHits(result))}, units with hits ${String(result.unitsWithHits.length)}; ${labels}`,
  );
}

// ---------------------------------------------------------------------------
// Section 2: the controls source set

const SOURCE_DISCOVERY: string[] = [];

function isNotDirectory(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "ENOTDIR";
}

/**
 * Recursive discovery of source files under controls/. Source files are
 * recorded by name; any other entry is tried as a folder, and a plain file
 * (ENOTDIR) is skipped without its contents ever being opened.
 */
function discoverSources(directory: string, relative: string): void {
  for (const name of readdirSync(directory)) {
    const path = join(directory, name);
    const relativePath = relative === "" ? name : `${relative}/${name}`;
    if (SOURCE_EXTENSIONS.some((extension) => name.endsWith(extension))) {
      SOURCE_DISCOVERY.push(relativePath);
      continue;
    }
    let isDirectory = true;
    try {
      readdirSync(path);
    } catch (error) {
      if (!isNotDirectory(error)) throw error;
      isDirectory = false;
    }
    if (isDirectory) discoverSources(path, relativePath);
  }
}

function readSource(relativePath: string): string {
  return readFileSync(join(CONTROLS_DIR, ...relativePath.split("/")), "utf8");
}

describe("reference search controls: the controls source set (section 2)", () => {
  test("the source files under controls/ are exactly the allowed set", () => {
    discoverSources(CONTROLS_DIR, "");
    assert.deepEqual([...SOURCE_DISCOVERY].sort(), [...ALLOWED_SOURCES].sort());
  });

  test("no other controls source file mentions the search module", () => {
    for (const relativePath of ALLOWED_SOURCES) {
      if (relativePath === ENTRY_POINT) continue;
      assert.equal(readSource(relativePath).includes(MODULE), false, relativePath);
    }
  });

  test("this file imports the search module once, naming searchReference and types only", () => {
    const lines = readSource(ENTRY_POINT)
      .split(/\r?\n/)
      .filter((line) => line.includes(MODULE));
    assert.deepEqual(lines, [PERMITTED_IMPORT]);
  });
});

describe("reference search controls: evidence integrity", () => {
  test("the D6-C1 manifest and the D6-C2 oracle have their accepted hashes", () => {
    assert.equal(sha256Hex(d6cManifestBytes) === D6C1_MANIFEST_SHA256, true, "D6-C1 manifest");
    assert.equal(sha256Hex(oracleBytes) === D6C2_ORACLE_SHA256, true, "D6-C2 oracle");
  });

  test("all 21 fixtures are loaded (files checked against their manifests at load)", () => {
    assert.equal(FIXTURES.length, 21);
  });

  test("D6-C commit boundaries follow the provenance table (labels unchanged: Conditional)", () => {
    for (const boundary of D6C_BOUNDARIES) {
      if (boundary.source === null) continue;
      const m = d6cManifestFixture(boundary.name);
      const length = m.sqliteEvidence[boundary.source];
      assert.equal(typeof length, "number", boundary.id);
      if (typeof length === "number") {
        const frames = (length - 32) / (24 + m.pageSize);
        assert.equal(frames, boundary.commitBoundary, boundary.id);
      }
    }
  });
});

describe("reference search controls: NI-1 absence (whole-file byte scan)", () => {
  test("NI-1 has 49 distinct windows by bytes", () => {
    assert.equal(windowKeys(NI_1).size, NI_1.length - 15);
  });

  for (const f of FIXTURES) {
    test(`${f.id}: no NI-1 window at any byte offset of the main file or the WAL`, () => {
      const keys = windowKeys(NI_1);
      for (const [file, bytes] of [
        ["main", f.main],
        ["wal", f.wal],
      ] as const) {
        if (bytes === null) continue;
        let occurrences = 0;
        for (let offset = 0; offset + 16 <= bytes.length; offset += 1) {
          if (keys.has(windowKey(bytes, offset))) occurrences += 1;
        }
        assert.equal(occurrences, 0, `${f.id} ${file}`);
      }
    });
  }
});

describe("reference search controls: V and C agree with the page source (labels unchanged)", () => {
  for (const f of FIXTURES) {
    if (f.expectedFailure !== null) continue;
    test(f.id, () => {
      const source = expectValue(createPageSource(f.main, f.wal));
      const layout = oracleLayout(f);
      if (f.wal === null) {
        assert.equal(source.wal.kind, "absent");
      } else if (f.wal.length === 0) {
        assert.equal(source.wal.kind, "empty");
      } else {
        if (source.wal.kind !== "with-header") throw new Error(`${f.id}: expected a WAL with a header`);
        assert.equal(source.wal.validPrefixLength, layout.saltPrefix, `${f.id}: V`);
        assert.equal(source.commitBoundary, f.commitBoundary, `${f.id}: C`);
      }
      assert.equal(source.databaseSize.pageCount, f.pageCount, `${f.id}: N`);
    });
  }
});

describe("reference search controls: D6-A references (reference bytes Conditional)", () => {
  for (const spec of REFERENCES.filter((candidate) => candidate.id.startsWith("A"))) {
    test(`${spec.id} ${spec.fixture}: ${spec.description}`, () => runReference(spec));
  }
});

describe("reference search controls: D6-C references", () => {
  for (const spec of REFERENCES.filter((candidate) => candidate.id.startsWith("C"))) {
    test(`${spec.id} ${spec.fixture}: ${spec.description}`, () => runReference(spec));
  }
});

describe("reference search controls: NI-1 on every fixture", () => {
  for (const f of FIXTURES) {
    test(`NI-1 ${f.id}`, () => {
      const prefix = `NI-1 ${f.id}`;
      const labels = `reference label: ${NI_LABEL}; fixture label: ${f.fixtureLabel}`;
      if (f.expectedFailure !== null) {
        const reason = expectReason(searchReference(f.main, f.wal, makeReference(NI_1, 0n)));
        assert.equal(reason, f.expectedFailure, prefix);
        summary.push(`${prefix} (L 64): Not established, ${reason} (passed on at S5); ${labels}`);
        return;
      }
      const result = runScanning(prefix, f, NI_1, 0n);
      assert.equal(result.verdict, "no detectable 16-byte reference segment", prefix);
      summary.push(`${prefix} (L 64): ${result.verdict}; complete ${String(sumComplete(result))}, hits ${String(sumHits(result))}; ${labels}`);
    });
  }
});

describe("reference search controls: summary", () => {
  test("53 search calls on a selected subset of references (IDs, counts, verdicts and labels only)", () => {
    assert.equal(REFERENCES.length + FIXTURES.length, 53);
    assert.equal(summary.length, 53);
    console.log("Reference search controls: 53 search calls on a selected subset of references across 21 fixtures (not every eligible row)");
    for (const line of summary) console.log(`  ${line}`);
  });
});
