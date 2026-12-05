/**
 * Table B-tree page structure and cells (one page at a time).
 *
 * Sources: P-FI Revision 6
 *   - section 1.6b: page 1 is a table B-tree page, its header after the
 *     100-byte database header [Choice], type 5 or 13;
 *   - section 1.7.2: types 2 and 10 (index B-trees, WITHOUT ROWID) are Not
 *     established;
 *   - section 1.7.3 (page header): 8 bytes on leaf pages, 12 on interior pages,
 *     big-endian: type (2, 5, 10, 13; "any other is an error"), first freeblock,
 *     cell count, content area start (0 means 65,536), fragmented bytes,
 *     right-most pointer (interior pages only);
 *   - section 1.7.4 (cell-pointer array): immediately after the header; K
 *     2-byte offsets in key order, smallest first; relative to the page start
 *     [Choice];
 *   - section 1.7.5 (table cells): leaf = payload-size varint, rowid varint,
 *     local payload, optional 4-byte overflow page number; interior = 4-byte
 *     left child, then the key varint;
 *   - section 1.7.6: keys and leaf rowids strictly ascending (signed 64-bit);
 *   - section 1.7.7: varints must end inside their container; the payload size
 *     must be non-negative;
 *   - section 1.7a: "The header and pointer array lie inside the page.
 *     Pointers fall after the array, within U; cells lie within U and don't
 *     overlap." "Children lie from 2 to N";
 *   - section 1.8: the local payload size (X = U - 35; M; K), used here only to
 *     find where a leaf cell ends.
 *
 * Validation order (accepted clarification, 2026-11-28), so each fault gives
 * one predictable reason:
 *   1. the header (type, fields, right-most pointer from 2 to N);
 *   2. the pointer array inside the page;
 *   3. each cell, in pointer-array order: pointer bounds, fields, extent within
 *      U, child page from 2 to N (interior cells);
 *   4. overlap, on a separate copy of the cells sorted by offset (touching cells
 *      are not overlapping);
 *   5. key order, in pointer-array order.
 * Cells are reported in pointer-array order. Physically unordered cells are
 * accepted when their keys ascend and they don't overlap.
 *
 * Recorded but not checked (Revision 6 gives no rule): the first freeblock,
 * the fragmented-byte count and the content-area start. A cell before the
 * content-area start is not rejected. Freeblock chains are not followed.
 *
 * Not here (later stages): following overflow pages (the overflow page number
 * is recorded, not checked), the payload-size bound of section 1.7.7 step 9
 * (enforced by the overflow chain checks), record decoding, schema lookup,
 * rowid search, bounds inherited from parent pages, cycles and depth, D19
 * (an interior page with 0 cells is recorded here, not decided) and D14 (page
 * ownership across pages).
 *
 * Results hold header values, offsets, lengths, keys and page numbers; never
 * page bytes. Keys, rowids and payload sizes are bigint (64-bit values), so a
 * report that serialises them must convert them first.
 */
import { established, notEstablished, type Outcome } from "./outcome.ts";
import { readU8, readU16BE, readU32BE, subrange } from "./byte-reader.ts";
import { readNonNegativeVarint, readVarint } from "./varint.ts";
import { DATABASE_HEADER_SIZE } from "./db-header.ts";
import type { PageSource } from "./page-source.ts";

export const PAGE_TYPE_INTERIOR_INDEX = 2;
export const PAGE_TYPE_INTERIOR_TABLE = 5;
export const PAGE_TYPE_LEAF_INDEX = 10;
export const PAGE_TYPE_LEAF_TABLE = 13;

export type TablePageType = typeof PAGE_TYPE_INTERIOR_TABLE | typeof PAGE_TYPE_LEAF_TABLE;

export interface PageContext {
  /** p: the page number (page 1's B-tree header starts at offset 100). */
  readonly pageNumber: number;
  /** S: the page size; the image must be exactly S bytes. */
  readonly pageSize: number;
  /** U: the usable size (S minus reserved bytes). */
  readonly usableSize: number;
  /** N: the database size, for the "children lie from 2 to N" rule. */
  readonly pageCount: number;
}

