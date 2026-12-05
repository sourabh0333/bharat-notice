import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { decodeRecord, readIntegerColumn, type DecodedRecord } from "../src/record.ts";
import { readOverflowChain, type OverflowChain } from "../src/overflow.ts";
import { createPageSource, type PageSource } from "../src/page-source.ts";
import { readTableBtreePage, type TableLeafCell } from "../src/btree.ts";
import { expectReason, expectValue } from "./helpers.ts";
import {
  buildRecordDatabase,
  encodeRecord,
  encodeRecordOfSize,
  headerSizeOf,
  rawRecord,
  type FieldSpec,
  type RecordCellSpec,
} from "./record-builder.ts";

// U = 512: P <= 477 is entirely local; P = 1000 -> local 39, overflow pages of
// 508 and 453 bytes (payload ranges [39, 547) and [547, 1000)).

interface Decoded {
  readonly source: PageSource;
  readonly cells: readonly TableLeafCell[];
  readonly chains: readonly OverflowChain[];
}

function setup(cells: readonly RecordCellSpec[], pageCount = 2): Decoded {
  const source = expectValue(createPageSource(buildRecordDatabase({ pageCount, cells }), null));
  const parsed = expectValue(readTableBtreePage(source, 2)).cells.map((c) => {
    if (c.kind !== "table-leaf") throw new Error("leaf cell expected");
    return c;
  });
  const chains = parsed.map((c) => expectValue(readOverflowChain(source, 2, c)));
  return { source, cells: parsed, chains };
}

function local(payload: Uint8Array, rowid = 1n): RecordCellSpec {
  return { rowid, payload, localLength: payload.length, overflowPages: [] };
}

function chainOf(d: Decoded, i = 0): OverflowChain {
  const chain = d.chains[i];
  if (chain === undefined) throw new Error("no chain");
  return chain;
}

function decodeOne(payload: Uint8Array): DecodedRecord {
  const d = setup([local(payload)]);
  return expectValue(decodeRecord(d.source, chainOf(d)));
}

function reasonOne(payload: Uint8Array): string {
  const d = setup([local(payload)]);
  return expectReason(decodeRecord(d.source, chainOf(d)));
}

/** A chain object over cell 0's local bytes with a chosen local length and payload size (walker-free tests). */
function chainLiteral(d: Decoded, localLength: number, payloadSize: number, pageOffset?: number): OverflowChain {
  const cell = d.cells[0];
  const real = chainOf(d);
  if (cell === undefined) throw new Error("no cell");
  return {
    owner: real.owner,
    payloadSize,
    usableSize: 512,
    localLength,
    overflowLength: payloadSize - localLength,
    requiredPages: 0,
    pages: [],
    segments: [{ kind: "local", pageNumber: 2, pageOffset: pageOffset ?? cell.localPayloadOffset, length: localLength, payloadStart: 0 }],
  };
}

const INT64_MIN = -(1n << 63n);
const INT64_MAX = (1n << 63n) - 1n;

describe("record: serial types, sizes, offsets and integer values (local record)", () => {
  const fields: FieldSpec[] = [
    { kind: "null" },
    { kind: "int", serialType: 1, value: -128n },
    { kind: "int", serialType: 1, value: 127n },
    { kind: "int", serialType: 2, value: -32768n },
    { kind: "int", serialType: 3, value: 8388607n },
    { kind: "int", serialType: 4, value: -2147483648n },
    { kind: "int", serialType: 5, value: -(1n << 47n) },
    { kind: "int", serialType: 5, value: (1n << 47n) - 1n },
    { kind: "int", serialType: 6, value: INT64_MIN },
    { kind: "int", serialType: 6, value: INT64_MAX },
    { kind: "float" },
    { kind: "zero" },
    { kind: "one" },
    { kind: "text", length: 0 },
    { kind: "text", length: 3 },
    { kind: "blob", length: 0 },
    { kind: "blob", length: 3 },
    { kind: "int", serialType: 1, value: -1n },
  ];
  const payload = encodeRecord(fields);
  const d = setup([local(payload)]);
  const chain = chainOf(d);
  const record = expectValue(decodeRecord(d.source, chain));

  test("header size, payload size, serial types, kinds, lengths and offsets", () => {
    const h = headerSizeOf(fields);
    assert.equal(record.headerSize, h);
    assert.equal(record.payloadSize, payload.length);
    assert.deepEqual(record.columns.map((c) => c.serialType), [0, 1, 1, 2, 3, 4, 5, 5, 6, 6, 7, 8, 9, 13, 19, 12, 18, 1]);
    assert.deepEqual(record.columns.map((c) => c.kind), [
      "null", "integer", "integer", "integer", "integer", "integer", "integer", "integer", "integer", "integer",
      "float", "integer-zero", "integer-one", "text", "text", "blob", "blob", "integer",
    ]);
    const lengths = [0, 1, 1, 2, 3, 4, 6, 6, 8, 8, 8, 0, 0, 0, 3, 0, 3, 1];
    assert.deepEqual(record.columns.map((c) => c.length), lengths);
    let offset = h;
    record.columns.forEach((c, i) => {
      assert.equal(c.payloadOffset, offset, `column ${String(i)}`);
      assert.equal(c.placement, "local");
      offset += lengths[i] ?? 0;
    });
    assert.equal(offset, payload.length);
  });

  test("integer values are signed big-endian (G6), including both limits of every width", () => {
    const values = record.columns.map((c) => (["integer", "integer-zero", "integer-one"].includes(c.kind) ? expectValue(readIntegerColumn(d.source, chain, record, c)) : null));
    assert.deepEqual(values, [
      null, -128n, 127n, -32768n, 8388607n, -2147483648n, -(1n << 47n), (1n << 47n) - 1n, INT64_MIN, INT64_MAX,
      null, 0n, 1n, null, null, null, null, -1n,
    ]);
  });

  test("text, blob, float and NULL columns are not decoded", () => {
    for (const index of [0, 10, 13, 14, 15, 16]) {
      const column = record.columns[index];
      if (column === undefined) throw new Error("column missing");
      assert.equal(expectReason(readIntegerColumn(d.source, chain, record, column)), "invalid_argument");
    }
  });

  test("results are frozen and hold no byte arrays", () => {
    const visit = (value: unknown): void => {
      assert.equal(value instanceof Uint8Array, false);
      if (value !== null && typeof value === "object") {
        assert.equal(Object.isFrozen(value), true);
        for (const inner of Object.values(value)) visit(inner);
      }
    };
    visit(record);
  });
});

