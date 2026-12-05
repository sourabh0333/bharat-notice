import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { readOverflowChain, type OverflowChain } from "../src/overflow.ts";
import { createPageSource, type PageSource } from "../src/page-source.ts";
import { readTableBtreePage, type TableLeafCell } from "../src/btree.ts";
import { expectReason, expectValue } from "./helpers.ts";
import {
  buildOverflowDatabase,
  expectedPayload,
  wellFormedChain,
  writeOverflowPage,
  type OverflowDatabaseSpec,
} from "./overflow-builder.ts";
import { buildWal } from "./wal-builder.ts";

// Hand-computed Revision 6 section 1.8 values for U = 512:
// X = 477, M = floor(500 * 32 / 255) - 23 = 62 - 23 = 39, U - 4 = 508.
//   P = 478:  K = 39 + 439 = 478 > X  -> local 39,  overflow 439  (1 page: 439)
//   P = 547:  K = 39 + 0   = 39  <= X -> local 39,  overflow 508  (1 page: 508)
//   P = 985:  K = 39 + 438 = 477 <= X -> local 477, overflow 508  (1 page: 508)
//   P = 1000: K = 39 + 453 = 492 > X  -> local 39,  overflow 961  (2 pages: 508, 453)
//   P = 2521: K = 39 + 450 = 489 > X  -> local 39,  overflow 2482 (5 pages: 4 x 508, 450)
const U = 512;

function sourceOf(spec: OverflowDatabaseSpec): PageSource {
  return expectValue(createPageSource(buildOverflowDatabase(spec), null));
}

/** Leaf page 2 with one cell, parsed by src/btree.ts, then its chain. */
function parsedChain(
  payloadSize: number,
  localLength: number,
  pages: readonly number[],
  pageCount: number,
): { readonly source: PageSource; readonly cell: TableLeafCell; readonly chain: OverflowChain } {
  const source = sourceOf({
    pageCount,
    cells: [{ rowid: 42n, payloadSize, localLength, firstOverflowPage: pages[0] ?? null }],
    overflowPages: pages.length === 0 ? {} : wellFormedChain(0, payloadSize, localLength, pages, U),
  });
  const cell = expectValue(readTableBtreePage(source, 2)).cells[0];
  if (cell === undefined || cell.kind !== "table-leaf") throw new Error("no leaf cell");
  assert.equal(cell.localPayloadLength, localLength, "the parser's local size equals the hand-computed one");
  return { source, cell, chain: expectValue(readOverflowChain(source, 2, cell)) };
}

/** Joins the payload pieces from page images (test-side reassembly; src returns no bytes). */
function reassemble(source: PageSource, chain: OverflowChain): Uint8Array {
  const out = new Uint8Array(chain.payloadSize);
  for (const segment of chain.segments) {
    const image = expectValue(source.readPage(segment.pageNumber)).bytes();
    out.set(image.subarray(segment.pageOffset, segment.pageOffset + segment.length), segment.payloadStart);
  }
  return out;
}

/** A cell object for walker-only tests (the walker never reads the leaf page). */
function cellLiteral(payloadSize: bigint, localLength: number, overflowPage: number | null): TableLeafCell {
  return {
    kind: "table-leaf",
    index: 3,
    offset: 400,
    length: 0,
    payloadSize,
    rowid: -7n,
    localPayloadOffset: 410,
    localPayloadLength: localLength,
    overflowPage,
  };
}

/** A database whose leaf page 2 is empty and whose overflow pages are given. */
function pagesOnly(pageCount: number, overflowPages: OverflowDatabaseSpec["overflowPages"], pageSize = 512): PageSource {
  return sourceOf({ pageSize, pageCount, cells: [], overflowPages });
}

