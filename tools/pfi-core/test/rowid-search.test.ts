import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { searchRowid, type RowidSearchResult } from "../src/rowid-search.ts";
import { createPageSource, type PageSource } from "../src/page-source.ts";
import { expectReason, expectValue, hex } from "./helpers.ts";
import {
  buildTableTreeDatabase,
  encodeVarint,
  writeTablePage,
  type TableTreeSpec,
  type TreePageSpec,
} from "./table-tree-builder.ts";
import { buildWal } from "./wal-builder.ts";

const INT64_MIN = -(1n << 63n);
const INT64_MAX = (1n << 63n) - 1n;
const P40 = 1n << 40n;

function source(spec: TableTreeSpec): PageSource {
  return expectValue(createPageSource(buildTableTreeDatabase(spec), null));
}

function found(src: PageSource, root: number, rowid: bigint): RowidSearchResult {
  const result = expectValue(searchRowid(src, root, rowid));
  assert.equal(result.cell.rowid, rowid);
  assert.equal(result.leafPage, result.path[result.path.length - 1]);
  assert.equal(result.steps.length, result.path.length);
  return result;
}

const leaf = (...rowids: bigint[]): TreePageSpec => ({ kind: "leaf", rowids });
const interior = (cells: [number, bigint][], rightMost: number): TreePageSpec => ({
  kind: "interior",
  cells: cells.map(([child, key]) => ({ child, key })),
  rightMost,
});

/** Two levels: root 2 with keys 10 and 20; leaves 3, 4 and 5 (right-most). */
const TWO_LEVEL: TableTreeSpec = {
  pageCount: 5,
  pages: {
    2: interior([[3, 10n], [4, 20n]], 5),
    3: leaf(1n, 5n, 10n),
    4: leaf(11n, 15n, 20n),
    5: leaf(21n, 30n),
  },
};

/** Three levels with negative, zero, large and 9-byte rowids and keys. */
const THREE_LEVEL: TableTreeSpec = {
  pageCount: 8,
  pages: {
    2: interior([[3, -2n]], 4),
    3: interior([[5, -1000n]], 6),
    4: interior([[7, P40]], 8),
    5: leaf(INT64_MIN, -1000n),
    6: leaf(-999n, -2n),
    7: leaf(-1n, 0n, P40),
    8: leaf(P40 + 1n, INT64_MAX),
  },
};

describe("test builder: independent varint encoder", () => {
  test("encodes the Revision 6 vectors", () => {
    assert.deepEqual(encodeVarint(0n), hex("00"));
    assert.deepEqual(encodeVarint(127n), hex("7F"));
    assert.deepEqual(encodeVarint(128n), hex("81 00"));
    assert.deepEqual(encodeVarint(-1n), hex("FF FF FF FF FF FF FF FF FF"));
    assert.deepEqual(encodeVarint(INT64_MAX), hex("BF FF FF FF FF FF FF FF FF"));
    assert.deepEqual(encodeVarint(INT64_MIN), hex("C0 80 80 80 80 80 80 80 00"));
    assert.deepEqual(encodeVarint(-2n), hex("FF FF FF FF FF FF FF FF FE"));
  });
});

