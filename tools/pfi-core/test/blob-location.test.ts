import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { locateBlob, type BlobLocation } from "../src/blob-location.ts";
import { claimPage, emptyLedger, traceRow, type PageLedger } from "../src/ownership.ts";
import { createPageSource, type PageSource } from "../src/page-source.ts";
import { expectReason, expectValue } from "./helpers.ts";
import { buildRecordDatabase, encodeRecord, encodeRecordOfSize, type FieldSpec } from "./record-builder.ts";

// Every expected value below is a literal worked out by hand from the
// builder's inputs (the local length and the overflow pages are inputs; each
// overflow page holds U - 4 = 508 bytes except the last). U = 512: X = 477,
// M = 39. The leaf is page 2 (the table root); overflow pages start at 3.

const ROWID = 7n;

function sourceFor(payload: Uint8Array, localLength: number, overflowPages: readonly number[]): PageSource {
  const pageCount = 2 + overflowPages.length;
  return expectValue(createPageSource(buildRecordDatabase({ pageCount, cells: [{ rowid: ROWID, payload, localLength, overflowPages }] }), null));
}

function figures(r: BlobLocation): unknown {
  return {
    payloadSize: r.payloadSize,
    usableSize: r.usableSize,
    maxLocal: r.maxLocal,
    localLength: r.localLength,
    blobOffset: r.blobOffset,
    blobLength: r.blobLength,
    location: r.location,
    overflowPageCount: r.overflowPageCount,
    blobPageCount: r.blobPageCount,
  };
}

function located(source: PageSource, column: number, length: number, ledger: PageLedger = emptyLedger()): BlobLocation {
  return expectValue(locateBlob(source, 2, ROWID, column, length, ledger));
}

// P = 1000: local = 39 ((1000 - 39) mod 508 = 453, K = 492 > X), overflow pages
// 3 [39, 547) and 4 [547, 1000).
const P1000 = (record: Uint8Array): PageSource => {
  assert.equal(record.length, 1000);
  return sourceFor(record, 39, [3, 4]);
};

describe("blob location: blobs starting in overflow (multiple overflow pages)", () => {
  test("starts in one overflow page, passes through a second, ends in a third", () => {
    // NULL, text 500, blob 1100: header 6, P = 1606; (1606 - 39) mod 508 = 43,
    // K = 82 <= X: local 82; pages 3 [82, 590), 4 [590, 1098), 5 [1098, 1606).
    // Blob [506, 1606): pages 3, 4 (intermediate) and 5.
    const record = encodeRecord([{ kind: "null" }, { kind: "text", length: 500 }, { kind: "blob", length: 1100 }]);
    assert.equal(record.length, 1606);
    const r = located(sourceFor(record, 82, [3, 4, 5]), 2, 1100);
    assert.deepEqual(figures(r), {
      payloadSize: 1606, usableSize: 512, maxLocal: 477, localLength: 82, blobOffset: 506, blobLength: 1100,
      location: "entirely in overflow", overflowPageCount: 3, blobPageCount: 3,
    });
  });

  test("starts in one overflow page and ends in the next", () => {
    // NULL, text 500, blob 700: header 6, P = 1206; (1206 - 39) mod 508 = 151,
    // K = 190: local 190; pages 3 [190, 698), 4 [698, 1206). Blob [506, 1206).
    const record = encodeRecord([{ kind: "null" }, { kind: "text", length: 500 }, { kind: "blob", length: 700 }]);
    assert.equal(record.length, 1206);
    const r = located(sourceFor(record, 190, [3, 4]), 2, 700);
    assert.deepEqual(figures(r), {
      payloadSize: 1206, usableSize: 512, maxLocal: 477, localLength: 190, blobOffset: 506, blobLength: 700,
      location: "entirely in overflow", overflowPageCount: 2, blobPageCount: 2,
    });
  });
});