describe("overflow chain: valid chains through the B-tree parser", () => {
  test("P = 478: local 39, one partial page of 439 bytes", () => {
    const { source, chain } = parsedChain(478, 39, [3], 3);
    assert.equal(chain.requiredPages, 1);
    assert.deepEqual(chain.pages.map((p) => [p.pageNumber, p.contentLength, p.nextPage]), [[3, 439, 0]]);
    assert.equal(chain.overflowLength, 439);
    assert.deepEqual(reassemble(source, chain), expectedPayload(0, 478));
  });

  test("P = 547: exactly one full page", () => {
    const { source, chain } = parsedChain(547, 39, [3], 3);
    assert.deepEqual(chain.pages.map((p) => p.contentLength), [508]);
    assert.deepEqual(reassemble(source, chain), expectedPayload(0, 547));
  });

  test("P = 985 (K = X): local 477, one full page", () => {
    const { source, chain } = parsedChain(985, 477, [3], 3);
    assert.equal(chain.localLength, 477);
    assert.deepEqual(chain.pages.map((p) => p.contentLength), [508]);
    assert.deepEqual(reassemble(source, chain), expectedPayload(0, 985));
  });

  test("P = 1000: two pages, 508 and 453", () => {
    const { source, chain } = parsedChain(1000, 39, [3, 4], 4);
    assert.deepEqual(chain.pages.map((p) => [p.pageNumber, p.sequence, p.contentLength, p.payloadStart, p.nextPage]), [
      [3, 1, 508, 39, 4],
      [4, 2, 453, 547, 0],
    ]);
    assert.deepEqual(reassemble(source, chain), expectedPayload(0, 1000));
  });

  test("P = 2521: five pages, not in numeric order (9, 3, 7, 5, 4)", () => {
    const { source, chain } = parsedChain(2521, 39, [9, 3, 7, 5, 4], 9);
    assert.deepEqual(chain.pages.map((p) => p.pageNumber), [9, 3, 7, 5, 4]);
    assert.deepEqual(chain.pages.map((p) => p.contentLength), [508, 508, 508, 508, 450]);
    assert.deepEqual(reassemble(source, chain), expectedPayload(0, 2521));
  });

  test("a cell with no overflow: empty chain, one local piece", () => {
    const { chain, cell } = parsedChain(100, 100, [], 2);
    assert.equal(chain.requiredPages, 0);
    assert.deepEqual(chain.pages, []);
    assert.deepEqual(chain.segments, [{ kind: "local", pageNumber: 2, pageOffset: cell.localPayloadOffset, length: 100, payloadStart: 0 }]);
  });

  test("reserved bytes: U = 480, content is U - 4 = 476 bytes per page; the reserved tail is not read", () => {
    // U = 480: X = 445, M = floor(468 * 32 / 255) - 23 = 58 - 23 = 35, U - 4 = 476.
    // P = 1000: K = 35 + (965 mod 476) = 35 + 13 = 48 <= X -> local 48, overflow 952 (2 pages of 476).
    const usable = 480;
    const source = sourceOf({
      pageCount: 4,
      reservedBytes: 32,
      cells: [{ rowid: 1n, payloadSize: 1000, localLength: 48, firstOverflowPage: 3 }],
      overflowPages: wellFormedChain(0, 1000, 48, [3, 4], usable),
    });
    assert.equal(source.header.usableSize, usable);
    const cell = expectValue(readTableBtreePage(source, 2)).cells[0];
    if (cell === undefined || cell.kind !== "table-leaf") throw new Error("no leaf cell");
    assert.equal(cell.localPayloadLength, 48);
    const chain = expectValue(readOverflowChain(source, 2, cell));
    assert.deepEqual(chain.pages.map((p) => p.contentLength), [476, 476]);
    assert.deepEqual(reassemble(source, chain), expectedPayload(0, 1000));
  });
});

describe("overflow chain: pages selected from the WAL", () => {
  test("a committed frame replaces a broken main-file page; an uncommitted frame is ignored", () => {
    // Main file: page 4 (last page) has a non-zero next pointer, so the main-file chain is too long.
    const spec: OverflowDatabaseSpec = {
      pageCount: 5,
      cells: [{ rowid: 1n, payloadSize: 1000, localLength: 39, firstOverflowPage: 3 }],
      overflowPages: { 3: { next: 4, cell: 0, payloadStart: 39, contentLength: 508 }, 4: { next: 5, cell: 0, payloadStart: 547, contentLength: 453 } },
    };
    const main = buildOverflowDatabase(spec);
    const fixedPage4 = new Uint8Array(512);
    writeOverflowPage(fixedPage4, { next: 0, cell: 0, payloadStart: 547, contentLength: 453 }, 512);
    const brokenPage3 = new Uint8Array(512);
    writeOverflowPage(brokenPage3, { next: 0, cell: 0, payloadStart: 39, contentLength: 508 }, 512);
    const wal = buildWal({ pageSize: 512, frames: [{ pageNumber: 4, commitSize: 5, data: fixedPage4 }, { pageNumber: 3, data: brokenPage3 }] });

    const mainOnly = expectValue(createPageSource(main, null));
    const mainCell = expectValue(readTableBtreePage(mainOnly, 2)).cells[0];
    if (mainCell === undefined || mainCell.kind !== "table-leaf") throw new Error("no leaf cell");
    assert.equal(expectReason(readOverflowChain(mainOnly, 2, mainCell)), "overflow_chain_too_long");

    const withWal = expectValue(createPageSource(main, wal));
    assert.equal(withWal.commitBoundary, 1);
    const cell = expectValue(readTableBtreePage(withWal, 2)).cells[0];
    if (cell === undefined || cell.kind !== "table-leaf") throw new Error("no leaf cell");
    const chain = expectValue(readOverflowChain(withWal, 2, cell));
    assert.deepEqual(chain.pages.map((p) => [p.pageNumber, p.nextPage]), [[3, 4], [4, 0]]);
    assert.deepEqual(reassemble(withWal, chain), expectedPayload(0, 1000));
  });
});