describe("rowid search: found rows and routing", () => {
  const src = source(TWO_LEVEL);

  test("every rowid is found on its leaf, through the root", () => {
    const expected: [bigint, number][] = [
      [1n, 3], [5n, 3], [10n, 3], [11n, 4], [15n, 4], [20n, 4], [21n, 5], [30n, 5],
    ];
    for (const [rowid, leafPage] of expected) {
      const result = found(src, 2, rowid);
      assert.deepEqual(result.path, [2, leafPage]);
      assert.equal(result.rootPage, 2);
    }
  });

  test("equality goes to the left child, with bounds (K(i-1), Ki]", () => {
    const ten = found(src, 2, 10n);
    assert.deepEqual(ten.steps[0], {
      pageNumber: 2, pageType: 5, cellCount: 2, lowerBound: null, upperBound: null, chosenIndex: 0, childPage: 3,
    });
    assert.deepEqual([ten.steps[1]?.lowerBound, ten.steps[1]?.upperBound], [null, 10n]);
    assert.equal(ten.steps[1]?.chosenIndex, 2);
    assert.equal(ten.steps[1]?.childPage, null);

    const twenty = found(src, 2, 20n);
    assert.equal(twenty.steps[0]?.chosenIndex, 1);
    assert.deepEqual([twenty.steps[1]?.lowerBound, twenty.steps[1]?.upperBound], [10n, 20n]);
  });

  test("a rowid above the last key goes to the right-most pointer, with bounds (Kn, upper]", () => {
    const result = found(src, 2, 21n);
    assert.equal(result.steps[0]?.chosenIndex, 2);
    assert.equal(result.steps[0]?.childPage, 5);
    assert.deepEqual([result.steps[1]?.lowerBound, result.steps[1]?.upperBound], [20n, null]);
  });

  test("the found cell is the parsed leaf cell (offsets, payload size), with no page bytes", () => {
    const result = found(src, 2, 15n);
    assert.equal(result.cell.kind, "table-leaf");
    assert.equal(result.cell.index, 1);
    assert.equal(result.cell.payloadSize, 4n);
    assert.equal(result.cell.overflowPage, null);
  });

  test("three levels: signed 64-bit routing of negative, zero, large and 9-byte rowids", () => {
    const deep = source(THREE_LEVEL);
    const expected: [bigint, number[]][] = [
      [INT64_MIN, [2, 3, 5]],
      [-1000n, [2, 3, 5]],
      [-999n, [2, 3, 6]],
      [-2n, [2, 3, 6]],
      [-1n, [2, 4, 7]],
      [0n, [2, 4, 7]],
      [P40, [2, 4, 7]],
      [P40 + 1n, [2, 4, 8]],
      [INT64_MAX, [2, 4, 8]],
    ];
    for (const [rowid, path] of expected) {
      assert.deepEqual(found(deep, 2, rowid).path, path, `rowid ${String(rowid)}`);
    }
    const last = found(deep, 2, INT64_MAX);
    assert.deepEqual([last.steps[2]?.lowerBound, last.steps[2]?.upperBound], [P40, null]);
    const minus2 = found(deep, 2, -2n);
    assert.deepEqual([minus2.steps[2]?.lowerBound, minus2.steps[2]?.upperBound], [-1000n, -2n]);
  });

  test("a leaf root: path of one page", () => {
    assert.deepEqual(found(src, 3, 5n).path, [3]);
  });

  test("page 1 (B-tree header at offset 100) is accepted as a root", () => {
    assert.equal(expectReason(searchRowid(src, 1, 1n)), "row_not_found");
  });
});

describe("rowid search: rowids that are not present", () => {
  test("two levels: gaps, below the first, above the last, and the 64-bit limits", () => {
    const src = source(TWO_LEVEL);
    for (const rowid of [0n, 2n, 9n, 12n, 19n, 25n, 31n, -1n, INT64_MIN, INT64_MAX]) {
      assert.equal(expectReason(searchRowid(src, 2, rowid)), "row_not_found", `rowid ${String(rowid)}`);
    }
  });

  test("three levels: missing negative and large rowids", () => {
    const deep = source(THREE_LEVEL);
    for (const rowid of [-1001n, -500n, -3n, 1n, P40 - 1n, P40 + 2n, INT64_MAX - 1n]) {
      assert.equal(expectReason(searchRowid(deep, 2, rowid)), "row_not_found", `rowid ${String(rowid)}`);
    }
  });

  test("an empty table (a leaf root with 0 cells)", () => {
    const src = source({ pageCount: 2, pages: { 2: leaf() } });
    assert.equal(expectReason(searchRowid(src, 2, 1n)), "row_not_found");
  });

  test("an empty right-most leaf whose bounds are (Kn, Kn]", () => {
    const src = source({
      pageCount: 6,
      pages: { 2: interior([[3, 10n]], 4), 3: interior([[5, 10n]], 6), 4: leaf(11n), 5: leaf(1n, 10n), 6: leaf() },
    });
    assert.deepEqual(found(src, 2, 10n).path, [2, 3, 5]);
    assert.deepEqual(found(src, 2, 11n).path, [2, 4]);
    assert.equal(expectReason(searchRowid(src, 2, 7n)), "row_not_found");
  });
});

