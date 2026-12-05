/// <reference path="./node-crypto.d.ts" />
/**
 * Reference search (P-FI section 1.9): where 16-byte segments of a reference
 * blob, and whole copies of it, occur in the main file and the WAL.
 *
 * Specification: docs/REFERENCE_SEARCH_SPEC_REVISION_3.4.md (Revision 3.4).
 * This module is stage RS-1, an intermediate stage: it implements the
 * standalone engine; the controls oracle is RS-2.
 *
 * Decisions implemented (Revision 3.4 section 1): D-R6 (window hashes
 * distinct; a duplicate is invalid_reference at S10), D-R7 (no numeric
 * maximum; at most 2^31 windows), D-R5F (one contiguous 32 x m byte array),
 * D-RS (a private Float64Array of offsets per unit, read through a copying
 * accessor), D-LK (binary search), D-FC (the search keeps its own copies),
 * D-FR (four reasons), D-SEQ with D-SEQ-A1 (no prefix table; steps S1-S12),
 * D-AS (an injectable allocator, with the approved allocator contract C2),
 * D-TD (src/node-crypto.d.ts), D-OG (one shared offset scratch buffer), IL
 * (each input length read once, then only the stored values are used) and Q7
 * (no counter for failed whole-blob checks). A-D9 is unresolved: this engine
 * has no deadline and no cancellation; it receives bytes already acquired.
 *
 * Execution order (section 3; the first failure decides, and no failure
 * returns a partial result):
 *   S1  argument types: invalid_argument;
 *   S2  the reference (lengths read once): invalid_reference;
 *   S3  m <= 2^31 and 32m safe: reference_exceeds_capacity;
 *   S4  main-copy and wal-copy: resource_exhausted;
 *   S5  createPageSource on the copies: its result passed on unchanged;
 *   S6  geometry: offset_arithmetic_unsafe;
 *   S7  window-copy and whole-hash: resource_exhausted;
 *   S8  sort-index, sort-scratch, sort-counts; radix sort: resource_exhausted;
 *   S9  scratch and counts dropped (they go out of scope);
 *   S10 symbols; equal neighbours: invalid_reference (D-R6);
 *   S11 the scan, units in file order: offset_arithmetic_unsafe,
 *       resource_exhausted; node:crypto exceptions propagate;
 *   S12 the scratch buffer is dropped; the result is built and frozen.
 *
 * Privacy: results and failure details never hold file bytes, blob bytes or
 * hashes; details give positions, lengths and counts only. Reference
 * material (L, H and every window hash) can reveal the blob it describes, so
 * nothing here logs or returns it.
 */
import { createHash } from "node:crypto";
import { established, notEstablished, type NotEstablished, type Outcome } from "./outcome.ts";
import { createPageSource, type PageSource, type SelectionEntry } from "./page-source.ts";
import { WAL_FRAME_HEADER_SIZE, WAL_HEADER_SIZE, type WalFrame } from "./wal.ts";

/** The section 1.9 reference: no copy of the blob, only its length and hashes. */
export interface ReferenceInput {
  /** Echoed only; the search never uses it (A11). */
  readonly rowid: bigint;
  /** L. */
  readonly length: number;
  /** H, the SHA-256 of the whole blob: 32 bytes. */
  readonly wholeHash: Uint8Array;
  /** w[0..m-1], the SHA-256 of every 16-byte window, contiguous: exactly 32 x m bytes. */
  readonly windowHashes: Uint8Array;
}

export type AllocationPoint =
  | "main-copy"
  | "wal-copy"
  | "window-copy"
  | "whole-hash"
  | "sort-index"
  | "sort-scratch"
  | "sort-counts"
  | "symbols"
  | "offset-scratch"
  | "offset-scratch-grow"
  | "offset-final";

/**
 * The allocation seam (D-AS). Contract (C2): each method either throws or
 * returns a genuine typed array of exactly the requested length. The core
 * does not re-check the length.
 */
export interface Allocator {
  uint8(point: AllocationPoint, length: number): Uint8Array;
  int32(point: AllocationPoint, length: number): Int32Array;
  float64(point: AllocationPoint, length: number): Float64Array;
}

export type SearchClass =
  | "main file"
  | "WAL header/frame metadata"
  | "WAL committed"
  | "WAL valid uncommitted"
  | "WAL beyond the valid prefix";

export type UnitFile = "main" | "wal";

export type UnitKind =
  | "main-page"
  | "main-tail"
  | "wal-header"
  | "frame-header"
  | "frame-data"
  | "wal-partial-tail";

export type UnitStatus = "current" | "historical";