describe("overflow chain: pointer and sizes must agree", () => {
  const source = pagesOnly(4, wellFormedChain(3, 1000, 39, [3, 4], U));

  test("an overflow pointer with P equal to the local length is refused (no zero-page chain)", () => {
    assert.equal(expectReason(readOverflowChain(source, 2, cellLiteral(39n, 39, 3))), "invalid_argument");
  });

  test("an overflow pointer with P below the local length is refused", () => {
    assert.equal(expectReason(readOverflowChain(source, 2, cellLiteral(30n, 39, 3))), "invalid_argument");
  });

  test("no overflow pointer with P different from the local length is refused", () => {
    assert.equal(expectReason(readOverflowChain(source, 2, cellLiteral(40n, 39, null))), "invalid_argument");
  });

  test("a leaf page outside 1 to N is refused", () => {
    assert.equal(expectReason(readOverflowChain(source, 0, cellLiteral(1000n, 39, 3))), "invalid_argument");
    assert.equal(expectReason(readOverflowChain(source, 5, cellLiteral(1000n, 39, 3))), "invalid_argument");
  });

  test("the walker uses the cell's local length (it does not read the leaf page)", () => {
    const chain = expectValue(readOverflowChain(source, 2, cellLiteral(1000n, 39, 3)));
    assert.deepEqual(chain.pages.map((p) => p.contentLength), [508, 453]);
  });
});

describe("overflow chain: payload-size bound (G1: P - local <= (N - 1) * (U - 4))", () => {
  test("R = N - 1 is accepted (leaf page 1, overflow pages 2 to N)", () => {
    // N = 4: at most 3 pages; P - local = 3 * 508 = 1524.
    const source = pagesOnly(4, wellFormedChain(3, 1563, 39, [2, 3, 4], U));
    const chain = expectValue(readOverflowChain(source, 1, cellLiteral(1563n, 39, 2)));
    assert.equal(chain.requiredPages, 3);
  });

  test("one byte more is payload_size_exceeds_bound, before any page is read", () => {
    const source = pagesOnly(4, {});
    assert.equal(expectReason(readOverflowChain(source, 1, cellLiteral(1564n, 39, 2))), "payload_size_exceeds_bound");
  });

  test("a payload size beyond 2^53 is refused in bigint", () => {
    const source = pagesOnly(4, {});
    assert.equal(expectReason(readOverflowChain(source, 1, cellLiteral(1n << 60n, 39, 2))), "payload_size_exceeds_bound");
  });

  test("the last page may hold exactly 1 byte (accepted by the walker)", () => {
    // Not reachable with section 1.8 local sizes; a cell literal sets local = 39, P = 39 + 508 + 1.
    const source = pagesOnly(4, wellFormedChain(3, 548, 39, [3, 4], U));
    const chain = expectValue(readOverflowChain(source, 2, cellLiteral(548n, 39, 3)));
    assert.deepEqual(chain.pages.map((p) => p.contentLength), [508, 1]);
  });
});

describe("overflow chain: invalid page references", () => {
  for (const [label, first] of [
    ["0", 0],
    ["1", 1],
    ["N + 1", 5],
    ["0xFFFFFFFF", 0xffffffff],
  ] as const) {
    test(`first pointer ${label}`, () => {
      const source = pagesOnly(4, {});
      assert.equal(expectReason(readOverflowChain(source, 2, cellLiteral(1000n, 39, first))), "overflow_page_out_of_range");
    });
  }

  test("a mid-chain pointer above N", () => {
    const source = pagesOnly(4, { 3: { next: 9, cell: 3, payloadStart: 39, contentLength: 508 } });
    assert.equal(expectReason(readOverflowChain(source, 2, cellLiteral(1000n, 39, 3))), "overflow_page_out_of_range");
  });

  test("a page within N that cannot be obtained", () => {
    const bytes = buildOverflowDatabase({ pageCount: 5, cells: [], overflowPages: { 3: { next: 5, cell: 3, payloadStart: 39, contentLength: 508 } } });
    const source = expectValue(createPageSource(bytes.subarray(0, 4 * 512), null));
    assert.equal(source.databaseSize.pageCount, 5);
    assert.equal(expectReason(readOverflowChain(source, 2, cellLiteral(1000n, 39, 3))), "page_not_obtainable");
  });
});

