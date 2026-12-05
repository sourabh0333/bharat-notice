// WAL header, frames, valid prefix V and commit boundary C.
// Sources: P-FI Revision 6 sections 1.2, 1.3, 1.4, 1.5.1 and 1.10, the worked
// example in section 1.5, and the Part 2 "WAL byte-modification controls", as
// amended by the founder decisions of 2026-11-28 (D5: a checksum failure ends
// the valid prefix; page number 0 ends it too, checked after the salts; a
// zero-byte WAL is a distinct empty state; D1 unchanged).
// Synthetic in-memory WAL bytes only (test/wal-builder.ts).
import { describe, test } from "node:test";
import assert from "node:assert/strict";

import {
  decodeWalPageSize,
  parseWal,
  walState,
  type WalWithHeader,
} from "../src/wal.ts";
import type { Outcome } from "../src/outcome.ts";
import type { WalParseResult } from "../src/wal.ts";
import { DEFAULT_SALT1, DEFAULT_SALT2, buildWal, frameOffset } from "./wal-builder.ts";
import { expectReason, expectValue } from "./helpers.ts";

const S = 512;

/** The parsed result of a WAL with a header; fails the test otherwise. */
function withHeader(outcome: Outcome<WalParseResult>): WalWithHeader {
  const value = expectValue(outcome);
  if (value.kind !== "with-header") {
    throw new Error(`expected a WAL with a header, got kind "${value.kind}"`);
  }
  return value;
}

function parse(wal: Uint8Array): WalWithHeader {
  return withHeader(parseWal(wal, S));
}

/** A copy with one byte XOR-ed, so the change is always real. */
function flipByte(bytes: Uint8Array, offset: number): Uint8Array {
  const copy = Uint8Array.from(bytes);
  copy[offset] = (copy[offset] ?? 0) ^ 0x01;
  return copy;
}

/** A copy with a big-endian 32-bit value written at offset. */
function withU32(bytes: Uint8Array, offset: number, value: number): Uint8Array {
  const copy = Uint8Array.from(bytes);
  new DataView(copy.buffer).setUint32(offset, value, false);
  return copy;
}

/** Revision 6 section 1.5 worked example: frames 1-5 valid, frame 6 salts mismatch. */
function workedExample(): Uint8Array {
  return buildWal({
    frames: [
      { pageNumber: 8, commitSize: 0 },
      { pageNumber: 3, commitSize: 10 },
      { pageNumber: 8, commitSize: 10 },
      { pageNumber: 8, commitSize: 0 },
      { pageNumber: 5, commitSize: 0 },
      { pageNumber: 8, commitSize: 0, salt1: DEFAULT_SALT1 ^ 0x01, salt2: DEFAULT_SALT2 ^ 0x01 },
    ],
  });
}

