// Reference search (section 1.9), stage RS-1: the standalone engine.
// Specification: docs/REFERENCE_SEARCH_SPEC_REVISION_3.4.md, sections 2-9 and
// 12.2. RS-1 is an intermediate stage: the controls oracle is RS-2, so these
// tests alone do not meet Revision 3.4's complete acceptance criteria.
//
// Synthetic in-memory bytes only (test/main-file-builder.ts,
// test/wal-builder.ts, and labelled edits to the test's own copies). Expected
// values come from a brute-force byte comparison in this file, over a unit
// layout worked out here from the builders' inputs; no search code is used to
// decide what to expect. Every reference has distinct 16-byte windows unless a
// test says otherwise.
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";

import { NOT_ESTABLISHED_REASONS, type Outcome } from "../src/outcome.ts";
import { createPageSource } from "../src/page-source.ts";
import {
  searchReference,
  searchReferenceWith,
  type AllocationPoint,
  type Allocator,
  type ClassSummary,
  type ReferenceInput,
  type ReferenceSearchResult,
  type SearchClass,
  type UnitWithHits,
} from "../src/reference-search.ts";
import { buildMainFile, buildPage1 } from "./main-file-builder.ts";
import { DEFAULT_SALT1, buildWal, type FrameSpec } from "./wal-builder.ts";
import { concat, expectReason, expectValue } from "./helpers.ts";

const S = 512;

const CLASS_ORDER: readonly SearchClass[] = [
  "main file",
  "WAL header/frame metadata",
  "WAL committed",
  "WAL valid uncommitted",
  "WAL beyond the valid prefix",
];

const ALL_POINTS: readonly AllocationPoint[] = [
  "main-copy",
  "wal-copy",
  "window-copy",
  "whole-hash",
  "sort-index",
  "sort-scratch",
  "sort-counts",
  "symbols",
  "offset-scratch",
  "offset-scratch-grow",
  "offset-final",
];

// TEST-ONLY (Q4): a Uint8Array subclass that misreports its length. It breaks
// the typed-array contract and allocates none of the bytes it claims. It is
// used only in the S3 early-exit test below, which must stop before any copy
// or scan; it is never passed to a call that can reach S4.
class ClaimedLength extends Uint8Array {
  override get length() {
    return 32 * (2 ** 31 + 1);
  }
}

// ---------------------------------------------------------------------------
// Bytes, hashes and references

function sha256(bytes: Uint8Array): Uint8Array {
  return createHash("sha256").update(bytes).digest();
}

function toHex(bytes: Uint8Array): string {
  let text = "";
  for (const byte of bytes) text += byte.toString(16).padStart(2, "0");
  return text;
}

function ascii(text: string): Uint8Array {
  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i += 1) bytes[i] = text.charCodeAt(i);
  return bytes;
}

/** Byte j is (first + step x j) mod 256: distinct 16-byte windows while the length is at most 271 (step odd). */
function stepBlob(length: number, first: number, step = 17): Uint8Array {
  const bytes = new Uint8Array(length);
  for (let j = 0; j < length; j += 1) bytes[j] = (first + step * j) & 0xff;
  return bytes;
}

/** A 40-byte blob whose windows 0-4 equal windows 20-24: R6-invalid. */
function duplicateBlob(): Uint8Array {
  return concat(stepBlob(20, 0x21), stepBlob(20, 0x21));
}

function windowKey(bytes: Uint8Array, start: number): string {
  return toHex(bytes.subarray(start, start + 16));
}

function distinctWindowCount(blob: Uint8Array): number {
  const keys = new Set<string>();
  for (let k = 0; k + 16 <= blob.length; k += 1) keys.add(windowKey(blob, k));
  return keys.size;
}

function makeReference(blob: Uint8Array, rowid = 7n): ReferenceInput {
  const windowCount = blob.length - 15;
  const windowHashes = new Uint8Array(32 * windowCount);
  for (let k = 0; k < windowCount; k += 1) {
    windowHashes.set(sha256(blob.subarray(k, k + 16)), 32 * k);
  }
  return { rowid, length: blob.length, wholeHash: sha256(blob), windowHashes };
}

/** A labelled test-local edit: write bytes into the test's own copy. */
function place(target: Uint8Array, offset: number, bytes: Uint8Array): void {
  target.set(bytes, offset);
}

/** A frame's page data: a step-3 pattern, with the blob at `at` when given. */
function frameData(blob: Uint8Array | null, at: number): Uint8Array {
  const data = new Uint8Array(S);
  for (let j = 0; j < S; j += 1) data[j] = (j * 3 + 1) & 0xff;
  if (blob !== null) data.set(blob, at);
  return data;
}

function equalAt(bytes: Uint8Array, start: number, blob: Uint8Array): boolean {
  for (let j = 0; j < blob.length; j += 1) {
    if (bytes[start + j] !== blob[j]) return false;
  }
  return true;
}

function detailOf<T>(outcome: Outcome<T>): string {
  if (outcome.ok) throw new Error("expected Not established, got a value");
  return outcome.detail;
}

// ---------------------------------------------------------------------------
// The expected unit layout (section 4.2), worked out from the builders' inputs

type UnitKind = UnitWithHits["kind"];
type UnitStatus = UnitWithHits["status"];

interface LayoutUnit {
  readonly file: "main" | "wal";
  readonly kind: UnitKind;
  readonly start: number;
  readonly length: number;
  readonly pageNumber: number | null;
  readonly frameIndex: number | null;
  readonly searchClass: SearchClass;
  readonly status: UnitStatus;
}

interface WalLayout {
  /** The WAL's length in bytes (0 for a zero-byte WAL). */
  readonly length: number;
  /** Page numbers of the valid frames 1 to V, in order. */
  readonly validPages: readonly number[];
  /** C. */
  readonly commitCount: number;
}