export interface TablePageHeader {
  readonly pageNumber: number;
  /** 100 on page 1, otherwise 0. */
  readonly headerOffset: number;
  readonly pageType: TablePageType;
  /** 8 (leaf) or 12 (interior). */
  readonly headerSize: number;
  /** Recorded, not checked. */
  readonly firstFreeblock: number;
  readonly cellCount: number;
  /** Recorded, not checked; the field value 0 is recorded as 65,536. */
  readonly contentAreaStart: number;
  /** Recorded, not checked. */
  readonly fragmentedBytes: number;
  /** Interior pages only; null on leaf pages. */
  readonly rightMostPointer: number | null;
  /** First byte after the pointer array. */
  readonly pointerArrayEnd: number;
}

export interface TableLeafCell {
  readonly kind: "table-leaf";
  /** Position in the pointer array (0-based). */
  readonly index: number;
  /** Offset of the cell from the page start. */
  readonly offset: number;
  /** Bytes from the offset to the end of the cell (including any overflow page number). */
  readonly length: number;
  /** P: the total payload size. */
  readonly payloadSize: bigint;
  readonly rowid: bigint;
  /** Offset of the local payload from the page start. */
  readonly localPayloadOffset: number;
  readonly localPayloadLength: number;
  /** The first overflow page number, when the payload does not fit; recorded, not checked. */
  readonly overflowPage: number | null;
}

export interface TableInteriorCell {
  readonly kind: "table-interior";
  readonly index: number;
  readonly offset: number;
  readonly length: number;
  readonly leftChild: number;
  readonly key: bigint;
}

export type TableCell = TableLeafCell | TableInteriorCell;

export interface TableBtreePage {
  readonly header: TablePageHeader;
  /** In pointer-array order. */
  readonly cells: readonly TableCell[];
}

export interface LocalPayloadSize {
  /** Bytes of the payload stored on the page. */
  readonly local: number;
  /** True when the payload continues on overflow pages. */
  readonly overflow: boolean;
}

/**
 * Section 1.8: the local part of a table leaf cell's payload of P bytes, for
 * usable size U. X = U - 35; if P <= X, everything is local. Otherwise
 * M = ((U - 12) * 32 / 255) - 23 (integer division) and
 * K = M + ((P - M) mod (U - 4)); the local size is K if K <= X, else M.
 */
export function localPayloadSize(payloadSize: bigint, usableSize: number): LocalPayloadSize {
  const x = usableSize - 35;
  if (payloadSize <= BigInt(x)) return { local: Number(payloadSize), overflow: false };
  const m = Math.floor(((usableSize - 12) * 32) / 255) - 23;
  const k = BigInt(m) + ((payloadSize - BigInt(m)) % BigInt(usableSize - 4));
  return { local: k <= BigInt(x) ? Number(k) : m, overflow: true };
}

/** The B-tree header offset of page p: 100 on page 1, otherwise 0. */
export function btreeHeaderOffset(pageNumber: number): number {
  return pageNumber === 1 ? DATABASE_HEADER_SIZE : 0;
}

/**
 * The page type of a table B-tree page: 5 or 13. Types 2 and 10 (index pages)
 * and every other value are Not established. Used for page 1's section 1.6b
 * validation.
 */
export function tableBtreePageType(image: Uint8Array, pageNumber: number): Outcome<TablePageType> {
  const type = readU8(image, btreeHeaderOffset(pageNumber));
  if (!type.ok) {
    return notEstablished("btree_header_out_of_bounds", `page ${String(pageNumber)} has no B-tree header byte`);
  }
  if (type.value === PAGE_TYPE_INTERIOR_TABLE || type.value === PAGE_TYPE_LEAF_TABLE) {
    return established(type.value);
  }
  if (type.value === PAGE_TYPE_INTERIOR_INDEX || type.value === PAGE_TYPE_LEAF_INDEX) {
    return notEstablished(
      "index_btree_page_unsupported",
      `page ${String(pageNumber)} is an index B-tree page (type ${String(type.value)}); only table B-trees are supported`,
    );
  }
  return notEstablished(
    "invalid_btree_page_type",
    `page ${String(pageNumber)} has B-tree page type ${String(type.value)}, not 2, 5, 10 or 13`,
  );
}

function childInRange(child: number, pageCount: number): boolean {
  return child >= 2 && child <= pageCount;
}

/**
 * Parses and validates one table B-tree page image (S bytes) with the checks
 * listed in this module's header, in that order. Any failure is Not
 * established; no partial page is returned.
 */