describe("WAL header (section 1.4)", () => {
  test("a valid big-endian header with no frames", () => {
    const result = parse(buildWal({ checkpointSequence: 9 }));
    assert.equal(result.kind, "with-header");
    assert.equal(result.byteOrder, "big-endian");
    assert.equal(result.pageSize, S);
    assert.equal(result.checkpointSequence, 9);
    assert.equal(result.salt1, DEFAULT_SALT1);
    assert.equal(result.salt2, DEFAULT_SALT2);
    assert.equal(result.walLength, 32);
    assert.equal(result.completeFrameCount, 0);
    assert.equal(result.validPrefixLength, 0);
    assert.equal(result.commitBoundary, 0);
    assert.equal(result.prefixEnd, "end_of_complete_frames");
    assert.equal(result.stopFrameIndex, null);
    assert.equal(result.beyondPrefixOffset, 32);
  });

  test("magic 0x377f0682 selects little-endian checksums", () => {
    const wal = buildWal({ byteOrder: "little-endian", frames: [{ pageNumber: 1, commitSize: 1 }] });
    const result = parse(wal);
    assert.equal(result.byteOrder, "little-endian");
    assert.equal(result.validPrefixLength, 1);
  });

  test("header checksums computed in the other byte order are refused", () => {
    const wal = withU32(buildWal({ byteOrder: "little-endian" }), 0, 0x377f0683);
    assert.equal(expectReason(parseWal(wal, S)), "wal_header_checksum_mismatch");
  });

  test("any other magic is Not established", () => {
    assert.equal(expectReason(parseWal(buildWal({ magic: 0x377f0684 }), S)), "invalid_wal_magic");
  });

  test("a version other than 3007000 is Not established", () => {
    assert.equal(expectReason(parseWal(buildWal({ version: 3007001 }), S)), "invalid_wal_version");
  });

  test("changing any header byte 0-23 breaks the header checksum", () => {
    for (const offset of [4, 8, 12, 16, 20, 23]) {
      assert.equal(
        expectReason(parseWal(flipByte(buildWal(), offset), S)),
        "wal_header_checksum_mismatch",
        `offset ${String(offset)}`,
      );
    }
  });

  test("changing a stored header checksum byte (24-31) is Not established", () => {
    for (const offset of [24, 31]) {
      assert.equal(
        expectReason(parseWal(flipByte(buildWal(), offset), S)),
        "wal_header_checksum_mismatch",
      );
    }
  });
});

describe("absent, empty and short WALs (sections 1.2 and 1.4; founder decision)", () => {
  test("a listed WAL of exactly 0 bytes is the distinct empty result", () => {
    assert.deepEqual(expectValue(parseWal(new Uint8Array(0), S)), {
      kind: "empty",
      walLength: 0,
      validFrames: [],
      validPrefixLength: 0,
      commitBoundary: 0,
    });
  });

  test("WAL lengths of 1, 8 and 31 bytes remain Not established", () => {
    for (const length of [1, 8, 31]) {
      assert.equal(
        expectReason(parseWal(buildWal().subarray(0, length), S)),
        "wal_header_too_short",
        String(length),
      );
    }
  });

  test("a WAL that was not listed is absent, which is not the empty result", () => {
    assert.deepEqual(expectValue(walState(null, S)), { kind: "absent" });
    assert.equal(expectValue(walState(new Uint8Array(0), S)).kind, "empty");
    assert.equal(expectValue(walState(buildWal(), S)).kind, "with-header");
  });

  test("a zero-byte WAL still needs a valid database page size", () => {
    assert.equal(expectReason(parseWal(new Uint8Array(0), 1)), "invalid_argument");
  });
});

describe("WAL page size (section 1.3; D1 unsupported initially)", () => {
  test("powers of two from 512 to 65,536 decode as stored; 65,536 is stored directly", () => {
    for (const size of [512, 1024, 2048, 4096, 8192, 16384, 32768, 65536]) {
      assert.equal(expectValue(decodeWalPageSize(size)), size);
    }
  });

  test("1 is not a WAL page size (unlike the database header), nor are other values", () => {
    for (const field of [0, 1, 256, 1000, 3072, 131072, 0xffffffff]) {
      assert.equal(expectReason(decodeWalPageSize(field)), "invalid_wal_page_size", String(field));
    }
  });

  test("an invalid page size in the header is Not established", () => {
    assert.equal(expectReason(parseWal(buildWal({ pageSize: 1000 }), S)), "invalid_wal_page_size");
  });

  test("a WAL page size different from the database page size is Not established", () => {
    assert.equal(
      expectReason(parseWal(buildWal({ pageSize: 1024 }), 512)),
      "wal_page_size_mismatch",
    );
  });

  test("D1: 65,536 with a WAL is Not established", () => {
    assert.equal(
      expectReason(parseWal(buildWal({ pageSize: 65536 }), 65536)),
      "wal_page_size_65536_unsupported",
    );
  });

  test("D1 applies to a WAL header, not to a zero-byte WAL (founder clarification)", () => {
    // Zero bytes with a 65,536-byte database page size: the empty result.
    assert.deepEqual(expectValue(parseWal(new Uint8Array(0), 65536)), {
      kind: "empty",
      walLength: 0,
      validFrames: [],
      validPrefixLength: 0,
      commitBoundary: 0,
    });
    // A non-empty WAL whose valid header declares 65,536-byte pages: still refused.
    const header65536 = buildWal({ pageSize: 65536 });
    assert.equal(header65536.length, 32);
    assert.equal(
      expectReason(parseWal(header65536, 65536)),
      "wal_page_size_65536_unsupported",
    );
  });

  test("an invalid database page size argument is refused", () => {
    assert.equal(expectReason(parseWal(buildWal(), 1)), "invalid_argument");
  });
});

