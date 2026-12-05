// WAL checksum (P-FI Revision 6 section 1.4). Synthetic bytes only.
// Vectors C1-C5 and their expected values are from Revision 6 Part 2,
// "Checksum parser vectors".
import { describe, test } from "node:test";
import assert from "node:assert/strict";

import {
  INITIAL_WAL_CHECKSUM,
  WAL_MAGIC_BIG_ENDIAN,
  WAL_MAGIC_LITTLE_ENDIAN,
  extendWalChecksum,
  readStoredWalChecksum,
  walByteOrderFromMagic,
  walChecksumsEqual,
} from "../src/wal-checksum.ts";
import { concat, expectReason, expectValue, hex } from "./helpers.ts";

// Words x0 = 0xFFFFFFFF, x1 = 0x00000002, x2 = 0x00000001, x3 = 0x00000000.
const C1_BIG_ENDIAN = hex("FF FF FF FF 00 00 00 02 00 00 00 01 00 00 00 00");
const C2_LITTLE_ENDIAN = hex("FF FF FF FF 02 00 00 00 01 00 00 00 00 00 00 00");
const C3_MODIFIED = hex("FF FF FF FF 00 00 00 02 00 00 00 01 00 00 00 01");
const STORED_1_2 = hex("00 00 00 01 00 00 00 02");
const TWO_POW_32 = 2n ** 32n;

describe("WAL checksum vectors C1-C5", () => {
  test("C1: big-endian words give (1, 2)", () => {
    const result = expectValue(
      extendWalChecksum(INITIAL_WAL_CHECKSUM, C1_BIG_ENDIAN, "big-endian"),
    );
    assert.deepEqual(result, { s0: 1n, s1: 2n });
  });

  test("C2: the same words little-endian give (1, 2)", () => {
    const result = expectValue(
      extendWalChecksum(INITIAL_WAL_CHECKSUM, C2_LITTLE_ENDIAN, "little-endian"),
    );
    assert.deepEqual(result, { s0: 1n, s1: 2n });
  });

  test("C1 and C2 equal the stored value 00 00 00 01 00 00 00 02", () => {
    const stored = expectValue(readStoredWalChecksum(STORED_1_2, 0));
    assert.deepEqual(stored, { s0: 1n, s1: 2n });
    const c1 = expectValue(
      extendWalChecksum(INITIAL_WAL_CHECKSUM, C1_BIG_ENDIAN, "big-endian"),
    );
    const c2 = expectValue(
      extendWalChecksum(INITIAL_WAL_CHECKSUM, C2_LITTLE_ENDIAN, "little-endian"),
    );
    assert.equal(walChecksumsEqual(c1, stored), true);
    assert.equal(walChecksumsEqual(c2, stored), true);
  });

  test("C3: last byte changed to 01 gives (1, 3), which fails the comparison", () => {
    const result = expectValue(
      extendWalChecksum(INITIAL_WAL_CHECKSUM, C3_MODIFIED, "big-endian"),
    );
    assert.deepEqual(result, { s0: 1n, s1: 3n });
    const stored = expectValue(readStoredWalChecksum(STORED_1_2, 0));
    assert.equal(walChecksumsEqual(result, stored), false);
  });

  test("C4: every update is reduced modulo 2^32", () => {
    // After the first pair alone: s0 = 0xFFFFFFFF, and s1 = 0x1_00000001
    // reduced to 0x00000001 (Revision 6 worked table, pair 1).
    const firstPair = expectValue(
      extendWalChecksum(INITIAL_WAL_CHECKSUM, C1_BIG_ENDIAN.subarray(0, 8), "big-endian"),
    );
    assert.deepEqual(firstPair, { s0: 0xffffffffn, s1: 1n });

    // The full input: an implementation without the reduction would carry
    // 0x1_00000001. The asserted result is the 32-bit (1, 2).
    const result = expectValue(
      extendWalChecksum(INITIAL_WAL_CHECKSUM, C1_BIG_ENDIAN, "big-endian"),
    );
    assert.equal(result.s0, 1n);
    assert.equal(result.s1, 2n);
    assert.equal(result.s0 < TWO_POW_32 && result.s1 < TWO_POW_32, true);
  });

  test("C5: input that is not a positive multiple of 8 bytes is Not established", () => {
    for (const length of [12, 0, 7, 9]) {
      const reason = expectReason(
        extendWalChecksum(INITIAL_WAL_CHECKSUM, new Uint8Array(length), "big-endian"),
      );
      assert.equal(reason, "checksum_input_length", `length ${String(length)}`);
    }
  });
});

