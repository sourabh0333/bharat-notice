// Table B-tree page structure and cells (P-FI Revision 6 sections 1.6b,
// 1.7.2-1.7.6, 1.7a and the section 1.8 local-size formula), with the accepted
// clarifications of 2026-11-28 (key order in pointer-array order; overlap on a
// separate physically sorted copy; no content-area rejection rule).
// Synthetic in-memory pages only. Expected local sizes are worked out by hand
// in the comments, not computed with the module under test.
import { describe, test } from "node:test";
import assert from "node:assert/strict";

import {
  localPayloadSize,
  parseTableBtreePage,
  readTableBtreePage,
  tableBtreePageType,
  type PageContext,
  type TableBtreePage,
  type TableInteriorCell,
  type TableLeafCell,
} from "../src/btree.ts";
import { createPageSource } from "../src/page-source.ts";
import { buildMainFile, buildPage1 } from "./main-file-builder.ts";
import { buildWal } from "./wal-builder.ts";
import { concat, expectReason, expectValue } from "./helpers.ts";

const S = 512;
const N = 10;

/** SQLite varint encoding, written independently of src/varint.ts. */
function encodeVarint(value: bigint): Uint8Array {
  const v = BigInt.asUintN(64, value);
  if (v >> 56n !== 0n) {
    const out = new Uint8Array(9);
    out[8] = Number(v & 0xffn);
    let rest = v >> 8n;
    for (let i = 7; i >= 0; i -= 1) {
      out[i] = Number(rest & 0x7fn) | 0x80;
      rest >>= 7n;
    }
    return out;
  }
  const groups: number[] = [];
  let rest = v;
  do {
    groups.unshift(Number(rest & 0x7fn));
    rest >>= 7n;
  } while (rest > 0n);
  return Uint8Array.from(groups.map((g, i) => (i < groups.length - 1 ? g | 0x80 : g)));
}

function u32(value: number): Uint8Array {
  const bytes = new Uint8Array(4);
  new DataView(bytes.buffer).setUint32(0, value, false);
  return bytes;
}

/** A table leaf cell: payload size, rowid, `local` payload bytes, optional overflow page number. */
function leafCell(rowid: bigint, payloadSize: bigint, local: number, overflowPage?: number): Uint8Array {
  return concat(
    encodeVarint(payloadSize),
    encodeVarint(rowid),
    new Uint8Array(local).fill(0x6c),
    overflowPage === undefined ? new Uint8Array(0) : u32(overflowPage),
  );
}

/** A small local leaf cell of 10 bytes: P = 8, rowid < 128. */
function smallLeaf(rowid: number): Uint8Array {
  return leafCell(BigInt(rowid), 8n, 8);
}

function interiorCell(leftChild: number, key: bigint): Uint8Array {
  return concat(u32(leftChild), encodeVarint(key));
}

interface CellSpec {
  readonly offset: number;
  readonly bytes: Uint8Array;
}

interface PageSpec {
  readonly type: number;
  readonly pageNumber?: number;
  readonly pageSize?: number;
  readonly cells?: readonly CellSpec[];
  /** Pointer values to write (default: the cells' offsets, in order). */
  readonly pointers?: readonly number[];
  /** Cell count to write (default: the number of pointers). */
  readonly cellCount?: number;
  readonly rightMost?: number;
  /** Content-area field value (default: the lowest cell offset, or S). */
  readonly contentArea?: number;
  readonly firstFreeblock?: number;
  readonly fragmented?: number;
}

/** A synthetic B-tree page image of S bytes. */
function buildPage(spec: PageSpec): Uint8Array {
  const pageSize = spec.pageSize ?? S;
  const page = new Uint8Array(pageSize);
  const view = new DataView(page.buffer);
  const h = spec.pageNumber === 1 ? 100 : 0;
  const cells = spec.cells ?? [];
  const pointers = spec.pointers ?? cells.map((c) => c.offset);
  const interior = spec.type === 5 || spec.type === 2;
  const headerSize = interior ? 12 : 8;
  view.setUint8(h, spec.type);
  view.setUint16(h + 1, spec.firstFreeblock ?? 0, false);
  view.setUint16(h + 3, spec.cellCount ?? pointers.length, false);
  const lowest = cells.length === 0 ? pageSize : Math.min(...cells.map((c) => c.offset));
  const content = spec.contentArea ?? lowest;
  view.setUint16(h + 5, content === 65536 ? 0 : content, false);
  view.setUint8(h + 7, spec.fragmented ?? 0);
  if (interior) view.setUint32(h + 8, spec.rightMost ?? 2, false);
  pointers.forEach((p, i) => {
    const at = h + headerSize + 2 * i;
    if (at + 2 <= pageSize) view.setUint16(at, p, false);
  });
  for (const cell of cells) page.set(cell.bytes, cell.offset);
  return page;
}