export interface ClassSummary {
  readonly class: SearchClass;
  readonly unitsScanned: number;
  readonly unitsWithHits: number;
  readonly unitsWithoutHits: number;
  readonly windowsScanned: number;
  readonly hits: number;
  readonly completeMatches: number;
  readonly currentCompleteMatches: number;
}

export interface UnitWithHits {
  readonly file: UnitFile;
  readonly kind: UnitKind;
  readonly pageNumber: number | null;
  readonly frameIndex: number | null;
  readonly fileOffset: number;
  readonly length: number;
  readonly class: SearchClass;
  readonly status: UnitStatus;
  readonly windowsScanned: number;
  readonly hits: number;
  readonly verdict: "complete" | "partial";
  readonly completeMatchCount: number;
  /** A new copy on each call: strictly ascending file offsets, consecutive ones at least m apart. */
  completeMatchOffsets(): Float64Array;
}

export type ReferenceVerdict =
  | "complete match"
  | "partial match"
  | "no detectable 16-byte reference segment";

export interface ReferenceSearchResult {
  readonly rowid: bigint;
  readonly referenceLength: number;
  readonly windowCount: number;
  readonly verdict: ReferenceVerdict;
  /** The five classes, in a fixed order. */
  readonly classes: readonly ClassSummary[];
  /** Units with at least one hit, in file order. */
  readonly unitsWithHits: readonly UnitWithHits[];
}

const WINDOW_LENGTH = 16;
const DIGEST_LENGTH = 32;
const MINIMUM_REFERENCE_LENGTH = 16;
/** The structural limit (D-R7): at most 2^31 windows. */
const MAXIMUM_WINDOW_COUNT = 2 ** 31;
/** 256 byte values plus one: the counting sort's prefix array. */
const COUNT_ENTRIES = 257;
const MINIMUM_ROWID = -(2n ** 63n);
const MAXIMUM_ROWID = 2n ** 63n - 1n;

/** The five classes, in the result's fixed order. */
const SEARCH_CLASSES: readonly SearchClass[] = [
  "main file",
  "WAL header/frame metadata",
  "WAL committed",
  "WAL valid uncommitted",
  "WAL beyond the valid prefix",
];

/** Each method makes exactly one typed-array constructor call. */
const REAL_ALLOCATOR: Allocator = Object.freeze({
  uint8: (_point: AllocationPoint, length: number): Uint8Array => new Uint8Array(length),
  int32: (_point: AllocationPoint, length: number): Int32Array => new Int32Array(length),
  float64: (_point: AllocationPoint, length: number): Float64Array => new Float64Array(length),
});

/**
 * Searches the main file and the WAL (null when no WAL is listed) for the
 * reference. Returns the result, or Not established with a reason.
 */
export function searchReference(
  mainFile: Uint8Array,
  walBytes: Uint8Array | null,
  reference: ReferenceInput,
): Outcome<ReferenceSearchResult> {
  return searchReferenceWith(REAL_ALLOCATOR, mainFile, walBytes, reference);
}

/**
 * @internal Test seam (D-AS); not public API; used only by
 * test/reference-search.test.ts. Every allocation in the search goes through
 * `allocator`.
 */
