// Varint decoding (P-FI Revision 6 section 1.7.7, with the approved
// TypeScript clarification). Synthetic bytes only.
// V1-V12 are the 12 parser vectors from Revision 6 Part 2, "Varint vectors",
// unchanged. The other tests are boundary and malformed-input cases.
import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { readNonNegativeVarint, readVarint } from "../src/varint.ts";
import { concat, expectReason, expectValue, hex } from "./helpers.ts";

const INT64_MAX = (1n << 63n) - 1n;
const INT64_MIN = -(1n << 63n);

function decode(text: string): { value: bigint; length: number } {
  return expectValue(readVarint(hex(text), 0));
}

describe("Revision 6 varint vectors V1-V12", () => {
  test("V1: 00 (1-byte) is 0", () => {
    assert.deepEqual(decode("00"), { value: 0n, length: 1 });
  });

  test("V2: 7F (1-byte) is 127", () => {
    assert.deepEqual(decode("7F"), { value: 127n, length: 1 });
  });

  test("V3: 81 00 (2-byte) is 128", () => {
    assert.deepEqual(decode("81 00"), { value: 128n, length: 2 });
  });

  test("V4: FF x9 (9-byte) is -1", () => {
    assert.deepEqual(decode("FF FF FF FF FF FF FF FF FF"), { value: -1n, length: 9 });
  });

  test("V5: 80 x9 (9-byte) is 128: the ninth byte's high bit is data", () => {
    assert.deepEqual(decode("80 80 80 80 80 80 80 80 80"), { value: 128n, length: 9 });
  });

  test("V6: BF FF FF FF FF FF FF FF FF is the largest positive, 2^63 - 1", () => {
    assert.deepEqual(decode("BF FF FF FF FF FF FF FF FF"), {
      value: 9223372036854775807n,
      length: 9,
    });
    assert.equal(INT64_MAX, 9223372036854775807n);
  });

  test("V7: C0 80 80 80 80 80 80 80 00 is the smallest negative, -2^63", () => {
    assert.deepEqual(decode("C0 80 80 80 80 80 80 80 00"), {
      value: -9223372036854775808n,
      length: 9,
    });
    assert.equal(INT64_MIN, -9223372036854775808n);
  });

  test("V8: FF FF FF FF FF FF FF FF FE is the negative rowid -2", () => {
    assert.deepEqual(decode("FF FF FF FF FF FF FF FF FE"), { value: -2n, length: 9 });
  });

  test("V9: 81 then the container ends is Not established", () => {
    assert.equal(expectReason(readVarint(hex("81"), 0)), "truncated_varint");
  });

  test("V10: C0 80 80 80 80 80 80 80 then the container ends (ninth byte missing) is Not established", () => {
    assert.equal(
      expectReason(readVarint(hex("C0 80 80 80 80 80 80 80"), 0)),
      "truncated_varint",
    );
  });

  test("V11: eight bytes FF then the container ends is Not established", () => {
    assert.equal(
      expectReason(readVarint(hex("FF FF FF FF FF FF FF FF"), 0)),
      "truncated_varint",
    );
  });

  test("V12: a payload-size varint decoding to a negative value (the -1 vector) is Not established", () => {
    assert.equal(
      expectReason(readNonNegativeVarint(hex("FF FF FF FF FF FF FF FF FF"), 0)),
      "negative_varint_field",
    );
  });
});

