// D6-A control checks: the existing inspector against real-SQLite output.
//
// Fixtures: controls/fixtures/, written once by controls/generate.ts
// (SQLite 3.54.1 in Node v22.23.5, invented data only). This file never
// imports node:sqlite, src/wal-checksum.ts or test/wal-builder.ts: every
// expected value comes from SQLite (stored checksums, PRAGMA page_count,
// PRAGMA wal_checkpoint, the checkpointed main file) or from frame-header
// fields read here directly with DataView, never from the code under test.
//
// Two kinds of control, kept apart:
//   - "genuine": an unchanged SQLite fixture;
//   - "derived": a copy of a genuine fixture changed in memory here, labelled
//     as derived, never stored.
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

import { parseWal, type WalWithHeader } from "../src/wal.ts";
import { createPageSource, type PageSource } from "../src/page-source.ts";
import { expectReason, expectValue } from "../test/helpers.ts";

const CONTROLS_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(CONTROLS_DIR, "fixtures");

interface FileRecord {
  readonly file: string;
  readonly bytes: number;
  readonly sha256: string;
}

interface ControlRecord {
  readonly name: string;
  readonly provenance: string;
  readonly pageSize: number;
  readonly journalMode: "wal" | "delete";
  readonly files: {
    readonly main: FileRecord;
    readonly wal: FileRecord | null;
    readonly checkpointed: FileRecord | null;
  };
  readonly oracle: Readonly<Record<string, number | boolean | string | null>>;
}

interface Manifest {
  readonly generator: { readonly file: string; readonly sha256: string };
  readonly environment: Readonly<Record<string, string | null>>;
  readonly controls: readonly ControlRecord[];
}

const manifest = JSON.parse(readFileSync(join(FIXTURES_DIR, "manifest.json"), "utf8")) as Manifest;

function sha256(data: Uint8Array): string {
  return createHash("sha256").update(data).digest("hex");
}

/** Reads a fixture, checks its length and hash, and returns a plain Uint8Array copy. */
function load(record: FileRecord): Uint8Array {
  const data = new Uint8Array(readFileSync(join(FIXTURES_DIR, record.file)));
  if (data.length !== record.bytes || sha256(data) !== record.sha256) {
    throw new Error(`fixture ${record.file} does not match the manifest`);
  }
  return data;
}

function control(name: string): ControlRecord {
  const found = manifest.controls.find((c) => c.name === name);
  if (found === undefined) throw new Error(`no control named ${name}`);
  return found;
}

function oracleNumber(c: ControlRecord, field: string): number {
  const value = c.oracle[field];
  if (typeof value !== "number") throw new Error(`oracle ${field} missing for ${c.name}`);
  return value;
}

interface Loaded {
  readonly c: ControlRecord;
  readonly S: number;
  readonly main: Uint8Array;
  readonly wal: Uint8Array | null;
  readonly checkpointed: Uint8Array | null;
}

function loadControl(name: string): Loaded {
  const c = control(name);
  return {
    c,
    S: c.pageSize,
    main: load(c.files.main),
    wal: c.files.wal === null ? null : load(c.files.wal),
    checkpointed: c.files.checkpointed === null ? null : load(c.files.checkpointed),
  };
}

function requireWal(l: Loaded): Uint8Array {
  if (l.wal === null) throw new Error(`${l.c.name} has no WAL`);
  return l.wal;
}

function requireCheckpointed(l: Loaded): Uint8Array {
  if (l.checkpointed === null) throw new Error(`${l.c.name} has no checkpointed file`);
  return l.checkpointed;
}

// --- Independent reads (documented layout only; no inspector code) --------

function u32(bytes: Uint8Array, offset: number): number {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(offset, false);
}

function u16(bytes: Uint8Array, offset: number): number {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint16(offset, false);
}

/** Byte offset of frame i (1-based): 32 + (i - 1)(24 + S) [fileformat2 section 4.1]. */
function frameStart(index: number, S: number): number {
  return 32 + (index - 1) * (24 + S);
}

interface RawFrame {
  readonly index: number;
  readonly pageNumber: number;
  readonly commitSize: number;
  readonly salt1: number;
  readonly salt2: number;
}

/** Frame-header fields of every complete frame, read directly. */
function rawFrames(wal: Uint8Array, S: number): RawFrame[] {
  const frames: RawFrame[] = [];
  for (let i = 1; frameStart(i, S) + 24 + S <= wal.length; i += 1) {
    const at = frameStart(i, S);
    frames.push({
      index: i,
      pageNumber: u32(wal, at),
      commitSize: u32(wal, at + 4),
      salt1: u32(wal, at + 8),
      salt2: u32(wal, at + 12),
    });
  }
  return frames;
}

