/**
 * SQLite database header (the first 100 bytes of the main file, and of a
 * page-1 image).
 *
 * Sources: P-FI Revision 6
 *   - section 1.3 (page size; reserved bytes; usable size U);
 *   - section 1.5.2 (database size N when C = 0, i.e. no committed WAL frame);
 *   - section 1.6b (page-1 bootstrap and validation);
 *   - section 1.10 (fail-closed list).
 *
 * Field map. Every multi-byte field is big-endian. Revision 6 states the
 * widths of offsets 16 (2 bytes), 24 and 92 (4 bytes each). The widths of
 * offsets 20 (1 byte), 28 (4 bytes) and 56 (4 bytes) come from the header
 * table of the SQLite file format, section 1.3, which Revision 6 cites for
 * these fields.
 *
 *   offset  width  field
 *   0       16     magic: 53 51 4c 69 74 65 20 66 6f 72 6d 61 74 20 33 00
 *   16      2      page size; the value 1 means 65,536
 *   20      1      reserved bytes per page
 *   24      4      file change counter
 *   28      4      in-header database size, in pages
 *   56      4      text encoding: 1 UTF-8, 2 UTF-16le, 3 UTF-16be
 *   92      4      version-valid-for number
 *
 * Two parses (correction F5, 2026-11-28, after the D6-A controls):
 *   - parseBootstrapHeader: the main file's first 100 bytes; every check above
 *     except the text encoding;
 *   - parseDatabaseHeader: the selected page-1 image; the bootstrap checks plus
 *     the text encoding (offset 56).
 *
 * The schema format number (offset 44) is not read: Revision 6 specifies no
 * check for it, so none was added.
 *
 * Not here:
 *   - The WAL header's page size is a different field: 4 bytes at WAL offset
 *     8, storing 65,536 directly (section 1.3). Comparing it with this page
 *     size, and refusing 65,536 when a WAL is present (D1), belong to the WAL
 *     module.
 *   - Page 1's B-tree page type (5 or 13, section 1.6b) is checked by the
 *     B-tree module; it lies after this 100-byte header.
 *   - N when C > 0 (frame C's commit size) and the rule for pages that can't
 *     be obtained (section 1.5.4) belong to the WAL and page-source modules.
 *   - Other header fields are not read, because Revision 6 specifies no
 *     check for them.
 */
import { established, notEstablished, type Outcome } from "./outcome.ts";
import { readU8, readU16BE, readU32BE, subrange } from "./byte-reader.ts";

/** Size of the database header (section 1.6b, "the first 100 bytes"). */
export const DATABASE_HEADER_SIZE = 100;

/** The 16-byte SQLite signature (section 1.6b): "SQLite format 3" and a NUL. */
export const SQLITE_DATABASE_MAGIC: readonly number[] = Object.freeze([
  0x53, 0x51, 0x4c, 0x69, 0x74, 0x65, 0x20, 0x66,
  0x6f, 0x72, 0x6d, 0x61, 0x74, 0x20, 0x33, 0x00,
]);

/** U must be at least this (section 1.3). */
export const MINIMUM_USABLE_SIZE = 480;

/** The only supported text encoding: 1, UTF-8 (section 1.6b; D10). */
export const TEXT_ENCODING_UTF8 = 1;

/**
 * The largest database page count accepted: 4,294,967,294 (2^32 - 2).
 * Source: SQLite file format section 1.2, "The maximum page number is
 * 4294967294 (2^32 - 2)". Applied to the selected page count N on both
 * section 1.5.2 paths by founder decision (2026-11-28); Revision 6 itself does
 * not state this limit.
 */
export const MAXIMUM_PAGE_COUNT = 4294967294;

const OFFSET_PAGE_SIZE = 16;
const OFFSET_RESERVED_BYTES = 20;
const OFFSET_CHANGE_COUNTER = 24;
const OFFSET_IN_HEADER_SIZE = 28;
const OFFSET_TEXT_ENCODING = 56;
const OFFSET_VERSION_VALID_FOR = 92;

/**
 * The main-file bootstrap (section 1.6b, "the first 100 bytes of the main
 * file"): the fields needed to find and select pages. The text encoding is
 * not part of it: it is checked on the selected page-1 image (DatabaseHeader).
 */
export interface BootstrapHeader {
  /** S: the normalized page size in bytes (the field value 1 becomes 65,536). */
  readonly pageSize: number;
  /** Reserved bytes at the end of each page (offset 20). */
  readonly reservedBytes: number;
  /** U = S - reserved bytes; at least 480. */
  readonly usableSize: number;
  /** Offset 24. Recorded; used only in the section 1.5.2 rule. */
  readonly fileChangeCounter: number;
  /** Offset 28. Recorded; used only in the section 1.5.2 rule. */
  readonly inHeaderDatabaseSize: number;
  /** Offset 92. Recorded; used only in the section 1.5.2 rule. */
  readonly versionValidFor: number;
}