export function parseTableBtreePage(image: Uint8Array, context: PageContext): Outcome<TableBtreePage> {
  const { pageNumber, pageSize, usableSize: u, pageCount } = context;
  if (
    !Number.isSafeInteger(pageNumber) ||
    pageNumber < 1 ||
    image.length !== pageSize ||
    !Number.isSafeInteger(u) ||
    u < 1 ||
    u > pageSize ||
    !Number.isSafeInteger(pageCount)
  ) {
    return notEstablished(
      "invalid_argument",
      `page ${String(pageNumber)}: image of ${String(image.length)} bytes, S ${String(pageSize)}, U ${String(u)}, N ${String(pageCount)}`,
    );
  }

  // 1. Header.
  const pageType = tableBtreePageType(image, pageNumber);
  if (!pageType.ok) return pageType;
  const headerOffset = btreeHeaderOffset(pageNumber);
  const interior = pageType.value === PAGE_TYPE_INTERIOR_TABLE;
  const headerSize = interior ? 12 : 8;
  const headerView = subrange(image, headerOffset, headerSize);
  if (!headerView.ok) {
    return notEstablished(
      "btree_header_out_of_bounds",
      `page ${String(pageNumber)}: the ${String(headerSize)}-byte header at ${String(headerOffset)} does not fit in ${String(pageSize)} bytes`,
    );
  }
  const header = headerView.value;
  const firstFreeblock = readU16BE(header, 1);
  const cellCount = readU16BE(header, 3);
  const contentField = readU16BE(header, 5);
  const fragmentedBytes = readU8(header, 7);
  if (!firstFreeblock.ok) return firstFreeblock;
  if (!cellCount.ok) return cellCount;
  if (!contentField.ok) return contentField;
  if (!fragmentedBytes.ok) return fragmentedBytes;
  let rightMostPointer: number | null = null;
  if (interior) {
    const rightMost = readU32BE(header, 8);
    if (!rightMost.ok) return rightMost;
    if (!childInRange(rightMost.value, pageCount)) {
      return notEstablished(
        "child_page_out_of_range",
        `page ${String(pageNumber)}: right-most pointer ${String(rightMost.value)} is outside 2 to ${String(pageCount)}`,
      );
    }
    rightMostPointer = rightMost.value;
  }

  // 2. Pointer array inside the page.
  const pointerArrayStart = headerOffset + headerSize;
  const pointerArrayEnd = pointerArrayStart + 2 * cellCount.value;
  if (pointerArrayEnd > pageSize) {
    return notEstablished(
      "btree_header_out_of_bounds",
      `page ${String(pageNumber)}: ${String(cellCount.value)} cell pointers end at ${String(pointerArrayEnd)}, beyond ${String(pageSize)} bytes`,
    );
  }

  // 3. Cells, in pointer-array order.
  const cells: TableCell[] = [];
  for (let index = 0; index < cellCount.value; index += 1) {
    const pointer = readU16BE(image, pointerArrayStart + 2 * index);
    if (!pointer.ok) return pointer;
    const offset = pointer.value;
    if (offset < pointerArrayEnd || offset >= u) {
      return notEstablished(
        "cell_pointer_out_of_bounds",
        `page ${String(pageNumber)}: cell ${String(index)} pointer ${String(offset)} is not from ${String(pointerArrayEnd)} to below U = ${String(u)}`,
      );
    }
    // The cell's container: from its offset to U.
    const container = subrange(image, offset, u - offset);
    if (!container.ok) return container;
    const cell = interior
      ? parseInteriorCell(container.value, index, offset, pageNumber, pageCount)
      : parseLeafCell(container.value, index, offset, pageNumber, u);
    if (!cell.ok) return cell;
    cells.push(cell.value);
  }

  // 4. Overlap, on a copy sorted by offset (touching is allowed).
  const byOffset = [...cells].sort((a, b) => a.offset - b.offset);
  for (let i = 1; i < byOffset.length; i += 1) {
    const previous = byOffset[i - 1];
    const next = byOffset[i];
    if (previous !== undefined && next !== undefined && previous.offset + previous.length > next.offset) {
      return notEstablished(
        "cells_overlap",
        `page ${String(pageNumber)}: cell ${String(previous.index)} (${String(previous.offset)}-${String(previous.offset + previous.length - 1)}) overlaps cell ${String(next.index)} at ${String(next.offset)}`,
      );
    }
  }

  // 5. Key order, in pointer-array order (strictly ascending, signed 64-bit).
  for (let i = 1; i < cells.length; i += 1) {
    const previous = cells[i - 1];
    const next = cells[i];
    if (previous !== undefined && next !== undefined && keyOf(previous) >= keyOf(next)) {
      return notEstablished(
        "keys_not_ascending",
        `page ${String(pageNumber)}: the key of cell ${String(i)} is not greater than the key of cell ${String(i - 1)}`,
      );
    }
  }

  const contentAreaStart = contentField.value === 0 ? 65536 : contentField.value;
  return established(
    Object.freeze({
      header: Object.freeze({
        pageNumber,
        headerOffset,
        pageType: pageType.value,
        headerSize,
        firstFreeblock: firstFreeblock.value,
        cellCount: cellCount.value,
        contentAreaStart,
        fragmentedBytes: fragmentedBytes.value,
        rightMostPointer,
        pointerArrayEnd,
      }),
      cells: Object.freeze(cells.map((cell) => Object.freeze(cell))),
    }),
  );
}