describe("blob location: classes and page counts with P = 1000 (local 39)", () => {
  const base = { payloadSize: 1000, usableSize: 512, maxLocal: 477, localLength: 39, overflowPageCount: 2 };

  test("entirely local [11, 31): one page (the leaf)", () => {
    // int (serial 5, 6 bytes), blob 20, pad blob: header 5; blob at 5 + 6 = 11.
    const record = encodeRecordOfSize([{ kind: "int", serialType: 5, value: 1n }, { kind: "blob", length: 20 }], 1000);
    assert.deepEqual(figures(located(P1000(record), 1, 20)), { ...base, blobOffset: 11, blobLength: 20, location: "entirely local", blobPageCount: 1 });
  });

  test("local boundary, local side [19, 39): b_off + L = local is entirely local, one page", () => {
    // text 14, blob 20, pad: header 5; blob at 5 + 14 = 19.
    const record = encodeRecordOfSize([{ kind: "text", length: 14 }, { kind: "blob", length: 20 }], 1000);
    assert.deepEqual(figures(located(P1000(record), 1, 20)), { ...base, blobOffset: 19, blobLength: 20, location: "entirely local", blobPageCount: 1 });
  });

  test("crossing [35, 43): the leaf and page 3", () => {
    // text 30, blob 8, pad: header 5; blob at 35.
    const record = encodeRecordOfSize([{ kind: "text", length: 30 }, { kind: "blob", length: 8 }], 1000);
    assert.deepEqual(figures(located(P1000(record), 1, 8)), { ...base, blobOffset: 35, blobLength: 8, location: "crosses the local/overflow boundary", blobPageCount: 2 });
  });

  test("crossing [11, 1000): the leaf and both overflow pages", () => {
    // NULL, int (serial 5), blob 989: header 5; blob at 11, P = 1000.
    const record = encodeRecord([{ kind: "null" }, { kind: "int", serialType: 5, value: -1n }, { kind: "blob", length: 989 }]);
    assert.deepEqual(figures(located(P1000(record), 2, 989)), { ...base, blobOffset: 11, blobLength: 989, location: "crosses the local/overflow boundary", blobPageCount: 3 });
  });

  test("local boundary, overflow side [39, 47): b_off = local is entirely in overflow, one page", () => {
    // text 34, blob 8, pad: header 5; blob at 39.
    const record = encodeRecordOfSize([{ kind: "text", length: 34 }, { kind: "blob", length: 8 }], 1000);
    assert.deepEqual(figures(located(P1000(record), 1, 8)), { ...base, blobOffset: 39, blobLength: 8, location: "entirely in overflow", blobPageCount: 1 });
  });

  test("zero-length blob at offset 11 (b_off <= local): entirely local, 0 pages", () => {
    // int (serial 5), blob 0, pad: header 5; blob at 11.
    const record = encodeRecordOfSize([{ kind: "int", serialType: 5, value: 1n }, { kind: "blob", length: 0 }], 1000);
    assert.deepEqual(figures(located(P1000(record), 1, 0)), { ...base, blobOffset: 11, blobLength: 0, location: "entirely local", blobPageCount: 0 });
  });

  test("zero-length blob at offset 600 (b_off > local): entirely in overflow, 0 pages", () => {
    // text 594, blob 0, pad: header 6; blob at 600.
    const record = encodeRecordOfSize([{ kind: "text", length: 594 }, { kind: "blob", length: 0 }], 1000);
    assert.deepEqual(figures(located(P1000(record), 1, 0)), { ...base, blobOffset: 600, blobLength: 0, location: "entirely in overflow", blobPageCount: 0 });
  });
});

