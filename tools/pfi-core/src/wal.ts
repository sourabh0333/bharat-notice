/**
 * WAL header and frame validation: the valid prefix V and the commit
 * boundary C.
 *
 * Sources: P-FI Revision 6
 *   - section 1.3 (WAL page size: 4 bytes at offset 8, 65,536 stored directly;
 *     it must equal the database page size; 65,536 with a WAL is Not
 *     established, D1);
 *   - section 1.4 (WAL header, frame header, checksum rule, geometry, frame
 *     validity, valid prefix);
 *   - section 1.5.1 (commit boundary C);
 *   - section 1.10 (fail-closed list);
 * as amended by founder decisions of 2026-11-28 (recorded in the README):
 *   - D5: salts match but the checksum fails -> the valid prefix ends before
 *     that frame (it is no longer Not established);
 *   - page number 0: checked only after the salts match; such a frame ends the
 *     valid prefix before it;
 *   - a listed WAL of exactly 0 bytes is a distinct "empty" state (present,
 *     no frames), whatever the database page size; 1-31 bytes stay Not
 *     established;
 *   - D1 unchanged: a WAL header declaring 65,536-byte pages is Not
 *     established (a zero-byte WAL has no header, so D1 does not apply);
 *   - no page-number maximum here: the page-count limit applies to N in the
 *     page-source module.
 *
 * WAL header: eight big-endian unsigned 32-bit values (section 1.4).
 *   0 magic (0x377f0682 or 0x377f0683); 4 version (3007000); 8 page size;
 *   12 checkpoint sequence; 16 salt-1; 20 salt-2; 24 checksum-1; 28 checksum-2.
 * Frame header: six big-endian unsigned 32-bit values (section 1.4).
 *   0 page number; 4 commit size (database size in pages after the commit,
 *   otherwise 0); 8 salt-1; 12 salt-2; 16 checksum-1; 20 checksum-2.
 *
 * Checksums (section 1.4, rule 7; computed by wal-checksum.ts): the header
 * checksum covers bytes 0-23 starting from s0 = s1 = 0. Frame checksums
 * continue that running value through each frame's first 8 header bytes and
 * then its page data, in frame order. The magic sets the checksum byte order.
 *
 * Geometry [Choice, section 1.4]: frame i starts at 32 + (i - 1)(24 + S);
 * F = floor((Lw - 32) / (24 + S)) complete frames; a partial tail is "beyond
 * valid prefix".
 *
 * Valid prefix: frames are examined in order from frame 1. The checks on each
 * frame are made in the order SQLite's walDecodeFrame() uses:
 *   1. salts must equal the header's;
 *   2. the page number must not be 0;
 *   3. the checksum must equal the running checksum.
 * The first frame failing any of them ends the prefix: V = i - 1, and no later
 * frame is examined or accepted. The result records which check failed and
 * the frame index.
 * Commit boundary (section 1.5.1): C is the largest i <= V with a non-zero
 * commit size, or 0 if there is none.
 *
 * Not here: N when C > 0, the page-count maximum for that N, page selection
 * sel(p), the page-size cut-off and missing pages (sections 1.5.2-1.5.5)
 * belong to the page-source module. Results hold offsets and header values
 * only, never page data or other file bytes.
 */
import { established, notEstablished, type Outcome } from "./outcome.ts";
import { readU32BE, subrange } from "./byte-reader.ts";
import {
  INITIAL_WAL_CHECKSUM,
  extendWalChecksum,
  readStoredWalChecksum,
  walByteOrderFromMagic,
  walChecksumsEqual,
  type WalByteOrder,
  type WalChecksum,
} from "./wal-checksum.ts";

export const WAL_HEADER_SIZE = 32;
export const WAL_FRAME_HEADER_SIZE = 24;
/** The only WAL format version (section 1.4). */
export const WAL_FORMAT_VERSION = 3007000;

/** 65,536-byte pages with a WAL are outside the initial scope (section 1.3; D1). */
const D1_UNSUPPORTED_WAL_PAGE_SIZE = 65536;

export interface WalFrame {
  /** 1-based frame index i. */
  readonly index: number;
  /** Byte offset of the frame header in the WAL: 32 + (i - 1)(24 + S). */
  readonly offset: number;
  /** Byte offset of the frame's page data: offset + 24. */
  readonly dataOffset: number;
  /** Page number (never 0 in a returned frame). */
  readonly pageNumber: number;
  /** Database size in pages after the commit; 0 if not a commit frame. */
  readonly commitSize: number;
  /** True when commitSize is non-zero. */
  readonly isCommit: boolean;
}

/** Why a frame ended the valid prefix. */
export type WalFrameStopReason = "salt_mismatch" | "page_number_zero" | "checksum_mismatch";

