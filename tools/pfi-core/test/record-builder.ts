// SYNTHETIC TEST-ONLY RECORD BUILDER. Encodes SQLite records and places their
// payload bytes in a table leaf cell and overflow pages, in memory only; never
// writes a file and never uses SQLite.
//
// Record encoding follows Revision 6 section 1.7a: a header-size varint that
// counts itself, one serial-type varint per column, then the column contents
// (integers big-endian two's complement, G6). `rawRecord` builds arbitrary
// (also malformed) payloads byte by byte.
//
// Placement: the leaf cell is payload-size varint, rowid varint, the first
// `localLength` payload bytes, then (when the payload is longer) the 4-byte
// first overflow page; each overflow page is a 4-byte next pointer then up to
// U - 4 payload bytes. `localLength` is an input (the builder never applies the
// section 1.8 formula). The varint encoder here is separate from src/varint.ts
// and from the other test builders.
import { buildMainFile } from "./main-file-builder.ts";

export type FieldSpec =
  | { readonly kind: "null" }
  | { readonly kind: "int"; readonly serialType: 1 | 2 | 3 | 4 | 5 | 6; readonly value: bigint }
  | { readonly kind: "zero" }
  | { readonly kind: "one" }
  | { readonly kind: "float" }
  | { readonly kind: "text"; readonly length: number; readonly seed?: number }
  | { readonly kind: "blob"; readonly length: number; readonly seed?: number };

const INT_BYTES: Readonly<Record<number, number>> = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 6, 6: 8 };

/** Varint encoding of a non-negative or signed 64-bit value (two's-complement pattern). */
export function varint(value: bigint): Uint8Array {
  let bits = BigInt.asUintN(64, value);
  if (bits >> 56n !== 0n) {
    const out = new Uint8Array(9);
    out[8] = Number(bits & 0xffn);
    bits >>= 8n;
    for (let i = 7; i >= 0; i -= 1) {
      out[i] = Number(bits & 0x7fn) | 0x80;
      bits >>= 7n;
    }
    return out;
  }
  const groups: number[] = [];
  do {
    groups.unshift(Number(bits & 0x7fn));
    bits >>= 7n;
  } while (bits !== 0n);
  return Uint8Array.from(groups.map((g, i) => (i < groups.length - 1 ? g | 0x80 : g)));
}