describe("blob location: column, kind and length checks", () => {
  const fields: FieldSpec[] = [
    { kind: "null" },
    { kind: "int", serialType: 1, value: 1n },
    { kind: "int", serialType: 2, value: 2n },
    { kind: "int", serialType: 3, value: 3n },
    { kind: "int", serialType: 4, value: 4n },
    { kind: "int", serialType: 5, value: 5n },
    { kind: "int", serialType: 6, value: 6n },
    { kind: "zero" },
    { kind: "one" },
    { kind: "float" },
    { kind: "text", length: 3 },
    { kind: "blob", length: 5 },
  ];
  const record = encodeRecord(fields);
  const source = sourceFor(record, record.length, []);

  test("the blob column itself: entirely local, one page, no overflow", () => {
    const r = located(source, 11, 5);
    assert.deepEqual([r.location, r.blobPageCount, r.overflowPageCount, r.blobLength], ["entirely local", 1, 0, 5]);
  });

  test("NULL, integer (serial types 1-6, 8, 9), float and text columns are blob_column_not_blob", () => {
    for (let column = 0; column <= 10; column += 1) {
      assert.equal(expectReason(locateBlob(source, 2, ROWID, column, 5, emptyLedger())), "blob_column_not_blob", `column ${String(column)}`);
    }
  });

  test("a position past the end of the record is blob_column_missing (also a short 3-column record)", () => {
    assert.equal(expectReason(locateBlob(source, 2, ROWID, 12, 5, emptyLedger())), "blob_column_missing");
    const short = sourceFor(encodeRecord([{ kind: "null" }, { kind: "text", length: 5 }, { kind: "blob", length: 5 }]), 14, []);
    assert.equal(expectReason(locateBlob(short, 2, ROWID, 3, 5, emptyLedger())), "blob_column_missing");
  });

  test("an expected length one less or one more than L is blob_length_mismatch", () => {
    assert.equal(expectReason(locateBlob(source, 2, ROWID, 11, 4, emptyLedger())), "blob_length_mismatch");
    assert.equal(expectReason(locateBlob(source, 2, ROWID, 11, 6, emptyLedger())), "blob_length_mismatch");
  });

  test("both numeric arguments must be non-negative safe integers, checked before any source access", () => {
    const bad = [-1, 1.5, Number.NaN, 2 ** 53, "1" as unknown as number];
    for (const value of bad) {
      assert.equal(expectReason(locateBlob(source, 2, ROWID, value, 5, emptyLedger())), "invalid_argument", `blobColumn ${String(value)}`);
      assert.equal(expectReason(locateBlob(source, 2, ROWID, 11, value, emptyLedger())), "invalid_argument", `expectedLength ${String(value)}`);
    }
    // A missing row would be row_not_found; the argument check comes first.
    assert.equal(expectReason(locateBlob(source, 2, 999n, -1, 5, emptyLedger())), "invalid_argument");
  });
});

describe("blob location: failures passed on, ledger and results", () => {
  const record = encodeRecord([{ kind: "null" }, { kind: "int", serialType: 5, value: -1n }, { kind: "blob", length: 989 }]);

  test("row_not_found, an overflow-chain error and a record error are passed on", () => {
    assert.equal(expectReason(locateBlob(P1000(record), 2, 99n, 2, 989, emptyLedger())), "row_not_found");
    const bytes = buildRecordDatabase({ pageCount: 4, cells: [{ rowid: ROWID, payload: record, localLength: 39, overflowPages: [3, 4] }] });
    new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).setUint32(3 * 512, 9, false); // page 4's next pointer
    assert.equal(expectReason(locateBlob(expectValue(createPageSource(bytes, null)), 2, ROWID, 2, 989, emptyLedger())), "overflow_chain_too_long");
    const reserved = Uint8Array.from([0x03, 0x0b, 0x00]);
    assert.equal(expectReason(locateBlob(sourceFor(reserved, reserved.length, []), 2, ROWID, 1, 0, emptyLedger())), "reserved_serial_type");
  });

  test("a ledger from an earlier trace is extended identically; a conflicting ledger gives the conflict", () => {
    const source = P1000(record);
    const traced = expectValue(traceRow(source, 2, ROWID, emptyLedger()));
    assert.equal(located(source, 2, 989, traced.ledger).ledger, traced.ledger);
    const conflicting = expectValue(claimPage(emptyLedger(), { pageNumber: 3, role: "table-leaf", treeRoot: 3, position: { kind: "root" }, cellCount: 0 }));
    assert.equal(expectReason(locateBlob(source, 2, ROWID, 2, 989, conflicting)), "page_role_conflict");
  });

  test("results are frozen, hold exactly the approved fields and no byte arrays", () => {
    const r = located(P1000(record), 2, 989);
    assert.equal(Object.isFrozen(r), true);
    assert.deepEqual(
      Object.keys(r).sort(),
      ["rowid", "leafPage", "cellIndex", "payloadSize", "usableSize", "maxLocal", "localLength", "blobOffset", "blobLength", "location", "overflowPageCount", "blobPageCount", "ledger"].sort(),
    );
    const visit = (value: unknown): void => {
      assert.equal(value instanceof Uint8Array, false);
      if (value !== null && typeof value === "object") for (const inner of Object.values(value)) visit(inner);
    };
    visit(r);
    assert.deepEqual([r.rowid, r.leafPage, r.cellIndex], [ROWID, 2, 0]);
  });
});