/** A WAL with a valid header (and zero or more frames). */
export interface WalWithHeader {
  readonly kind: "with-header";
  readonly byteOrder: WalByteOrder;
  /** S: the WAL page size, equal to the database page size. */
  readonly pageSize: number;
  readonly checkpointSequence: number;
  readonly salt1: number;
  readonly salt2: number;
  /** Lw: the WAL length in bytes. */
  readonly walLength: number;
  /** F: complete frames in the file. */
  readonly completeFrameCount: number;
  /** Bytes after the last complete frame (a partial frame); beyond the valid prefix. */
  readonly partialTailBytes: number;
  /** Frames 1 to V, in order. */
  readonly validFrames: readonly WalFrame[];
  /** V: length of the valid prefix. */
  readonly validPrefixLength: number;
  /** C: the last commit frame within the valid prefix, or 0. */
  readonly commitBoundary: number;
  /** Why the prefix ended: after all complete frames, or at a frame that failed a check. */
  readonly prefixEnd: "end_of_complete_frames" | WalFrameStopReason;
  /** The frame that ended the prefix (V + 1), or null when all complete frames were valid. */
  readonly stopFrameIndex: number | null;
  /** Offset where the region beyond the valid prefix starts: 32 + V(24 + S). */
  readonly beyondPrefixOffset: number;
}

/** A listed WAL of exactly 0 bytes: present, with no header and no frames. */
export interface EmptyWal {
  readonly kind: "empty";
  readonly walLength: 0;
  readonly validFrames: readonly WalFrame[];
  readonly validPrefixLength: 0;
  readonly commitBoundary: 0;
}

export type WalParseResult = WalWithHeader | EmptyWal;

/** No WAL was listed (section 1.2, "WAL absent"). Distinct from an empty WAL. */
export interface AbsentWal {
  readonly kind: "absent";
}

export type WalState = AbsentWal | WalParseResult;

/**
 * The WAL page size from its 4-byte field (section 1.3): a power of two from
 * 512 to 65,536, with 65,536 stored directly. Unlike the database header, the
 * value 1 is not a page size here. Whether 65,536 is accepted alongside a
 * database is a separate check (D1) in parseWal.
 */
export function decodeWalPageSize(field: number): Outcome<number> {
  if (
    Number.isSafeInteger(field) &&
    field >= 512 &&
    field <= 65536 &&
    (field & (field - 1)) === 0
  ) {
    return established(field);
  }
  return notEstablished(
    "invalid_wal_page_size",
    `WAL page-size field ${String(field)} is not a power of two from 512 to 65536`,
  );
}

/**
 * The WAL state: `null` means no WAL was listed (absent); otherwise the listed
 * WAL's bytes are parsed by parseWal.
 */
export function walState(
  wal: Uint8Array | null,
  databasePageSize: number,
): Outcome<WalState> {
  if (wal === null) return established({ kind: "absent" });
  return parseWal(wal, databasePageSize);
}

/**
 * Parses and validates a listed WAL held in memory. `databasePageSize` is S
 * from the database header (already normalized, so 65,536 is 65536).
 *   - exactly 0 bytes: the "empty" result;
 *   - 1-31 bytes, or any failed header check: Not established;
 *   - otherwise: the header values, V, C and why the prefix ended.
 * No partial result is returned when a header check fails.
 */