function ctx(overrides: Partial<PageContext> = {}): PageContext {
  return { pageNumber: 2, pageSize: S, usableSize: S, pageCount: N, ...overrides };
}

function parse(page: Uint8Array, overrides: Partial<PageContext> = {}): TableBtreePage {
  return expectValue(parseTableBtreePage(page, ctx({ pageSize: page.length, usableSize: page.length, ...overrides })));
}

function reason(page: Uint8Array, overrides: Partial<PageContext> = {}): string {
  return expectReason(parseTableBtreePage(page, ctx({ pageSize: page.length, usableSize: page.length, ...overrides })));
}

function leaf(cell: TableBtreePage["cells"][number] | undefined): TableLeafCell {
  if (cell === undefined || cell.kind !== "table-leaf") throw new Error("expected a leaf cell");
  return cell;
}

function inner(cell: TableBtreePage["cells"][number] | undefined): TableInteriorCell {
  if (cell === undefined || cell.kind !== "table-interior") throw new Error("expected an interior cell");
  return cell;
}

describe("local payload size (section 1.8)", () => {
  // X = U - 35; M = floor((U - 12) * 32 / 255) - 23; K = M + ((P - M) mod (U - 4)).
  //   U = 512:   X = 477,   M = floor(16000/255) - 23 = 62 - 23 = 39
  //   U = 1000:  X = 965,   M = floor(31616/255) - 23 = 123 - 23 = 100
  //   U = 1024:  X = 989,   M = floor(32384/255) - 23 = 126 - 23 = 103
  //   U = 4096:  X = 4061,  M = floor(130688/255) - 23 = 512 - 23 = 489
  //   U = 65536: X = 65501, M = floor(2096768/255) - 23 = 8222 - 23 = 8199
  const cases: readonly [number, number, number, boolean][] = [
    [512, 477, 477, false], // P = X
    [512, 478, 39, true], // K = 39 + 439 = 478 > X, so M
    [512, 1000, 39, true], // K = 39 + (961 mod 508 = 453) = 492 > X, so M
    [512, 647, 139, true], // K = 39 + (608 mod 508 = 100) = 139 <= X
    [1000, 965, 965, false],
    [1000, 966, 100, true], // K = 100 + 866 = 966 > X, so M
    [1000, 1101, 105, true], // K = 100 + (1001 mod 996 = 5) = 105
    [1024, 989, 989, false],
    [1024, 990, 103, true], // K = 103 + 887 = 990 > X, so M
    [4096, 4061, 4061, false],
    [4096, 4062, 489, true], // K = 489 + 3573 = 4062 > X, so M
    [4096, 4591, 499, true], // K = 489 + (4102 mod 4092 = 10) = 499
    [65536, 65501, 65501, false],
    [65536, 65502, 8199, true], // K = 8199 + 57303 = 65502 > X, so M
  ];
  for (const [u, p, local, overflow] of cases) {
    test(`U = ${String(u)}, P = ${String(p)}: local ${String(local)}, overflow ${String(overflow)}`, () => {
      assert.deepEqual(localPayloadSize(BigInt(p), u), { local, overflow });
    });
  }
});