/** A fully validated header: the bootstrap fields plus the text encoding (UTF-8 only, D10). */
export interface DatabaseHeader extends BootstrapHeader {
  /** Always 1 (UTF-8): any other value is Not established. */
  readonly textEncoding: typeof TEXT_ENCODING_UTF8;
}

/**
 * The page size given by the 2-byte database header field (section 1.3):
 * the value 1 means 65,536; otherwise a power of two from 512 to 32,768.
 * Anything else is Not established.
 */
export function normalizeDatabasePageSize(field: number): Outcome<number> {
  if (field === 1) return established(65536);
  if (
    Number.isSafeInteger(field) &&
    field >= 512 &&
    field <= 32768 &&
    (field & (field - 1)) === 0
  ) {
    return established(field);
  }
  return notEstablished(
    "invalid_page_size",
    `page-size field ${String(field)} is not 1 or a power of two from 512 to 32768`,
  );
}

/**
 * Parses the main-file bootstrap (section 1.6b): the 100-byte header at the
 * start of `bytes`. Fails closed on a short header, a wrong signature, an
 * invalid page size, or U below 480. It does not check the text encoding:
 * the main file's page 1 may be an older version than the selected page 1
 * (a database created in WAL mode keeps encoding 0 in the main file until
 * page 1 is checkpointed; found by the D6-A controls, correction F5). The
 * encoding is checked on the selected page 1 by validatePage1Header.
 */
export function parseBootstrapHeader(bytes: Uint8Array): Outcome<BootstrapHeader> {
  const headerView = subrange(bytes, 0, DATABASE_HEADER_SIZE);
  if (!headerView.ok) {
    return notEstablished(
      "database_header_too_short",
      `${String(bytes.length)} bytes is shorter than the ${String(DATABASE_HEADER_SIZE)}-byte database header`,
    );
  }
  const header = headerView.value;

  for (let index = 0; index < SQLITE_DATABASE_MAGIC.length; index += 1) {
    if (header[index] !== SQLITE_DATABASE_MAGIC[index]) {
      // The detail names the first differing position only, never its byte.
      return notEstablished(
        "invalid_database_magic",
        `database signature differs at byte ${String(index)}`,
      );
    }
  }

  const pageSizeField = readU16BE(header, OFFSET_PAGE_SIZE);
  if (!pageSizeField.ok) return pageSizeField;
  const pageSize = normalizeDatabasePageSize(pageSizeField.value);
  if (!pageSize.ok) return pageSize;

  const reservedBytes = readU8(header, OFFSET_RESERVED_BYTES);
  if (!reservedBytes.ok) return reservedBytes;
  const usableSize = pageSize.value - reservedBytes.value;
  if (usableSize < MINIMUM_USABLE_SIZE) {
    return notEstablished(
      "invalid_usable_size",
      `usable size ${String(usableSize)} (page size ${String(pageSize.value)} minus ${String(reservedBytes.value)} reserved bytes) is below ${String(MINIMUM_USABLE_SIZE)}`,
    );
  }

  const fileChangeCounter = readU32BE(header, OFFSET_CHANGE_COUNTER);
  if (!fileChangeCounter.ok) return fileChangeCounter;
  const inHeaderDatabaseSize = readU32BE(header, OFFSET_IN_HEADER_SIZE);
  if (!inHeaderDatabaseSize.ok) return inHeaderDatabaseSize;
  const versionValidFor = readU32BE(header, OFFSET_VERSION_VALID_FOR);
  if (!versionValidFor.ok) return versionValidFor;

  return established({
    pageSize: pageSize.value,
    reservedBytes: reservedBytes.value,
    usableSize,
    fileChangeCounter: fileChangeCounter.value,
    inHeaderDatabaseSize: inHeaderDatabaseSize.value,
    versionValidFor: versionValidFor.value,
  });
}

/**
 * Parses and fully validates the 100-byte header at the start of `bytes` (a
 * page-1 image): every bootstrap check, plus the text encoding. Fails closed
 * on a short header, a wrong signature, an invalid page size, U below 480, or
 * an encoding other than UTF-8 (D10).
 */