describe("overflow chain: cycles within one chain", () => {
  test("a page pointing to itself", () => {
    const source = pagesOnly(4, { 3: { next: 3, cell: 3, payloadStart: 39, contentLength: 508 } });
    assert.equal(expectReason(readOverflowChain(source, 2, cellLiteral(1000n, 39, 3))), "overflow_chain_cycle");
  });

  test("A -> B -> A", () => {
    const source = pagesOnly(4, {
      3: { next: 4, cell: 3, payloadStart: 39, contentLength: 508 },
      4: { next: 3, cell: 3, payloadStart: 547, contentLength: 508 },
    });
    assert.equal(expectReason(readOverflowChain(source, 2, cellLiteral(39n + 3n * 508n, 39, 3))), "overflow_chain_cycle");
  });

  test("a later page pointing back to the first", () => {
    const source = pagesOnly(6, {
      3: { next: 4, cell: 3, payloadStart: 39, contentLength: 508 },
      4: { next: 5, cell: 3, payloadStart: 547, contentLength: 508 },
      5: { next: 3, cell: 3, payloadStart: 1055, contentLength: 508 },
    });
    assert.equal(expectReason(readOverflowChain(source, 2, cellLiteral(39n + 4n * 508n, 39, 3))), "overflow_chain_cycle");
  });
});

describe("overflow chain: truncated and over-long chains", () => {
  test("a next pointer of 0 before the required pages", () => {
    const source = pagesOnly(4, { 3: { next: 0, cell: 3, payloadStart: 39, contentLength: 508 } });
    assert.equal(expectReason(readOverflowChain(source, 2, cellLiteral(1000n, 39, 3))), "overflow_chain_too_short");
  });

  test("a file cut short in the middle of a chain", () => {
    const bytes = buildOverflowDatabase({ pageCount: 5, cells: [], overflowPages: wellFormedChain(3, 1000, 39, [3, 5], U) });
    const source = expectValue(createPageSource(bytes.subarray(0, 4 * 512), null));
    assert.equal(expectReason(readOverflowChain(source, 2, cellLiteral(1000n, 39, 3))), "page_not_obtainable");
  });

  for (const [label, next] of [
    ["above N", 9],
    ["within N but beyond the file", 6],
    ["a valid page", 4],
  ] as const) {
    test(`a non-zero final pointer to ${label} is too long, and the page it names is not read`, () => {
      const bytes = buildOverflowDatabase({
        pageCount: 6,
        cells: [],
        overflowPages: {
          3: { next, cell: 3, payloadStart: 39, contentLength: 439 },
          4: { next: 0, cell: 3, payloadStart: 0, contentLength: 10 },
        },
      });
      const source = expectValue(createPageSource(bytes.subarray(0, 5 * 512), null));
      assert.equal(expectReason(readOverflowChain(source, 2, cellLiteral(478n, 39, 3))), "overflow_chain_too_long");
    });
  }
});

describe("overflow chain: results", () => {
  test("owner, role and sequence on every page; pieces cover 0 to P exactly", () => {
    const source = pagesOnly(5, wellFormedChain(3, 1563, 39, [4, 3, 5], U));
    const cell = cellLiteral(1563n, 39, 4);
    const chain = expectValue(readOverflowChain(source, 2, cell));
    const owner = { leafPage: 2, cellIndex: 3, cellOffset: 400, rowid: -7n };
    assert.deepEqual(chain.owner, owner);
    chain.pages.forEach((page, i) => {
      assert.equal(page.role, "overflow");
      assert.equal(page.sequence, i + 1);
      assert.deepEqual(page.owner, owner);
    });
    let cursor = 0;
    for (const segment of chain.segments) {
      assert.equal(segment.payloadStart, cursor);
      cursor += segment.length;
    }
    assert.equal(cursor, 1563);
    assert.deepEqual(chain.segments.map((s) => [s.kind, s.pageNumber, s.pageOffset]), [
      ["local", 2, 410],
      ["overflow", 4, 4],
      ["overflow", 3, 4],
      ["overflow", 5, 4],
    ]);
  });

  test("results are frozen and hold no byte arrays", () => {
    const source = pagesOnly(4, wellFormedChain(3, 1000, 39, [3, 4], U));
    const chain = expectValue(readOverflowChain(source, 2, cellLiteral(1000n, 39, 3)));
    const visit = (value: unknown): void => {
      assert.equal(value instanceof Uint8Array, false);
      if (value !== null && typeof value === "object") {
        assert.equal(Object.isFrozen(value), true);
        for (const inner of Object.values(value)) visit(inner);
      }
    };
    visit(chain);
  });

  test("failure details give page numbers and counts, not payload content", () => {
    const source = pagesOnly(4, { 3: { next: 0, cell: 3, payloadStart: 39, contentLength: 508 } });
    const result = readOverflowChain(source, 2, cellLiteral(1000n, 39, 3));
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(/^page 2 cell 3: overflow page 3 \(1 of 2\) has next pointer 0$/.test(result.detail), true);
  });
});
