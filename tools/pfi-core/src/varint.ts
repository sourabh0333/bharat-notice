/**
 * SQLite varint decoding and conversion to a signed 64-bit value.
 *
 * Source: P-FI Revision 6, section 1.7.7, with the founder-approved TypeScript
 * clarification of steps 2 and 6 (recorded in this folder's README):
 *   1. The accumulator is a bigint whose value stays in the unsigned 64-bit
 *      range, 0 to 2^64 - 1.
 *   2. The accumulator changes only by bitwise left shift and bitwise OR.
 *   3. Each byte is read as a Number from 0 to 255 and converted to BigInt
 *      before it touches the accumulator.
 *   4. The ninth byte contributes all eight bits.
 *   5. The signed value is BigInt.asIntN(64, accumulator), which is the
 *      two's-complement reading of the 64-bit pattern.
 *
 * Decoding (SQLite file format section 1.6 [Doc], as quoted in Revision 6):
 *   - bytes 1 to 8: v = (v << 7) | (byte & 0x7F); stop after the first byte
 *     whose high bit is clear;
 *   - if all eight had the high bit set: v = (v << 8) | byte9.
 * Before the ninth byte v holds at most 56 bits, so the result never exceeds
 * 64 bits (step 5). A varint of 1 to 8 bytes is therefore never negative, and
 * every negative value is a 9-byte varint.
 *
 * Containment (step 7): the bytes passed in are the varint's container (a
 * cell or record header). A varint needing a byte at or past the container's
 * end is Not established ("truncated_varint").
 *
 * Non-minimal encodings, for example 80 00 for zero, are decoded as
 * documented (step 8). D18 (whether to accept them) is still an open owner
 * decision; decoding them does not approve it.
 */
import { established, notEstablished, type Outcome } from "./outcome.ts";
import { readU8 } from "./byte-reader.ts";

export interface Varint {
  /** The decoded signed 64-bit value. */
  readonly value: bigint;
  /** Number of bytes the varint occupies: 1 to 9. */
  readonly length: number;
}

const UNSIGNED_64_MAX = (1n << 64n) - 1n;

/** Decodes the varint starting at `offset` inside `container`. */
export function readVarint(container: Uint8Array, offset: number): Outcome<Varint> {
  if (!Number.isSafeInteger(offset) || offset < 0) {
    return notEstablished(
      "invalid_argument",
      `offset ${String(offset)} is not a non-negative integer`,
    );
  }
  if (offset > container.length) {
    return notEstablished(
      "out_of_bounds",
      `offset ${String(offset)} is past the end of a ${String(container.length)}-byte container`,
    );
  }

  let accumulator = 0n;

  // Bytes 1 to 8: the low seven bits of each.
  for (let index = 0; index < 8; index += 1) {
    const byte = readU8(container, offset + index);
    if (!byte.ok) return truncated(container, offset, index);

    accumulator = (accumulator << 7n) | BigInt(byte.value & 0x7f);
    if ((byte.value & 0x80) === 0) {
      return finish(accumulator, index + 1);
    }
  }

  // Ninth byte: all eight bits, including the high bit.
  const ninth = readU8(container, offset + 8);
  if (!ninth.ok) return truncated(container, offset, 8);

  accumulator = (accumulator << 8n) | BigInt(ninth.value);
  return finish(accumulator, 9);
}

/**
 * Decodes a varint used as a size field, such as a payload size, which must
 * not be negative (step 9). The upper bound for a payload size (the
 * overflow-capacity bound) depends on the page and is checked by the cell
 * module, not here.
 */
export function readNonNegativeVarint(
  container: Uint8Array,
  offset: number,
): Outcome<Varint> {
  const varint = readVarint(container, offset);
  if (!varint.ok) return varint;
  if (varint.value.value < 0n) {
    return notEstablished(
      "negative_varint_field",
      `size field at offset ${String(offset)} decodes to a negative value`,
    );
  }
  return varint;
}

function finish(accumulator: bigint, length: number): Outcome<Varint> {
  // Unreachable by construction (step 5); checked so the clarification's
  // range condition is enforced rather than assumed.
  if (accumulator < 0n || accumulator > UNSIGNED_64_MAX) {
    return notEstablished(
      "varint_out_of_range",
      "varint accumulator left the unsigned 64-bit range",
    );
  }
  return established({ value: BigInt.asIntN(64, accumulator), length });
}

function truncated(
  container: Uint8Array,
  offset: number,
  missingIndex: number,
): Outcome<Varint> {
  return notEstablished(
    "truncated_varint",
    `varint at offset ${String(offset)} needs byte ${String(missingIndex + 1)}, but the ${String(container.length)}-byte container ends first`,
  );
}