describe("record: columns in overflow and integers read through the chain's pieces", () => {
  // Header 11 bytes; integer columns at payload offsets 11 (local), 35 (crosses
  // the local end 39), 544 (crosses the overflow page boundary 547) and 600
  // (entirely on the second overflow page).
  const fields: FieldSpec[] = [
    { kind: "int", serialType: 6, value: 0x0102030405060708n },
    { kind: "text", length: 16 },
    { kind: "int", serialType: 6, value: -2n },
    { kind: "text", length: 501 },
    { kind: "int", serialType: 6, value: INT64_MIN },
    { kind: "text", length: 48 },
    { kind: "int", serialType: 6, value: INT64_MAX },
  ];
  const payload = encodeRecordOfSize(fields, 1000);
  const d = setup([{ rowid: 5n, payload, localLength: 39, overflowPages: [3, 4] }], 4);
  const chain = chainOf(d);
  const record = expectValue(decodeRecord(d.source, chain));

  test("offsets, lengths and placements (multi-byte serial-type varints in the header)", () => {
    assert.equal(chain.localLength, 39);
    assert.deepEqual(chain.pages.map((p) => p.pageNumber), [3, 4]);
    assert.equal(record.headerSize, 11);
    assert.deepEqual(record.columns.map((c) => [c.payloadOffset, c.length, c.placement]), [
      [11, 8, "local"],
      [19, 16, "local"],
      [35, 8, "crosses"],
      [43, 501, "overflow"],
      [544, 8, "overflow"],
      [552, 48, "overflow"],
      [600, 8, "overflow"],
      [608, 392, "overflow"],
    ]);
  });

  test("an integer entirely local, crossing local/overflow, crossing two overflow pages, and entirely in overflow", () => {
    const value = (index: number): bigint => {
      const column = record.columns[index];
      if (column === undefined) throw new Error("column missing");
      return expectValue(readIntegerColumn(d.source, chain, record, column));
    };
    assert.equal(value(0), 0x0102030405060708n);
    assert.equal(value(2), -2n);
    assert.equal(value(4), INT64_MIN);
    assert.equal(value(6), INT64_MAX);
  });
});