function keyOf(cell: TableCell): bigint {
  return cell.kind === "table-leaf" ? cell.rowid : cell.key;
}

/** A table leaf cell; `container` runs from the cell's offset to U. */
function parseLeafCell(
  container: Uint8Array,
  index: number,
  offset: number,
  pageNumber: number,
  u: number,
): Outcome<TableLeafCell> {
  const payloadSize = readNonNegativeVarint(container, 0);
  if (!payloadSize.ok) return payloadSize;
  const rowid = readVarint(container, payloadSize.value.length);
  if (!rowid.ok) return rowid;
  const headerLength = payloadSize.value.length + rowid.value.length;
  const { local, overflow } = localPayloadSize(payloadSize.value.value, u);
  const length = headerLength + local + (overflow ? 4 : 0);
  if (length > container.length) {
    return notEstablished(
      "cell_out_of_bounds",
      `page ${String(pageNumber)}: cell ${String(index)} at ${String(offset)} needs ${String(length)} bytes, beyond U = ${String(u)}`,
    );
  }
  let overflowPage: number | null = null;
  if (overflow) {
    const pointer = readU32BE(container, headerLength + local);
    if (!pointer.ok) return pointer;
    overflowPage = pointer.value;
  }
  return established({
    kind: "table-leaf",
    index,
    offset,
    length,
    payloadSize: payloadSize.value.value,
    rowid: rowid.value.value,
    localPayloadOffset: offset + headerLength,
    localPayloadLength: local,
    overflowPage,
  });
}

/** A table interior cell; `container` runs from the cell's offset to U. */
function parseInteriorCell(
  container: Uint8Array,
  index: number,
  offset: number,
  pageNumber: number,
  pageCount: number,
): Outcome<TableInteriorCell> {
  const leftChild = readU32BE(container, 0);
  if (!leftChild.ok) {
    return notEstablished(
      "cell_out_of_bounds",
      `page ${String(pageNumber)}: cell ${String(index)} at ${String(offset)} has no room for its 4-byte left child before U`,
    );
  }
  const key = readVarint(container, 4);
  if (!key.ok) return key;
  if (!childInRange(leftChild.value, pageCount)) {
    return notEstablished(
      "child_page_out_of_range",
      `page ${String(pageNumber)}: cell ${String(index)} left child ${String(leftChild.value)} is outside 2 to ${String(pageCount)}`,
    );
  }
  return established({
    kind: "table-interior",
    index,
    offset,
    length: 4 + key.value.length,
    leftChild: leftChild.value,
    key: key.value.value,
  });
}

/** Reads page p from a page source and parses it as a table B-tree page. */
export function readTableBtreePage(source: PageSource, pageNumber: number): Outcome<TableBtreePage> {
  const image = source.readPage(pageNumber);
  if (!image.ok) return image;
  return parseTableBtreePage(image.value.bytes(), {
    pageNumber,
    pageSize: source.pageSize,
    usableSize: source.header.usableSize,
    pageCount: source.databaseSize.pageCount,
  });
}
