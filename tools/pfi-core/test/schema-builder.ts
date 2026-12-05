// SYNTHETIC TEST-ONLY SCHEMA BUILDER. Builds database-file bytes with a
// sqlite_schema tree in memory; never writes a file and never uses SQLite.
//
// - Records are encoded from given values (text as UTF-8, integers with the
//   smallest serial type: 8 and 9 for 0 and 1), following Revision 6 section
//   1.7a; malformed records can be written as raw bytes.
// - Page 1's B-tree header is at offset 100 (after the database header from
//   test/main-file-builder.ts); other pages at offset 0.
// - Leaf cells: payload-size varint, rowid varint, the first `localLength`
//   payload bytes, then (when longer) the first overflow page; overflow pages
//   hold a next pointer and up to U - 4 payload bytes. `localLength` is an input
//   (the builder never applies the section 1.8 formula).
// - "interior-layout" pages place cells at given offsets, with at most one
//   freeblock (next = 0, size, contents) and bytes in the unallocated region
//   (between the cell-pointer array and the content-area start). The builder
//   checks that cells and the freeblock exactly cover [content-area start, U),
//   that fragmented bytes are 0, and that unallocated bytes stay in their region
//   (it throws otherwise). This follows the documented page layout; whether a
//   whole synthetic database is a valid SQLite file is not claimed.
import { buildMainFile } from "./main-file-builder.ts";
import { varint } from "./record-builder.ts";

export type Value =
  | { readonly kind: "text"; readonly text: string }
  | { readonly kind: "int"; readonly value: bigint }
  | { readonly kind: "null" }
  | { readonly kind: "blob"; readonly length: number };

export const text = (t: string): Value => ({ kind: "text", text: t });
export const int = (v: bigint | number): Value => ({ kind: "int", value: BigInt(v) });
export const NULL: Value = { kind: "null" };

