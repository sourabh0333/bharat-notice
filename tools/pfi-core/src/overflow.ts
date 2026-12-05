/**
 * Overflow chain of one table leaf cell.
 *
 * Source: P-FI Revision 6
 *   - section 1.8, Overflow: "the first 4 bytes give the next page (0 = last),
 *     and the rest is content"; U - 4 content bytes per page [Choice];
 *   - section 1.8, Chain checks: "every page lies from 2 to N"; "no repeats"
 *     (here: within one chain); "the page count equals ceil((P - local) /
 *     (U - 4))"; "the bytes add up exactly"; "the final pointer is 0";
 *   - section 1.7.7 step 9: the payload size must be within the overflow-capacity
 *     bound. Founder decision G1 (2026-11-30): at most N - 1 overflow pages,
 *     P - local <= (N - 1) * (U - 4), compared in bigint before any page is read;
 *   - section 1.10: an inconsistent overflow chain is Not established.
 *
 * Founder decisions for this stage (2026-11-30):
 *   - D14 is deferred: page-role conflicts across trees or across chains are not
 *     checked here. Each overflow page is returned with its role ("overflow") and
 *     owner (leaf page, cell index, cell offset, rowid) for the later ownership
 *     stage. Repeats within one chain are detected (overflow_chain_cycle).
 *   - No hashing and no payload bytes here: the result gives where each piece of
 *     the payload lies (page, offset, length), never its content.
 *
 * Algorithm:
 *   1. leafPage must be from 1 to N; the cell must be a table leaf cell.
 *   2. A null overflow pointer requires P = local length (single local piece). A
 *      non-null pointer requires P > local length; a zero-page chain is never
 *      accepted when a pointer exists. A mismatch is invalid_argument.
 *   3. V = P - local (bigint); V > (N - 1) * (U - 4) (bigint) is
 *      payload_size_exceeds_bound. Only then are values converted to number
 *      (V < 2^48: N <= 2^32 - 2, U <= 65,536). R = ceil(V / (U - 4)).
 *   4. For k = 1 to R: the page lies from 2 to N; it is not already in this
 *      chain; it can be obtained from the page source; its next pointer is the
 *      big-endian 4-byte value at offset 0; it holds min(remaining, U - 4)
 *      content bytes from offset 4. Before the last page, a next pointer of 0 is
 *      overflow_chain_too_short. On the last expected page, a non-zero next
 *      pointer is overflow_chain_too_long at once; the page it points to is not
 *      range-checked, read or recorded.
 *   5. Accounting (enforced, unreachable when step 4 succeeds): local plus the
 *      content lengths equals P; every page but the last holds U - 4 bytes, the
 *      last 1 to U - 4; the pieces cover the payload from 0 to P exactly.
 * Not checked (Revision 6 gives no rule): bytes on the last page after its
 * content, and bytes between U and the page size.
 *
 * Results are frozen and hold page numbers, offsets, lengths and the owner's
 * rowid; never page bytes. Not-established details give page numbers, counts
 * and cell indexes, never payload content.
 */
import { established, notEstablished, type Outcome } from "./outcome.ts";
import { readU32BE } from "./byte-reader.ts";
import type { TableLeafCell } from "./btree.ts";
import type { PageSource } from "./page-source.ts";

/** Who owns an overflow page: kept for the later D14 ownership stage. */
export interface OverflowOwner {
  /** The leaf page holding the cell. */
  readonly leafPage: number;
  /** The cell's position in that page's pointer array (TableLeafCell.index). */
  readonly cellIndex: number;
  /** The cell's offset on the leaf page (TableLeafCell.offset). */
  readonly cellOffset: number;
  /** The cell's rowid (TableLeafCell.rowid). */
  readonly rowid: bigint;
}

export interface OverflowPage {
  readonly pageNumber: number;
  /** Position in the chain, 1 to requiredPages. */
  readonly sequence: number;
  /** The page's role, for D14. Always "overflow" in this stage. */
  readonly role: "overflow";
  readonly owner: OverflowOwner;
  /** Content bytes on this page: U - 4, or 1 to U - 4 on the last page. */
  readonly contentLength: number;
  /** Where this page's content starts within the payload (0-based). */
  readonly payloadStart: number;
  /** The next-page pointer as read; 0 on the last page. */
  readonly nextPage: number;
}

/** Where one piece of the payload lies. Locations only, no bytes. */
export interface PayloadSegment {
  readonly kind: "local" | "overflow";
  readonly pageNumber: number;
  /** Offset within the page: the local payload offset, or 4 on an overflow page. */
  readonly pageOffset: number;
  readonly length: number;
  readonly payloadStart: number;
}

export interface OverflowChain {
  readonly owner: OverflowOwner;
  /** P, converted from the cell's bigint after the bound check. */
  readonly payloadSize: number;
  readonly usableSize: number;
  readonly localLength: number;
  /** P - local. */
  readonly overflowLength: number;
  /** R = ceil((P - local) / (U - 4)); 0 when there is no overflow. */
  readonly requiredPages: number;
  /** In chain order; empty when there is no overflow. */
  readonly pages: readonly OverflowPage[];
  /** The local piece first, then one piece per overflow page; together they cover the payload from 0 to P exactly. */
  readonly segments: readonly PayloadSegment[];
}

/** First byte of an overflow page's content (after the 4-byte next pointer). */
const CONTENT_OFFSET = 4;

/**
 * Follows the overflow chain of `cell`, a table leaf cell on page `leafPage`,
 * with the checks listed in this module's header.
 */