describe("page header (section 1.7.3)", () => {
  test("a leaf header: 8 bytes, every field recorded", () => {
    const page = parse(
      buildPage({ type: 13, cells: [{ offset: 500, bytes: smallLeaf(1) }], firstFreeblock: 300, fragmented: 3 }),
    );
    assert.deepEqual(page.header, {
      pageNumber: 2,
      headerOffset: 0,
      pageType: 13,
      headerSize: 8,
      firstFreeblock: 300,
      cellCount: 1,
      contentAreaStart: 500,
      fragmentedBytes: 3,
      rightMostPointer: null,
      pointerArrayEnd: 10,
    });
  });

  test("an interior header: 12 bytes, with the right-most pointer", () => {
    const page = parse(buildPage({ type: 5, cells: [{ offset: 500, bytes: interiorCell(3, 7n) }], rightMost: 9 }));
    assert.equal(page.header.headerSize, 12);
    assert.equal(page.header.rightMostPointer, 9);
    assert.equal(page.header.pointerArrayEnd, 14);
  });

  test("page 1: the B-tree header follows the 100-byte database header", () => {
    const page = parse(buildPage({ type: 13, pageNumber: 1, cells: [{ offset: 400, bytes: smallLeaf(1) }] }), {
      pageNumber: 1,
    });
    assert.equal(page.header.headerOffset, 100);
    assert.equal(page.header.pointerArrayEnd, 110);
    assert.equal(leaf(page.cells[0]).rowid, 1n);
  });

  test("B11: a content-area field of 0 is recorded as 65,536", () => {
    const page = parse(buildPage({ type: 13, cells: [{ offset: 500, bytes: smallLeaf(1) }], contentArea: 65536 }));
    assert.equal(page.header.contentAreaStart, 65536);
  });

  test("types 2 and 10 are index pages (unsupported); any type other than 2, 5, 10, 13 is invalid", () => {
    for (const type of [2, 10]) {
      assert.equal(reason(buildPage({ type })), "index_btree_page_unsupported", String(type));
      assert.equal(expectReason(tableBtreePageType(buildPage({ type }), 2)), "index_btree_page_unsupported");
    }
    for (const type of [0, 1, 3, 4, 6, 12, 14, 255]) {
      assert.equal(reason(buildPage({ type })), "invalid_btree_page_type", String(type));
    }
    assert.equal(expectValue(tableBtreePageType(buildPage({ type: 5 }), 2)), 5);
    assert.equal(expectValue(tableBtreePageType(buildPage({ type: 13, pageNumber: 1 }), 1)), 13);
  });

  test("a pointer array running past the page is Not established", () => {
    assert.equal(reason(buildPage({ type: 13, cellCount: 300 })), "btree_header_out_of_bounds");
    assert.equal(reason(buildPage({ type: 5, cellCount: 251 })), "btree_header_out_of_bounds");
  });

  test("0-cell pages are recorded: a leaf is valid; an interior page is structurally valid (D19 not decided here)", () => {
    assert.equal(parse(buildPage({ type: 13 })).header.cellCount, 0);
    const interior = parse(buildPage({ type: 5, rightMost: 4 }));
    assert.equal(interior.header.cellCount, 0);
    assert.equal(interior.header.rightMostPointer, 4);
  });

  test("the right-most pointer must lie from 2 to N", () => {
    for (const rightMost of [0, 1, N + 1]) {
      assert.equal(reason(buildPage({ type: 5, rightMost })), "child_page_out_of_range", String(rightMost));
    }
    for (const rightMost of [2, N]) assert.equal(parse(buildPage({ type: 5, rightMost })).header.rightMostPointer, rightMost);
  });

  test("an image that is not S bytes, or U above S, is an invalid argument", () => {
    const page = buildPage({ type: 13 });
    assert.equal(expectReason(parseTableBtreePage(page, ctx({ pageSize: 1024 }))), "invalid_argument");
    assert.equal(expectReason(parseTableBtreePage(page, ctx({ usableSize: 600 }))), "invalid_argument");
  });
});