describe("WAL checksum: byte order and running sums", () => {
  test("C1's bytes read little-endian give a different, hand-computed result", () => {
    // Words: 0xFFFFFFFF, 0x02000000, 0x01000000, 0x00000000.
    //   s0 = 0xFFFFFFFF
    //   s1 = 0x02000000 + 0xFFFFFFFF = 0x1_01FFFFFF -> 0x01FFFFFF
    //   s0 = 0xFFFFFFFF + 0x01000000 + 0x01FFFFFF = 0x1_02FFFFFE -> 0x02FFFFFE
    //   s1 = 0x01FFFFFF + 0x00000000 + 0x02FFFFFE = 0x04FFFFFD
    const result = expectValue(
      extendWalChecksum(INITIAL_WAL_CHECKSUM, C1_BIG_ENDIAN, "little-endian"),
    );
    assert.deepEqual(result, { s0: 0x02fffffen, s1: 0x04fffffdn });
  });

  test("running sums continue across calls (header, then frame header, then page)", () => {
    const all = Uint8Array.from({ length: 48 }, (_, i) => (i * 37 + 11) % 256);
    const header = all.subarray(0, 24);
    const frameHeader = all.subarray(24, 32);
    const page = all.subarray(32, 48);

    for (const order of ["big-endian", "little-endian"] as const) {
      const afterHeader = expectValue(
        extendWalChecksum(INITIAL_WAL_CHECKSUM, header, order),
      );
      const afterFrameHeader = expectValue(
        extendWalChecksum(afterHeader, frameHeader, order),
      );
      const stepwise = expectValue(extendWalChecksum(afterFrameHeader, page, order));
      const onePass = expectValue(
        extendWalChecksum(INITIAL_WAL_CHECKSUM, concat(header, frameHeader, page), order),
      );
      assert.deepEqual(stepwise, onePass, order);
    }
  });

  test("a previous checksum outside the unsigned 32-bit range is refused", () => {
    const data = new Uint8Array(8);
    assert.equal(
      expectReason(extendWalChecksum({ s0: TWO_POW_32, s1: 0n }, data, "big-endian")),
      "invalid_argument",
    );
    assert.equal(
      expectReason(extendWalChecksum({ s0: 0n, s1: -1n }, data, "big-endian")),
      "invalid_argument",
    );
  });
});

describe("WAL checksum: magic and stored values", () => {
  test("the magic sets the byte order", () => {
    assert.equal(expectValue(walByteOrderFromMagic(WAL_MAGIC_BIG_ENDIAN)), "big-endian");
    assert.equal(
      expectValue(walByteOrderFromMagic(WAL_MAGIC_LITTLE_ENDIAN)),
      "little-endian",
    );
    assert.equal(WAL_MAGIC_BIG_ENDIAN, 0x377f0683);
    assert.equal(WAL_MAGIC_LITTLE_ENDIAN, 0x377f0682);
  });

  test("any other magic is Not established", () => {
    for (const magic of [0x377f0681, 0x377f0684, 0, 0x83067f37]) {
      assert.equal(
        expectReason(walByteOrderFromMagic(magic)),
        "invalid_wal_magic",
        magic.toString(16),
      );
    }
  });

  test("stored checksums are read big-endian at an offset, as unsigned values", () => {
    const header = concat(new Uint8Array(24), hex("FF FF FF FF 80 00 00 00"));
    assert.deepEqual(expectValue(readStoredWalChecksum(header, 24)), {
      s0: 0xffffffffn,
      s1: 0x80000000n,
    });
  });

  test("a stored checksum field that runs past the end is Not established", () => {
    assert.equal(
      expectReason(readStoredWalChecksum(hex("00 00 00 01 00 00 00"), 0)),
      "out_of_bounds",
    );
    assert.equal(expectReason(readStoredWalChecksum(STORED_1_2, 1)), "out_of_bounds");
  });
});
