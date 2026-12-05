import { describe, test } from "node:test";
import assert from "node:assert/strict";

import {
  claimOverflowChain,
  claimPage,
  claimSearchPath,
  emptyLedger,
  traceRow,
  type BtreePageClaim,
  type OverflowPageClaim,
  type PageClaim,
  type PageLedger,
} from "../src/ownership.ts";
import { createPageSource, type PageSource } from "../src/page-source.ts";
import { searchRowid, type RowidSearchResult } from "../src/rowid-search.ts";
import type { OverflowChain } from "../src/overflow.ts";
import { expectReason, expectValue } from "./helpers.ts";
import { buildTableTreeDatabase, type TreePageSpec } from "./table-tree-builder.ts";
import { writeLeafPage, writeOverflowPage } from "./overflow-builder.ts";

const leafSpec = (...rowids: bigint[]): TreePageSpec => ({ kind: "leaf", rowids });

function btree(pageNumber: number, role: BtreePageClaim["role"], treeRoot: number, position: BtreePageClaim["position"], cellCount = 1): BtreePageClaim {
  return { pageNumber, role, treeRoot, position, cellCount };
}

function overflow(pageNumber: number, leafPage: number, cellIndex: number, sequence: number): OverflowPageClaim {
  return { pageNumber, role: "overflow", owner: { leafPage, cellIndex, cellOffset: 100 + cellIndex, rowid: BigInt(cellIndex + 1) }, sequence };
}

function claims(ledger: PageLedger, list: readonly PageClaim[]): PageLedger {
  let current = ledger;
  for (const c of list) current = expectValue(claimPage(current, c));
  return current;
}

/** Claims a first, then b: returns b's reason. Then the reverse order: must give the same reason. */
function conflictBothOrders(a: PageClaim, b: PageClaim): string {
  const forward = expectReason(claimPage(expectValue(claimPage(emptyLedger(), a)), b));
  const reverse = expectReason(claimPage(expectValue(claimPage(emptyLedger(), b)), a));
  assert.equal(reverse, forward);
  return forward;
}

const ROOT = { kind: "root" } as const;

describe("ledger: claims and identical repeats", () => {
  test("the empty ledger has no claims; a new claim is added; claims are sorted by page", () => {
    assert.deepEqual(emptyLedger().claims, []);
    const ledger = claims(emptyLedger(), [btree(9, "table-leaf", 2, { kind: "right-most", parentPage: 2 }), btree(2, "table-interior", 2, ROOT)]);
    assert.deepEqual(ledger.claims.map((c) => c.pageNumber), [2, 9]);
  });

  test("an identical repeat is accepted and changes nothing, in any order", () => {
    const a = btree(3, "table-leaf", 2, { kind: "left-child", parentPage: 2, cellIndex: 0 }, 4);
    const b = overflow(7, 3, 1, 2);
    const once = claims(emptyLedger(), [a, b]);
    const twice = claims(once, [b, a, { ...a }, { ...b, owner: { ...b.owner } }]);
    assert.equal(twice, once);
  });

  test("claims and ledgers are frozen", () => {
    const ledger = claims(emptyLedger(), [btree(2, "table-interior", 2, ROOT), overflow(5, 3, 0, 1)]);
    assert.equal(Object.isFrozen(ledger), true);
    assert.equal(Object.isFrozen(ledger.claims), true);
    for (const c of ledger.claims) {
      assert.equal(Object.isFrozen(c), true);
      assert.equal(Object.isFrozen(c.role === "overflow" ? c.owner : c.position), true);
    }
  });

  test("invalid claims are refused", () => {
    assert.equal(expectReason(claimPage(emptyLedger(), btree(3, "table-leaf", 2, ROOT))), "invalid_argument");
    assert.equal(expectReason(claimPage(emptyLedger(), overflow(1, 3, 0, 1))), "invalid_argument");
    assert.equal(expectReason(claimPage(emptyLedger(), overflow(5, 3, 0, 0))), "invalid_argument");
    assert.equal(expectReason(claimPage(emptyLedger(), btree(0, "table-leaf", 0, ROOT))), "invalid_argument");
  });
});