describe("frames and checksum chaining (section 1.4)", () => {
  test("valid frames are returned in order with index, offsets, page and commit size", () => {
    const result = parse(buildWal({ frames: [{ pageNumber: 7 }, { pageNumber: 2, commitSize: 9 }] }));
    assert.equal(result.completeFrameCount, 2);
    assert.deepEqual(result.validFrames, [
      { index: 1, offset: 32, dataOffset: 56, pageNumber: 7, commitSize: 0, isCommit: false },
      {
        index: 2,
        offset: 32 + 24 + S,
        dataOffset: 32 + 24 + S + 24,
        pageNumber: 2,
        commitSize: 9,
        isCommit: true,
      },
    ]);
    assert.equal(result.prefixEnd, "end_of_complete_frames");
    assert.equal(result.stopFrameIndex, null);
  });

  test("frame checksums chain from the header and previous frames", () => {
    // Swapping frames 1 and 2 keeps each frame's bytes and stored checksum but
    // breaks the chain, so frame 1 now ends the prefix (V = 0).
    const wal = buildWal({ frames: [{ pageNumber: 3 }, { pageNumber: 4, commitSize: 4 }] });
    const frameSize = 24 + S;
    const swapped = Uint8Array.from(wal);
    swapped.set(wal.subarray(32 + frameSize, 32 + 2 * frameSize), 32);
    swapped.set(wal.subarray(32, 32 + frameSize), 32 + frameSize);
    const result = parse(swapped);
    assert.equal(result.validPrefixLength, 0);
    assert.equal(result.commitBoundary, 0);
    assert.equal(result.prefixEnd, "checksum_mismatch");
    assert.equal(result.stopFrameIndex, 1);
  });

  test("frames chain in both byte orders", () => {
    for (const byteOrder of ["big-endian", "little-endian"] as const) {
      const result = parse(
        buildWal({
          byteOrder,
          frames: [{ pageNumber: 1 }, { pageNumber: 2 }, { pageNumber: 3, commitSize: 3 }],
        }),
      );
      assert.equal(result.validPrefixLength, 3, byteOrder);
      assert.equal(result.commitBoundary, 3, byteOrder);
    }
  });
});