describe("record: malformed headers, one outcome each, in the approved order", () => {
  test("step 0: a local piece outside its page is invalid_argument", () => {
    const d = setup([local(encodeRecord([{ kind: "null" }]))]);
    assert.equal(expectReason(decodeRecord(d.source, chainLiteral(d, 20, 20, 600))), "invalid_argument");
  });

  test("step 1: an empty payload (L = P = 0) is truncated_varint", () => {
    assert.equal(reasonOne(rawRecord()), "truncated_varint");
  });

  test("step 1: a header-size varint cut by the local end with P > L is record_header_out_of_local", () => {
    const d = setup([local(rawRecord(0x81, 0x00, 0x00, 0x00))]);
    assert.equal(expectReason(decodeRecord(d.source, chainLiteral(d, 1, 1000))), "record_header_out_of_local");
  });

  test("step 2: a negative header size is negative_varint_field (src/varint.ts)", () => {
    assert.equal(reasonOne(rawRecord(0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0x00, 0x00, 0x00)), "negative_varint_field");
  });

  test("step 3: header size 0, and header size 1 written as the non-minimal 80 01, are record_header_invalid", () => {
    assert.equal(reasonOne(rawRecord(0x00, 0x00)), "record_header_invalid");
    assert.equal(reasonOne(rawRecord(0x80, 0x01, 0x00)), "record_header_invalid");
  });

  test("step 4: header size above P and above L is record_header_invalid (not out_of_local)", () => {
    const bytes = new Uint8Array(60);
    bytes[0] = 105; // h = 105 = P + 5
    const d = setup([local(bytes)]);
    assert.equal(expectReason(decodeRecord(d.source, chainLiteral(d, 50, 100))), "record_header_invalid");
  });

  test("step 5: L < h <= P is record_header_out_of_local", () => {
    const bytes = new Uint8Array(60);
    bytes[0] = 60;
    const d = setup([local(bytes)]);
    assert.equal(expectReason(decodeRecord(d.source, chainLiteral(d, 50, 100))), "record_header_out_of_local");
  });

  test("step 5, through a real chain: a 47-byte header with a 39-byte local part", () => {
    const payload = encodeRecordOfSize(Array.from({ length: 44 }, () => ({ kind: "null" }) as const), 1000);
    const d = setup([{ rowid: 1n, payload, localLength: 39, overflowPages: [3, 4] }], 4);
    assert.equal(expectReason(decodeRecord(d.source, chainOf(d))), "record_header_out_of_local");
  });

  test("step 6a: a serial-type varint running past the header end is truncated_varint", () => {
    assert.equal(reasonOne(rawRecord(0x03, 0x00, 0x81, 0x00, 0x00)), "truncated_varint");
  });

  test("step 6c: a negative serial type is negative_varint_field (src/varint.ts)", () => {
    assert.equal(reasonOne(rawRecord(0x0b, 0x00, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff)), "negative_varint_field");
  });

  test("step 6d: serial type 11 at column 1, with column 2 also reserved, is reported for column 1", () => {
    const d = setup([local(rawRecord(0x04, 0x00, 0x0b, 0x0a))]);
    const result = decodeRecord(d.source, chainOf(d));
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.reason, "reserved_serial_type");
      assert.equal(result.detail.endsWith("column 1 has reserved serial type 11"), true);
    }
  });

  test("step 7: sizes not adding up to P, and a huge non-negative serial type, are record_size_mismatch", () => {
    assert.equal(reasonOne(rawRecord(0x02, 0x0f, 0x61, 0x62)), "record_size_mismatch");
    assert.equal(reasonOne(rawRecord(0x0b, 0x00, 0xbf, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff)), "record_size_mismatch");
    assert.equal(reasonOne(rawRecord(0x01, 0x00)), "record_size_mismatch");
  });

  test("valid edge cases: zero columns (P = h = 1); a non-minimal header-size varint (80 03) is decoded (D18)", () => {
    assert.deepEqual(decodeOne(rawRecord(0x01)).columns, []);
    const record = decodeOne(rawRecord(0x80, 0x03, 0x00));
    assert.equal(record.headerSize, 3);
    assert.deepEqual(record.columns.map((c) => c.kind), ["null"]);
  });
});

describe("readIntegerColumn: the record, chain and column must belong together", () => {
  const d = setup([
    local(encodeRecord([{ kind: "int", serialType: 2, value: 300n }, { kind: "float" }]), 1n),
    local(encodeRecord([{ kind: "int", serialType: 2, value: 400n }]), 2n),
  ]);
  const chain0 = chainOf(d, 0);
  const chain1 = chainOf(d, 1);
  const record0 = expectValue(decodeRecord(d.source, chain0));
  const record1 = expectValue(decodeRecord(d.source, chain1));
  const column0 = record0.columns[0];
  const column1 = record1.columns[0];
  if (column0 === undefined || column1 === undefined) throw new Error("columns missing");

  test("the matching record, chain and column give the value", () => {
    assert.equal(expectValue(readIntegerColumn(d.source, chain0, record0, column0)), 300n);
    assert.equal(expectValue(readIntegerColumn(d.source, chain1, record1, column1)), 400n);
  });

  test("a record not produced by decodeRecord is refused", () => {
    assert.equal(expectReason(readIntegerColumn(d.source, chain0, { ...record0 }, column0)), "invalid_argument");
  });

  test("a chain of another cell, or with a different cell offset or rowid, is refused", () => {
    assert.equal(expectReason(readIntegerColumn(d.source, chain1, record0, column0)), "invalid_argument");
    assert.equal(expectReason(readIntegerColumn(d.source, { ...chain0, owner: { ...chain0.owner, cellOffset: chain0.owner.cellOffset + 1 } }, record0, column0)), "invalid_argument");
    assert.equal(expectReason(readIntegerColumn(d.source, { ...chain0, owner: { ...chain0.owner, rowid: 99n } }, record0, column0)), "invalid_argument");
  });

  test("a column object that is not this record's own entry is refused, even with a valid index", () => {
    assert.equal(expectReason(readIntegerColumn(d.source, chain0, record0, { ...column0 })), "invalid_argument");
    assert.equal(expectReason(readIntegerColumn(d.source, chain0, record0, column1)), "invalid_argument");
  });
});