describe("ledger: the five conflict cases, in both orders", () => {
  test("1. same page, different roles: page_role_conflict", () => {
    assert.equal(conflictBothOrders(btree(5, "table-leaf", 2, { kind: "right-most", parentPage: 2 }), overflow(5, 3, 0, 1)), "page_role_conflict");
    assert.equal(conflictBothOrders(btree(5, "table-leaf", 2, { kind: "right-most", parentPage: 2 }), btree(5, "table-interior", 2, { kind: "right-most", parentPage: 2 })), "page_role_conflict");
  });

  test("2. a B-tree page in two trees: page_owner_conflict", () => {
    assert.equal(
      conflictBothOrders(btree(6, "table-leaf", 2, { kind: "left-child", parentPage: 2, cellIndex: 0 }), btree(6, "table-leaf", 9, { kind: "left-child", parentPage: 2, cellIndex: 0 })),
      "page_owner_conflict",
    );
  });

  test("3. a B-tree page with two parents, or two child positions: page_owner_conflict", () => {
    const at = (parentPage: number, cellIndex: number): BtreePageClaim => btree(6, "table-leaf", 2, { kind: "left-child", parentPage, cellIndex });
    assert.equal(conflictBothOrders(at(2, 0), at(4, 0)), "page_owner_conflict");
    assert.equal(conflictBothOrders(at(2, 0), at(2, 1)), "page_owner_conflict");
    // The left child of the last cell (n - 1 = 2) and the right-most pointer are different positions.
    assert.equal(conflictBothOrders(at(2, 2), btree(6, "table-leaf", 2, { kind: "right-most", parentPage: 2 })), "page_owner_conflict");
    assert.equal(
      conflictBothOrders(btree(6, "table-leaf", 2, { kind: "right-most", parentPage: 2 }), btree(6, "table-leaf", 2, { kind: "right-most", parentPage: 4 })),
      "page_owner_conflict",
    );
  });

  test("4. a root claimed as a child: page_owner_conflict", () => {
    assert.equal(conflictBothOrders(btree(2, "table-interior", 2, ROOT), btree(2, "table-interior", 2, { kind: "left-child", parentPage: 3, cellIndex: 0 })), "page_owner_conflict");
  });

  test("5. an overflow page with two owners, or two chain positions: page_owner_conflict", () => {
    assert.equal(conflictBothOrders(overflow(8, 3, 0, 1), overflow(8, 3, 1, 1)), "page_owner_conflict");
    assert.equal(conflictBothOrders(overflow(8, 3, 0, 1), overflow(8, 4, 0, 1)), "page_owner_conflict");
    assert.equal(conflictBothOrders(overflow(8, 3, 0, 1), overflow(8, 3, 0, 2)), "page_owner_conflict");
  });

  test("conflict details give page numbers, roles and positions, not rowids", () => {
    const result = claimPage(claims(emptyLedger(), [overflow(8, 3, 0, 1)]), overflow(8, 3, 1, 2));
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.detail, "page 8: claimed as overflow page 2 of the chain of leaf 3 cell 1, already claimed as overflow page 1 of the chain of leaf 3 cell 0");
    }
  });
});

describe("ledger: overflow chains need their owner leaf first", () => {
  const chain = (leafPage: number, cellIndex: number, pages: readonly number[]): OverflowChain => {
    const owner = { leafPage, cellIndex, cellOffset: 300, rowid: 77n };
    return {
      owner,
      payloadSize: 1000,
      usableSize: 512,
      localLength: 39,
      overflowLength: 961,
      requiredPages: pages.length,
      pages: pages.map((pageNumber, i) => ({ pageNumber, sequence: i + 1, role: "overflow", owner, contentLength: 508, payloadStart: 39, nextPage: 0 })),
      segments: [],
    };
  };

  test("a chain before its owner leaf is refused, and nothing is claimed", () => {
    const ledger = claims(emptyLedger(), [btree(2, "table-interior", 2, ROOT)]);
    assert.equal(expectReason(claimOverflowChain(ledger, chain(3, 0, [5, 6]))), "invalid_argument");
    assert.equal(expectReason(claimOverflowChain(emptyLedger(), chain(3, 0, [5, 6]))), "invalid_argument");
  });

  test("an owner leaf claimed as an interior page is refused", () => {
    const ledger = claims(emptyLedger(), [btree(3, "table-interior", 3, ROOT, 2)]);
    assert.equal(expectReason(claimOverflowChain(ledger, chain(3, 0, [5]))), "invalid_argument");
  });

  test("an owner cell index at or above the leaf's cell count is refused", () => {
    const ledger = claims(emptyLedger(), [btree(3, "table-leaf", 3, ROOT, 2)]);
    assert.equal(expectReason(claimOverflowChain(ledger, chain(3, 2, [5]))), "invalid_argument");
    const ok = expectValue(claimOverflowChain(ledger, chain(3, 1, [5, 6])));
    assert.deepEqual(ok.claims.map((c) => [c.pageNumber, c.role]), [[3, "table-leaf"], [5, "overflow"], [6, "overflow"]]);
  });
});