function layout(mainLength: number, pageCount: number, wal: WalLayout | null): LayoutUnit[] {
  const units: LayoutUnit[] = [];
  // sel(p) (section 1.5.3), reimplemented here: the last frame i <= C for page p, p <= N.
  const selected = new Map<number, number>();
  if (wal !== null) {
    for (let index = 1; index <= wal.commitCount; index += 1) {
      const page = wal.validPages[index - 1];
      if (page !== undefined && page <= pageCount) selected.set(page, index);
    }
  }

  const whole = Math.floor(mainLength / S);
  for (let page = 1; page <= whole; page += 1) {
    units.push({
      file: "main",
      kind: "main-page",
      start: (page - 1) * S,
      length: S,
      pageNumber: page,
      frameIndex: null,
      searchClass: "main file",
      status: page <= pageCount && !selected.has(page) ? "current" : "historical",
    });
  }
  if (mainLength > whole * S) {
    units.push({
      file: "main",
      kind: "main-tail",
      start: whole * S,
      length: mainLength - whole * S,
      pageNumber: null,
      frameIndex: null,
      searchClass: "main file",
      status: "historical",
    });
  }
  if (wal === null || wal.length === 0) return units;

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
  const frameSize = 24 + S;
  const complete = Math.floor((wal.length - 32) / frameSize);
  const valid = wal.validPages.length;
  for (let index = 1; index <= complete; index += 1) {
    const start = 32 + (index - 1) * frameSize;
    const page = index <= valid ? (wal.validPages[index - 1] ?? null) : null;
    units.push({
      file: "wal",
      kind: "frame-header",
      start,
      length: 24,
      pageNumber: page,
      frameIndex: index,
      searchClass: index <= valid ? "WAL header/frame metadata" : "WAL beyond the valid prefix",
      status: "historical",
    });
    const dataClass: SearchClass =
      index <= wal.commitCount
        ? "WAL committed"
        : index <= valid
          ? "WAL valid uncommitted"
          : "WAL beyond the valid prefix";
    const current = index <= wal.commitCount && page !== null && selected.get(page) === index;
    units.push({
      file: "wal",
      kind: "frame-data",
      start: start + 24,
      length: S,
      pageNumber: page,
      frameIndex: index,
      searchClass: dataClass,
      status: current ? "current" : "historical",
    });
  }
  const tail = wal.length - 32 - complete * frameSize;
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
  return units;
}

// ---------------------------------------------------------------------------
// Brute-force expectations and the comparable form of a result

type PlainUnit = Omit<UnitWithHits, "completeMatchOffsets"> & { readonly offsets: readonly number[] };

interface PlainResult {
  readonly rowid: bigint;
  readonly referenceLength: number;
  readonly windowCount: number;
  readonly verdict: ReferenceSearchResult["verdict"];
  readonly classes: readonly ClassSummary[];
  readonly units: readonly PlainUnit[];
}

