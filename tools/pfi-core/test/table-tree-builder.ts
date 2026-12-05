// SYNTHETIC TEST-ONLY TABLE B-TREE BUILDER. Builds database-file bytes with
// multi-page table B-trees in memory; never writes a file and never uses
// SQLite. Page 1 and the filler for unspecified pages come from
// test/main-file-builder.ts. Layout follows P-FI Revision 6 sections 1.7.3-1.7.5:
// an 8-byte (leaf) or 12-byte (interior) header, the cell-pointer array in key
// order, and cells packed down from U.
//
// The varint encoder here is written independently of src/varint.ts (which
// only decodes). It follows the documented format: 1 to 8 bytes of 7 bits,
// or 9 bytes whose ninth byte carries 8 bits.
import { buildMainFile } from "./main-file-builder.ts";

export interface InteriorCellSpec {
  readonly child: number;
  readonly key: bigint;
}

export type TreePageSpec =
  | {
      readonly kind: "leaf";
      /** In the order written to the pointer array. */
      readonly rowids: readonly bigint[];
      /** Local payload bytes per cell (must fit locally). Default 4. */
      readonly payloadSize?: number;
    }
  | {
      readonly kind: "interior";
      /** In the order written to the pointer array. */
      readonly cells: readonly InteriorCellSpec[];
      readonly rightMost: number;
    }
  | {
      /** Only the page-type byte, 0 cells (for example 10, an index leaf). */
      readonly kind: "type-only";
      readonly type: number;
    };

export interface TableTreeSpec {
  /** S. Default 512. */
  readonly pageSize?: number;
  readonly reservedBytes?: number;
  /** N: pages written, also offset 28. */
  readonly pageCount: number;
  /** Pages 2 to N; unspecified pages keep the filler pattern. */
  readonly pages: Readonly<Record<number, TreePageSpec>>;
}

/** Varint encoding of a signed 64-bit value (two's-complement bit pattern). */
export function encodeVarint(value: bigint): Uint8Array {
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

function concatBytes(parts: readonly Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

function u32(value: number): Uint8Array {
  const out = new Uint8Array(4);
  new DataView(out.buffer).setUint32(0, value, false);
  return out;
}

/** Writes one table B-tree page (page number 2 or more) into a page-sized image. */
export function writeTablePage(image: Uint8Array, spec: TreePageSpec, usableSize: number): void {
  if (spec.kind === "type-only") {
    image.fill(0, 0, 8);
    image[0] = spec.type;
    return;
  }
  const interior = spec.kind === "interior";
  const cells =
    spec.kind === "interior"
      ? spec.cells.map((c) => concatBytes([u32(c.child), encodeVarint(c.key)]))
      : spec.rowids.map((r) => {
          const size = spec.payloadSize ?? 4;
          if (size > usableSize - 35) throw new Error("builder: payload would not be local");
          return concatBytes([encodeVarint(BigInt(size)), encodeVarint(r), new Uint8Array(size).fill(0x5a)]);
        });
  const headerSize = interior ? 12 : 8;
  const pointerEnd = headerSize + 2 * cells.length;
  let contentStart = usableSize;
  const view = new DataView(image.buffer, image.byteOffset, image.byteLength);
  cells.forEach((cell, index) => {
    contentStart -= cell.length;
    if (contentStart < pointerEnd) throw new Error("builder: cells do not fit on the page");
    image.set(cell, contentStart);
    view.setUint16(headerSize + 2 * index, contentStart, false);
  });
  view.setUint8(0, interior ? 5 : 13);
  view.setUint16(1, 0, false);
  view.setUint16(3, cells.length, false);
  view.setUint16(5, contentStart === 65536 ? 0 : contentStart, false);
  view.setUint8(7, 0);
  if (spec.kind === "interior") view.setUint32(8, spec.rightMost, false);
}

/** A whole database file: page 1 from main-file-builder, then the given B-tree pages. */
export function buildTableTreeDatabase(spec: TableTreeSpec): Uint8Array {
  const pageSize = spec.pageSize ?? 512;
  const reserved = spec.reservedBytes ?? 0;
  const bytes = buildMainFile({ pageSize, reservedBytes: reserved, pages: spec.pageCount });
  for (const [key, page] of Object.entries(spec.pages)) {
    const pageNumber = Number(key);
    if (!Number.isInteger(pageNumber) || pageNumber < 2 || pageNumber > spec.pageCount) {
      throw new Error(`builder: page ${key} is not from 2 to ${String(spec.pageCount)}`);
    }
    const start = (pageNumber - 1) * pageSize;
    writeTablePage(bytes.subarray(start, start + pageSize), page, pageSize - reserved);
  }
  return bytes;
}