function concat(parts: readonly Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

function pattern(seed: number, length: number): Uint8Array {
  return Uint8Array.from({ length }, (_, i) => (seed * 29 + i * 13 + 1) & 0xff);
}

function serialTypeOf(field: FieldSpec): bigint {
  switch (field.kind) {
    case "null":
      return 0n;
    case "int":
      return BigInt(field.serialType);
    case "zero":
      return 8n;
    case "one":
      return 9n;
    case "float":
      return 7n;
    case "text":
      return BigInt(2 * field.length + 13);
    case "blob":
      return BigInt(2 * field.length + 12);
  }
}

function contentOf(field: FieldSpec): Uint8Array {
  switch (field.kind) {
    case "null":
    case "zero":
    case "one":
      return new Uint8Array(0);
    case "int": {
      const n = INT_BYTES[field.serialType] ?? 0;
      const out = new Uint8Array(n);
      let bits = BigInt.asUintN(8 * n, field.value);
      for (let i = n - 1; i >= 0; i -= 1) {
        out[i] = Number(bits & 0xffn);
        bits >>= 8n;
      }
      return out;
    }
    case "float":
      return pattern(7, 8);
    case "text":
      return pattern(field.seed ?? 3, field.length);
    case "blob":
      return pattern(field.seed ?? 5, field.length);
  }
}

/** A well-formed record: header (self-counting size varint, serial types) and contents. */
export function encodeRecord(fields: readonly FieldSpec[]): Uint8Array {
  const types = concat(fields.map((f) => varint(serialTypeOf(f))));
  let headerSize = types.length + 1;
  while (varint(BigInt(headerSize)).length + types.length !== headerSize) headerSize += 1;
  return concat([varint(BigInt(headerSize)), types, ...fields.map(contentOf)]);
}

/** A well-formed record of exactly `payloadSize` bytes: `fields` plus a trailing blob of the needed length. */
export function encodeRecordOfSize(fields: readonly FieldSpec[], payloadSize: number): Uint8Array {
  for (let pad = 0; pad <= payloadSize; pad += 1) {
    const bytes = encodeRecord([...fields, { kind: "blob", length: pad, seed: 9 }]);
    if (bytes.length === payloadSize) return bytes;
    if (bytes.length > payloadSize) break;
  }
  throw new Error(`builder: no padding gives a ${String(payloadSize)}-byte record`);
}

/** Header size of a well-formed record (for computing expected offsets). */
export function headerSizeOf(fields: readonly FieldSpec[]): number {
  const types = fields.reduce((n, f) => n + varint(serialTypeOf(f)).length, 0);
  let headerSize = types + 1;
  while (varint(BigInt(headerSize)).length + types !== headerSize) headerSize += 1;
  return headerSize;
}

/** Arbitrary payload bytes, for malformed records. */
export function rawRecord(...bytes: readonly number[]): Uint8Array {
  return Uint8Array.from(bytes);
}

export interface RecordCellSpec {
  readonly rowid: bigint;
  readonly payload: Uint8Array;
  /** Payload bytes stored on the leaf. */
  readonly localLength: number;
  /** Overflow pages in chain order (empty when localLength equals the payload length). */
  readonly overflowPages: readonly number[];
}

export interface RecordDatabaseSpec {
  readonly pageSize?: number;
  readonly pageCount: number;
  readonly leafPage?: number;
  /** In rowid order. */
  readonly cells: readonly RecordCellSpec[];
}

function u32(value: number): Uint8Array {
  const out = new Uint8Array(4);
  new DataView(out.buffer).setUint32(0, value >>> 0, false);
  return out;
}

/** A database file: page 1 from main-file-builder, one table leaf page, and the cells' overflow pages. */
export function buildRecordDatabase(spec: RecordDatabaseSpec): Uint8Array {
  const pageSize = spec.pageSize ?? 512;
  const usable = pageSize;
  const leafPage = spec.leafPage ?? 2;
  const bytes = buildMainFile({ pageSize, pages: spec.pageCount });
  const page = (p: number): Uint8Array => bytes.subarray((p - 1) * pageSize, p * pageSize);
  const leaf = page(leafPage);
  leaf.fill(0);
  const view = new DataView(leaf.buffer, leaf.byteOffset, leaf.byteLength);
  let contentStart = usable;
  spec.cells.forEach((cell, index) => {
    const parts = [varint(BigInt(cell.payload.length)), varint(cell.rowid), cell.payload.subarray(0, cell.localLength)];
    if (cell.overflowPages.length > 0) parts.push(u32(cell.overflowPages[0] ?? 0));
    const cellBytes = concat(parts);
    contentStart -= cellBytes.length;
    if (contentStart < 8 + 2 * spec.cells.length) throw new Error("builder: cells do not fit");
    leaf.set(cellBytes, contentStart);
    view.setUint16(8 + 2 * index, contentStart, false);
    let start = cell.localLength;
    cell.overflowPages.forEach((p, i) => {
      const target = page(p);
      target.fill(0);
      const length = Math.min(cell.payload.length - start, usable - 4);
      target.set(u32(cell.overflowPages[i + 1] ?? 0), 0);
      target.set(cell.payload.subarray(start, start + length), 4);
      start += length;
    });
    if (start !== cell.payload.length) throw new Error("builder: the overflow pages do not hold the whole payload");
  });
  view.setUint8(0, 13);
  view.setUint16(3, spec.cells.length, false);
  view.setUint16(5, contentStart, false);
  return bytes;
}