export function searchReferenceWith(
  allocator: Allocator,
  mainFile: Uint8Array,
  walBytes: Uint8Array | null,
  reference: ReferenceInput,
): Outcome<ReferenceSearchResult> {
  // S1: argument types. The reference's four properties are each read once.
  const mainArg: unknown = mainFile;
  const walArg: unknown = walBytes;
  const referenceArg: unknown = reference;
  if (!(mainArg instanceof Uint8Array)) {
    return notEstablished("invalid_argument", "the main file is not a Uint8Array");
  }
  if (walArg !== null && !(walArg instanceof Uint8Array)) {
    return notEstablished("invalid_argument", "the WAL is neither null nor a Uint8Array");
  }
  if (typeof referenceArg !== "object" || referenceArg === null) {
    return notEstablished("invalid_argument", "the reference is not an object");
  }
  const rowidArg: unknown = reference.rowid;
  const lengthArg: unknown = reference.length;
  const hashArg: unknown = reference.wholeHash;
  const windowsArg: unknown = reference.windowHashes;
  if (typeof rowidArg !== "bigint") {
    return notEstablished("invalid_argument", "the reference rowid is not a bigint");
  }
  if (typeof lengthArg !== "number") {
    return notEstablished("invalid_argument", "the reference length is not a number");
  }
  if (!(hashArg instanceof Uint8Array)) {
    return notEstablished("invalid_argument", "the whole-blob hash is not a Uint8Array");
  }
  if (!(windowsArg instanceof Uint8Array)) {
    return notEstablished("invalid_argument", "the window hashes are not a Uint8Array");
  }

  // S2: each length is read exactly once (IL); every later validation and
  // allocation decision uses these stored values. Nothing is allocated and no
  // content is read.
  const mainLength = mainFile.length;
  const walLength = walBytes === null ? null : walBytes.length;
  const hashLength = hashArg.length;
  const windowsLength = windowsArg.length;
  const referenceLength = lengthArg;
  if (rowidArg < MINIMUM_ROWID || rowidArg > MAXIMUM_ROWID) {
    return notEstablished("invalid_reference", "the reference rowid is outside the signed 64-bit range");
  }
  if (!Number.isSafeInteger(referenceLength) || referenceLength < MINIMUM_REFERENCE_LENGTH) {
    return notEstablished(
      "invalid_reference",
      `reference length ${String(referenceLength)} is not a safe integer of at least ${String(MINIMUM_REFERENCE_LENGTH)}`,
    );
  }
  if (hashLength !== DIGEST_LENGTH) {
    return notEstablished(
      "invalid_reference",
      `the whole-blob hash is ${String(hashLength)} bytes, not ${String(DIGEST_LENGTH)}`,
    );
  }
  if (windowsLength % DIGEST_LENGTH !== 0) {
    return notEstablished(
      "invalid_reference",
      `the window hashes are ${String(windowsLength)} bytes, not a multiple of ${String(DIGEST_LENGTH)}`,
    );
  }
  if (windowsLength / DIGEST_LENGTH !== referenceLength - (WINDOW_LENGTH - 1)) {
    return notEstablished(
      "invalid_reference",
      `${String(windowsLength / DIGEST_LENGTH)} window hashes given; length ${String(referenceLength)} needs ${String(referenceLength - (WINDOW_LENGTH - 1))}`,
    );
  }

  // S3: structural capacity.
  const windowCount = referenceLength - (WINDOW_LENGTH - 1);
  if (windowCount > MAXIMUM_WINDOW_COUNT) {
    return notEstablished(
      "reference_exceeds_capacity",
      `${String(windowCount)} windows exceed the structural limit of 2^31`,
    );
  }
  const windowBytes = safeMul(DIGEST_LENGTH, windowCount);
  if (windowBytes === null) {
    return notEstablished(
      "reference_exceeds_capacity",
      `${String(windowCount)} windows of ${String(DIGEST_LENGTH)} bytes are not a safe integer`,
    );
  }

  // S4: the search's own copies of the files (D-FC).
  const mainCopyOutcome = tryAllocate("main-copy", "Uint8Array", mainLength, () =>
    allocator.uint8("main-copy", mainLength),
  );
  if (!mainCopyOutcome.ok) return mainCopyOutcome;
  const mainCopy = mainCopyOutcome.value;
  mainCopy.set(mainFile);
  let walCopy: Uint8Array | null = null;
  if (walBytes !== null && walLength !== null) {
    const walCopyOutcome = tryAllocate("wal-copy", "Uint8Array", walLength, () =>
      allocator.uint8("wal-copy", walLength),
    );
    if (!walCopyOutcome.ok) return walCopyOutcome;
    walCopy = walCopyOutcome.value;
    walCopy.set(walBytes);
  }

  // S5: the page source, built from the copies; its result is passed on.
  const sourceOutcome = createPageSource(mainCopy, walCopy);
  if (!sourceOutcome.ok) return sourceOutcome;
  const source = sourceOutcome.value;

  // S6: geometry.
  const geometryOutcome = computeGeometry(source, mainLength, walLength);
  if (!geometryOutcome.ok) return geometryOutcome;
  const geometry = geometryOutcome.value;

  // S7: the search's own copies of the reference.
  const windowsOutcome = tryAllocate("window-copy", "Uint8Array", windowBytes, () =>
    allocator.uint8("window-copy", windowBytes),
  );
  if (!windowsOutcome.ok) return windowsOutcome;
  const windows = windowsOutcome.value;
  windows.set(windowsArg);
  const wholeHashOutcome = tryAllocate("whole-hash", "Uint8Array", DIGEST_LENGTH, () =>
    allocator.uint8("whole-hash", DIGEST_LENGTH),
  );
  if (!wholeHashOutcome.ok) return wholeHashOutcome;
  const wholeHash = wholeHashOutcome.value;
  wholeHash.set(hashArg);

  // S8-S9: sort the window hashes. The sort's scratch array and count array
  // are local to sortWindows and unreachable once it returns (S9).
  const orderOutcome = sortWindows(allocator, windows, windowCount);
  if (!orderOutcome.ok) return orderOutcome;
  const order = orderOutcome.value;

  // S10: symbols and D-R6. The first pair of equal neighbours in sorted order
  // is invalid_reference; otherwise P[I[r]] = r.
  const symbolsOutcome = tryAllocate("symbols", "Int32Array", windowCount, () =>
    allocator.int32("symbols", windowCount),
  );
  if (!symbolsOutcome.ok) return symbolsOutcome;
  const symbols = symbolsOutcome.value;
  for (let rank = 0; rank < windowCount; rank += 1) {
    const position = order[rank] ?? 0;
    if (rank > 0) {
      const previous = order[rank - 1] ?? 0;
      if (compareDigests(windows, previous * DIGEST_LENGTH, windows, position * DIGEST_LENGTH) === 0) {
        return notEstablished(
          "invalid_reference",
          `window hashes at window positions ${String(Math.min(previous, position))} and ${String(Math.max(previous, position))} are equal (D-R6)`,
        );
      }
    }
    symbols[position] = rank;
  }

  // S11: the scan, units in file order.
  const context: ScanContext = {
    allocator,
    selection: source.selection,
    geometry,
    mainCopy,
    walCopy,
    mainLength,
    walLength: walLength ?? 0,
    referenceLength,
    windowCount,
    windows,
    order,
    symbols,
    wholeHash,
  };
  const state: ScanState = {
    scratch: null,
    scratchCapacity: 0,
    totals: {
      "main file": zeroTotals(),
      "WAL header/frame metadata": zeroTotals(),
      "WAL committed": zeroTotals(),
      "WAL valid uncommitted": zeroTotals(),
      "WAL beyond the valid prefix": zeroTotals(),
    },
    units: [],
  };
  const scanFailure = scanAll(context, state);
  if (scanFailure !== null) return scanFailure;

  // S12: drop the scratch buffer; build and freeze the result.
  state.scratch = null;
  state.scratchCapacity = 0;
  const classes: readonly ClassSummary[] = Object.freeze(
    SEARCH_CLASSES.map((searchClass): ClassSummary => {
      const totals = state.totals[searchClass];
      const summary: ClassSummary = {
        class: searchClass,
        unitsScanned: totals.unitsScanned,
        unitsWithHits: totals.unitsWithHits,
        unitsWithoutHits: totals.unitsWithoutHits,
        windowsScanned: totals.windowsScanned,
        hits: totals.hits,
        completeMatches: totals.completeMatches,
        currentCompleteMatches: totals.currentCompleteMatches,
      };
      return Object.freeze(summary);
    }),
  );
  const unitsWithHits: readonly UnitWithHits[] = Object.freeze([...state.units]);
  const anyComplete = unitsWithHits.some((unit) => unit.completeMatchCount > 0);
  const verdict: ReferenceVerdict = anyComplete
    ? "complete match"
    : unitsWithHits.length > 0
      ? "partial match"
      : "no detectable 16-byte reference segment";
  const result: ReferenceSearchResult = {
    rowid: rowidArg,
    referenceLength,
    windowCount,
    verdict,
    classes,
    unitsWithHits,
  };
  return established(Object.freeze(result));
}