describe("rowid search: D19 option (a), an interior page with 0 cells", () => {
  test("an empty interior root is Not established, even if its right-most child holds the rowid", () => {
    const src = source({ pageCount: 3, pages: { 2: interior([], 3), 3: leaf(1n) } });
    assert.equal(expectReason(searchRowid(src, 2, 1n)), "empty_interior_page");
  });

  test("an empty interior page below the root is Not established when the path reaches it", () => {
    const src = source({
      pageCount: 5,
      pages: { 2: interior([[3, 10n]], 4), 3: leaf(5n), 4: interior([], 5), 5: leaf(15n) },
    });
    assert.equal(expectReason(searchRowid(src, 2, 15n)), "empty_interior_page");
    assert.deepEqual(found(src, 2, 5n).path, [2, 3]);
  });
});

describe("rowid search: bounds inherited from parent pages", () => {
  test("an interior key above the parent's upper bound", () => {
    const src = source({
      pageCount: 6,
      pages: { 2: interior([[3, 10n]], 4), 3: interior([[5, 15n]], 6), 4: leaf(20n), 5: leaf(1n), 6: leaf() },
    });
    assert.equal(expectReason(searchRowid(src, 2, 1n)), "key_outside_bounds");
  });

  test("an interior key equal to the parent's (exclusive) lower bound", () => {
    const src = source({
      pageCount: 6,
      pages: { 2: interior([[3, 10n]], 4), 3: leaf(1n), 4: interior([[5, 10n]], 6), 5: leaf(), 6: leaf(20n) },
    });
    assert.equal(expectReason(searchRowid(src, 2, 20n)), "key_outside_bounds");
  });

  test("a leaf rowid above the upper bound, even when the rowid searched for is present", () => {
    const src = source({ pageCount: 4, pages: { 2: interior([[3, 10n]], 4), 3: leaf(5n, 11n), 4: leaf(12n) } });
    assert.equal(expectReason(searchRowid(src, 2, 5n)), "key_outside_bounds");
  });

  test("a leaf rowid equal to the (exclusive) lower bound", () => {
    const src = source({ pageCount: 4, pages: { 2: interior([[3, 10n]], 4), 3: leaf(5n), 4: leaf(10n, 12n) } });
    assert.equal(expectReason(searchRowid(src, 2, 12n)), "key_outside_bounds");
  });

  test("a negative leaf rowid outside a negative bound (signed comparison)", () => {
    const src = source({ pageCount: 4, pages: { 2: interior([[3, -10n]], 4), 3: leaf(-20n), 4: leaf(-11n, 5n) } });
    assert.equal(expectReason(searchRowid(src, 2, 5n)), "key_outside_bounds");
  });
});

describe("rowid search: cycles", () => {
  test("a right-most pointer back to the root", () => {
    const src = source({ pageCount: 3, pages: { 2: interior([[3, 10n]], 2), 3: leaf(1n) } });
    assert.equal(expectReason(searchRowid(src, 2, 15n)), "btree_cycle");
    assert.deepEqual(found(src, 2, 1n).path, [2, 3]);
  });

  test("a grandchild pointing back to the root", () => {
    const src = source({
      pageCount: 5,
      pages: { 2: interior([[3, 10n]], 4), 3: interior([[2, 5n]], 5), 4: leaf(11n), 5: leaf(6n) },
    });
    assert.equal(expectReason(searchRowid(src, 2, 1n)), "btree_cycle");
  });

  test("a left child pointing to its own page", () => {
    const src = source({ pageCount: 3, pages: { 2: interior([[2, 10n]], 3), 3: leaf(11n) } });
    assert.equal(expectReason(searchRowid(src, 2, 1n)), "btree_cycle");
  });
});