describe("cell pointers and bounds (section 1.7a)", () => {
  test("B1: a pointer inside the page header", () => {
    assert.equal(reason(buildPage({ type: 13, pointers: [3] })), "cell_pointer_out_of_bounds");
  });

  test("B2: a pointer inside the pointer array", () => {
    // Two pointers: the array ends at 12; 11 lies inside it.
    assert.equal(
      reason(buildPage({ type: 13, cells: [{ offset: 500, bytes: smallLeaf(1) }], pointers: [500, 11] })),
      "cell_pointer_out_of_bounds",
    );
  });

  test("B3: a pointer exactly at the end of the pointer array is accepted", () => {
    const page = parse(buildPage({ type: 13, cells: [{ offset: 10, bytes: smallLeaf(1) }] }));
    assert.equal(page.cells[0]?.offset, 10);
  });

  test("B4: a pointer at U is Not established", () => {
    assert.equal(reason(buildPage({ type: 13, pointers: [S] })), "cell_pointer_out_of_bounds");
  });

  test("B5: a pointer at U - 1 passes the pointer check, then the cell cannot fit", () => {
    // Interior cell: no room for the 4-byte left child.
    assert.equal(reason(buildPage({ type: 5, pointers: [S - 1] })), "cell_out_of_bounds");
    // Leaf cell: its second varint (the rowid) would need a byte at U.
    assert.equal(reason(buildPage({ type: 13, pointers: [S - 1] })), "truncated_varint");
  });

  test("B6: a pointer in the reserved bytes (U <= pointer < S) is Not established", () => {
    // S = 512, 32 reserved bytes: U = 480.
    assert.equal(
      reason(buildPage({ type: 13, cells: [{ offset: 490, bytes: smallLeaf(1) }] }), { usableSize: 480 }),
      "cell_pointer_out_of_bounds",
    );
  });

  test("B7: on page 1, a pointer inside the 100-byte database header or the B-tree header", () => {
    for (const pointer of [50, 104]) {
      assert.equal(
        reason(buildPage({ type: 13, pageNumber: 1, pointers: [pointer] }), { pageNumber: 1 }),
        "cell_pointer_out_of_bounds",
        String(pointer),
      );
    }
  });

  test("B8: a varint running past U is truncated_varint", () => {
    // Payload-size varint 0x81 0x81 at U - 2: the third byte would be at U.
    assert.equal(
      reason(buildPage({ type: 13, cells: [{ offset: S - 2, bytes: Uint8Array.of(0x81, 0x81) }] })),
      "truncated_varint",
    );
  });

  test("B9: a leaf cell whose local payload runs past U is cell_out_of_bounds", () => {
    // P = 20 at offset 500: needs 1 + 1 + 20 = 22 bytes; only 12 remain.
    assert.equal(
      reason(buildPage({ type: 13, cells: [{ offset: 500, bytes: leafCell(1n, 20n, 10) }] })),
      "cell_out_of_bounds",
    );
  });

  test("B10: a valid cell before the recorded content-area start is accepted (no rule rejects it)", () => {
    const page = parse(buildPage({ type: 13, cells: [{ offset: 300, bytes: smallLeaf(1) }], contentArea: 400 }));
    assert.equal(page.header.contentAreaStart, 400);
    assert.equal(page.cells[0]?.offset, 300);
  });

  test("T1: touching cells (one ends where the next starts) are accepted", () => {
    const page = parse(
      buildPage({
        type: 13,
        cells: [
          { offset: 400, bytes: smallLeaf(1) },
          { offset: 410, bytes: smallLeaf(2) },
        ],
      }),
    );
    assert.equal(page.cells.length, 2);
  });

  test("T2: a one-byte overlap is cells_overlap", () => {
    assert.equal(
      reason(
        buildPage({
          type: 13,
          cells: [
            { offset: 400, bytes: smallLeaf(1) },
            { offset: 409, bytes: smallLeaf(2) },
          ],
        }),
      ),
      "cells_overlap",
    );
  });
});

describe("cell ordering and overlap (accepted clarification, 2026-11-28)", () => {
  test("O1: keys rising, offsets falling (the usual SQLite layout) is accepted", () => {
    const page = parse(
      buildPage({
        type: 13,
        cells: [
          { offset: 480, bytes: smallLeaf(1) },
          { offset: 460, bytes: smallLeaf(2) },
          { offset: 440, bytes: smallLeaf(3) },
        ],
      }),
    );
    assert.deepEqual(
      page.cells.map((c) => [c.index, c.offset, leaf(c).rowid]),
      [
        [0, 480, 1n],
        [1, 460, 2n],
        [2, 440, 3n],
      ],
    );
  });

  test("O2: keys rising with offsets in a mixed order is accepted; cells stay in array order", () => {
    const page = parse(
      buildPage({
        type: 13,
        cells: [
          { offset: 440, bytes: smallLeaf(1) },
          { offset: 480, bytes: smallLeaf(2) },
          { offset: 460, bytes: smallLeaf(3) },
        ],
      }),
    );
    assert.deepEqual(
      page.cells.map((c) => c.offset),
      [440, 480, 460],
    );
  });

  test("O3: offsets rising but keys falling in array order is keys_not_ascending", () => {
    assert.equal(
      reason(
        buildPage({
          type: 13,
          cells: [
            { offset: 440, bytes: smallLeaf(3) },
            { offset: 460, bytes: smallLeaf(2) },
            { offset: 480, bytes: smallLeaf(1) },
          ],
        }),
      ),
      "keys_not_ascending",
    );
  });

  test("O4: two equal keys is keys_not_ascending", () => {
    assert.equal(
      reason(
        buildPage({
          type: 13,
          cells: [
            { offset: 440, bytes: smallLeaf(5) },
            { offset: 460, bytes: smallLeaf(5) },
          ],
        }),
      ),
      "keys_not_ascending",
    );
  });

  test("O5: two pointers to the same offset is cells_overlap (overlap is checked before key order)", () => {
    assert.equal(
      reason(buildPage({ type: 13, cells: [{ offset: 460, bytes: smallLeaf(1) }], pointers: [460, 460] })),
      "cells_overlap",
    );
  });

  test("O6: overlapping cells whose array order differs from their physical order", () => {
    // Array order: [470 (key 1), 462 (key 2)]. The cell at 462 (462-471) is
    // written first; the cell at 470 then overwrites two of its payload bytes,
    // so both cells still parse and only the overlap is wrong.
    assert.equal(
      reason(
        buildPage({
          type: 13,
          cells: [
            { offset: 462, bytes: smallLeaf(2) },
            { offset: 470, bytes: smallLeaf(1) },
          ],
          pointers: [470, 462],
        }),
      ),
      "cells_overlap",
    );
  });

  test("O7: interior page: rising keys with mixed offsets accepted; the right-most pointer is separate", () => {
    const cells = [
      { offset: 480, bytes: interiorCell(3, 10n) },
      { offset: 470, bytes: interiorCell(4, 20n) },
      { offset: 490, bytes: interiorCell(5, 30n) },
    ];
    const page = parse(buildPage({ type: 5, cells, rightMost: 6 }));
    assert.deepEqual(
      page.cells.map((c) => [inner(c).leftChild, inner(c).key]),
      [
        [3, 10n],
        [4, 20n],
        [5, 30n],
      ],
    );
    assert.equal(page.header.rightMostPointer, 6);
    const outOfOrder = [
      { offset: 480, bytes: interiorCell(3, 10n) },
      { offset: 470, bytes: interiorCell(4, 30n) },
      { offset: 490, bytes: interiorCell(5, 20n) },
    ];
    assert.equal(reason(buildPage({ type: 5, cells: outOfOrder, rightMost: 6 })), "keys_not_ascending");
  });
});