// ---------------------------------------------------------------------------
// Allocation (D-AS)

type TypedArrayName = "Uint8Array" | "Int32Array" | "Float64Array";

/**
 * One allocation through the allocator. Only the allocator call is inside the
 * `try`: a RangeError becomes resource_exhausted; anything else propagates.
 */
function tryAllocate<T>(
  point: AllocationPoint,
  type: TypedArrayName,
  length: number,
  allocate: () => T,
): Outcome<T> {
  let value: T;
  try {
    value = allocate();
  } catch (error) {
    if (error instanceof RangeError) {
      return notEstablished("resource_exhausted", `${point}: ${type} of ${String(length)} elements`);
    }
    throw error;
  }
  return established(value);
}

// ---------------------------------------------------------------------------
// Safe arithmetic (A12)

/** a x b, or null unless the result is a safe integer. */
function safeMul(a: number, b: number): number | null {
  const product = a * b;
  return Number.isSafeInteger(product) ? product : null;
}

/** a + b, or null unless the result is a safe integer. */
function safeAdd(a: number, b: number): number | null {
  const sum = a + b;
  return Number.isSafeInteger(sum) ? sum : null;
}

/** offset >= 0, length >= 0, offset <= total and length <= total - offset. */
function fits(offset: number, length: number, total: number): boolean {
  return offset >= 0 && length >= 0 && offset <= total && length <= total - offset;
}

function unsafe(detail: string): NotEstablished {
  return notEstablished("offset_arithmetic_unsafe", detail);
}

// ---------------------------------------------------------------------------
// S6: geometry (section 4.1)

