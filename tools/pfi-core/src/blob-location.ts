/**
 * Blob location: where a row's blob column lies (local part, overflow, or
 * both).
 *
 * Source: P-FI Revision 6
 *   - section 1.8, Blob location: b_off and L come from the record's serial
 *     types, for the blob column [Confirm D22]; L must equal the reference
 *     length; a record header past the local part is Not established
 *     (src/record.ts);
 *   - section 1.8, Results: "entirely local", "crosses the local/overflow
 *     boundary" or "entirely in overflow", reported with P, U, X, the local
 *     size, b_off, L and the number of pages;
 *   - section 1.10: row not found, an inconsistent overflow chain, and a
 *     blob-column or length mismatch are Not established.
 *
 * Founder decisions (2026-11-30):
 *   - G2: `blobColumn` is a required 0-based position in the stored record,
 *     counting the NULL placeholder of an INTEGER PRIMARY KEY column. No SQL
 *     parsing and no column-name discovery. D22 (the real table and column)
 *     remains unresolved; both are parameters.
 *   - `expectedLength` is required (the reference length, from section 1.9
 *     later).
 *   - G9: `overflowPageCount` is the number of overflow pages in the record's
 *     chain; `blobPageCount` is the number of distinct pages holding at least
 *     one byte of the blob column (the leaf included when the blob has local
 *     bytes), from the chain's piece boundaries only.
 *   - Zero-length blob: handled before the ordinary classification; b_off <= local
 *     is "entirely local", otherwise "entirely in overflow"; blobPageCount is 0.
 *
 * Order (the first failure decides): both numeric arguments must be safe,
 * non-negative integers (invalid_argument, before any source access); then
 * traceRow (search, overflow chain, ownership claims); decodeRecord; the column
 * must exist (blob_column_missing), be a BLOB (blob_column_not_blob) and have
 * the expected length (blob_length_mismatch); then classification and counts.
 *
 * The result is frozen and holds numbers, the rowid, the location label and the
 * ledger; never blob, payload or record bytes. Not-established details give
 * positions, lengths and page numbers only.
 */
import { established, notEstablished, type Outcome } from "./outcome.ts";
import { decodeRecord } from "./record.ts";
import { traceRow, type PageLedger } from "./ownership.ts";
import type { PageSource } from "./page-source.ts";

export type BlobPlacement = "entirely local" | "crosses the local/overflow boundary" | "entirely in overflow";

export interface BlobLocation {
  readonly rowid: bigint;
  readonly leafPage: number;
  readonly cellIndex: number;
  /** P. */
  readonly payloadSize: number;
  /** U. */
  readonly usableSize: number;
  /** X = U - 35. */
  readonly maxLocal: number;
  /** The local size. */
  readonly localLength: number;
  /** b_off. */
  readonly blobOffset: number;
  /** L (equal to expectedLength). */
  readonly blobLength: number;
  readonly location: BlobPlacement;
  /** Pages in the record's overflow chain. */
  readonly overflowPageCount: number;
  /** Distinct pages holding at least one blob byte (the leaf included when the blob has local bytes). */
  readonly blobPageCount: number;
  readonly ledger: PageLedger;
}

/**
 * Locates the blob column at position `blobColumn` of the row `rowid` in the
 * table B-tree rooted at `tableRoot`, whose blob must be `expectedLength`
 * bytes long.
 */
export function locateBlob(
  source: PageSource,
  tableRoot: number,
  rowid: bigint,
  blobColumn: number,
  expectedLength: number,
  ledger: PageLedger,
): Outcome<BlobLocation> {
  if (!Number.isSafeInteger(blobColumn) || blobColumn < 0) {
    return notEstablished("invalid_argument", "the blob column position must be a non-negative safe integer");
  }
  if (!Number.isSafeInteger(expectedLength) || expectedLength < 0) {
    return notEstablished("invalid_argument", "the expected blob length must be a non-negative safe integer");
  }

  const trace = traceRow(source, tableRoot, rowid, ledger);
  if (!trace.ok) return trace;
  const { search, chain } = trace.value;
  const record = decodeRecord(source, chain);
  if (!record.ok) return record;
  const where = `leaf ${String(search.leafPage)} cell ${String(search.cell.index)}`;

  const column = record.value.columns[blobColumn];
  if (column === undefined) {
    return notEstablished("blob_column_missing", `${where}: the record has ${String(record.value.columns.length)} columns, no column at position ${String(blobColumn)}`);
  }
  if (column.kind !== "blob") {
    return notEstablished("blob_column_not_blob", `${where}: column ${String(blobColumn)} is ${column.kind}, not a BLOB`);
  }
  if (column.length !== expectedLength) {
    return notEstablished("blob_length_mismatch", `${where}: column ${String(blobColumn)} is ${String(column.length)} bytes, not the expected ${String(expectedLength)}`);
  }

  const start = column.payloadOffset;
  const length = column.length;
  const local = chain.localLength;
  let location: BlobPlacement;
  let blobPageCount: number;
  if (length === 0) {
    location = start <= local ? "entirely local" : "entirely in overflow";
    blobPageCount = 0;
  } else {
    const end = start + length;
    location = end <= local ? "entirely local" : start >= local ? "entirely in overflow" : "crosses the local/overflow boundary";
    const pages = new Set<number>();
    for (const segment of chain.segments) {
      if (Math.max(start, segment.payloadStart) < Math.min(end, segment.payloadStart + segment.length)) {
        pages.add(segment.pageNumber);
      }
    }
    blobPageCount = pages.size;
  }

  return established(
    Object.freeze({
      rowid: search.cell.rowid,
      leafPage: search.leafPage,
      cellIndex: search.cell.index,
      payloadSize: chain.payloadSize,
      usableSize: chain.usableSize,
      maxLocal: chain.usableSize - 35,
      localLength: local,
      blobOffset: start,
      blobLength: length,
      location,
      overflowPageCount: chain.pages.length,
      blobPageCount,
      ledger: trace.value.ledger,
    }),
  );
}