describe("claimSearchPath", () => {
  // Two levels: root 2 with keys 10 and 20; leaves 3, 4 and 5 (right-most).
  const source = expectValue(
    createPageSource(
      buildTableTreeDatabase({
        pageCount: 5,
        pages: {
          2: { kind: "interior", cells: [{ child: 3, key: 10n }, { child: 4, key: 20n }], rightMost: 5 },
          3: leafSpec(1n, 5n, 10n),
          4: leafSpec(11n, 20n),
          5: leafSpec(21n, 30n),
        },
      }),
      null,
    ),
  );
  const search = (rowid: bigint): RowidSearchResult => expectValue(searchRowid(source, 2, rowid));

  test("positions: chosenIndex below the cell count is a left child; equal to it, the right-most pointer", () => {
    let ledger = emptyLedger();
    for (const rowid of [1n, 5n, 10n, 11n, 20n, 21n, 30n]) ledger = expectValue(claimSearchPath(ledger, search(rowid)));
    assert.deepEqual(ledger.claims, [
      { pageNumber: 2, role: "table-interior", treeRoot: 2, position: { kind: "root" }, cellCount: 2 },
      { pageNumber: 3, role: "table-leaf", treeRoot: 2, position: { kind: "left-child", parentPage: 2, cellIndex: 0 }, cellCount: 3 },
      { pageNumber: 4, role: "table-leaf", treeRoot: 2, position: { kind: "left-child", parentPage: 2, cellIndex: 1 }, cellCount: 2 },
      { pageNumber: 5, role: "table-leaf", treeRoot: 2, position: { kind: "right-most", parentPage: 2 }, cellCount: 2 },
    ]);
  });

  test("a step whose chosenIndex exceeds its cell count, or whose child disagrees with the next step, is refused", () => {
    const result = search(21n);
    const first = result.steps[0];
    const second = result.steps[1];
    if (first === undefined || second === undefined) throw new Error("two steps expected");
    const badIndex: RowidSearchResult = { ...result, steps: [{ ...first, chosenIndex: 3 }, second] };
    assert.equal(expectReason(claimSearchPath(emptyLedger(), badIndex)), "invalid_argument");
    const badChild: RowidSearchResult = { ...result, steps: [{ ...first, childPage: 4 }, second] };
    assert.equal(expectReason(claimSearchPath(emptyLedger(), badChild)), "invalid_argument");
    const badPath: RowidSearchResult = { ...result, path: [2, 4] };
    assert.equal(expectReason(claimSearchPath(emptyLedger(), badPath)), "invalid_argument");
  });

  test("the same page reached as a child of two parents (across searches) is page_owner_conflict", () => {
    const ledger = claims(emptyLedger(), [btree(4, "table-leaf", 2, { kind: "left-child", parentPage: 9, cellIndex: 0 }, 2)]);
    assert.equal(expectReason(claimSearchPath(ledger, search(11n))), "page_owner_conflict");
  });
});