interface WalGeometry {
  readonly frameSize: number;
  readonly completeFrameCount: number;
  readonly partialTailBytes: number;
  /** V. */
  readonly validPrefixLength: number;
  /** C. */
  readonly commitBoundary: number;
  /** Frames 1 to V; frame i is at position i - 1. */
  readonly validFrames: readonly WalFrame[];
}

interface Geometry {
  /** S. */
  readonly pageSize: number;
  /** N. */
  readonly pageCount: number;
  /** P_w = floor(Lm / S). */
  readonly wholePages: number;
  /** Lm - P_w x S, in [0, S). */
  readonly tailLength: number;
  /** Null for an absent or zero-byte WAL: no WAL units. */
  readonly wal: WalGeometry | null;
}

/**
 * Section 4.1 geometry checks, expected never to fail: the main file's whole
 * pages; for a WAL with a header, end = Lw = source.wal.walLength,
 * 0 <= partial tail < frame size, and C <= V <= complete frames.
 */
function computeGeometry(
  source: PageSource,
  mainLength: number,
  walLength: number | null,
): Outcome<Geometry> {
  const pageSize = source.pageSize;
  const wholePages = Math.floor(mainLength / pageSize);
  const wholeBytes = safeMul(wholePages, pageSize);
  if (wholeBytes === null) {
    return unsafe(
      `main file: ${String(wholePages)} whole pages of ${String(pageSize)} bytes are not a safe integer number of bytes`,
    );
  }
  const tailLength = mainLength - wholeBytes;
  const pageCount = source.databaseSize.pageCount;
  const wal = source.wal;

  // Absent or zero-byte WAL: no WAL units and no WAL arithmetic (section 4.1).
  if (wal.kind !== "with-header") {
    const geometry: Geometry = { pageSize, pageCount, wholePages, tailLength, wal: null };
    return established(geometry);
  }

  // With a header: end = Lw = source.wal.walLength (section 4.1; Lw stored at S2).
  const frameSize = safeAdd(WAL_FRAME_HEADER_SIZE, pageSize);
  const frameBytes = frameSize === null ? null : safeMul(wal.completeFrameCount, frameSize);
  const afterFrames = frameBytes === null ? null : safeAdd(WAL_HEADER_SIZE, frameBytes);
  const end = afterFrames === null ? null : safeAdd(afterFrames, wal.partialTailBytes);
  if (frameSize === null || end === null || end !== walLength || end !== wal.walLength) {
    return unsafe(
      `WAL geometry: ${String(WAL_HEADER_SIZE)} + ${String(wal.completeFrameCount)} frames + ${String(wal.partialTailBytes)} tail bytes does not equal the stored length ${String(walLength)} and the WAL state's length ${String(wal.walLength)}`,
    );
  }
  if (wal.partialTailBytes < 0 || wal.partialTailBytes >= frameSize) {
    return unsafe(
      `WAL partial tail of ${String(wal.partialTailBytes)} bytes is not below the frame size ${String(frameSize)}`,
    );
  }
  const validPrefixLength = wal.validPrefixLength;
  const commitBoundary = wal.commitBoundary;
  if (commitBoundary > validPrefixLength || validPrefixLength > wal.completeFrameCount) {
    return unsafe(
      `WAL counts: C ${String(commitBoundary)}, V ${String(validPrefixLength)}, complete frames ${String(wal.completeFrameCount)}`,
    );
  }
  const geometry: Geometry = {
    pageSize,
    pageCount,
    wholePages,
    tailLength,
    wal: {
      frameSize,
      completeFrameCount: wal.completeFrameCount,
      partialTailBytes: wal.partialTailBytes,
      validPrefixLength,
      commitBoundary,
      validFrames: wal.validFrames,
    },
  };
  return established(geometry);
}

// ---------------------------------------------------------------------------
// S8: sorting (section 5.1)

/** A count stored in an Int32Array, read as unsigned (counts reach 2^31 when m = 2^31). */
function unsigned(value: number | undefined): number {
  return (value ?? 0) >>> 0;
}

/**
 * I[k] = k, then a stable least-significant-digit counting sort, one pass per
 * digest byte from 31 down to 0, alternating between I and R. After 32 passes
 * (an even number) the final order is in I. R and the count array are local
 * and unreachable after the return (S9).
 */