/** The last commit frame index <= limit, from the raw headers (0 if none). */
function lastCommitAtOrBefore(frames: readonly RawFrame[], limit: number): number {
  let commit = 0;
  for (const frame of frames) if (frame.index <= limit && frame.commitSize !== 0) commit = frame.index;
  return commit;
}

/** sel(p) for frames 1..C and pages <= N, from the raw headers. */
function expectedSelection(frames: readonly RawFrame[], C: number, N: number): number[][] {
  const selection = new Map<number, number>();
  for (const frame of frames) {
    if (frame.index <= C && frame.pageNumber <= N) selection.set(frame.pageNumber, frame.index);
  }
  return [...selection].sort((a, b) => a[0] - b[0]);
}

function page(bytes: Uint8Array, p: number, S: number): Uint8Array {
  return bytes.subarray((p - 1) * S, p * S);
}

function withHeader(wal: Uint8Array, S: number): WalWithHeader {
  const parsed = expectValue(parseWal(wal, S));
  if (parsed.kind !== "with-header") throw new Error("expected a WAL with a header");
  return parsed;
}

/** Every page 1..N from readPage equals SQLite's own checkpointed page. */
function assertPagesEqualSqlite(source: PageSource, expected: Uint8Array, S: number): void {
  const N = source.databaseSize.pageCount;
  assert.equal(expected.length, N * S, "SQLite's checkpointed file holds exactly N pages");
  for (let p = 1; p <= N; p += 1) {
    assert.deepEqual(expectValue(source.readPage(p)).bytes(), page(expected, p, S), `page ${String(p)}`);
  }
}

const WAL_MAGIC_LITTLE_ENDIAN = 0x377f0682;

// Frames whose checksums were accepted, per genuine fixture (for the report).
const checksumEvidence: string[] = [];

// --- Fixture integrity and independence -------------------------------------

describe("fixtures and independence", () => {
  test("every fixture matches the manifest, and the fixture folder holds nothing else", () => {
    const listed = new Set<string>(["manifest.json"]);
    for (const c of manifest.controls) {
      assert.equal(c.provenance, "sqlite-generated", c.name);
      for (const record of [c.files.main, c.files.wal, c.files.checkpointed]) {
        if (record === null) continue;
        listed.add(record.file);
        load(record);
      }
    }
    assert.deepEqual(readdirSync(FIXTURES_DIR).sort(), [...listed].sort());
  });

  test("the generator is unchanged since the fixtures were written", () => {
    const current = sha256(readFileSync(join(CONTROLS_DIR, "generate.ts")));
    assert.equal(current, manifest.generator.sha256);
  });

  test("the fixtures came from SQLite 3.54.1 in Node v22.23.5 on a little-endian machine", () => {
    assert.equal(manifest.environment["sqliteFromSql"], "3.54.1");
    assert.equal(manifest.environment["node"], "v22.23.5");
    assert.equal(manifest.environment["endianness"], "LE");
  });

  test("no control file imports the checksum module or the synthetic WAL builder; src/ never imports node:sqlite", () => {
    const importSpecifiers = (path: string): string[] =>
      [...readFileSync(path, "utf8").matchAll(/^\s*import[^;]*?from\s+["']([^"']+)["']/gm)].map(
        (m) => m[1] ?? "",
      );
    const banned = ["wal-" + "checksum", "wal-" + "builder"];
    for (const file of readdirSync(CONTROLS_DIR).filter((f) => f.endsWith(".ts"))) {
      for (const specifier of importSpecifiers(join(CONTROLS_DIR, file))) {
        for (const word of banned) assert.equal(specifier.includes(word), false, `${file}: ${specifier}`);
      }
    }
    for (const specifier of importSpecifiers(join(CONTROLS_DIR, "controls.test.ts"))) {
      assert.equal(specifier === "node:sqlite", false, "the checks run without SQLite");
    }
    const srcDir = join(CONTROLS_DIR, "..", "src");
    for (const file of readdirSync(srcDir).filter((f) => f.endsWith(".ts"))) {
      for (const specifier of importSpecifiers(join(srcDir, file))) {
        assert.equal(specifier.includes("sqlite"), false, `src/${file}: ${specifier}`);
      }
    }
  });
});

// --- Genuine WAL controls ----------------------------------------------------