describe("D5: salts match but the checksum fails (founder decision)", () => {
  test("a failure in the uncommitted tail keeps the earlier commit (worked example, frame 4)", () => {
    const changed = flipByte(workedExample(), frameOffset(4, S) + 24 + 100);
    const result = parse(changed);
    assert.equal(result.validPrefixLength, 3);
    assert.equal(result.commitBoundary, 3);
    assert.equal(result.prefixEnd, "checksum_mismatch");
    assert.equal(result.stopFrameIndex, 4);
    assert.equal(result.beyondPrefixOffset, frameOffset(4, S));
  });

  test("a failure on a commit frame excludes that commit (worked example, frame 3)", () => {
    const changed = flipByte(workedExample(), frameOffset(3, S) + 24 + 100);
    const result = parse(changed);
    assert.equal(result.validPrefixLength, 2);
    assert.equal(result.commitBoundary, 2);
    assert.equal(result.prefixEnd, "checksum_mismatch");
    assert.equal(result.stopFrameIndex, 3);
    assert.deepEqual(result.validFrames.map((f) => f.index), [1, 2]);
  });

  test("frames after the failed frame are not accepted, even if otherwise intact", () => {
    // Frames 4 and 5 keep their stored checksums, but the scan never reaches them.
    const changed = flipByte(workedExample(), frameOffset(3, S) + 24);
    const result = parse(changed);
    assert.equal(result.completeFrameCount, 6);
    assert.equal(result.validPrefixLength, 2);
  });

  test("a changed stored frame checksum byte ends the prefix", () => {
    const wal = buildWal({
      frames: [{ pageNumber: 1, commitSize: 1 }, { pageNumber: 2, commitSize: 2 }],
    });
    for (const field of [16, 23]) {
      const result = parse(flipByte(wal, frameOffset(2, S) + field));
      assert.equal(result.validPrefixLength, 1, String(field));
      assert.equal(result.commitBoundary, 1, String(field));
      assert.equal(result.prefixEnd, "checksum_mismatch", String(field));
      assert.equal(result.stopFrameIndex, 2, String(field));
    }
  });

  test("a changed non-zero page number or commit size ends the prefix at that frame", () => {
    const wal = buildWal({ frames: [{ pageNumber: 5, commitSize: 1 }] });
    for (const offset of [3, 7]) {
      const result = parse(flipByte(wal, frameOffset(1, S) + offset));
      assert.equal(result.validPrefixLength, 0, String(offset));
      assert.equal(result.commitBoundary, 0, String(offset));
      assert.equal(result.prefixEnd, "checksum_mismatch", String(offset));
      assert.equal(result.stopFrameIndex, 1, String(offset));
    }
  });
});

describe("page number 0 (founder decision: checked after the salts; ends the prefix)", () => {
  test("page 0 with matching salts ends the prefix before that frame", () => {
    const result = parse(
      buildWal({
        frames: [
          { pageNumber: 1, commitSize: 1 },
          { pageNumber: 0, commitSize: 2 },
          { pageNumber: 3, commitSize: 3 },
        ],
      }),
    );
    assert.equal(result.validPrefixLength, 1);
    assert.equal(result.commitBoundary, 1);
    assert.equal(result.prefixEnd, "page_number_zero");
    assert.equal(result.stopFrameIndex, 2);
  });

  test("page 0 is checked before the checksum, as in SQLite's walDecodeFrame", () => {
    // Frame 1 has page 0 and a broken checksum: the recorded reason is page 0.
    const wal = buildWal({ frames: [{ pageNumber: 0, commitSize: 1 }] });
    const result = parse(flipByte(wal, frameOffset(1, S) + 24));
    assert.equal(result.validPrefixLength, 0);
    assert.equal(result.prefixEnd, "page_number_zero");
    assert.equal(result.stopFrameIndex, 1);
  });

  test("page 0 after a salt mismatch is not examined", () => {
    const result = parse(
      buildWal({
        frames: [
          { pageNumber: 1, commitSize: 1 },
          { pageNumber: 0, salt1: DEFAULT_SALT1 + 1 },
        ],
      }),
    );
    assert.equal(result.validPrefixLength, 1);
    assert.equal(result.prefixEnd, "salt_mismatch");
    assert.equal(result.stopFrameIndex, 2);
  });
});