describe("rowid search: failures on the path come from the page parser and page source", () => {
  test("a child page that is not a B-tree page", () => {
    const src = source({ pageCount: 4, pages: { 2: interior([[3, 10n]], 4), 4: leaf(11n) } });
    assert.equal(expectReason(searchRowid(src, 2, 1n)), "invalid_btree_page_type");
    assert.deepEqual(found(src, 2, 11n).path, [2, 4]);
  });

  test("an index B-tree page as a child or as the root", () => {
    const src = source({ pageCount: 4, pages: { 2: interior([[3, 10n]], 4), 3: { kind: "type-only", type: 10 }, 4: { kind: "type-only", type: 2 } } });
    assert.equal(expectReason(searchRowid(src, 2, 1n)), "index_btree_page_unsupported");
    assert.equal(expectReason(searchRowid(src, 4, 1n)), "index_btree_page_unsupported");
  });

  test("a child pointer above N", () => {
    const src = source({ pageCount: 4, pages: { 2: interior([[9, 10n]], 3), 3: leaf(11n) } });
    assert.equal(expectReason(searchRowid(src, 2, 11n)), "child_page_out_of_range");
  });

  test("a child page within N that cannot be obtained", () => {
    const bytes = buildTableTreeDatabase({ pageCount: 4, pages: { 2: interior([[3, 10n]], 4), 3: leaf(1n) } });
    const src = expectValue(createPageSource(bytes.subarray(0, 3 * 512), null));
    assert.equal(src.databaseSize.pageCount, 4);
    assert.deepEqual(found(src, 2, 1n).path, [2, 3]);
    assert.equal(expectReason(searchRowid(src, 2, 11n)), "page_not_obtainable");
  });

  test("a root page above N", () => {
    const src = source(TWO_LEVEL);
    assert.equal(expectReason(searchRowid(src, 6, 1n)), "page_beyond_database_size");
  });
});

describe("rowid search: arguments", () => {
  const src = source(TWO_LEVEL);

  test("a root page that is not a positive integer", () => {
    for (const root of [0, -1, 1.5, Number.NaN]) {
      assert.equal(expectReason(searchRowid(src, root, 1n)), "invalid_argument", `root ${String(root)}`);
    }
  });

  test("a rowid outside the signed 64-bit range", () => {
    assert.equal(expectReason(searchRowid(src, 2, INT64_MAX + 1n)), "invalid_argument");
    assert.equal(expectReason(searchRowid(src, 2, INT64_MIN - 1n)), "invalid_argument");
  });
});

describe("rowid search: pages selected from the WAL", () => {
  test("a committed WAL frame replaces the main-file leaf; an uncommitted frame is ignored", () => {
    const main = buildTableTreeDatabase(TWO_LEVEL);
    const committed = new Uint8Array(512);
    writeTablePage(committed, leaf(1n, 5n, 7n, 10n), 512);
    const uncommitted = new Uint8Array(512);
    writeTablePage(uncommitted, leaf(1n, 5n, 7n, 8n, 10n), 512);
    const wal = buildWal({
      pageSize: 512,
      frames: [
        { pageNumber: 3, commitSize: 5, data: committed },
        { pageNumber: 3, data: uncommitted },
      ],
    });
    const src = expectValue(createPageSource(main, wal));
    assert.equal(src.commitBoundary, 1);
    assert.deepEqual(found(src, 2, 7n).path, [2, 3]);
    assert.equal(expectReason(searchRowid(src, 2, 8n)), "row_not_found");
    assert.equal(expectReason(searchRowid(expectValue(createPageSource(main, null)), 2, 7n)), "row_not_found");
  });
});

describe("rowid search: results", () => {
  test("results and their parts are frozen and hold no byte arrays", () => {
    const result = found(source(THREE_LEVEL), 2, -2n);
    const visit = (value: unknown): void => {
      assert.equal(value instanceof Uint8Array, false);
      if (value !== null && typeof value === "object") {
        assert.equal(Object.isFrozen(value), true);
        for (const inner of Object.values(value)) visit(inner);
      }
    };
    visit(result);
  });
});