export function parseWal(
  wal: Uint8Array,
  databasePageSize: number,
): Outcome<WalParseResult> {
  const expected = decodeWalPageSize(databasePageSize);
  if (!expected.ok) {
    return notEstablished(
      "invalid_argument",
      `database page size ${String(databasePageSize)} is not a valid page size`,
    );
  }

  if (wal.length === 0) {
    // A zero-byte WAL is the empty state whatever the database page size,
    // including 65,536: it has no header, so no WAL page size for D1 to refuse
    // (founder clarification, 2026-11-28).
    const empty: EmptyWal = {
      kind: "empty",
      walLength: 0,
      validFrames: [],
      validPrefixLength: 0,
      commitBoundary: 0,
    };
    return established(empty);
  }

  const headerView = subrange(wal, 0, WAL_HEADER_SIZE);
  if (!headerView.ok) {
    return notEstablished(
      "wal_header_too_short",
      `${String(wal.length)} bytes is shorter than the ${String(WAL_HEADER_SIZE)}-byte WAL header`,
    );
  }
  const header = headerView.value;

  const magic = readU32BE(header, 0);
  if (!magic.ok) return magic;
  const byteOrder = walByteOrderFromMagic(magic.value);
  if (!byteOrder.ok) return byteOrder;

  // The header checksum covers bytes 0-23 and starts from zero.
  const headerChecksum = extendWalChecksum(
    INITIAL_WAL_CHECKSUM,
    header.subarray(0, 24),
    byteOrder.value,
  );
  if (!headerChecksum.ok) return headerChecksum;
  const storedHeaderChecksum = readStoredWalChecksum(header, 24);
  if (!storedHeaderChecksum.ok) return storedHeaderChecksum;
  if (!walChecksumsEqual(headerChecksum.value, storedHeaderChecksum.value)) {
    return notEstablished(
      "wal_header_checksum_mismatch",
      "WAL header checksum does not match bytes 0-23",
    );
  }

  const version = readU32BE(header, 4);
  if (!version.ok) return version;
  if (version.value !== WAL_FORMAT_VERSION) {
    return notEstablished(
      "invalid_wal_version",
      `WAL format version ${String(version.value)} is not ${String(WAL_FORMAT_VERSION)}`,
    );
  }

  const pageSizeField = readU32BE(header, 8);
  if (!pageSizeField.ok) return pageSizeField;
  const pageSize = decodeWalPageSize(pageSizeField.value);
  if (!pageSize.ok) return pageSize;
  if (pageSize.value !== expected.value) {
    return notEstablished(
      "wal_page_size_mismatch",
      `WAL page size ${String(pageSize.value)} differs from the database page size ${String(expected.value)}`,
    );
  }
  if (pageSize.value === D1_UNSUPPORTED_WAL_PAGE_SIZE) return d1Unsupported();

  const checkpointSequence = readU32BE(header, 12);
  if (!checkpointSequence.ok) return checkpointSequence;
  const salt1 = readU32BE(header, 16);
  if (!salt1.ok) return salt1;
  const salt2 = readU32BE(header, 20);
  if (!salt2.ok) return salt2;

  const frameSize = WAL_FRAME_HEADER_SIZE + pageSize.value;
  const afterHeader = wal.length - WAL_HEADER_SIZE;
  const completeFrameCount = Math.floor(afterHeader / frameSize);
  const partialTailBytes = afterHeader - completeFrameCount * frameSize;

  const validFrames: WalFrame[] = [];
  let running: WalChecksum = headerChecksum.value;
  let commitBoundary = 0;
  let prefixEnd: WalWithHeader["prefixEnd"] = "end_of_complete_frames";
  let stopFrameIndex: number | null = null;

  for (let index = 1; index <= completeFrameCount; index += 1) {
    const offset = WAL_HEADER_SIZE + (index - 1) * frameSize;
    const frameView = subrange(wal, offset, frameSize);
    if (!frameView.ok) return frameView;
    const frame = frameView.value;

    // 1. Salts.
    const frameSalt1 = readU32BE(frame, 8);
    if (!frameSalt1.ok) return frameSalt1;
    const frameSalt2 = readU32BE(frame, 12);
    if (!frameSalt2.ok) return frameSalt2;
    if (frameSalt1.value !== salt1.value || frameSalt2.value !== salt2.value) {
      prefixEnd = "salt_mismatch";
      stopFrameIndex = index;
      break;
    }

    // 2. Page number, checked only once the salts match.
    const pageNumber = readU32BE(frame, 0);
    if (!pageNumber.ok) return pageNumber;
    if (pageNumber.value === 0) {
      prefixEnd = "page_number_zero";
      stopFrameIndex = index;
      break;
    }

    // 3. Checksum, continuing the running value (D5: a failure ends the prefix).
    const afterFrameHeader = extendWalChecksum(running, frame.subarray(0, 8), byteOrder.value);
    if (!afterFrameHeader.ok) return afterFrameHeader;
    const afterPageData = extendWalChecksum(
      afterFrameHeader.value,
      frame.subarray(WAL_FRAME_HEADER_SIZE),
      byteOrder.value,
    );
    if (!afterPageData.ok) return afterPageData;
    const storedFrameChecksum = readStoredWalChecksum(frame, 16);
    if (!storedFrameChecksum.ok) return storedFrameChecksum;
    if (!walChecksumsEqual(afterPageData.value, storedFrameChecksum.value)) {
      prefixEnd = "checksum_mismatch";
      stopFrameIndex = index;
      break;
    }

    const commitSize = readU32BE(frame, 4);
    if (!commitSize.ok) return commitSize;

    validFrames.push({
      index,
      offset,
      dataOffset: offset + WAL_FRAME_HEADER_SIZE,
      pageNumber: pageNumber.value,
      commitSize: commitSize.value,
      isCommit: commitSize.value !== 0,
    });
    if (commitSize.value !== 0) commitBoundary = index;
    running = afterPageData.value;
  }

  const validPrefixLength = validFrames.length;
  const result: WalWithHeader = {
    kind: "with-header",
    byteOrder: byteOrder.value,
    pageSize: pageSize.value,
    checkpointSequence: checkpointSequence.value,
    salt1: salt1.value,
    salt2: salt2.value,
    walLength: wal.length,
    completeFrameCount,
    partialTailBytes,
    validFrames,
    validPrefixLength,
    commitBoundary,
    prefixEnd,
    stopFrameIndex,
    beyondPrefixOffset: WAL_HEADER_SIZE + validPrefixLength * frameSize,
  };
  return established(result);
}

function d1Unsupported(): Outcome<WalParseResult> {
  return notEstablished(
    "wal_page_size_65536_unsupported",
    "65536-byte pages with a WAL are outside the initial scope (D1)",
  );
}