describe("traceRow: search path and overflow chain together", () => {
  // Root 2 (interior, key 10): left leaf 3 (local rows), right-most leaf 4 with
  // two overflow cells. U = 512: P = 1000 -> local 39, pages of 508 and 453;
  // P = 547 -> local 39, one page of 508.
  function database(row30FirstPage: number, row30Payload: number): PageSource {
    const bytes = buildTableTreeDatabase({
      pageCount: 9,
      pages: { 2: { kind: "interior", cells: [{ child: 3, key: 10n }], rightMost: 4 }, 3: leafSpec(1n, 5n, 10n) },
    });
    const page = (p: number): Uint8Array => bytes.subarray((p - 1) * 512, p * 512);
    writeLeafPage(
      page(4),
      [
        { rowid: 20n, payloadSize: 1000, localLength: 39, firstOverflowPage: 5 },
        { rowid: 30n, payloadSize: row30Payload, localLength: 39, firstOverflowPage: row30FirstPage },
      ],
      512,
    );
    writeOverflowPage(page(5), { next: 6, cell: 0, payloadStart: 39, contentLength: 508 }, 512);
    writeOverflowPage(page(6), { next: 0, cell: 0, payloadStart: 547, contentLength: 453 }, 512);
    writeOverflowPage(page(7), { next: 8, cell: 1, payloadStart: 39, contentLength: 508 }, 512);
    writeOverflowPage(page(8), { next: 0, cell: 1, payloadStart: 547, contentLength: 453 }, 512);
    return expectValue(createPageSource(bytes, null));
  }

  test("one row: the path and the chain are claimed with their roles and owners", () => {
    const trace = expectValue(traceRow(database(7, 1000), 2, 20n));
    assert.deepEqual(trace.chain.pages.map((p) => p.pageNumber), [5, 6]);
    assert.deepEqual(
      trace.ledger.claims.map((c) => (c.role === "overflow" ? [c.pageNumber, c.role, c.owner.leafPage, c.owner.cellIndex, c.sequence] : [c.pageNumber, c.role, c.position.kind])),
      [
        [2, "table-interior", "root"],
        [4, "table-leaf", "right-most"],
        [5, "overflow", 4, 0, 1],
        [6, "overflow", 4, 0, 2],
      ],
    );
  });

  test("several rows into one ledger: no conflict, every touched page claimed once", () => {
    const source = database(7, 1000);
    let ledger = emptyLedger();
    for (const rowid of [1n, 5n, 10n, 20n, 30n]) ledger = expectValue(traceRow(source, 2, rowid, ledger)).ledger;
    assert.deepEqual(ledger.claims.map((c) => [c.pageNumber, c.role]), [
      [2, "table-interior"],
      [3, "table-leaf"],
      [4, "table-leaf"],
      [5, "overflow"],
      [6, "overflow"],
      [7, "overflow"],
      [8, "overflow"],
    ]);
  });

  test("two chains sharing a page: page_owner_conflict", () => {
    // Row 30 (P = 547, one page) points at page 6, the second page of row 20's chain.
    const source = database(6, 547);
    const first = expectValue(traceRow(source, 2, 20n)).ledger;
    expectValue(traceRow(source, 2, 30n));
    assert.equal(expectReason(traceRow(source, 2, 30n, first)), "page_owner_conflict");
    const reverse = expectValue(traceRow(source, 2, 30n)).ledger;
    assert.equal(expectReason(traceRow(source, 2, 20n, reverse)), "page_owner_conflict");
  });

  test("a chain pointing at a B-tree page fails earlier, in the chain walker (documented ordering)", () => {
    // Row 30 (P = 547, one page) points at leaf page 3: its first 4 bytes are not a 0 next pointer.
    assert.equal(expectReason(traceRow(database(3, 547), 2, 30n)), "overflow_chain_too_long");
  });

  test("a chain page that is also on a search path: page_role_conflict at the ledger", () => {
    const trace = expectValue(traceRow(database(7, 1000), 2, 20n));
    assert.equal(expectReason(claimPage(trace.ledger, overflow(2, 4, 1, 1))), "page_role_conflict");
  });

  test("search and chain failures are passed on unchanged, before any claim", () => {
    assert.equal(expectReason(traceRow(database(7, 1000), 2, 25n)), "row_not_found");
    // Row 30 (P = 1000, two pages) starts at page 6, whose next pointer is 0.
    assert.equal(expectReason(traceRow(database(6, 1000), 2, 30n)), "overflow_chain_too_short");
  });
});
