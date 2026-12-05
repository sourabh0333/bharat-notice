/**
 * Bounds-checked big-endian reads over bytes already in memory.
 *
 * Source: P-FI Revision 6, section 1.7a ("Bounds-checked reads"). Database
 * header, WAL header, frame header and B-tree page header fields are
 * big-endian (sections 1.3, 1.4 and 1.7.3).
 *
 * Every read checks its whole range first and returns Not established rather
 * than reading outside the array. The array may be a view (subarray) of a
 * larger buffer; offsets are relative to the view.
 */
import {
  established,
  notEstablished,
  type NotEstablished,
  type Outcome,
} from "./outcome.ts";

function rangeProblem(
  bytes: Uint8Array,
  offset: number,
  length: number,
): NotEstablished | undefined {
  if (!Number.isSafeInteger(offset) || offset < 0) {
    return notEstablished(
      "invalid_argument",
      `offset ${String(offset)} is not a non-negative integer`,
    );
  }
  if (!Number.isSafeInteger(length) || length < 0) {
    return notEstablished(
      "invalid_argument",
      `length ${String(length)} is not a non-negative integer`,
    );
  }
  // Written as a subtraction so that offset + length cannot overflow.
  if (length > bytes.length || offset > bytes.length - length) {
    return notEstablished(
      "out_of_bounds",
      `range at offset ${String(offset)} of length ${String(length)} exceeds ${String(bytes.length)} bytes`,
    );
  }
  return undefined;
}

function dataView(bytes: Uint8Array): DataView {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}

export function readU8(bytes: Uint8Array, offset: number): Outcome<number> {
  const problem = rangeProblem(bytes, offset, 1);
  if (problem !== undefined) return problem;
  return established(dataView(bytes).getUint8(offset));
}

export function readU16BE(bytes: Uint8Array, offset: number): Outcome<number> {
  const problem = rangeProblem(bytes, offset, 2);
  if (problem !== undefined) return problem;
  return established(dataView(bytes).getUint16(offset, false));
}

/** Unsigned: 0xFFFFFFFF reads as 4294967295, never as -1. */
export function readU32BE(bytes: Uint8Array, offset: number): Outcome<number> {
  const problem = rangeProblem(bytes, offset, 4);
  if (problem !== undefined) return problem;
  return established(dataView(bytes).getUint32(offset, false));
}

/** Unsigned 64-bit big-endian value, as a bigint. */
export function readU64BE(bytes: Uint8Array, offset: number): Outcome<bigint> {
  const problem = rangeProblem(bytes, offset, 8);
  if (problem !== undefined) return problem;
  return established(dataView(bytes).getBigUint64(offset, false));
}

/** A view (no copy) of `length` bytes starting at `offset`. */
export function subrange(
  bytes: Uint8Array,
  offset: number,
  length: number,
): Outcome<Uint8Array> {
  const problem = rangeProblem(bytes, offset, length);
  if (problem !== undefined) return problem;
  return established(bytes.subarray(offset, offset + length));
}
