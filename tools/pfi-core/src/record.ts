/**
 * SQLite record decoding: header, serial types, column positions, and integer
 * values.
 *
 * Source: P-FI Revision 6
 *   - section 1.7a, Records [Doc fileformat2 section 2.1]: "the header-size
 *     varint includes itself"; serial types 0 (NULL), 1-4 (1-4-byte integer),
 *     5 (6-byte integer), 6 (8-byte integer), 7 (8-byte float), 8 and 9
 *     (integers 0 and 1), 10 and 11 (reserved: Not established), even N >= 12
 *     (BLOB of (N - 12) / 2 bytes), odd N >= 13 (text of (N - 13) / 2 bytes);
 *     "the header size plus the content sizes must equal the payload size";
 *   - section 1.8: "a record header past the local part gives Not established";
 *   - section 1.7.7 step 7: a varint must end inside its container.
 *
 * Founder decisions (2026-11-30):
 *   - G6: integers are signed big-endian two's complement;
 *   - R1: integer values are returned as bigint; text, blob and float values
 *     are never decoded, and no raw bytes are returned;
 *   - R2: malformed headers, in this order (the first failing step decides):
 *       0. the chain's local piece must lie on its leaf page (invalid_argument;
 *          page-source reasons passed on);
 *       1. the header-size varint must end inside the local part: if not,
 *          record_header_out_of_local when P > L, truncated_varint when P = L;
 *       2. a negative header size: negative_varint_field (src/varint.ts);
 *       3. header size below its own varint's length: record_header_invalid;
 *       4. header size above P: record_header_invalid;
 *       5. header size above L: record_header_out_of_local;
 *       6. for each serial type, in header order: a varint running past the
 *          header end is truncated_varint; a negative value is
 *          negative_varint_field (src/varint.ts); 10 or 11 is
 *          reserved_serial_type;
 *       7. header size plus every column's size (bigint) must equal P:
 *          record_size_mismatch.
 *     record_header_out_of_local is therefore reported only for L < h <= P (or
 *     a header-size varint cut by the local end while P > L).
 *
 * decodeRecord reads only the header bytes [0, h) from the local piece.
 * readIntegerColumn reads only the column's payload range [o, o + n), through
 * the chain's pieces and the selected page images, into a private buffer that
 * is never returned. Non-minimal varints are decoded as documented (D18, open;
 * src/varint.ts unchanged).
 *
 * Results are frozen and hold sizes, offsets, serial types and kinds; never
 * payload bytes. Not-established details give page numbers, offsets, lengths
 * and column indexes, never content.
 */
import { established, notEstablished, type Outcome } from "./outcome.ts";
import { subrange } from "./byte-reader.ts";
import { readNonNegativeVarint } from "./varint.ts";
import type { OverflowChain, OverflowOwner } from "./overflow.ts";
import type { PageSource } from "./page-source.ts";

export type ColumnKind = "null" | "integer" | "integer-zero" | "integer-one" | "float" | "blob" | "text";

export interface RecordColumn {
  /** Position in the record, from 0. */
  readonly index: number;
  readonly serialType: number;
  readonly kind: ColumnKind;
  /** Offset of the column's content within the payload. */
  readonly payloadOffset: number;
  /** Content bytes. */
  readonly length: number;
  /** Against the local length: local, in overflow, or crossing between them (zero-length columns: local or overflow by offset). */
  readonly placement: "local" | "overflow" | "crosses";
}

export interface DecodedRecord {
  readonly owner: OverflowOwner;
  readonly headerSize: number;
  readonly payloadSize: number;
  readonly localLength: number;
  readonly columns: readonly RecordColumn[];
}

/** Records produced by decodeRecord (readIntegerColumn accepts no other). */
const decoded = new WeakSet<DecodedRecord>();

function kindOf(serialType: bigint): ColumnKind {
  if (serialType === 0n) return "null";
  if (serialType >= 1n && serialType <= 6n) return "integer";
  if (serialType === 7n) return "float";
  if (serialType === 8n) return "integer-zero";
  if (serialType === 9n) return "integer-one";
  return serialType % 2n === 0n ? "blob" : "text";
}

function sizeOf(serialType: bigint): bigint {
  if (serialType === 0n || serialType === 8n || serialType === 9n) return 0n;
  if (serialType >= 1n && serialType <= 4n) return serialType;
  if (serialType === 5n) return 6n;
  if (serialType === 6n || serialType === 7n) return 8n;
  return serialType % 2n === 0n ? (serialType - 12n) / 2n : (serialType - 13n) / 2n;
}