describe("varint boundaries", () => {
  test("the largest values of each short length", () => {
    assert.deepEqual(decode("FF 7F"), { value: 16383n, length: 2 });
    // Largest 8-byte varint: 56 bits, so never negative.
    assert.deepEqual(decode("FF FF FF FF FF FF FF 7F"), {
      value: (1n << 56n) - 1n,
      length: 8,
    });
  });

  test("the smallest values that need one more byte", () => {
    assert.deepEqual(decode("81 80 00"), { value: 16384n, length: 3 });
    // 2^56 is the smallest value needing nine bytes: bytes 1-8 carry
    // 2^56 >> 8 = 2^48 (0x40 in byte 2), and the ninth byte carries 0.
    assert.deepEqual(decode("80 C0 80 80 80 80 80 80 00"), { value: 1n << 56n, length: 9 });
  });

  test("the ninth byte uses all eight bits", () => {
    // If the ninth byte were masked to seven bits, these would be 127 and 0.
    assert.deepEqual(decode("80 80 80 80 80 80 80 80 FF"), { value: 255n, length: 9 });
    assert.deepEqual(decode("80 80 80 80 80 80 80 80 80"), { value: 128n, length: 9 });
  });

  test("the largest 9-byte pattern is 2^64 - 1, which reads as -1", () => {
    // V4 again from the other side: the unsigned pattern 2^64 - 1 is the top
    // of the accumulator's allowed range.
    assert.equal(BigInt.asUintN(64, decode("FF FF FF FF FF FF FF FF FF").value), (1n << 64n) - 1n);
  });

  test("decoding stops at the first byte with the high bit clear", () => {
    const container = hex("81 00 FF FF");
    assert.deepEqual(expectValue(readVarint(container, 0)), { value: 128n, length: 2 });
  });

  test("a ninth byte is read even when its high bit is set, and decoding stops there", () => {
    const container = hex("FF FF FF FF FF FF FF FF FE 05");
    assert.deepEqual(expectValue(readVarint(container, 0)), { value: -2n, length: 9 });
  });

  test("a varint may start at any offset inside its container", () => {
    const container = concat(hex("AA BB CC"), hex("C0 80 80 80 80 80 80 80 00"));
    assert.deepEqual(expectValue(readVarint(container, 3)), { value: INT64_MIN, length: 9 });
  });

  test("non-minimal encodings are decoded as documented (D18 still open)", () => {
    assert.deepEqual(decode("80 00"), { value: 0n, length: 2 });
    assert.deepEqual(decode("80 80 7F"), { value: 127n, length: 3 });
  });
});

describe("varint malformed input", () => {
  test("a missing byte at every position is Not established", () => {
    const full = hex("FF FF FF FF FF FF FF FF FF");
    for (let length = 0; length < 9; length += 1) {
      assert.equal(
        expectReason(readVarint(full.subarray(0, length), 0)),
        "truncated_varint",
        `container of ${String(length)} bytes`,
      );
    }
  });

  test("the container's end applies even when the underlying buffer continues", () => {
    const base = hex("FF FF FF 01 00");
    const container = base.subarray(0, 3);
    assert.equal(expectReason(readVarint(container, 0)), "truncated_varint");
  });

  test("a varint starting exactly at the container's end is truncated", () => {
    assert.equal(expectReason(readVarint(hex("00 00"), 2)), "truncated_varint");
  });

  test("an offset past the container's end is out of bounds", () => {
    assert.equal(expectReason(readVarint(hex("00 00"), 3)), "out_of_bounds");
  });

  test("negative, fractional and NaN offsets are refused", () => {
    assert.equal(expectReason(readVarint(hex("00"), -1)), "invalid_argument");
    assert.equal(expectReason(readVarint(hex("00"), 0.5)), "invalid_argument");
    assert.equal(expectReason(readVarint(hex("00"), Number.NaN)), "invalid_argument");
  });
});

describe("size fields (readNonNegativeVarint)", () => {
  test("zero and the largest positive value are accepted", () => {
    assert.deepEqual(expectValue(readNonNegativeVarint(hex("00"), 0)), {
      value: 0n,
      length: 1,
    });
    assert.deepEqual(
      expectValue(readNonNegativeVarint(hex("BF FF FF FF FF FF FF FF FF"), 0)),
      { value: INT64_MAX, length: 9 },
    );
  });

  test("the smallest negative and -2 are refused", () => {
    assert.equal(
      expectReason(readNonNegativeVarint(hex("C0 80 80 80 80 80 80 80 00"), 0)),
      "negative_varint_field",
    );
    assert.equal(
      expectReason(readNonNegativeVarint(hex("FF FF FF FF FF FF FF FF FE"), 0)),
      "negative_varint_field",
    );
  });

  test("a truncated size field stays truncated", () => {
    assert.equal(expectReason(readNonNegativeVarint(hex("81"), 0)), "truncated_varint");
  });
});
