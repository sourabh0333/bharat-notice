// Bounds-checked reads (P-FI Revision 6 section 1.7a). Synthetic bytes only.
import { describe, test } from "node:test";
import assert from "node:assert/strict";

import {
  readU8,
  readU16BE,
  readU32BE,
  readU64BE,
  subrange,
} from "../src/byte-reader.ts";
import { expectReason, expectValue, hex } from "./helpers.ts";

const BYTES = hex("01 02 03 04 FF FF FF FF");

describe("byte-reader: values", () => {
  test("reads big-endian unsigned values", () => {
    assert.equal(expectValue(readU8(BYTES, 0)), 0x01);
    assert.equal(expectValue(readU16BE(BYTES, 0)), 0x0102);
    assert.equal(expectValue(readU32BE(BYTES, 0)), 0x01020304);
    assert.equal(expectValue(readU64BE(BYTES, 0)), 0x01020304ffffffffn);
  });

  test("0xFFFFFFFF reads as an unsigned value, not -1", () => {
    assert.equal(expectValue(readU32BE(BYTES, 4)), 4294967295);
  });

  test("reads that end exactly at the last byte succeed", () => {
    assert.equal(expectValue(readU8(BYTES, 7)), 0xff);
    assert.equal(expectValue(readU16BE(BYTES, 6)), 0xffff);
    assert.equal(expectValue(readU32BE(BYTES, 4)), 0xffffffff);
    assert.equal(expectValue(readU64BE(BYTES, 0)), 0x01020304ffffffffn);
  });
});

describe("byte-reader: bounds", () => {
  test("reads past the end are Not established", () => {
    assert.equal(expectReason(readU8(BYTES, 8)), "out_of_bounds");
    assert.equal(expectReason(readU16BE(BYTES, 7)), "out_of_bounds");
    assert.equal(expectReason(readU32BE(BYTES, 5)), "out_of_bounds");
    assert.equal(expectReason(readU64BE(BYTES, 1)), "out_of_bounds");
    assert.equal(expectReason(subrange(BYTES, 4, 5)), "out_of_bounds");
    assert.equal(
      expectReason(subrange(BYTES, 0, Number.MAX_SAFE_INTEGER)),
      "out_of_bounds",
    );
  });

  test("an empty array refuses every read", () => {
    const empty = new Uint8Array(0);
    assert.equal(expectReason(readU8(empty, 0)), "out_of_bounds");
    assert.equal(expectReason(readU32BE(empty, 0)), "out_of_bounds");
  });

  test("negative, fractional, NaN and unsafe offsets or lengths are refused", () => {
    assert.equal(expectReason(readU8(BYTES, -1)), "invalid_argument");
    assert.equal(expectReason(readU32BE(BYTES, 1.5)), "invalid_argument");
    assert.equal(expectReason(readU8(BYTES, Number.NaN)), "invalid_argument");
    assert.equal(
      expectReason(readU8(BYTES, Number.MAX_SAFE_INTEGER + 1)),
      "invalid_argument",
    );
    assert.equal(expectReason(subrange(BYTES, 0, -1)), "invalid_argument");
    assert.equal(expectReason(subrange(BYTES, 0, 2.5)), "invalid_argument");
  });
});

describe("byte-reader: views", () => {
  test("offsets are relative to a subarray view, which bounds the reads", () => {
    const base = hex("AA BB 01 02 03 04 CC");
    const view = base.subarray(2, 6);
    assert.equal(expectValue(readU32BE(view, 0)), 0x01020304);
    // The base array has a byte at this position, but the view does not.
    assert.equal(expectReason(readU8(view, 4)), "out_of_bounds");
  });

  test("subrange returns the requested bytes", () => {
    assert.deepEqual([...expectValue(subrange(BYTES, 2, 3))], [0x03, 0x04, 0xff]);
    assert.equal(expectValue(subrange(BYTES, 8, 0)).length, 0);
  });
});