describe("leaf cells (sections 1.7.5, 1.7.7 and 1.8)", () => {
  test("P = X: the payload is entirely local, with no overflow page number", () => {
    // S = U = 512, X = 477: 2-byte payload varint + 1-byte rowid + 477 = 480 bytes.
    const cell = leaf(parse(buildPage({ type: 13, cells: [{ offset: 20, bytes: leafCell(1n, 477n, 477) }] })).cells[0]);
    assert.deepEqual(
      { ...cell },
      {
        kind: "table-leaf",
        index: 0,
        offset: 20,
        length: 480,
        payloadSize: 477n,
        rowid: 1n,
        localPayloadOffset: 23,
        localPayloadLength: 477,
        overflowPage: null,
      },
    );
  });

  test("P = X + 1: M bytes local, then the overflow page number, recorded but not checked", () => {
    // P = 478 -> local 39 (see the local-size table); the page number 99 > N is not checked here.
    const cell = leaf(parse(buildPage({ type: 13, cells: [{ offset: 400, bytes: leafCell(1n, 478n, 39, 99) }] })).cells[0]);
    assert.equal(cell.localPayloadLength, 39);
    assert.equal(cell.length, 2 + 1 + 39 + 4);
    assert.equal(cell.overflowPage, 99);
  });

  test("K <= X: the local size is K", () => {
    // P = 647 -> local 139.
    const cell = leaf(parse(buildPage({ type: 13, cells: [{ offset: 300, bytes: leafCell(1n, 647n, 139, 3) }] })).cells[0]);
    assert.equal(cell.localPayloadLength, 139);
    assert.equal(cell.overflowPage, 3);
  });

  test("a negative payload size (the 9-byte -1 varint) is negative_varint_field", () => {
    assert.equal(
      reason(buildPage({ type: 13, cells: [{ offset: 400, bytes: concat(encodeVarint(-1n), encodeVarint(1n)) }] })),
      "negative_varint_field",
    );
  });

  test("a 9-byte negative rowid (-2) and a large rowid (2^62) are decoded as signed 64-bit values", () => {
    const page = parse(
      buildPage({
        type: 13,
        cells: [
          { offset: 400, bytes: leafCell(-2n, 4n, 4) },
          { offset: 440, bytes: leafCell(2n ** 62n, 4n, 4) },
        ],
      }),
    );
    assert.deepEqual(
      page.cells.map((c) => leaf(c).rowid),
      [-2n, 2n ** 62n],
    );
  });
});