function sortWindows(allocator: Allocator, windows: Uint8Array, windowCount: number): Outcome<Int32Array> {
  const indexOutcome = tryAllocate("sort-index", "Int32Array", windowCount, () =>
    allocator.int32("sort-index", windowCount),
  );
  if (!indexOutcome.ok) return indexOutcome;
  const scratchOutcome = tryAllocate("sort-scratch", "Int32Array", windowCount, () =>
    allocator.int32("sort-scratch", windowCount),
  );
  if (!scratchOutcome.ok) return scratchOutcome;
  const countsOutcome = tryAllocate("sort-counts", "Int32Array", COUNT_ENTRIES, () =>
    allocator.int32("sort-counts", COUNT_ENTRIES),
  );
  if (!countsOutcome.ok) return countsOutcome;
  const index = indexOutcome.value;
  const counts = countsOutcome.value;

  for (let k = 0; k < windowCount; k += 1) index[k] = k;
  let from = index;
  let to = scratchOutcome.value;
  for (let digit = DIGEST_LENGTH - 1; digit >= 0; digit -= 1) {
    counts.fill(0);
    for (let k = 0; k < windowCount; k += 1) {
      const byte = windows[(from[k] ?? 0) * DIGEST_LENGTH + digit] ?? 0;
      counts[byte + 1] = unsigned(counts[byte + 1]) + 1;
    }
    for (let value = 1; value < COUNT_ENTRIES; value += 1) {
      counts[value] = unsigned(counts[value]) + unsigned(counts[value - 1]);
    }
    for (let k = 0; k < windowCount; k += 1) {
      const window = from[k] ?? 0;
      const byte = windows[window * DIGEST_LENGTH + digit] ?? 0;
      const position = unsigned(counts[byte]);
      to[position] = window;
      counts[byte] = position + 1;
    }
    const swap = from;
    from = to;
    to = swap;
  }
  return established(index);
}

/** Unsigned byte comparison of two 32-byte digests, byte 0 first. */
function compareDigests(a: Uint8Array, aStart: number, b: Uint8Array, bStart: number): number {
  for (let j = 0; j < DIGEST_LENGTH; j += 1) {
    const x = a[aStart + j] ?? 0;
    const y = b[bStart + j] ?? 0;
    if (x !== y) return x < y ? -1 : 1;
  }
  return 0;
}

/** D-LK: the rank r of the digest in the sorted order, or -1 if it is absent. */
function lookup(context: ScanContext, digest: Uint8Array): number {
  let low = 0;
  let high = context.windowCount - 1;
  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    const position = (context.order[middle] ?? 0) * DIGEST_LENGTH;
    const comparison = compareDigests(digest, 0, context.windows, position);
    if (comparison === 0) return middle;
    if (comparison < 0) {
      high = middle - 1;
    } else {
      low = middle + 1;
    }
  }
  return -1;
}

