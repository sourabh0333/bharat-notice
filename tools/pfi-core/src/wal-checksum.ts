/**
 * WAL checksum.
 *
 * Source: P-FI Revision 6, section 1.4, "Checksum arithmetic rule":
 *   - algorithm: SQLite file format, section 4.2 [Doc];
 *   - accumulator width and modulo-2^32 wraparound: SQLite src/wal.c,
 *     walChecksumBytes() [Src], as recorded in Revision 6.
 * D23 (adopting this rule) is still an open owner decision. This module
 * implements the rule as Revision 6 writes it; that does not approve D23.
 *
 * How the rule is met in TypeScript:
 *   1. s0 and s1 hold unsigned 32-bit values.
 *   2. Every update is reduced modulo 2^32, with BigInt.asUintN(32, ...),
 *      before the next update.
 *   3. The intermediate sum is a wider integer (a bigint), which rule 3
 *      permits. It never exceeds 3 * (2^32 - 1).
 *   4. Input words are decoded in the byte order set by the magic.
 *   5. Stored checksums are decoded big-endian and compared as unsigned 32-bit
 *      values.
 *   6. Integer arithmetic only. Each pair of words is read with
 *      DataView.getBigUint64, so no word passes through a floating-point
 *      Number. An addition cannot trap.
 *   7. The running sums are continued by passing the previous result back in:
 *      the WAL header (bytes 0-23) starts from INITIAL_WAL_CHECKSUM, and each
 *      frame continues through its first 8 header bytes and then its page
 *      data, in frame order. Arranging those calls is the WAL module's job.
 *
 * Input length: section 4.2 says the algorithm "only works for content which
 * is a multiple of 8 bytes in length" (vector C5). An empty input is also
 * refused, following the source's "nByte must be a positive multiple of 8"
 * (recorded in Revision 6 section 1.4).
 */
import {
  established,
  notEstablished,
  type Outcome,
} from "./outcome.ts";
import { readU64BE } from "./byte-reader.ts";

export type WalByteOrder = "big-endian" | "little-endian";

/** Checksum words are big-endian (section 1.4). */
export const WAL_MAGIC_BIG_ENDIAN = 0x377f0683;
/** Checksum words are little-endian (section 1.4). */
export const WAL_MAGIC_LITTLE_ENDIAN = 0x377f0682;

export interface WalChecksum {
  /** Unsigned 32-bit value: 0 to 2^32 - 1. */
  readonly s0: bigint;
  /** Unsigned 32-bit value: 0 to 2^32 - 1. */
  readonly s1: bigint;
}

/** Starting value for the WAL header checksum: s0 = s1 = 0. */
export const INITIAL_WAL_CHECKSUM: WalChecksum = Object.freeze({
  s0: 0n,
  s1: 0n,
});

const U32_MAX = 0xffff_ffffn;

function isU32(value: bigint): boolean {
  return value >= 0n && value <= U32_MAX;
}

/**
 * The checksum byte order named by the WAL magic. Any other magic is
 * Not established. The detail never includes the magic's bytes.
 */
export function walByteOrderFromMagic(magic: number): Outcome<WalByteOrder> {
  if (magic === WAL_MAGIC_BIG_ENDIAN) return established("big-endian");
  if (magic === WAL_MAGIC_LITTLE_ENDIAN) return established("little-endian");
  return notEstablished(
    "invalid_wal_magic",
    "WAL magic is neither 0x377f0682 nor 0x377f0683",
  );
}

/**
 * Continues a running checksum over `data`, two 32-bit words at a time:
 *   s0 = (s0 + x(i) + s1) mod 2^32
 *   s1 = (s1 + x(i+1) + s0) mod 2^32
 */
export function extendWalChecksum(
  previous: WalChecksum,
  data: Uint8Array,
  byteOrder: WalByteOrder,
): Outcome<WalChecksum> {
  if (!isU32(previous.s0) || !isU32(previous.s1)) {
    return notEstablished(
      "invalid_argument",
      "previous checksum values are not unsigned 32-bit values",
    );
  }
  if (data.length === 0 || data.length % 8 !== 0) {
    return notEstablished(
      "checksum_input_length",
      `checksum input of ${String(data.length)} bytes is not a positive multiple of 8`,
    );
  }

  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const littleEndian = byteOrder === "little-endian";
  let s0 = previous.s0;
  let s1 = previous.s1;

  for (let offset = 0; offset < data.length; offset += 8) {
    // One pair of 32-bit words. Read as a 64-bit value in the same byte
    // order: big-endian puts the first word in the high half, little-endian
    // in the low half.
    const pair = view.getBigUint64(offset, littleEndian);
    const first = littleEndian ? pair & U32_MAX : pair >> 32n;
    const second = littleEndian ? pair >> 32n : pair & U32_MAX;

    s0 = BigInt.asUintN(32, s0 + first + s1);
    s1 = BigInt.asUintN(32, s1 + second + s0);
  }

  return established({ s0, s1 });
}

/**
 * Decodes a stored checksum pair: two 4-byte big-endian fields, checksum-1 at
 * `offset` and checksum-2 at `offset + 4` (WAL header offset 24; frame header
 * offset 16). Stored values are always big-endian (section 1.4).
 */
export function readStoredWalChecksum(
  bytes: Uint8Array,
  offset: number,
): Outcome<WalChecksum> {
  const pair = readU64BE(bytes, offset);
  if (!pair.ok) return pair;
  return established({ s0: pair.value >> 32n, s1: pair.value & U32_MAX });
}

/** True when both checksum values are equal as unsigned 32-bit values. */
export function walChecksumsEqual(a: WalChecksum, b: WalChecksum): boolean {
  return a.s0 === b.s0 && a.s1 === b.s1;
}