function concat(parts: readonly Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

function intBytes(value: bigint): { readonly serial: number; readonly bytes: Uint8Array } {
  if (value === 0n) return { serial: 8, bytes: new Uint8Array(0) };
  if (value === 1n) return { serial: 9, bytes: new Uint8Array(0) };
  const widths: [number, number, bigint][] = [
    [1, 1, 1n << 7n],
    [2, 2, 1n << 15n],
    [3, 3, 1n << 23n],
    [4, 4, 1n << 31n],
    [5, 6, 1n << 47n],
  ];
  let serial = 6;
  let n = 8;
  for (const [s, w, limit] of widths) {
    if (value >= -limit && value < limit) {
      serial = s;
      n = w;
      break;
    }
  }
  const out = new Uint8Array(n);
  let bits = BigInt.asUintN(8 * n, value);
  for (let i = n - 1; i >= 0; i -= 1) {
    out[i] = Number(bits & 0xffn);
    bits >>= 8n;
  }
  return { serial, bytes: out };
}

/** A well-formed record of the given values. */
export function encodeValues(values: readonly Value[]): Uint8Array {
  const serials: bigint[] = [];
  const contents: Uint8Array[] = [];
  for (const v of values) {
    if (v.kind === "null") {
      serials.push(0n);
      contents.push(new Uint8Array(0));
    } else if (v.kind === "int") {
      const encoded = intBytes(v.value);
      serials.push(BigInt(encoded.serial));
      contents.push(encoded.bytes);
    } else if (v.kind === "text") {
      const bytes = new TextEncoder().encode(v.text);
      serials.push(BigInt(2 * bytes.length + 13));
      contents.push(bytes);
    } else {
      serials.push(BigInt(2 * v.length + 12));
      contents.push(Uint8Array.from({ length: v.length }, (_, i) => (i * 7 + 3) & 0xff));
    }
  }
  const types = concat(serials.map((s) => varint(s)));
  let headerSize = types.length + 1;
  while (varint(BigInt(headerSize)).length + types.length !== headerSize) headerSize += 1;
  return concat([varint(BigInt(headerSize)), types, ...contents]);
}

/** A sqlite_schema record: type, name, tbl_name, rootpage, sql (or NULL). */
export function schemaRecord(type: string, name: string, tblName: string, rootpage: number, sql: string | null): Uint8Array {
  return encodeValues([text(type), text(name), text(tblName), int(rootpage), sql === null ? NULL : text(sql)]);
}

export interface Cell {
  readonly rowid: bigint;
  readonly payload: Uint8Array;
  /** Default: the whole payload. */
  readonly localLength?: number;
  /** Overflow pages in chain order (needed when localLength < payload length). */
  readonly overflowPages?: readonly number[];
}

export interface InteriorCell {
  readonly child: number;
  readonly key: bigint;
}

export type PageSpec =
  | { readonly kind: "leaf"; readonly cells: readonly Cell[] }
  | { readonly kind: "interior"; readonly cells: readonly InteriorCell[]; readonly rightMost: number }
  | {
      readonly kind: "interior-layout";
      readonly cells: readonly (InteriorCell & { readonly offset: number })[];
      readonly rightMost: number;
      readonly freeblock?: { readonly offset: number; readonly size: number; readonly contents: Uint8Array };
      readonly unallocated?: readonly { readonly offset: number; readonly bytes: Uint8Array }[];
    }
  | { readonly kind: "type-only"; readonly type: number };

export interface SchemaDatabaseSpec {
  /** S = U. Default 512. */
  readonly pageSize?: number;
  readonly pageCount: number;
  /** Must include page 1. Unspecified pages keep the filler pattern. */
  readonly pages: Readonly<Record<number, PageSpec>>;
}

function u32(value: number): Uint8Array {
  const out = new Uint8Array(4);
  new DataView(out.buffer).setUint32(0, value >>> 0, false);
  return out;
}

function u16(view: DataView, at: number, value: number): void {
  view.setUint16(at, value, false);
}

/** Bytes of a leaf cell. */
export function leafCellBytes(cell: Cell): Uint8Array {
  const local = cell.localLength ?? cell.payload.length;
  const parts = [varint(BigInt(cell.payload.length)), varint(cell.rowid), cell.payload.subarray(0, local)];
  const first = cell.overflowPages?.[0];
  if (local < cell.payload.length) {
    if (first === undefined) throw new Error("builder: an overflowing cell needs overflow pages");
    parts.push(u32(first));
  }
  return concat(parts);
}

/** A whole database file. */
export function buildSchemaDatabase(spec: SchemaDatabaseSpec): Uint8Array {
  const pageSize = spec.pageSize ?? 512;
  const usable = pageSize;
  const bytes = buildMainFile({ pageSize, pages: spec.pageCount });
  const page = (p: number): Uint8Array => {
    if (p < 1 || p > spec.pageCount) throw new Error(`builder: page ${String(p)} is not from 1 to ${String(spec.pageCount)}`);
    return bytes.subarray((p - 1) * pageSize, p * pageSize);
  };
  const overflowWrites: { readonly page: number; readonly data: Uint8Array }[] = [];

  for (const [key, pageSpec] of Object.entries(spec.pages)) {
    const p = Number(key);
    const image = page(p);
    const h0 = p === 1 ? 100 : 0;
    image.fill(0, h0, usable);
    const view = new DataView(image.buffer, image.byteOffset, image.byteLength);

    if (pageSpec.kind === "type-only") {
      image[h0] = pageSpec.type;
      continue;
    }

    if (pageSpec.kind === "leaf") {
      const pointerEnd = h0 + 8 + 2 * pageSpec.cells.length;
      let contentStart = usable;
      pageSpec.cells.forEach((cell, index) => {
        const cellBytes = leafCellBytes(cell);
        contentStart -= cellBytes.length;
        if (contentStart < pointerEnd) throw new Error(`builder: leaf page ${String(p)} cells do not fit`);
        image.set(cellBytes, contentStart);
        u16(view, h0 + 8 + 2 * index, contentStart);
        const local = cell.localLength ?? cell.payload.length;
        let start = local;
        (cell.overflowPages ?? []).forEach((overflowPage, i) => {
          const length = Math.min(cell.payload.length - start, usable - 4);
          const data = new Uint8Array(pageSize);
          data.set(u32(cell.overflowPages?.[i + 1] ?? 0), 0);
          data.set(cell.payload.subarray(start, start + length), 4);
          overflowWrites.push({ page: overflowPage, data });
          start += length;
        });
        if (start !== cell.payload.length) throw new Error("builder: overflow pages do not hold the whole payload");
      });
      image[h0] = 13;
      u16(view, h0 + 3, pageSpec.cells.length);
      u16(view, h0 + 5, contentStart);
      continue;
    }

    if (pageSpec.kind === "interior") {
      const pointerEnd = h0 + 12 + 2 * pageSpec.cells.length;
      let contentStart = usable;
      pageSpec.cells.forEach((cell, index) => {
        const cellBytes = concat([u32(cell.child), varint(cell.key)]);
        contentStart -= cellBytes.length;
        if (contentStart < pointerEnd) throw new Error(`builder: interior page ${String(p)} cells do not fit`);
        image.set(cellBytes, contentStart);
        u16(view, h0 + 12 + 2 * index, contentStart);
      });
      image[h0] = 5;
      u16(view, h0 + 3, pageSpec.cells.length);
      u16(view, h0 + 5, contentStart);
      view.setUint32(h0 + 8, pageSpec.rightMost, false);
      continue;
    }

    // interior-layout
    const pointerEnd = h0 + 12 + 2 * pageSpec.cells.length;
    const spans: [number, number][] = [];
    pageSpec.cells.forEach((cell, index) => {
      const cellBytes = concat([u32(cell.child), varint(cell.key)]);
      image.set(cellBytes, cell.offset);
      u16(view, h0 + 12 + 2 * index, cell.offset);
      spans.push([cell.offset, cell.offset + cellBytes.length]);
    });
    const freeblock = pageSpec.freeblock;
    if (freeblock !== undefined) {
      if (freeblock.size < 4 || freeblock.contents.length > freeblock.size - 4) throw new Error("builder: invalid freeblock");
      u16(view, freeblock.offset, 0);
      u16(view, freeblock.offset + 2, freeblock.size);
      image.set(freeblock.contents, freeblock.offset + 4);
      spans.push([freeblock.offset, freeblock.offset + freeblock.size]);
    }
    spans.sort((a, b) => a[0] - b[0]);
    const contentStart = spans[0]?.[0] ?? usable;
    let cursor = contentStart;
    for (const [start, end] of spans) {
      if (start !== cursor) throw new Error(`builder: content area not exactly covered at ${String(cursor)}`);
      cursor = end;
    }
    if (cursor !== usable) throw new Error(`builder: content area ends at ${String(cursor)}, not U = ${String(usable)}`);
    if (contentStart < pointerEnd) throw new Error("builder: content area overlaps the cell-pointer array");
    for (const region of pageSpec.unallocated ?? []) {
      if (region.offset < pointerEnd || region.offset + region.bytes.length > contentStart) {
        throw new Error("builder: unallocated bytes outside the unallocated region");
      }
      image.set(region.bytes, region.offset);
    }
    image[h0] = 5;
    u16(view, h0 + 1, freeblock === undefined ? 0 : freeblock.offset);
    u16(view, h0 + 3, pageSpec.cells.length);
    u16(view, h0 + 5, contentStart);
    image[h0 + 7] = 0;
    view.setUint32(h0 + 8, pageSpec.rightMost, false);
  }

  for (const write of overflowWrites) page(write.page).set(write.data);
  return bytes;
}
