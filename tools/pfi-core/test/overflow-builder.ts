// SYNTHETIC TEST-ONLY OVERFLOW BUILDER. Builds database-file bytes in memory
// with one table leaf page whose cells may continue on overflow pages; never
// writes a file and never uses SQLite.
//
// Every layout value is an input: each cell's payload size, local length and
// first overflow page, and each overflow page's next pointer, owning cell,
// payload position and content length. The builder never applies the
// Revision 6 section 1.8 local-size formula, so tests can build broken chains
// and must state consistent values themselves (hand-computed in the tests).
// `wellFormedChain` is a convenience that fills consecutive pages with
// min(remaining, U - 4) bytes each.
//
// Layout (Revision 6 sections 1.7.3-1.7.5 and 1.8): leaf header (8 bytes, type
// 13), cell-pointer array, cells packed down from U; a cell is payload-size
// varint, rowid varint, local payload, then a 4-byte first overflow page when
// one is given. An overflow page is a 4-byte next pointer, then content. Bytes
// from U to the page size (reserved bytes) are filled with RESERVED_MARKER.
import { buildMainFile } from "./main-file-builder.ts";
import { encodeVarint } from "./table-tree-builder.ts";

export interface OverflowCellSpec {
  readonly rowid: bigint;
  /** P, written as the payload-size varint. */
  readonly payloadSize: number;
  /** Payload bytes written on the leaf page. */
  readonly localLength: number;
  /** Written after the local payload when not null. */
  readonly firstOverflowPage: number | null;
}

export interface OverflowPageSpec {
  /** The 4-byte next pointer written at offset 0. */
  readonly next: number;
  /** Index (in `cells`) of the cell whose payload continues here. */
  readonly cell: number;
  /** Payload position of this page's first content byte. */
  readonly payloadStart: number;
  /** Content bytes written from offset 4. */
  readonly contentLength: number;
}

export interface OverflowDatabaseSpec {
  /** S. Default 512. */
  readonly pageSize?: number;
  readonly reservedBytes?: number;
  /** N: pages written, also offset 28. */
  readonly pageCount: number;
  /** The leaf page number. Default 2. */
  readonly leafPage?: number;
  /** In rowid order. */
  readonly cells: readonly OverflowCellSpec[];
  readonly overflowPages: Readonly<Record<number, OverflowPageSpec>>;
}

export const RESERVED_MARKER = 0xee;
const UNUSED_FILLER = 0xcc;

/** Byte i of the invented payload of cell `cell`. */
export function payloadByte(cell: number, i: number): number {
  return (cell * 37 + i * 11 + 5) & 0xff;
}

/** The whole invented payload of a cell. */
export function expectedPayload(cell: number, size: number): Uint8Array {
  return Uint8Array.from({ length: size }, (_, i) => payloadByte(cell, i));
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
  new DataView(out.buffer).setUint32(0, value >>> 0, false);
  return out;
}

/** Writes a table leaf page holding `cells` into a page image. */
export function writeLeafPage(image: Uint8Array, cells: readonly OverflowCellSpec[], usableSize: number): void {
  image.fill(UNUSED_FILLER, 0, usableSize);
  image.fill(RESERVED_MARKER, usableSize);
  const view = new DataView(image.buffer, image.byteOffset, image.byteLength);
  const pointerEnd = 8 + 2 * cells.length;
  let contentStart = usableSize;
  cells.forEach((cell, index) => {
    const parts = [
      encodeVarint(BigInt(cell.payloadSize)),
      encodeVarint(cell.rowid),
      expectedPayload(index, cell.localLength),
    ];
    if (cell.firstOverflowPage !== null) parts.push(u32(cell.firstOverflowPage));
    const bytes = concatBytes(parts);
    contentStart -= bytes.length;
    if (contentStart < pointerEnd) throw new Error("builder: cells do not fit on the leaf page");
    image.set(bytes, contentStart);
    view.setUint16(8 + 2 * index, contentStart, false);
  });
  view.setUint8(0, 13);
  view.setUint16(1, 0, false);
  view.setUint16(3, cells.length, false);
  view.setUint16(5, contentStart === 65536 ? 0 : contentStart, false);
  view.setUint8(7, 0);
}

/** Writes one overflow page: next pointer, then the owning cell's payload bytes. */
export function writeOverflowPage(image: Uint8Array, spec: OverflowPageSpec, usableSize: number): void {
  if (4 + spec.contentLength > usableSize) throw new Error("builder: overflow content does not fit within U");
  image.fill(UNUSED_FILLER, 0, usableSize);
  image.fill(RESERVED_MARKER, usableSize);
  image.set(u32(spec.next), 0);
  for (let j = 0; j < spec.contentLength; j += 1) image[4 + j] = payloadByte(spec.cell, spec.payloadStart + j);
}

/** Overflow page specs for a well-formed chain over `pageNumbers`. */
export function wellFormedChain(
  cell: number,
  payloadSize: number,
  localLength: number,
  pageNumbers: readonly number[],
  usableSize: number,
): Record<number, OverflowPageSpec> {
  const out: Record<number, OverflowPageSpec> = {};
  let start = localLength;
  pageNumbers.forEach((page, i) => {
    const contentLength = Math.min(payloadSize - start, usableSize - 4);
    out[page] = { next: pageNumbers[i + 1] ?? 0, cell, payloadStart: start, contentLength };
    start += contentLength;
  });
  if (start !== payloadSize) throw new Error("builder: the pages do not hold the whole payload");
  return out;
}

/** A whole database file: page 1 from main-file-builder, the leaf page, and the overflow pages. */
export function buildOverflowDatabase(spec: OverflowDatabaseSpec): Uint8Array {
  const pageSize = spec.pageSize ?? 512;
  const reserved = spec.reservedBytes ?? 0;
  const usable = pageSize - reserved;
  const leafPage = spec.leafPage ?? 2;
  const bytes = buildMainFile({ pageSize, reservedBytes: reserved, pages: spec.pageCount });
  const page = (p: number): Uint8Array => {
    if (p < 2 || p > spec.pageCount) throw new Error(`builder: page ${String(p)} is not from 2 to ${String(spec.pageCount)}`);
    return bytes.subarray((p - 1) * pageSize, p * pageSize);
  };
  writeLeafPage(page(leafPage), spec.cells, usable);
  for (const [key, overflow] of Object.entries(spec.overflowPages)) {
    writeOverflowPage(page(Number(key)), overflow, usable);
  }
  return bytes;
}