function genuineCommittedWal(name: string): void {
  describe(`genuine: ${name}`, () => {
    const l = loadControl(name);
    const wal = requireWal(l);
    const frames = rawFrames(wal, l.S);
    const sqliteFrames = oracleNumber(l.c, "sqliteCommittedFrames");

    test("real header and frame checksums: every frame SQLite wrote is valid", () => {
      assert.equal(u32(wal, 0), WAL_MAGIC_LITTLE_ENDIAN);
      const parsed = withHeader(wal, l.S);
      assert.equal(parsed.byteOrder, "little-endian");
      assert.equal(parsed.partialTailBytes, 0);
      assert.equal(parsed.completeFrameCount, frames.length);
      assert.equal(parsed.completeFrameCount, sqliteFrames);
      assert.equal(parsed.prefixEnd, "end_of_complete_frames");
      assert.equal(parsed.validPrefixLength, sqliteFrames);
      checksumEvidence.push(`${name}: header + ${String(parsed.validPrefixLength)} frames`);
    });

    test("C equals SQLite's committed frame count; N equals PRAGMA page_count", () => {
      const source = expectValue(createPageSource(l.main, wal));
      assert.equal(source.commitBoundary, sqliteFrames);
      assert.equal(source.commitBoundary, lastCommitAtOrBefore(frames, frames.length));
      assert.deepEqual(source.databaseSize, {
        pageCount: oracleNumber(l.c, "sqlitePageCount"),
        source: "wal-commit",
      });
    });

    test("sel(p) matches the frame headers SQLite wrote", () => {
      const source = expectValue(createPageSource(l.main, wal));
      assert.deepEqual(
        source.selection,
        expectedSelection(frames, source.commitBoundary, source.databaseSize.pageCount),
      );
    });

    test("every page 1..N equals SQLite's own checkpointed reconstruction", () => {
      const source = expectValue(createPageSource(l.main, wal));
      assertPagesEqualSqlite(source, requireCheckpointed(l), l.S);
    });

    test("page 1 is taken from the WAL and validated", () => {
      const source = expectValue(createPageSource(l.main, wal));
      const page1Frames = frames.filter((f) => f.pageNumber === 1 && f.index <= source.commitBoundary);
      assert.equal(page1Frames.length > 0, true, "SQLite wrote page 1 into the WAL");
      assert.equal(expectValue(source.readPage(1)).origin.kind, "wal-frame");
      assert.equal(source.page1Header.pageSize, l.S);
    });
  });
}

genuineCommittedWal("wal-committed-4096");
genuineCommittedWal("wal-committed-1024");

describe("genuine: wal-repeated-versions", () => {
  const l = loadControl("wal-repeated-versions");
  const wal = requireWal(l);
  const frames = rawFrames(wal, l.S);

  test("all frames valid; C and N from SQLite", () => {
    const parsed = withHeader(wal, l.S);
    assert.equal(parsed.prefixEnd, "end_of_complete_frames");
    assert.equal(parsed.validPrefixLength, oracleNumber(l.c, "sqliteCommittedFrames"));
    checksumEvidence.push(`wal-repeated-versions: header + ${String(parsed.validPrefixLength)} frames`);
    const source = expectValue(createPageSource(l.main, wal));
    assert.equal(source.commitBoundary, oracleNumber(l.c, "sqliteCommittedFrames"));
    assert.equal(source.databaseSize.pageCount, oracleNumber(l.c, "sqlitePageCount"));
  });

  test("the page written in several transactions comes from its last committed frame", () => {
    const source = expectValue(createPageSource(l.main, wal));
    const counts = new Map<number, number[]>();
    for (const f of frames) counts.set(f.pageNumber, [...(counts.get(f.pageNumber) ?? []), f.index]);
    const repeated = [...counts].filter(([, indexes]) => indexes.length >= 3);
    assert.equal(repeated.length > 0, true, "a page appears in at least three frames");
    for (const [p, indexes] of repeated) {
      const last = Math.max(...indexes.filter((i) => i <= source.commitBoundary));
      const image = expectValue(source.readPage(p));
      assert.deepEqual(image.origin, { kind: "wal-frame", frameIndex: last, dataOffset: frameStart(last, l.S) + 24 });
    }
    assertPagesEqualSqlite(source, requireCheckpointed(l), l.S);
  });
});