/** Decodes the record header of the cell whose payload `chain` describes. */
export function decodeRecord(source: PageSource, chain: OverflowChain): Outcome<DecodedRecord> {
  const owner = chain.owner;
  const p = chain.payloadSize;
  const l = chain.localLength;
  const localPiece = chain.segments[0];
  const where = `leaf ${String(owner.leafPage)} cell ${String(owner.cellIndex)}`;

  // 0. The local piece.
  if (
    localPiece === undefined ||
    localPiece.kind !== "local" ||
    localPiece.pageNumber !== owner.leafPage ||
    localPiece.payloadStart !== 0 ||
    localPiece.length !== l ||
    !Number.isSafeInteger(p) ||
    !Number.isSafeInteger(l) ||
    l < 0 ||
    l > p
  ) {
    return notEstablished("invalid_argument", `${where}: the chain's local piece is not a valid local piece`);
  }
  const image = source.readPage(owner.leafPage);
  if (!image.ok) return image;
  const local = subrange(image.value.bytes(), localPiece.pageOffset, l);
  if (!local.ok) {
    return notEstablished("invalid_argument", `${where}: the local piece (offset ${String(localPiece.pageOffset)}, ${String(l)} bytes) lies outside the page`);
  }

  // 1-2. Header-size varint.
  const sizeVarint = readNonNegativeVarint(local.value, 0);
  if (!sizeVarint.ok) {
    if (sizeVarint.reason === "truncated_varint" && p > l) {
      return notEstablished("record_header_out_of_local", `${where}: the header-size varint continues past the ${String(l)}-byte local part`);
    }
    return sizeVarint;
  }
  const h = sizeVarint.value.value;
  const sizeLength = sizeVarint.value.length;
  // 3-5.
  if (h < BigInt(sizeLength)) {
    return notEstablished("record_header_invalid", `${where}: header size is below the ${String(sizeLength)}-byte length of its own varint`);
  }
  if (h > BigInt(p)) {
    return notEstablished("record_header_invalid", `${where}: header size exceeds the payload size ${String(p)}`);
  }
  if (h > BigInt(l)) {
    return notEstablished("record_header_out_of_local", `${where}: header size exceeds the ${String(l)}-byte local part`);
  }
  const headerSize = Number(h);
  const header = local.value.subarray(0, headerSize);

  // 6. Serial types.
  const serialTypes: bigint[] = [];
  for (let position = sizeLength; position < headerSize; ) {
    const column = serialTypes.length;
    const serial = readNonNegativeVarint(header, position);
    if (!serial.ok) {
      return notEstablished(serial.reason, `${where}: serial type of column ${String(column)} at header offset ${String(position)}: ${serial.reason}`);
    }
    const value = serial.value.value;
    if (value === 10n || value === 11n) {
      return notEstablished("reserved_serial_type", `${where}: column ${String(column)} has reserved serial type ${String(value)}`);
    }
    serialTypes.push(value);
    position += serial.value.length;
  }

  // 7. Sizes.
  const total = serialTypes.reduce((sum, t) => sum + sizeOf(t), h);
  if (total !== BigInt(p)) {
    return notEstablished("record_size_mismatch", `${where}: header and content sizes do not add up to the payload size ${String(p)}`);
  }

  const columns: RecordColumn[] = [];
  let offset = headerSize;
  serialTypes.forEach((serialType, index) => {
    const length = Number(sizeOf(serialType));
    const end = offset + length;
    const placement: RecordColumn["placement"] =
      length === 0 ? (offset <= l ? "local" : "overflow") : end <= l ? "local" : offset >= l ? "overflow" : "crosses";
    columns.push(Object.freeze({ index, serialType: Number(serialType), kind: kindOf(serialType), payloadOffset: offset, length, placement }));
    offset = end;
  });

  const record: DecodedRecord = Object.freeze({
    owner,
    headerSize,
    payloadSize: p,
    localLength: l,
    columns: Object.freeze(columns),
  });
  decoded.add(record);
  return established(record);
}

function sameOwner(a: OverflowOwner, b: OverflowOwner): boolean {
  return a.leafPage === b.leafPage && a.cellIndex === b.cellIndex && a.cellOffset === b.cellOffset && a.rowid === b.rowid;
}

/**
 * The value of an integer column (serial types 1-6, 8, 9) as a signed bigint
 * (G6). `record` must come from decodeRecord for this chain (full owner
 * identity: leaf page, cell index, cell offset and rowid), and `column` must be
 * that record's own column entry.
 */
export function readIntegerColumn(source: PageSource, chain: OverflowChain, record: DecodedRecord, column: RecordColumn): Outcome<bigint> {
  if (!decoded.has(record)) {
    return notEstablished("invalid_argument", "the record was not produced by decodeRecord");
  }
  if (!sameOwner(record.owner, chain.owner) || record.payloadSize !== chain.payloadSize || record.localLength !== chain.localLength) {
    return notEstablished("invalid_argument", `record of leaf ${String(record.owner.leafPage)} cell ${String(record.owner.cellIndex)} does not belong to the chain of leaf ${String(chain.owner.leafPage)} cell ${String(chain.owner.cellIndex)}`);
  }
  if (!Number.isSafeInteger(column.index) || record.columns[column.index] !== column) {
    return notEstablished("invalid_argument", `column ${String(column.index)} is not an entry of this record`);
  }
  if (column.kind === "integer-zero") return established(0n);
  if (column.kind === "integer-one") return established(1n);
  if (column.kind !== "integer") {
    return notEstablished("invalid_argument", `column ${String(column.index)} is ${column.kind}, not an integer`);
  }

  const start = column.payloadOffset;
  const n = column.length;
  const buffer = new Uint8Array(n);
  let filled = 0;
  for (const segment of chain.segments) {
    const s = Math.max(start, segment.payloadStart);
    const e = Math.min(start + n, segment.payloadStart + segment.length);
    if (s >= e) continue;
    const image = source.readPage(segment.pageNumber);
    if (!image.ok) return image;
    const piece = subrange(image.value.bytes(), segment.pageOffset + (s - segment.payloadStart), e - s);
    if (!piece.ok) {
      return notEstablished("invalid_argument", `column ${String(column.index)}: a payload piece lies outside page ${String(segment.pageNumber)}`);
    }
    buffer.set(piece.value, s - start);
    filled += e - s;
  }
  if (filled !== n) {
    return notEstablished("invalid_argument", `column ${String(column.index)}: the chain's pieces cover ${String(filled)} of its ${String(n)} bytes`);
  }
  let unsigned = 0n;
  for (const byte of buffer) unsigned = (unsigned << 8n) | BigInt(byte);
  return established(BigInt.asIntN(8 * n, unsigned));
}