/** sel(p): the selected frame index for page p, or null; binary search, no allocation. */
function selectedFrame(selection: readonly SelectionEntry[], pageNumber: number): number | null {
  let low = 0;
  let high = selection.length - 1;
  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    const entry = selection[middle];
    if (entry === undefined) return null;
    const [page, frameIndex] = entry;
    if (page === pageNumber) return frameIndex;
    if (page < pageNumber) {
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// S11: the scan (sections 4.2, 5.3 and 5.4)

interface ScanContext {
  readonly allocator: Allocator;
  readonly selection: readonly SelectionEntry[];
  readonly geometry: Geometry;
  readonly mainCopy: Uint8Array;
  readonly walCopy: Uint8Array | null;
  /** Lm, stored at S2. */
  readonly mainLength: number;
  /** Lw, stored at S2 (0 when no WAL is listed). */
  readonly walLength: number;
  /** L. */
  readonly referenceLength: number;
  /** m. */
  readonly windowCount: number;
  readonly windows: Uint8Array;
  readonly order: Int32Array;
  /** P: P[k] is the rank of window k. */
  readonly symbols: Int32Array;
  readonly wholeHash: Uint8Array;
}

interface ClassTotals {
  unitsScanned: number;
  unitsWithHits: number;
  unitsWithoutHits: number;
  windowsScanned: number;
  hits: number;
  completeMatches: number;
  currentCompleteMatches: number;
}

interface ScanState {
  /** The shared offset scratch buffer (D-OG); null until the first complete match. */
  scratch: Float64Array | null;
  /** K_s. */
  scratchCapacity: number;
  readonly totals: Record<SearchClass, ClassTotals>;
  readonly units: UnitWithHits[];
}

interface UnitDescriptor {
  readonly file: UnitFile;
  readonly kind: UnitKind;
  readonly start: number;
  readonly length: number;
  readonly pageNumber: number | null;
  readonly frameIndex: number | null;
  readonly searchClass: SearchClass;
  readonly status: UnitStatus;
}

function zeroTotals(): ClassTotals {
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

/** Every unit, in file order: main pages, main tail, WAL header, frames, partial tail. */
function scanAll(context: ScanContext, state: ScanState): NotEstablished | null {
  const geometry = context.geometry;
  const pageSize = geometry.pageSize;

  for (let page = 1; page <= geometry.wholePages; page += 1) {
    const start = safeMul(page - 1, pageSize);
    if (start === null) return unsafe(`main page ${String(page)}: offset is not a safe integer`);
    const current = page <= geometry.pageCount && selectedFrame(context.selection, page) === null;
    const failure = scanUnit(context, state, {
      file: "main",
      kind: "main-page",
      start,
      length: pageSize,
      pageNumber: page,
      frameIndex: null,
      searchClass: "main file",
      status: current ? "current" : "historical",
    });
    if (failure !== null) return failure;
  }

  if (geometry.tailLength > 0) {
    const start = safeMul(geometry.wholePages, pageSize);
    if (start === null) return unsafe("main tail: offset is not a safe integer");
    const failure = scanUnit(context, state, {
      file: "main",
      kind: "main-tail",
      start,
      length: geometry.tailLength,
      pageNumber: null,
      frameIndex: null,
      searchClass: "main file",
      status: "historical",
    });
    if (failure !== null) return failure;
  }

  const wal = geometry.wal;
  if (wal === null) return null;

  const headerFailure = scanUnit(context, state, {
    file: "wal",
    kind: "wal-header",
    start: 0,
    length: WAL_HEADER_SIZE,
    pageNumber: null,
    frameIndex: null,
    searchClass: "WAL header/frame metadata",
    status: "historical",
  });
  if (headerFailure !== null) return headerFailure;

  for (let index = 1; index <= wal.completeFrameCount; index += 1) {
    const before = safeMul(index - 1, wal.frameSize);
    const frameStart = before === null ? null : safeAdd(WAL_HEADER_SIZE, before);
    const dataStart = frameStart === null ? null : safeAdd(frameStart, WAL_FRAME_HEADER_SIZE);
    if (frameStart === null || dataStart === null) {
      return unsafe(`WAL frame ${String(index)}: offset is not a safe integer`);
    }
    const valid = index <= wal.validPrefixLength;
    const frame = valid ? wal.validFrames[index - 1] : undefined;
    if (valid && frame === undefined) {
      return unsafe(`WAL frame ${String(index)} is missing from the frame list`);
    }
    // Frames after V get no page number.
    const pageNumber = frame === undefined ? null : frame.pageNumber;

    const headerFailure = scanUnit(context, state, {
      file: "wal",
      kind: "frame-header",
      start: frameStart,
      length: WAL_FRAME_HEADER_SIZE,
      pageNumber,
      frameIndex: index,
      searchClass: valid ? "WAL header/frame metadata" : "WAL beyond the valid prefix",
      status: "historical",
    });
    if (headerFailure !== null) return headerFailure;

    const committed = index <= wal.commitBoundary;
    const dataClass: SearchClass = committed
      ? "WAL committed"
      : valid
        ? "WAL valid uncommitted"
        : "WAL beyond the valid prefix";
    // Current only if the selection maps this frame's page to this frame.
    const current =
      committed && pageNumber !== null && selectedFrame(context.selection, pageNumber) === index;
    const dataFailure = scanUnit(context, state, {
      file: "wal",
      kind: "frame-data",
      start: dataStart,
      length: pageSize,
      pageNumber,
      frameIndex: index,
      searchClass: dataClass,
      status: current ? "current" : "historical",
    });
    if (dataFailure !== null) return dataFailure;
  }

  if (wal.partialTailBytes > 0) {
    const failure = scanUnit(context, state, {
      file: "wal",
      kind: "wal-partial-tail",
      start: context.walLength - wal.partialTailBytes,
      length: wal.partialTailBytes,
      pageNumber: null,
      frameIndex: null,
      searchClass: "WAL beyond the valid prefix",
      status: "historical",
    });
    if (failure !== null) return failure;
  }
  return null;
}

/**
 * One unit (section 5.3). For each window position t: hash, look up, then
 *   if sym = P[q], q = q + 1; otherwise if sym = P[0], q = 1; otherwise q = 0.
 * When q = m the candidate starts at s = t - m + 1: its L bytes are hashed and,
 * if equal to H, recorded as a complete match; q is then reset to 0 whether or
 * not the hash matched. Invariant I-q: 0 <= q < m before every window.
 */
function scanUnit(context: ScanContext, state: ScanState, unit: UnitDescriptor): NotEstablished | null {
  const buffer = unit.file === "main" ? context.mainCopy : context.walCopy;
  const total = unit.file === "main" ? context.mainLength : context.walLength;
  if (buffer === null || !fits(unit.start, unit.length, total)) {
    return unsafe(
      `${unit.kind} at offset ${String(unit.start)} of length ${String(unit.length)} does not lie within its ${String(total)}-byte file`,
    );
  }
  const view = buffer.subarray(unit.start, unit.start + unit.length);
  const windowCount = context.windowCount;
  const referenceLength = context.referenceLength;
  const symbols = context.symbols;
  const firstSymbol = symbols[0];
  const windowsScanned = Math.max(0, unit.length - (WINDOW_LENGTH - 1));

  let hits = 0;
  let count = 0;
  let q = 0;
  for (let t = 0; t < windowsScanned; t += 1) {
    const digest = createHash("sha256").update(view.subarray(t, t + WINDOW_LENGTH)).digest();
    const symbol = lookup(context, digest);
    if (symbol >= 0) hits += 1;
    if (symbol === symbols[q]) {
      q += 1;
    } else if (symbol === firstSymbol) {
      q = 1;
    } else {
      q = 0;
    }
    if (q === windowCount) {
      const start = t - windowCount + 1;
      if (!fits(start, referenceLength, unit.length)) {
        return unsafe(
          `${unit.kind} at offset ${String(unit.start)}: candidate at ${String(start)} of length ${String(referenceLength)} does not lie within ${String(unit.length)} bytes`,
        );
      }
      const whole = createHash("sha256").update(view.subarray(start, start + referenceLength)).digest();
      if (compareDigests(whole, 0, context.wholeHash, 0) === 0) {
        const fileOffset = safeAdd(unit.start, start);
        if (fileOffset === null) {
          return unsafe(`${unit.kind} at offset ${String(unit.start)}: match offset is not a safe integer`);
        }
        const failure = recordOffset(context.allocator, state, count, fileOffset);
        if (failure !== null) return failure;
        count += 1;
      }
      q = 0;
    }
  }

  // End of the unit: a final offset array of exactly `count` entries, copied
  // from the scratch buffer, which is kept for the next unit (D-OG).
  let finalOffsets: Float64Array | null = null;
  if (count > 0) {
    const scratch = state.scratch;
    if (scratch === null) {
      throw new Error("reference search: offsets were recorded without a scratch buffer");
    }
    const finalCount = count;
    const finalOutcome = tryAllocate("offset-final", "Float64Array", finalCount, () =>
      context.allocator.float64("offset-final", finalCount),
    );
    if (!finalOutcome.ok) return finalOutcome;
    finalOutcome.value.set(scratch.subarray(0, finalCount));
    finalOffsets = finalOutcome.value;
  }

  const totals = state.totals[unit.searchClass];
  totals.unitsScanned += 1;
  if (hits > 0) {
    totals.unitsWithHits += 1;
  } else {
    totals.unitsWithoutHits += 1;
  }
  totals.windowsScanned += windowsScanned;
  totals.hits += hits;
  totals.completeMatches += count;
  if (unit.status === "current") totals.currentCompleteMatches += count;

  if (hits > 0) {
    const offsets = finalOffsets;
    const unitResult: UnitWithHits = {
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
      verdict: count > 0 ? "complete" : "partial",
      completeMatchCount: count,
      completeMatchOffsets: (): Float64Array =>
        offsets === null ? new Float64Array(0) : new Float64Array(offsets),
    };
    state.units.push(Object.freeze(unitResult));
  }
  return null;
}

/**
 * D-OG: record one offset in the current unit, which already holds `count`.
 *   - No scratch buffer yet (the first complete match of the search):
 *     allocate offset-scratch with capacity 1.
 *   - Otherwise, if count = K_s: grow immediately before recording; allocate
 *     offset-scratch-grow with capacity 2 x count, copy the count entries,
 *     drop the old buffer.
 * Then write the offset at index `count`.
 */
function recordOffset(
  allocator: Allocator,
  state: ScanState,
  count: number,
  offset: number,
): NotEstablished | null {
  let buffer = state.scratch;
  if (buffer === null) {
    const created = tryAllocate("offset-scratch", "Float64Array", 1, () =>
      allocator.float64("offset-scratch", 1),
    );
    if (!created.ok) return created;
    buffer = created.value;
    state.scratch = buffer;
    state.scratchCapacity = 1;
  } else if (count === state.scratchCapacity) {
    const capacity = count * 2;
    const grown = tryAllocate("offset-scratch-grow", "Float64Array", capacity, () =>
      allocator.float64("offset-scratch-grow", capacity),
    );
    if (!grown.ok) return grown;
    grown.value.set(buffer.subarray(0, count));
    buffer = grown.value;
    state.scratch = buffer;
    state.scratchCapacity = capacity;
  }
  buffer[count] = offset;
  return null;
}