describe("genuine: wal-after-passive-checkpoint (section 1.6a)", () => {
  const l = loadControl("wal-after-passive-checkpoint");
  const wal = requireWal(l);

  test("frames remain valid after a completed checkpoint", () => {
    const parsed = withHeader(wal, l.S);
    assert.equal(parsed.prefixEnd, "end_of_complete_frames");
    assert.equal(parsed.validPrefixLength, oracleNumber(l.c, "sqliteCommittedFrames"));
    checksumEvidence.push(`wal-after-passive-checkpoint: header + ${String(parsed.validPrefixLength)} frames`);
  });

  test("selected frames stay the source; the identical main-file pages are redundant copies", () => {
    const source = expectValue(createPageSource(l.main, wal));
    assert.equal(source.selection.length > 0, true);
    for (const [p] of source.selection) {
      const image = expectValue(source.readPage(p));
      assert.equal(image.origin.kind, "wal-frame", `page ${String(p)}`);
      assert.deepEqual(image.bytes(), page(l.main, p, l.S), `page ${String(p)} is identical in the main file`);
    }
    assertPagesEqualSqlite(source, requireCheckpointed(l), l.S);
  });
});

describe("genuine: wal-after-reset", () => {
  const l = loadControl("wal-after-reset");
  const wal = requireWal(l);
  const frames = rawFrames(wal, l.S);

  test("the restarted WAL's frames are valid; the older frames after them fail the salt check", () => {
    const sqliteFrames = oracleNumber(l.c, "sqliteCommittedFrames");
    const parsed = withHeader(wal, l.S);
    assert.equal(parsed.completeFrameCount > sqliteFrames, true, "older frames remain in the file");
    assert.equal(parsed.validPrefixLength, sqliteFrames);
    assert.equal(parsed.prefixEnd, "salt_mismatch");
    assert.equal(parsed.stopFrameIndex, sqliteFrames + 1);
    const stopFrame = frames[sqliteFrames];
    assert.equal(
      stopFrame !== undefined && (stopFrame.salt1 !== u32(wal, 16) || stopFrame.salt2 !== u32(wal, 20)),
      true,
      "the frame after the restarted ones carries old salts",
    );
    checksumEvidence.push(`wal-after-reset: header + ${String(parsed.validPrefixLength)} frames (then a salt mismatch)`);
  });

  test("old frames are never selected; pages equal SQLite's reconstruction", () => {
    const source = expectValue(createPageSource(l.main, wal));
    assert.equal(source.commitBoundary, oracleNumber(l.c, "sqliteCommittedFrames"));
    assert.equal(source.databaseSize.pageCount, oracleNumber(l.c, "sqlitePageCount"));
    for (const [, frameIndex] of source.selection) {
      assert.equal(frameIndex <= source.commitBoundary, true);
    }
    assertPagesEqualSqlite(source, requireCheckpointed(l), l.S);
  });
});

describe("genuine: wal-uncommitted-tail", () => {
  const l = loadControl("wal-uncommitted-tail");
  const wal = requireWal(l);
  const frames = rawFrames(wal, l.S);

  test("SQLite spilled uncommitted frames (genuine, not derived)", () => {
    assert.equal(l.c.oracle["spillObserved"], true);
  });

  test("uncommitted frames are valid but after C; C equals SQLite's committed count", () => {
    const sqliteFrames = oracleNumber(l.c, "sqliteCommittedFrames");
    const parsed = withHeader(wal, l.S);
    assert.equal(parsed.prefixEnd, "end_of_complete_frames");
    assert.equal(parsed.validPrefixLength, frames.length);
    assert.equal(parsed.validPrefixLength > sqliteFrames, true);
    assert.equal(parsed.commitBoundary, sqliteFrames);
    for (const f of frames) if (f.index > sqliteFrames) assert.equal(f.commitSize, 0, `frame ${String(f.index)}`);
    checksumEvidence.push(
      `wal-uncommitted-tail: header + ${String(parsed.validPrefixLength)} frames (${String(sqliteFrames)} committed)`,
    );
  });

  test("the reconstruction ignores the uncommitted frames and equals SQLite's committed state", () => {
    const source = expectValue(createPageSource(l.main, wal));
    assert.equal(source.databaseSize.pageCount, oracleNumber(l.c, "sqlitePageCount"));
    for (const [, frameIndex] of source.selection) assert.equal(frameIndex <= source.commitBoundary, true);
    assertPagesEqualSqlite(source, requireCheckpointed(l), l.S);
  });
});

describe("genuine: wal-empty-after-truncate", () => {
  const l = loadControl("wal-empty-after-truncate");

  test("a real zero-byte WAL is the empty state, C = 0, and pages come from the main file", () => {
    const wal = requireWal(l);
    assert.equal(wal.length, 0);
    assert.equal(expectValue(parseWal(wal, l.S)).kind, "empty");
    const source = expectValue(createPageSource(l.main, wal));
    assert.equal(source.wal.kind, "empty");
    assert.equal(source.commitBoundary, 0);
    assert.equal(source.databaseSize.pageCount, oracleNumber(l.c, "sqlitePageCount"));
    assertPagesEqualSqlite(source, l.main, l.S);
  });
});