function plain(result: ReferenceSearchResult): PlainResult {
  return {
    rowid: result.rowid,
    referenceLength: result.referenceLength,
    windowCount: result.windowCount,
    verdict: result.verdict,
    classes: result.classes.map(
      (summary): ClassSummary => ({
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
 * Brute force: a hit is a 16-byte window equal, byte for byte, to one of the
 * blob's windows; a complete match is a position where the unit's bytes equal
 * the blob, counted only when the reference's H is the blob's hash. Every
 * start position is checked independently, so overlapping matches count.
 */
function expectedResult(
  main: Uint8Array,
  wal: Uint8Array | null,
  units: readonly LayoutUnit[],
  blob: Uint8Array,
  reference: ReferenceInput,
): PlainResult {
  const keys = new Set<string>();
  for (let k = 0; k + 16 <= blob.length; k += 1) keys.add(windowKey(blob, k));
  const hashMatches = toHex(sha256(blob)) === toHex(reference.wholeHash);
  const totals: Record<SearchClass, MutableTotals> = {
    "main file": zeroTotals(),
    "WAL header/frame metadata": zeroTotals(),
    "WAL committed": zeroTotals(),
    "WAL valid uncommitted": zeroTotals(),
    "WAL beyond the valid prefix": zeroTotals(),
  };
  const plainUnits: PlainUnit[] = [];
  for (const unit of units) {
    const bytes = unit.file === "main" ? main : wal;
    if (bytes === null) throw new Error("the layout has WAL units but there is no WAL");
    const windowsScanned = Math.max(0, unit.length - 15);
    let hits = 0;
    for (let t = 0; t < windowsScanned; t += 1) {
      if (keys.has(windowKey(bytes, unit.start + t))) hits += 1;
    }
    const offsets: number[] = [];
    if (hashMatches) {
      for (let s = 0; s + blob.length <= unit.length; s += 1) {
        if (equalAt(bytes, unit.start + s, blob)) offsets.push(unit.start + s);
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
      plainUnits.push({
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
  const classes = CLASS_ORDER.map(
    (searchClass): ClassSummary => ({ class: searchClass, ...totals[searchClass] }),
  );
  const verdict: ReferenceSearchResult["verdict"] = plainUnits.some((unit) => unit.completeMatchCount > 0)
    ? "complete match"
    : plainUnits.length > 0
      ? "partial match"
      : "no detectable 16-byte reference segment";
  return {
    rowid: reference.rowid,
    referenceLength: reference.length,
    windowCount: reference.length - 15,
    verdict,
    classes,
    units: plainUnits,
  };
}

/** Runs the search and compares the whole result with the brute force. */
function check(
  main: Uint8Array,
  wal: Uint8Array | null,
  units: readonly LayoutUnit[],
  blob: Uint8Array,
  reference: ReferenceInput = makeReference(blob),
): ReferenceSearchResult {
  const result = expectValue(searchReference(main, wal, reference));
  assert.deepEqual(plain(result), expectedResult(main, wal, units, blob, reference));
  return result;
}

function classOf(result: ReferenceSearchResult, searchClass: SearchClass): ClassSummary {
  const summary = result.classes.find((candidate) => candidate.class === searchClass);
  if (summary === undefined) throw new Error(`class ${searchClass} missing`);
  return summary;
}

// ---------------------------------------------------------------------------
// Recording allocator (D-AS)

interface AllocationCall {
  readonly point: AllocationPoint;
  readonly length: number;
}

function recorder(
  refuse: (point: AllocationPoint, occurrence: number) => boolean = () => false,
): { readonly allocator: Allocator; readonly calls: AllocationCall[] } {
  const calls: AllocationCall[] = [];
  const seen = new Map<AllocationPoint, number>();
  const note = (point: AllocationPoint, length: number): void => {
    const occurrence = (seen.get(point) ?? 0) + 1;
    seen.set(point, occurrence);
    calls.push({ point, length });
    if (refuse(point, occurrence)) throw new RangeError(`test refusal at ${point}`);
  };
  const allocator: Allocator = {
    uint8(point, length) {
      note(point, length);
      return new Uint8Array(length);
    },
    int32(point, length) {
      note(point, length);
      return new Int32Array(length);
    },
    float64(point, length) {
      note(point, length);
      return new Float64Array(length);
    },
  };
  return { allocator, calls };
}

function refuseAt(target: AllocationPoint, occurrence = 1): (point: AllocationPoint, n: number) => boolean {
  return (point, n) => point === target && n === occurrence;
}

// ---------------------------------------------------------------------------
// Scenarios

/**
 * Units of every class and status (section 4.2). N = 6 (frame 3's commit
 * size); C = 3; V = 4 (frame 5's salts do not match); 6 complete frames and
 * a 100-byte partial tail. The blob is written into:
 *   main page 2 (redundant: frame 3 is selected for page 2), main page 4
 *   (current), main page 7 (above N); frame 1 (committed, page 9 above N),
 *   frame 3 (committed, selected: current), frame 4 (valid uncommitted),
 *   frame 6 (beyond the valid prefix) and the partial tail.
 */
function walScenario(blob: Uint8Array): { main: Uint8Array; wal: Uint8Array; units: LayoutUnit[] } {
  const main = buildMainFile({ pages: 8 });
  place(main, 1 * S + 40, blob);
  place(main, 3 * S, blob);
  place(main, 6 * S + 300, blob);
  const frames: readonly FrameSpec[] = [
    { pageNumber: 9, data: frameData(blob, 10) },
    { pageNumber: 3, commitSize: 6 },
    { pageNumber: 2, commitSize: 6, data: frameData(blob, 100) },
    { pageNumber: 4, data: frameData(blob, 200) },
    { pageNumber: 5, salt1: DEFAULT_SALT1 ^ 0x01 },
    { pageNumber: 5, data: frameData(blob, 50) },
  ];
  const wal = buildWal({ pageSize: S, frames, tailBytes: 100 });
  place(wal, wal.length - 100 + 20, blob);
  return {
    main,
    wal,
    units: layout(main.length, 6, { length: wal.length, validPages: [9, 3, 2, 4], commitCount: 3 }),
  };
}

/** Section 9, test 3: units A (page 2, c = 3), B (page 3, c = 2) and C (page 4, c = 5), copies 64 bytes apart. */
function reuseScenario(): { main: Uint8Array; blob: Uint8Array } {
  const blob = stepBlob(32, 0x21);
  const main = buildMainFile({ pages: 5 });
  for (const at of [0, 64, 128]) place(main, 1 * S + at, blob);
  for (const at of [0, 64]) place(main, 2 * S + at, blob);
  for (const at of [0, 64, 128, 192, 256]) place(main, 3 * S + at, blob);
  return { main, blob };
}

// ---------------------------------------------------------------------------

describe("SHA-256 through node:crypto (NIST FIPS 180-2 examples)", () => {
  test("the empty message", () => {
    assert.equal(
      toHex(sha256(new Uint8Array(0))),
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    );
  });
  test('"abc"', () => {
    assert.equal(
      toHex(sha256(ascii("abc"))),
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });
  test("the 448-bit message", () => {
    assert.equal(
      toHex(sha256(ascii("abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq"))),
      "248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1",
    );
  });
});

describe("failure reasons (D-FR)", () => {
  test("the four reasons are appended after the existing ones", () => {
    assert.deepEqual(NOT_ESTABLISHED_REASONS.slice(-4), [
      "invalid_reference",
      "offset_arithmetic_unsafe",
      "reference_exceeds_capacity",
      "resource_exhausted",
    ]);
    assert.equal(
      NOT_ESTABLISHED_REASONS.indexOf("blob_length_mismatch"),
      NOT_ESTABLISHED_REASONS.length - 5,
    );
  });
});

describe("S1: argument types (invalid_argument, before any allocation)", () => {
  const main = buildMainFile({ pages: 3 });
  const reference = makeReference(stepBlob(40, 0x21));
  const cases: readonly (readonly [string, Uint8Array, Uint8Array | null, ReferenceInput])[] = [
    ["the main file is not a Uint8Array", [1, 2, 3] as unknown as Uint8Array, null, reference],
    ["the WAL is neither null nor a Uint8Array", main, "wal" as unknown as Uint8Array, reference],
    ["the reference is null", main, null, null as unknown as ReferenceInput],
    ["the rowid is not a bigint", main, null, { ...reference, rowid: 7 as unknown as bigint }],
    ["the length is not a number", main, null, { ...reference, length: "40" as unknown as number }],
    ["H is not a Uint8Array", main, null, { ...reference, wholeHash: [0] as unknown as Uint8Array }],
    ["the window hashes are not a Uint8Array", main, null, { ...reference, windowHashes: [0] as unknown as Uint8Array }],
  ];
  for (const [name, mainFile, walBytes, input] of cases) {
    test(name, () => {
      const { allocator, calls } = recorder();
      assert.equal(expectReason(searchReferenceWith(allocator, mainFile, walBytes, input)), "invalid_argument");
      assert.equal(calls.length, 0);
    });
  }
});

describe("S2: the reference (invalid_reference, before any allocation)", () => {
  const main = buildMainFile({ pages: 3 });
  const blob = stepBlob(40, 0x21);
  const reference = makeReference(blob);
  const cases: readonly (readonly [string, ReferenceInput])[] = [
    ["rowid 2^63", { ...reference, rowid: 2n ** 63n }],
    ["rowid -2^63 - 1", { ...reference, rowid: -(2n ** 63n) - 1n }],
    ["L = 15", { ...reference, length: 15, windowHashes: new Uint8Array(0) }],
    ["L not an integer", { ...reference, length: 40.5 }],
    ["L is NaN", { ...reference, length: Number.NaN }],
    ["L above the safe-integer range", { ...reference, length: 2 ** 53 }],
    ["H of 31 bytes", { ...reference, wholeHash: new Uint8Array(31) }],
    ["H of 33 bytes", { ...reference, wholeHash: new Uint8Array(33) }],
    ["window hashes not a multiple of 32 bytes", { ...reference, windowHashes: new Uint8Array(32 * 25 + 1) }],
    ["window count not L - 15", { ...reference, windowHashes: new Uint8Array(32 * 24) }],
  ];
  for (const [name, input] of cases) {
    test(name, () => {
      const { allocator, calls } = recorder();
      assert.equal(expectReason(searchReferenceWith(allocator, main, null, input)), "invalid_reference");
      assert.equal(calls.length, 0);
    });
  }
  test("rowids -2^63 and 2^63 - 1, and L = 16, are accepted", () => {
    assert.equal(searchReference(main, null, { ...reference, rowid: -(2n ** 63n) }).ok, true);
    assert.equal(searchReference(main, null, { ...reference, rowid: 2n ** 63n - 1n }).ok, true);
    assert.equal(searchReference(main, null, makeReference(stepBlob(16, 0x30))).ok, true);
  });
});

describe("S3: structural capacity (Q4; section 9, test 5)", () => {
  test("a reference claiming 2^31 + 1 windows: reference_exceeds_capacity, zero allocator calls, before an invalid main file", () => {
    const claimed = new ClaimedLength(0);
    const reference: ReferenceInput = {
      rowid: 1n,
      length: 2 ** 31 + 16,
      wholeHash: new Uint8Array(32),
      windowHashes: claimed,
    };
    const invalidMain = new Uint8Array(0);
    assert.equal(createPageSource(invalidMain, null).ok, false);
    const { allocator, calls } = recorder();
    assert.equal(
      expectReason(searchReferenceWith(allocator, invalidMain, null, reference)),
      "reference_exceeds_capacity",
    );
    assert.equal(calls.length, 0);
  });
});

describe("failure precedence (section 3)", () => {
  const blob = stepBlob(40, 0x21);
  const reference = makeReference(blob);

  test("S1 before S2: an invalid argument wins over an invalid reference", () => {
    assert.equal(
      expectReason(
        searchReference("main" as unknown as Uint8Array, null, { ...reference, length: 15 }),
      ),
      "invalid_argument",
    );
  });

  test("S4 before S5: a refused main-copy wins over an invalid main file", () => {
    const short = new Uint8Array(50);
    const { allocator } = recorder(refuseAt("main-copy"));
    assert.equal(expectReason(searchReferenceWith(allocator, short, null, reference)), "resource_exhausted");
  });

  test("S5: the page source's failure is passed on unchanged", () => {
    const short = new Uint8Array(50);
    assert.deepEqual(searchReference(short, null, reference), createPageSource(short, null));
  });

  test("S5 before S7 and D-R6: a page-source failure wins over a refused window-copy and a duplicate reference", () => {
    const short = new Uint8Array(50);
    const { allocator, calls } = recorder(refuseAt("window-copy"));
    const outcome = searchReferenceWith(allocator, short, null, makeReference(duplicateBlob()));
    assert.equal(expectReason(outcome), expectReason(createPageSource(short, null)));
    assert.deepEqual(
      calls.map((call) => call.point),
      ["main-copy"],
    );
  });
});

describe("S6: absent, zero-byte and with-header WAL (section 4.1)", () => {
  const blob = stepBlob(40, 0x21);
  function mainWithBlob(): Uint8Array {
    const main = buildMainFile({ pages: 5 });
    place(main, 2 * S + 64, blob);
    return main;
  }

  test("absent WAL: main-file units only", () => {
    const main = mainWithBlob();
    const result = check(main, null, layout(main.length, 5, null), blob);
    for (const summary of result.classes.slice(1)) {
      assert.equal(summary.unitsScanned, 0);
      assert.equal(summary.windowsScanned, 0);
    }
  });

  test("zero-byte WAL: no WAL units, zero WAL counts in every class, the same result as an absent WAL", () => {
    const main = mainWithBlob();
    const zeroByte = new Uint8Array(0);
    assert.equal(expectValue(createPageSource(main, zeroByte)).wal.kind, "empty");
    const result = check(main, zeroByte, layout(main.length, 5, { length: 0, validPages: [], commitCount: 0 }), blob);
    for (const summary of result.classes.slice(1)) {
      assert.deepEqual(
        [summary.unitsScanned, summary.windowsScanned, summary.hits, summary.completeMatches],
        [0, 0, 0, 0],
      );
    }
    assert.deepEqual(plain(result), plain(expectValue(searchReference(main, null, makeReference(blob)))));
  });

  test("WAL with a header: the header, frame headers, frame data and a partial tail", () => {
    const main = mainWithBlob();
    const wal = buildWal({
      pageSize: S,
      frames: [
        { pageNumber: 2, commitSize: 5, data: frameData(blob, 0) },
        { pageNumber: 4, data: frameData(blob, 300) },
      ],
      tailBytes: 50,
    });
    const source = expectValue(createPageSource(main, wal));
    if (source.wal.kind !== "with-header") throw new Error("expected a WAL with a header");
    assert.deepEqual(
      [source.wal.completeFrameCount, source.wal.partialTailBytes, source.wal.validPrefixLength, source.wal.commitBoundary],
      [2, 50, 2, 1],
    );
    const result = check(main, wal, layout(main.length, 5, { length: wal.length, validPages: [2, 4], commitCount: 1 }), blob);
    assert.equal(classOf(result, "WAL header/frame metadata").unitsScanned, 3);
    assert.equal(classOf(result, "WAL beyond the valid prefix").unitsScanned, 1);
    assert.equal(classOf(result, "WAL committed").currentCompleteMatches, 1);
    assert.equal(classOf(result, "WAL valid uncommitted").completeMatches, 1);
  });
});

describe("units, classes and status (section 4.2)", () => {
  test("committed, uncommitted and beyond-prefix frames; frames and main pages above N; redundant main-file copies", () => {
    const blob = stepBlob(40, 0x21);
    const { main, wal, units } = walScenario(blob);
    const source = expectValue(createPageSource(main, wal));
    if (source.wal.kind !== "with-header") throw new Error("expected a WAL with a header");
    assert.deepEqual(
      [
        source.databaseSize.pageCount,
        source.wal.completeFrameCount,
        source.wal.validPrefixLength,
        source.wal.commitBoundary,
        source.wal.partialTailBytes,
        source.wal.prefixEnd,
      ],
      [6, 6, 4, 3, 100, "salt_mismatch"],
    );
    assert.deepEqual(source.selection, [
      [2, 3],
      [3, 2],
    ]);

    const result = check(main, wal, units, blob);
    assert.equal(result.verdict, "complete match");
    const expectedTotals: readonly (readonly [SearchClass, number, number])[] = [
      ["main file", 3, 1],
      ["WAL header/frame metadata", 0, 0],
      ["WAL committed", 2, 1],
      ["WAL valid uncommitted", 1, 0],
      ["WAL beyond the valid prefix", 2, 0],
    ];
    for (const [searchClass, complete, current] of expectedTotals) {
      const summary = classOf(result, searchClass);
      assert.deepEqual([summary.completeMatches, summary.currentCompleteMatches], [complete, current]);
    }
    const statusAt = (offset: number, file: "main" | "wal"): string | undefined =>
      result.unitsWithHits.find((unit) => unit.file === file && unit.fileOffset === offset)?.status;
    assert.equal(statusAt(1 * S, "main"), "historical"); // page 2, redundant
    assert.equal(statusAt(3 * S, "main"), "current"); // page 4
    assert.equal(statusAt(6 * S, "main"), "historical"); // page 7, above N
    const frameUnit = (index: number): UnitWithHits | undefined =>
      result.unitsWithHits.find((unit) => unit.kind === "frame-data" && unit.frameIndex === index);
    assert.deepEqual([frameUnit(1)?.class, frameUnit(1)?.status, frameUnit(1)?.pageNumber], ["WAL committed", "historical", 9]);
    assert.deepEqual([frameUnit(3)?.class, frameUnit(3)?.status, frameUnit(3)?.pageNumber], ["WAL committed", "current", 2]);
    assert.deepEqual([frameUnit(4)?.class, frameUnit(4)?.status], ["WAL valid uncommitted", "historical"]);
    assert.deepEqual([frameUnit(6)?.class, frameUnit(6)?.pageNumber], ["WAL beyond the valid prefix", null]);
  });
});

describe("matching (section 5.3)", () => {
  test("one hit per window position: a 20-byte segment gives 5 hits and a partial match", () => {
    const blob = stepBlob(40, 0x21);
    const main = buildMainFile({ pages: 4 });
    place(main, 2 * S + 100, blob.subarray(5, 25));
    const result = check(main, null, layout(main.length, 4, null), blob);
    assert.equal(result.verdict, "partial match");
    assert.deepEqual(
      result.unitsWithHits.map((unit) => [unit.hits, unit.completeMatchCount]),
      [[5, 0]],
    );
  });

  test("m = 1 (L = 16): every hit is a candidate", () => {
    const blob = stepBlob(16, 0x30);
    const main = buildMainFile({ pages: 4 });
    place(main, 1 * S, blob);
    place(main, 2 * S + 17, blob);
    const result = check(main, null, layout(main.length, 4, null), blob);
    assert.equal(result.windowCount, 1);
    assert.deepEqual(
      result.unitsWithHits.map((unit) => Array.from(unit.completeMatchOffsets())),
      [[1 * S], [2 * S + 17]],
    );
  });

  test("the restart rule: windows w0 w1 w0 w1 w2 ... (sym = P[0] after a mismatch sets q = 1)", () => {
    // Bytes 0-16 alternate a, b; byte 17 is c; then a step-17 tail. Two extra
    // bytes a b before the blob make the windows at the 5 positions before the
    // match w0, w1, w0, w1, w2.
    const blob = new Uint8Array(40);
    for (let j = 0; j < 17; j += 1) blob[j] = j % 2 === 0 ? 0x10 : 0x20;
    blob[17] = 0x30;
    for (let j = 18; j < 40; j += 1) blob[j] = (0x41 + 17 * (j - 18)) & 0xff;
    assert.equal(distinctWindowCount(blob), 25);
    const main = buildMainFile({ pages: 4 });
    place(main, 1 * S + 60, Uint8Array.of(0x10, 0x20));
    place(main, 1 * S + 62, blob);
    const result = check(main, null, layout(main.length, 4, null), blob);
    assert.deepEqual(
      result.unitsWithHits.map((unit) => Array.from(unit.completeMatchOffsets())),
      [[1 * S + 62]],
    );
  });

  test("separate matches that do not overlap: two adjacent copies at s and s + L", () => {
    const blob = stepBlob(40, 0x21);
    const main = buildMainFile({ pages: 4 });
    place(main, 1 * S + 10, blob);
    place(main, 1 * S + 50, blob);
    const result = check(main, null, layout(main.length, 4, null), blob);
    assert.deepEqual(
      result.unitsWithHits.map((unit) => Array.from(unit.completeMatchOffsets())),
      [[1 * S + 10, 1 * S + 50]],
    );
  });

  test("overlapping matches, L = 16: a run of 19 equal bytes gives 4 matches, each overlapping the next by 15 bytes", () => {
    const blob = new Uint8Array(16).fill(0x77);
    const main = buildMainFile({ pages: 4 });
    place(main, 1 * S + 100, new Uint8Array(19).fill(0x77));
    const result = check(main, null, layout(main.length, 4, null), blob);
    assert.deepEqual(
      result.unitsWithHits.map((unit) => Array.from(unit.completeMatchOffsets())),
      [[1 * S + 100, 1 * S + 101, 1 * S + 102, 1 * S + 103]],
    );
  });

  test("overlapping matches at the minimum separation m: L = 31 with a 15-byte border, copies at s and s + 16", () => {
    const x = stepBlob(15, 0x05);
    const blob = concat(x, Uint8Array.of(0xee), x);
    assert.equal(distinctWindowCount(blob), 16);
    const main = buildMainFile({ pages: 4 });
    place(main, 1 * S + 40, blob);
    place(main, 1 * S + 56, blob);
    const result = check(main, null, layout(main.length, 4, null), blob);
    assert.deepEqual(
      result.unitsWithHits.map((unit) => Array.from(unit.completeMatchOffsets())),
      [[1 * S + 40, 1 * S + 56]],
    );
  });

  test("a blob split across two units: hits in both, no complete match", () => {
    const blob = stepBlob(40, 0x21);
    const main = buildMainFile({ pages: 4 });
    place(main, 2 * S - 20, blob.subarray(0, 20));
    place(main, 2 * S, blob.subarray(20));
    const result = check(main, null, layout(main.length, 4, null), blob);
    assert.equal(result.verdict, "partial match");
    assert.deepEqual(
      result.unitsWithHits.map((unit) => [unit.fileOffset, unit.hits, unit.completeMatchCount]),
      [
        [1 * S, 5, 0],
        [2 * S, 5, 0],
      ],
    );
  });

  test("H wrong while every window matches: a partial match", () => {
    const blob = stepBlob(40, 0x21);
    const main = buildMainFile({ pages: 4 });
    place(main, 1 * S + 10, blob);
    const reference = makeReference(blob);
    const wrongHash = new Uint8Array(reference.wholeHash);
    wrongHash[0] = (wrongHash[0] ?? 0) ^ 0xff;
    const result = check(main, null, layout(main.length, 4, null), blob, { ...reference, wholeHash: wrongHash });
    assert.equal(result.verdict, "partial match");
    assert.deepEqual(
      result.unitsWithHits.map((unit) => [unit.hits, unit.completeMatchCount, unit.verdict]),
      [[25, 0, "partial"]],
    );
  });

  test("a never-inserted reference: expected hits computed, none found", () => {
    const blob = stepBlob(40, 0x99);
    const main = buildMainFile({ pages: 4 });
    const result = check(main, null, layout(main.length, 4, null), blob);
    assert.equal(result.verdict, "no detectable 16-byte reference segment");
  });
});

describe("the result (section 7)", () => {
  const blob = stepBlob(40, 0x21);

  test("invariants: per-class unit counts, every unit scanned, offsets ascending and at least m apart", () => {
    const { main, wal, units } = walScenario(blob);
    const reuse = reuseScenario();
    const results: readonly (readonly [ReferenceSearchResult, number])[] = [
      [check(main, wal, units, blob), units.length],
      [check(reuse.main, null, layout(reuse.main.length, 5, null), reuse.blob), 5],
    ];
    for (const [result, unitCount] of results) {
      let scanned = 0;
      for (const summary of result.classes) {
        assert.equal(summary.unitsScanned, summary.unitsWithHits + summary.unitsWithoutHits);
        scanned += summary.unitsScanned;
      }
      assert.equal(scanned, unitCount);
      assert.deepEqual(
        result.classes.map((summary) => summary.class),
        CLASS_ORDER,
      );
      for (const unit of result.unitsWithHits) {
        const offsets = Array.from(unit.completeMatchOffsets());
        assert.equal(offsets.length, unit.completeMatchCount);
        for (let i = 0; i < offsets.length; i += 1) {
          const offset = offsets[i] ?? -1;
          assert.equal(offset >= unit.fileOffset && offset + result.referenceLength <= unit.fileOffset + unit.length, true);
          if (i > 0) assert.equal(offset - (offsets[i - 1] ?? 0) >= result.windowCount, true);
        }
      }
    }
  });

  test("the result is frozen", () => {
    const { main, wal } = walScenario(blob);
    const result = expectValue(searchReference(main, wal, makeReference(blob)));
    assert.equal(Object.isFrozen(result), true);
    assert.equal(Object.isFrozen(result.classes), true);
    assert.equal(Object.isFrozen(result.unitsWithHits), true);
    for (const summary of result.classes) assert.equal(Object.isFrozen(summary), true);
    for (const unit of result.unitsWithHits) assert.equal(Object.isFrozen(unit), true);
  });

  test("no bytes anywhere: no typed array or buffer is reachable from the result", () => {
    const { main, wal } = walScenario(blob);
    const result = expectValue(searchReference(main, wal, makeReference(blob)));
    const visit = (value: unknown, path: string): void => {
      assert.equal(ArrayBuffer.isView(value) || value instanceof ArrayBuffer, false, path);
      if (typeof value === "object" && value !== null) {
        for (const [key, child] of Object.entries(value)) visit(child, `${path}.${key}`);
      }
    };
    visit(result, "result");
  });

  test("completeMatchOffsets() returns a new copy on each call", () => {
    const { main, wal } = walScenario(blob);
    const result = expectValue(searchReference(main, wal, makeReference(blob)));
    const unit = result.unitsWithHits.find((candidate) => candidate.completeMatchCount > 0);
    if (unit === undefined) throw new Error("expected a unit with a complete match");
    const first = unit.completeMatchOffsets();
    const original = Array.from(first);
    first.fill(-1);
    assert.deepEqual(Array.from(unit.completeMatchOffsets()), original);
    assert.equal(unit.completeMatchOffsets() === unit.completeMatchOffsets(), false);
  });

  test("changing the caller's inputs after the call has no effect", () => {
    const { main, wal } = walScenario(blob);
    const reference = makeReference(blob);
    const result = expectValue(searchReference(main, wal, reference));
    const before = plain(result);
    main.fill(0);
    wal.fill(0);
    reference.windowHashes.fill(0);
    reference.wholeHash.fill(0);
    assert.deepEqual(plain(result), before);
  });
});

describe("allocation points (section 9)", () => {
  test("test 1: one refusal at each of the 11 points, with the point named in the detail", () => {
    const cases: readonly (readonly [AllocationPoint, Uint8Array | null, string])[] = [
      ["main-copy", null, "main-copy: Uint8Array of 2560 elements"],
      ["wal-copy", new Uint8Array(0), "wal-copy: Uint8Array of 0 elements"],
      ["wal-copy", buildWal({ pageSize: S }), "wal-copy: Uint8Array of 32 elements"],
      ["window-copy", null, "window-copy: Uint8Array of 544 elements"],
      ["whole-hash", null, "whole-hash: Uint8Array of 32 elements"],
      ["sort-index", null, "sort-index: Int32Array of 17 elements"],
      ["sort-scratch", null, "sort-scratch: Int32Array of 17 elements"],
      ["sort-counts", null, "sort-counts: Int32Array of 257 elements"],
      ["symbols", null, "symbols: Int32Array of 17 elements"],
      ["offset-scratch", null, "offset-scratch: Float64Array of 1 elements"],
      ["offset-scratch-grow", null, "offset-scratch-grow: Float64Array of 2 elements"],
      ["offset-final", null, "offset-final: Float64Array of 3 elements"],
    ];
    assert.deepEqual([...new Set(cases.map(([point]) => point))].sort(), [...ALL_POINTS].sort());
    for (const [point, wal, detail] of cases) {
      const { main, blob } = reuseScenario();
      const { allocator } = recorder(refuseAt(point));
      const outcome = searchReferenceWith(allocator, main, wal, makeReference(blob));
      assert.equal(expectReason(outcome), "resource_exhausted", point);
      assert.equal(detailOf(outcome), detail);
    }
  });

  describe("test 2: precedence with a duplicate reference (D-R6)", () => {
    const blob = duplicateBlob();
    function mainWithDuplicate(): Uint8Array {
      const main = buildMainFile({ pages: 3 });
      place(main, 1 * S + 10, blob);
      return main;
    }

    test("the reference really repeats a window", () => {
      assert.equal(distinctWindowCount(blob) < blob.length - 15, true);
    });

    for (const point of ["window-copy", "sort-index", "sort-scratch", "sort-counts", "symbols"] as const) {
      test(`a refusal at ${point} wins over D-R6`, () => {
        const { allocator } = recorder(refuseAt(point));
        assert.equal(
          expectReason(searchReferenceWith(allocator, mainWithDuplicate(), null, makeReference(blob))),
          "resource_exhausted",
        );
      });
    }

    test("with no refusal: invalid_reference at S10, and no offset allocation was attempted", () => {
      const { allocator, calls } = recorder();
      const outcome = searchReferenceWith(allocator, mainWithDuplicate(), null, makeReference(blob));
      assert.equal(expectReason(outcome), "invalid_reference");
      assert.equal(/^window hashes at window positions \d+ and \d+ are equal/.test(detailOf(outcome)), true);
      assert.deepEqual(
        calls.map((call) => call.point),
        ["main-copy", "window-copy", "whole-hash", "sort-index", "sort-scratch", "sort-counts", "symbols"],
      );
    });
  });

  test("test 3: one scratch buffer shared by units A, B and C (growth 1 -> 2 -> 4, reuse, growth 4 -> 8 in a later unit)", () => {
    const { main, blob } = reuseScenario();
    const reference = makeReference(blob);
    const { allocator, calls } = recorder();
    const result = expectValue(searchReferenceWith(allocator, main, null, reference));
    assert.deepEqual(
      calls.filter((call) => call.point.startsWith("offset")).map((call) => [call.point, call.length]),
      [
        ["offset-scratch", 1],
        ["offset-scratch-grow", 2],
        ["offset-scratch-grow", 4],
        ["offset-final", 3],
        ["offset-final", 2],
        ["offset-scratch-grow", 8],
        ["offset-final", 5],
      ],
    );
    assert.deepEqual(
      result.unitsWithHits
        .filter((unit) => unit.completeMatchCount > 0)
        .map((unit) => Array.from(unit.completeMatchOffsets())),
      [
        [1 * S, 1 * S + 64, 1 * S + 128],
        [2 * S, 2 * S + 64],
        [3 * S, 3 * S + 64, 3 * S + 128, 3 * S + 192, 3 * S + 256],
      ],
    );
    assert.deepEqual(plain(result), expectedResult(main, null, layout(main.length, 5, null), blob, reference));
  });

  test("test 3: a refusal at unit C's growth, while A's and B's final arrays exist", () => {
    const { main, blob } = reuseScenario();
    const { allocator, calls } = recorder(refuseAt("offset-scratch-grow", 3));
    const outcome = searchReferenceWith(allocator, main, null, makeReference(blob));
    assert.equal(expectReason(outcome), "resource_exhausted");
    assert.equal(detailOf(outcome), "offset-scratch-grow: Float64Array of 8 elements");
    assert.deepEqual(
      calls.filter((call) => call.point === "offset-final").map((call) => call.length),
      [3, 2],
    );
  });

  test("test 3: a refusal at unit B's offset-final, while A's final array exists", () => {
    const { main, blob } = reuseScenario();
    const { allocator, calls } = recorder(refuseAt("offset-final", 2));
    const outcome = searchReferenceWith(allocator, main, null, makeReference(blob));
    assert.equal(expectReason(outcome), "resource_exhausted");
    assert.equal(detailOf(outcome), "offset-final: Float64Array of 2 elements");
    assert.deepEqual(
      calls.filter((call) => call.point === "offset-final").map((call) => call.length),
      [3, 2],
    );
  });

  test("test 4: an allocator that throws a TypeError lets it propagate", () => {
    const allocator: Allocator = {
      uint8() {
        throw new TypeError("test: not a RangeError");
      },
      int32(_point, length) {
        return new Int32Array(length);
      },
      float64(_point, length) {
        return new Float64Array(length);
      },
    };
    assert.throws(
      () => searchReferenceWith(allocator, buildMainFile({ pages: 3 }), null, makeReference(stepBlob(40, 0x21))),
      TypeError,
    );
  });
});

describe("main-file tail tests (T-TAIL)", () => {
  const blob = stepBlob(40, 0x21);

  test("T-TAIL-0: in-header size 0 and a length that is not a page multiple: Not established, no result", () => {
    const main = buildMainFile({ inHeaderDatabaseSize: 0, extraBytes: 40 });
    assert.equal(expectReason(createPageSource(main, null)), "file_length_not_page_multiple");
    assert.equal(expectReason(searchReference(main, null, makeReference(blob))), "file_length_not_page_multiple");
  });

  test("T-TAIL-1: the in-header size with extra bytes: a historical tail unit at pages x S", () => {
    const main = buildMainFile({ pages: 4, extraBytes: 100 });
    place(main, 4 * S + 30, blob);
    assert.deepEqual(expectValue(createPageSource(main, null)).databaseSize, { pageCount: 4, source: "in-header" });
    const result = check(main, null, layout(main.length, 4, null), blob);
    assert.deepEqual(
      result.unitsWithHits.map((unit) => [unit.kind, unit.fileOffset, unit.length, unit.status, Array.from(unit.completeMatchOffsets())]),
      [["main-tail", 4 * S, 100, "historical", [4 * S + 30]]],
    );
  });

  test("T-TAIL-2: N from a WAL commit, with extra main-file bytes: a tail unit at k x S", () => {
    const main = buildMainFile({ pages: 3, extraBytes: 60 });
    place(main, 3 * S + 10, blob);
    const wal = buildWal({ pageSize: S, frames: [{ pageNumber: 2, commitSize: 3 }] });
    const source = expectValue(createPageSource(main, wal));
    assert.deepEqual(source.databaseSize, { pageCount: 3, source: "wal-commit" });
    assert.equal(source.commitBoundary, 1);
    const result = check(main, wal, layout(main.length, 3, { length: wal.length, validPages: [2], commitCount: 1 }), blob);
    assert.deepEqual(
      result.unitsWithHits.map((unit) => [unit.kind, unit.fileOffset, unit.status, Array.from(unit.completeMatchOffsets())]),
      [["main-tail", 3 * S, "historical", [3 * S + 10]]],
    );
  });

  test("T-TAIL-3 (conditional; D2's behaviour as implemented, not approved): a main file shorter than one page, page 1 from the WAL", () => {
    // A labelled cut: the main file is page 1's first 400 bytes.
    const main = buildPage1({ pageSize: S }).slice(0, 400);
    place(main, 200, blob);
    const wal = buildWal({ pageSize: S, frames: [{ pageNumber: 1, commitSize: 1, data: buildPage1({ pageSize: S }) }] });
    const source = expectValue(createPageSource(main, wal));
    assert.deepEqual(source.databaseSize, { pageCount: 1, source: "wal-commit" });
    assert.equal(expectValue(source.readPage(1)).origin.kind, "wal-frame");
    const result = check(main, wal, layout(main.length, 1, { length: wal.length, validPages: [1], commitCount: 1 }), blob);
    assert.equal(classOf(result, "main file").unitsScanned, 1);
    assert.deepEqual(
      result.unitsWithHits.map((unit) => [unit.kind, unit.fileOffset, unit.length, unit.status, Array.from(unit.completeMatchOffsets())]),
      [["main-tail", 0, 400, "historical", [200]]],
    );
  });
});