describe("interior cells (sections 1.7.5 and 1.7a)", () => {
  test("left children must lie from 2 to N", () => {
    for (const child of [0, 1, N + 1]) {
      assert.equal(
        reason(buildPage({ type: 5, cells: [{ offset: 500, bytes: interiorCell(child, 5n) }] })),
        "child_page_out_of_range",
        String(child),
      );
    }
    for (const child of [2, N]) {
      assert.equal(
        inner(parse(buildPage({ type: 5, cells: [{ offset: 500, bytes: interiorCell(child, 5n) }] })).cells[0]).leftChild,
        child,
      );
    }
  });

  test("a key varint running past U is truncated_varint", () => {
    // Left child at U - 5 .. U - 2; key byte 0x81 at U - 1 needs another byte at U.
    assert.equal(
      reason(buildPage({ type: 5, cells: [{ offset: S - 5, bytes: concat(u32(3), Uint8Array.of(0x81)) }] })),
      "truncated_varint",
    );
  });

  test("a negative key is a valid signed 64-bit key", () => {
    // -5 is a 9-byte varint: the first cell is 13 bytes (480-492).
    const cells = [
      { offset: 480, bytes: interiorCell(3, -5n) },
      { offset: 495, bytes: interiorCell(4, 7n) },
    ];
    assert.deepEqual(
      parse(buildPage({ type: 5, cells })).cells.map((c) => inner(c).key),
      [-5n, 7n],
    );
  });
});

describe("results", () => {
  test("results hold no page bytes and are frozen", () => {
    const page = parse(
      buildPage({ type: 13, cells: [{ offset: 400, bytes: leafCell(1n, 478n, 39, 7) }] }),
    );
    const values = [
      ...Object.values(page.header),
      ...page.cells.flatMap((c) => Object.values(c)),
    ];
    assert.equal(values.some((v) => v instanceof Uint8Array), false);
    assert.equal(Object.isFrozen(page), true);
    assert.equal(Object.isFrozen(page.header), true);
    assert.equal(Object.isFrozen(page.cells), true);
    for (const cell of page.cells) assert.equal(Object.isFrozen(cell), true);
  });
});

describe("page source: page 1's B-tree type (section 1.6b; D2 unchanged)", () => {
  function mainWithPage1Type(type: number): Uint8Array {
    const main = buildMainFile({ pages: 10 });
    main[100] = type;
    return main;
  }

  test("the builder's page 1 is an empty table leaf, read through the page source", () => {
    const source = expectValue(createPageSource(buildMainFile({ pages: 10 }), null));
    const page = expectValue(readTableBtreePage(source, 1));
    assert.equal(page.header.headerOffset, 100);
    assert.equal(page.header.pageType, 13);
    assert.equal(page.cells.length, 0);
  });

  test("a selected page 1 of type 2, 10 or another value is Not established; type 5 passes the type check", () => {
    assert.equal(expectReason(createPageSource(mainWithPage1Type(2), null)), "index_btree_page_unsupported");
    assert.equal(expectReason(createPageSource(mainWithPage1Type(10), null)), "index_btree_page_unsupported");
    assert.equal(expectReason(createPageSource(mainWithPage1Type(4), null)), "invalid_btree_page_type");
    assert.equal(expectValue(createPageSource(mainWithPage1Type(5), null)).pageSize, S);
  });

  test("the type is checked on the selected page 1: a committed WAL page 1 decides", () => {
    const validWalPage1 = buildWal({ pageSize: S, frames: [{ pageNumber: 1, commitSize: 10, data: buildPage1({ pages: 10 }) }] });
    assert.equal(expectValue(createPageSource(mainWithPage1Type(4), validWalPage1)).commitBoundary, 1);
    const invalidPage1 = buildPage1({ pages: 10 });
    invalidPage1[100] = 10;
    const invalidWalPage1 = buildWal({ pageSize: S, frames: [{ pageNumber: 1, commitSize: 10, data: invalidPage1 }] });
    assert.equal(
      expectReason(createPageSource(buildMainFile({ pages: 10 }), invalidWalPage1)),
      "index_btree_page_unsupported",
    );
  });

  test("readTableBtreePage passes page-source failures through", () => {
    const source = expectValue(createPageSource(buildMainFile({ pages: 10 }), null));
    assert.equal(expectReason(readTableBtreePage(source, 11)), "page_beyond_database_size");
    assert.equal(expectReason(readTableBtreePage(source, 0)), "invalid_argument");
    // Page 2 of the builder holds filler, not a B-tree header.
    assert.equal(expectReason(readTableBtreePage(source, 2)).length > 0, true);
  });
});