export function readOverflowChain(source: PageSource, leafPage: number, cell: TableLeafCell): Outcome<OverflowChain> {
  const n = source.databaseSize.pageCount;
  const u = source.header.usableSize;

  // 1. Arguments.
  if (!Number.isSafeInteger(leafPage) || leafPage < 1 || leafPage > n) {
    return notEstablished("invalid_argument", `leaf page ${String(leafPage)} is not from 1 to N = ${String(n)}`);
  }
  if (cell.kind !== "table-leaf") {
    return notEstablished("invalid_argument", `page ${String(leafPage)}: not a table leaf cell`);
  }
  const local = cell.localPayloadLength;
  const p = cell.payloadSize;
  if (!Number.isSafeInteger(local) || local < 0 || typeof p !== "bigint" || p < 0n) {
    return notEstablished("invalid_argument", `page ${String(leafPage)} cell ${String(cell.index)}: invalid payload or local size`);
  }
  const localBig = BigInt(local);
  const owner: OverflowOwner = Object.freeze({
    leafPage,
    cellIndex: cell.index,
    cellOffset: cell.offset,
    rowid: cell.rowid,
  });
  const localSegment: PayloadSegment = Object.freeze({
    kind: "local",
    pageNumber: leafPage,
    pageOffset: cell.localPayloadOffset,
    length: local,
    payloadStart: 0,
  });

  // 2. Pointer and sizes must agree.
  if (cell.overflowPage === null) {
    if (p !== localBig) {
      return notEstablished(
        "invalid_argument",
        `page ${String(leafPage)} cell ${String(cell.index)}: no overflow pointer, but the payload size differs from the local length ${String(local)}`,
      );
    }
    return established(
      Object.freeze({
        owner,
        payloadSize: local,
        usableSize: u,
        localLength: local,
        overflowLength: 0,
        requiredPages: 0,
        pages: Object.freeze([]),
        segments: Object.freeze([localSegment]),
      }),
    );
  }
  if (p <= localBig) {
    return notEstablished(
      "invalid_argument",
      `page ${String(leafPage)} cell ${String(cell.index)}: an overflow pointer, but the payload size is not greater than the local length ${String(local)}`,
    );
  }

  // 3. Bound (G1), in bigint before any conversion.
  const v = p - localBig;
  const maximum = BigInt(n - 1) * BigInt(u - 4);
  if (v > maximum) {
    return notEstablished(
      "payload_size_exceeds_bound",
      `page ${String(leafPage)} cell ${String(cell.index)}: overflow bytes exceed (N - 1) * (U - 4) for N = ${String(n)}, U = ${String(u)}`,
    );
  }
  const overflowLength = Number(v);
  const payloadSize = Number(p);
  const capacity = u - 4;
  const required = Math.floor((overflowLength + capacity - 1) / capacity);

  // 4. Walk.
  const visited = new Set<number>();
  const pages: OverflowPage[] = [];
  const segments: PayloadSegment[] = [localSegment];
  let pageNumber = cell.overflowPage;
  let remaining = overflowLength;
  let payloadStart = local;
  for (let k = 1; k <= required; k += 1) {
    if (!Number.isSafeInteger(pageNumber) || pageNumber < 2 || pageNumber > n) {
      return notEstablished(
        "overflow_page_out_of_range",
        `page ${String(leafPage)} cell ${String(cell.index)}: overflow page ${String(k)} of ${String(required)} is ${String(pageNumber)}, outside 2 to ${String(n)}`,
      );
    }
    if (visited.has(pageNumber)) {
      return notEstablished(
        "overflow_chain_cycle",
        `page ${String(leafPage)} cell ${String(cell.index)}: overflow page ${String(pageNumber)} appears again at position ${String(k)}`,
      );
    }
    visited.add(pageNumber);
    const image = source.readPage(pageNumber);
    if (!image.ok) return image;
    const next = readU32BE(image.value.bytes(), 0);
    if (!next.ok) return next;
    const contentLength = Math.min(remaining, capacity);
    pages.push(
      Object.freeze({
        pageNumber,
        sequence: k,
        role: "overflow",
        owner,
        contentLength,
        payloadStart,
        nextPage: next.value,
      }),
    );
    segments.push(
      Object.freeze({ kind: "overflow", pageNumber, pageOffset: CONTENT_OFFSET, length: contentLength, payloadStart }),
    );
    payloadStart += contentLength;
    remaining -= contentLength;
    if (k < required) {
      if (next.value === 0) {
        return notEstablished(
          "overflow_chain_too_short",
          `page ${String(leafPage)} cell ${String(cell.index)}: overflow page ${String(pageNumber)} (${String(k)} of ${String(required)}) has next pointer 0`,
        );
      }
      pageNumber = next.value;
    } else if (next.value !== 0) {
      return notEstablished(
        "overflow_chain_too_long",
        `page ${String(leafPage)} cell ${String(cell.index)}: the last required overflow page ${String(pageNumber)} has a non-zero next pointer`,
      );
    }
  }

  // 5. Accounting.
  const total = local + pages.reduce((sum, page) => sum + page.contentLength, 0);
  const sizesValid = pages.every((page, i) =>
    i < pages.length - 1 ? page.contentLength === capacity : page.contentLength >= 1 && page.contentLength <= capacity,
  );
  let cursor = 0;
  let contiguous = true;
  for (const segment of segments) {
    if (segment.payloadStart !== cursor) contiguous = false;
    cursor += segment.length;
  }
  if (total !== payloadSize || !sizesValid || !contiguous || cursor !== payloadSize || pages.length !== required) {
    return notEstablished(
      "overflow_accounting_mismatch",
      `page ${String(leafPage)} cell ${String(cell.index)}: local and overflow content do not add up to the payload size`,
    );
  }

  return established(
    Object.freeze({
      owner,
      payloadSize,
      usableSize: u,
      localLength: local,
      overflowLength,
      requiredPages: required,
      pages: Object.freeze(pages),
      segments: Object.freeze(segments),
    }),
  );
}