describe("genuine: wal-65536-d1 (D1 unchanged)", () => {
  const l = loadControl("wal-65536-d1");

  test("a non-empty WAL declaring 65,536-byte pages is Not established (wal_page_size_65536_unsupported)", () => {
    const wal = requireWal(l);
    assert.equal(wal.length > 0, true);
    assert.equal(u16(l.main, 16), 1, "the database header stores 65,536 as 1");
    assert.equal(u32(wal, 8), 65536, "the WAL header stores 65,536 directly");
    assert.equal(expectReason(parseWal(wal, 65536)), "wal_page_size_65536_unsupported");
    assert.equal(expectReason(createPageSource(l.main, wal)), "wal_page_size_65536_unsupported");
  });
});

function genuineNoWal(name: string): void {
  describe(`genuine: ${name}`, () => {
    const l = loadControl(name);

    test("no WAL: absent, C = 0, N equals PRAGMA page_count, pages from the main file", () => {
      const source = expectValue(createPageSource(l.main, null));
      assert.equal(source.wal.kind, "absent");
      assert.equal(source.commitBoundary, 0);
      assert.equal(source.pageSize, l.S);
      assert.equal(source.databaseSize.pageCount, oracleNumber(l.c, "sqlitePageCount"));
      assert.equal(source.databaseSize.source, "in-header");
      assertPagesEqualSqlite(source, l.main, l.S);
    });
  });
}

genuineNoWal("no-wal-4096");
genuineNoWal("no-wal-65536");

// --- Derived controls (changed in memory; never stored) ---------------------

describe("derived from wal-committed-4096 (in-memory byte changes)", () => {
  const l = loadControl("wal-committed-4096");
  const genuine = requireWal(l);
  const frames = rawFrames(genuine, l.S);
  const k = 5;

  function changed(offset: number): Uint8Array {
    const copy = Uint8Array.from(genuine);
    copy[offset] = (copy[offset] ?? 0) ^ 0x01;
    return copy;
  }

  test("derived: a changed WAL header byte (offset 12) gives wal_header_checksum_mismatch", () => {
    const wal = changed(12);
    assert.equal(expectReason(parseWal(wal, l.S)), "wal_header_checksum_mismatch");
    assert.equal(expectReason(createPageSource(l.main, wal)), "wal_header_checksum_mismatch");
  });

  test("derived: a changed stored header checksum (offset 24) gives wal_header_checksum_mismatch", () => {
    assert.equal(expectReason(parseWal(changed(24), l.S)), "wal_header_checksum_mismatch");
  });

  for (const [label, delta] of [
    ["page-data byte", 24 + 100],
    ["stored frame checksum byte", 16],
  ] as const) {
    test(`derived: a changed ${label} in frame ${String(k)} ends the valid prefix before it (D5)`, () => {
      const parsed = withHeader(changed(frameStart(k, l.S) + delta), l.S);
      assert.equal(parsed.prefixEnd, "checksum_mismatch");
      assert.equal(parsed.stopFrameIndex, k);
      assert.equal(parsed.validPrefixLength, k - 1);
      assert.equal(parsed.commitBoundary, lastCommitAtOrBefore(frames, k - 1));
    });
  }

  test(`derived: a changed salt in frame ${String(k)} ends the prefix with salt_mismatch`, () => {
    const parsed = withHeader(changed(frameStart(k, l.S) + 8), l.S);
    assert.equal(parsed.prefixEnd, "salt_mismatch");
    assert.equal(parsed.stopFrameIndex, k);
    assert.equal(parsed.validPrefixLength, k - 1);
  });

  test("derived: a change in the last frame drops only the last transaction's commit", () => {
    const F = frames.length;
    const wal = changed(frameStart(F, l.S) + 24 + 7);
    const parsed = withHeader(wal, l.S);
    assert.equal(parsed.prefixEnd, "checksum_mismatch");
    assert.equal(parsed.validPrefixLength, F - 1);
    const C = lastCommitAtOrBefore(frames, F - 1);
    assert.equal(parsed.commitBoundary, C);
    const source = expectValue(createPageSource(l.main, wal));
    const commitFrame = frames[C - 1];
    assert.equal(source.databaseSize.pageCount, commitFrame === undefined ? -1 : commitFrame.commitSize);
  });
});

describe("checksum evidence summary", () => {
  test("genuine WALs whose header and frame checksums were accepted", () => {
    console.log(`D6-A checksum evidence: ${checksumEvidence.join("; ")}`);
    assert.equal(checksumEvidence.length, 6);
  });
});