export function parseDatabaseHeader(bytes: Uint8Array): Outcome<DatabaseHeader> {
  const bootstrap = parseBootstrapHeader(bytes);
  if (!bootstrap.ok) return bootstrap;

  const textEncoding = readU32BE(bytes, OFFSET_TEXT_ENCODING);
  if (!textEncoding.ok) return textEncoding;
  if (textEncoding.value === 2 || textEncoding.value === 3) {
    return notEstablished(
      "unsupported_text_encoding",
      "text encoding is UTF-16 (value 2 or 3); only UTF-8 (1) is supported",
    );
  }
  if (textEncoding.value !== TEXT_ENCODING_UTF8) {
    return notEstablished(
      "invalid_text_encoding",
      "text encoding is not 1, 2 or 3",
    );
  }

  return established({ ...bootstrap.value, textEncoding: TEXT_ENCODING_UTF8 });
}

export interface DatabaseSizeWithoutWal {
  /** N, in pages. */
  readonly pageCount: number;
  /** Which part of the section 1.5.2 rule gave N. */
  readonly source: "in-header" | "file-length";
}

/**
 * N when C = 0: there is no WAL, or no committed frame in its valid prefix
 * (section 1.5.2). Revision 6 quotes the SQLite file format, section 1.3.7:
 *   - the in-header size (offset 28) is used if it is "non-zero and if the
 *     4-byte change counter at offset 24 exactly matches the 4-byte
 *     version-valid-for number at offset 92";
 *   - otherwise N = len(main file) / S ("computed by looking at the actual
 *     size of the database file"), and a length that isn't a multiple of S is
 *     Not established [Choice].
 *
 * When the in-header size is used, the file length is not compared with it.
 * Pages beyond the file are handled by the section 1.5.4 rule (pages that
 * can't be obtained), which belongs to the page-source module.
 *
 * Whichever path is selected, an N above MAXIMUM_PAGE_COUNT (4,294,967,294)
 * is Not established (SQLite file format section 1.2; founder decision). Only
 * the selected N is checked: an offset-28 value that the rule does not use
 * is not.
 */
export function databaseSizeWithoutCommittedWal(
  header: BootstrapHeader,
  mainFileLength: number,
): Outcome<DatabaseSizeWithoutWal> {
  if (!Number.isSafeInteger(mainFileLength) || mainFileLength < 0) {
    return notEstablished(
      "invalid_argument",
      `main file length ${String(mainFileLength)} is not a non-negative integer`,
    );
  }
  if (mainFileLength < DATABASE_HEADER_SIZE) {
    return notEstablished(
      "database_header_too_short",
      `main file of ${String(mainFileLength)} bytes is shorter than the ${String(DATABASE_HEADER_SIZE)}-byte database header`,
    );
  }

  if (
    header.inHeaderDatabaseSize !== 0 &&
    header.fileChangeCounter === header.versionValidFor
  ) {
    return withinMaximumPageCount(header.inHeaderDatabaseSize, "in-header");
  }

  if (mainFileLength % header.pageSize !== 0) {
    return notEstablished(
      "file_length_not_page_multiple",
      `main file length ${String(mainFileLength)} is not a multiple of the page size ${String(header.pageSize)}`,
    );
  }
  return withinMaximumPageCount(mainFileLength / header.pageSize, "file-length");
}

function withinMaximumPageCount(
  pageCount: number,
  source: DatabaseSizeWithoutWal["source"],
): Outcome<DatabaseSizeWithoutWal> {
  if (pageCount > MAXIMUM_PAGE_COUNT) {
    return notEstablished(
      "page_count_exceeds_maximum",
      `${source} page count ${String(pageCount)} exceeds the maximum ${String(MAXIMUM_PAGE_COUNT)}`,
    );
  }
  return established({ pageCount, source });
}

/**
 * Section 1.6b validation of the selected page-1 image against the main
 * file's bootstrap header ("the first 100 bytes of the main file"). The
 * page-1 image must pass every header check on its own, including the text
 * encoding (UTF-8 only, D10), and its page size and reserved bytes must equal
 * the main file's [reserved bytes: Choice]. Offsets 24, 28 and 92 "are
 * recorded, not compared".
 *
 * Choosing the page-1 image (from the WAL or the main file) belongs to the
 * page-source module.
 */
export function validatePage1Header(
  page1Image: Uint8Array,
  mainFileHeader: BootstrapHeader,
): Outcome<DatabaseHeader> {
  const page1Header = parseDatabaseHeader(page1Image);
  if (!page1Header.ok) return page1Header;

  if (page1Header.value.pageSize !== mainFileHeader.pageSize) {
    return notEstablished(
      "page1_header_mismatch",
      `page 1 page size ${String(page1Header.value.pageSize)} differs from the main file's ${String(mainFileHeader.pageSize)}`,
    );
  }
  if (page1Header.value.reservedBytes !== mainFileHeader.reservedBytes) {
    return notEstablished(
      "page1_header_mismatch",
      `page 1 reserved bytes ${String(page1Header.value.reservedBytes)} differ from the main file's ${String(mainFileHeader.reservedBytes)}`,
    );
  }
  return page1Header;
}