describe("salt mismatch and partial tail (section 1.4)", () => {
  test("a salt-1 mismatch ends the prefix; later frames are not accepted", () => {
    const result = parse(
      buildWal({
        frames: [
          { pageNumber: 1 },
          { pageNumber: 2, commitSize: 2 },
          { pageNumber: 3, salt1: DEFAULT_SALT1 ^ 0xff },
          { pageNumber: 4, commitSize: 4 },
        ],
      }),
    );
    assert.equal(result.completeFrameCount, 4);
    assert.equal(result.validPrefixLength, 2);
    assert.equal(result.commitBoundary, 2);
    assert.equal(result.prefixEnd, "salt_mismatch");
    assert.equal(result.stopFrameIndex, 3);
    assert.equal(result.beyondPrefixOffset, frameOffset(3, S));
  });

  test("a salt-2 mismatch also ends the prefix", () => {
    const result = parse(
      buildWal({
        frames: [{ pageNumber: 1, commitSize: 1 }, { pageNumber: 2, salt2: DEFAULT_SALT2 + 1 }],
      }),
    );
    assert.equal(result.validPrefixLength, 1);
    assert.equal(result.prefixEnd, "salt_mismatch");
    assert.equal(result.stopFrameIndex, 2);
  });

  test("a partial final frame is beyond the valid prefix", () => {
    for (const tail of [1, 10, 24, 24 + S - 1]) {
      const result = parse(
        buildWal({ frames: [{ pageNumber: 1 }, { pageNumber: 2, commitSize: 2 }], tailBytes: tail }),
      );
      assert.equal(result.completeFrameCount, 2, String(tail));
      assert.equal(result.partialTailBytes, tail, String(tail));
      assert.equal(result.validPrefixLength, 2, String(tail));
      assert.equal(result.prefixEnd, "end_of_complete_frames", String(tail));
      assert.equal(result.stopFrameIndex, null, String(tail));
      assert.equal(result.beyondPrefixOffset, frameOffset(3, S), String(tail));
    }
  });

  test("a WAL that ends exactly after a frame has no partial tail", () => {
    const wal = buildWal({ frames: [{ pageNumber: 1 }, { pageNumber: 2 }, { pageNumber: 3 }] });
    assert.equal(wal.length, 32 + 3 * (24 + S));
    const result = parse(wal);
    assert.equal(result.completeFrameCount, 3);
    assert.equal(result.partialTailBytes, 0);
  });
});

describe("commit boundary C (section 1.5.1)", () => {
  test("no commit frame gives C = 0 with V unchanged", () => {
    const result = parse(buildWal({ frames: [{ pageNumber: 1 }, { pageNumber: 2 }] }));
    assert.equal(result.validPrefixLength, 2);
    assert.equal(result.commitBoundary, 0);
  });

  test("a valid uncommitted tail does not move C", () => {
    const result = parse(
      buildWal({ frames: [{ pageNumber: 1, commitSize: 3 }, { pageNumber: 2 }, { pageNumber: 3 }] }),
    );
    assert.equal(result.validPrefixLength, 3);
    assert.equal(result.commitBoundary, 1);
  });

  test("a commit frame after a salt mismatch is not counted", () => {
    const result = parse(
      buildWal({
        frames: [{ pageNumber: 1 }, { pageNumber: 2, commitSize: 9, salt1: DEFAULT_SALT1 + 1 }],
      }),
    );
    assert.equal(result.validPrefixLength, 1);
    assert.equal(result.commitBoundary, 0);
  });
});

describe("Revision 6 worked example (section 1.5)", () => {
  // Revision 6 result: C = 3, V = 5. (sel(p) and N belong to page-source.)
  test("V = 5 and C = 3", () => {
    const result = parse(workedExample());
    assert.equal(result.completeFrameCount, 6);
    assert.equal(result.validPrefixLength, 5);
    assert.equal(result.commitBoundary, 3);
    assert.equal(result.prefixEnd, "salt_mismatch");
    assert.equal(result.stopFrameIndex, 6);
  });

  test("the five valid frames keep their order, pages and commit sizes", () => {
    assert.deepEqual(
      parse(workedExample()).validFrames.map((f) => [f.index, f.pageNumber, f.commitSize, f.isCommit]),
      [
        [1, 8, 0, false],
        [2, 3, 10, true],
        [3, 8, 10, true],
        [4, 8, 0, false],
        [5, 5, 0, false],
      ],
    );
  });

  test("frame 6 starts the region beyond the valid prefix", () => {
    assert.equal(parse(workedExample()).beyondPrefixOffset, frameOffset(6, S));
  });
});
