/**
 * Page source: the database size N, and the image of each page p (from a WAL
 * frame or from the main file).
 *
 * Sources: P-FI Revision 6
 *   - section 1.5.1 (commit boundary C, from wal.ts);
 *   - section 1.5.2 (size N): C > 0: frame C's commit size; C = 0: the
 *     in-header size or the file length (db-header.ts);
 *   - section 1.5.3 (page selection): sel(p) = max{ i <= C : page(i) = p };
 *     image(p) is that frame's data, otherwise main-file bytes [(p-1)S, pS);
 *   - section 1.5.4 (pages that can't be obtained): a needed page p <= N with
 *     no sel(p) and p*S > len(main file) is Not established;
 *   - section 1.5.5 (size cut-off): pages above N are excluded;
 *   - section 1.6a: a selected WAL frame is the source even when the
 *     main-file page is identical (a redundant copy);
 *   - section 1.6b (page 1): selected by the same rule, then validated
 *     against the main file's first 100 bytes;
 * and founder decisions of 2026-11-28: N above 4,294,967,294 is Not
 * established on every path, including N from frame C's commit size; an
 * absent WAL and a zero-byte WAL are different states, both with C = 0.
 *
 * Technical design choices (made in Stage 5):
 *   - Page 1 is selected and validated when the source is built (eagerly),
 *     because every inspection reads the schema from page 1 (section 1.7.1).
 *     Its B-tree page type (5 or 13) is also checked then, through btree.ts
 *     (B-tree stage, 2026-11-28); the rest of page 1 is parsed when read.
 *   - Other pages are checked when read (lazily): section 1.5.4 applies to
 *     "needed" pages only.
 *   - A request for a page above N is Not established
 *     ("page_beyond_database_size"), consistent with section 1.7a
 *     ("Children lie from 2 to N").
 *   - Page bytes are reachable only through PageImage.bytes(), which returns
 *     a fresh copy. The function is skipped by JSON serialisation, so page
 *     bytes do not appear when results are serialised, and a parser that
 *     modifies its copy cannot change the inputs or later reads.
 *   - createPageSource parses the database header and the WAL itself from the
 *     bytes it is given, so the header, WAL state and bytes always belong
 *     together.
 *
 * Integrity (Stage 5 review, 2026-11-28):
 *   - The main-file and WAL inputs are copied once, before parsing. Parsing,
 *     page-1 validation and every later read use only those private copies,
 *     so a caller that changes its own buffers afterwards changes nothing.
 *     Copies are made with `new Uint8Array(...)`, never `.slice()`: on a Node
 *     Buffer (what fs returns), `.slice()` is a view, not a copy (F6).
 *
 * Page-1 validation sequence (correction F5, after the D6-A controls): the
 * main file's first 100 bytes are parsed as the bootstrap only (signature,
 * page size, reserved bytes, U, offsets 24/28/92); page 1 is then selected by
 * the usual rule and fully validated, text encoding included. A database
 * created in WAL mode keeps an older page 1 (encoding 0) in the main file
 * until a checkpoint, so the encoding must be checked on the selected page 1.
 *   - readPage() uses a private map of copied frame values (index and data
 *     offset). It never uses the frame objects exposed through `wal`.
 *   - Everything returned is frozen and detached from internal state: the
 *     source, its header, WAL and size records (the WAL's frame list and each
 *     frame included), the selection snapshot (sorted [page, frame] pairs, an
 *     array so that it serialises), and each page image with its origin.
 *
 * Arithmetic: p <= N <= 4,294,967,294 and S <= 65,536, so p * S < 2^49, well
 * within the exact integer range of a JavaScript number.
 */
import { established, notEstablished, type Outcome } from "./outcome.ts";
import { subrange } from "./byte-reader.ts";
import {
  DATABASE_HEADER_SIZE,
  MAXIMUM_PAGE_COUNT,
  databaseSizeWithoutCommittedWal,
  parseBootstrapHeader,
  validatePage1Header,
  type BootstrapHeader,
  type DatabaseHeader,
} from "./db-header.ts";
import { walState, type WalState } from "./wal.ts";
import { tableBtreePageType } from "./btree.ts";

export interface DatabaseSize {
  /** N, in pages. */
  readonly pageCount: number;
  /** Which section 1.5.2 rule gave N. */
  readonly source: "in-header" | "file-length" | "wal-commit";
}

export type PageOrigin =
  | {
      readonly kind: "wal-frame";
      /** The selected frame index, sel(p). */
      readonly frameIndex: number;
      /** Offset of the frame's page data in the WAL. */
      readonly dataOffset: number;
    }
  | {
      readonly kind: "main-file";
      /** Offset of the page in the main file: (p - 1) * S. */
      readonly offset: number;
    };

export interface PageImage {
  readonly pageNumber: number;
  readonly origin: PageOrigin;
  /** S, the length of the image. */
  readonly length: number;
  /**
   * A fresh copy of the S-byte page image, for parsing in memory only. Never
   * record or log it (Revision 6 section 1.1).
   */
  readonly bytes: () => Uint8Array;
}

/** One sel(p) entry: [page number p, selected frame index]. */
export type SelectionEntry = readonly [pageNumber: number, frameIndex: number];

/** The private copy of a selected frame's values that readPage() uses. */
interface SelectedFrame {
  readonly index: number;
  readonly dataOffset: number;
}

export interface PageSource {
  /**
   * The main file's bootstrap header (section 1.6b). It has no text encoding:
   * the encoding is validated on the selected page 1 (page1Header), F5.
   */
  readonly header: BootstrapHeader;
  /** The WAL state: absent, empty or with a header (no bytes). */
  readonly wal: WalState;
  /** S. */
  readonly pageSize: number;
  /** N and its source. */
  readonly databaseSize: DatabaseSize;
  /** C: 0 when the WAL is absent, empty or has no committed frame. */
  readonly commitBoundary: number;
  /**
   * A frozen snapshot of sel(p) for every page p <= N that has a frame in
   * 1..C: [page, frame index] pairs sorted by page. Changing it is impossible,
   * and readPage() does not use it.
   */
  readonly selection: readonly SelectionEntry[];
  /** The header read from the selected page-1 image, after section 1.6b validation. */
  readonly page1Header: DatabaseHeader;
  /** The image of page p (1 <= p <= N), or Not established. */
  readonly readPage: (pageNumber: number) => Outcome<PageImage>;
}

/**
 * Section 1.5.2: N from frame C's commit size when C > 0; otherwise the
 * in-header size or the file length. N above 4,294,967,294 is Not
 * established on every path.
 */
export function selectDatabaseSize(
  header: BootstrapHeader,
  mainFileLength: number,
  wal: WalState,
): Outcome<DatabaseSize> {
  if (wal.kind === "with-header" && wal.pageSize !== header.pageSize) {
    return notEstablished(
      "invalid_argument",
      `WAL page size ${String(wal.pageSize)} differs from the database page size ${String(header.pageSize)}`,
    );
  }
  if (wal.kind !== "with-header" || wal.commitBoundary === 0) {
    return databaseSizeWithoutCommittedWal(header, mainFileLength);
  }

  if (!Number.isSafeInteger(mainFileLength) || mainFileLength < DATABASE_HEADER_SIZE) {
    return notEstablished(
      "invalid_argument",
      `main file length ${String(mainFileLength)} is not an integer of at least ${String(DATABASE_HEADER_SIZE)}`,
    );
  }
  const commitFrame = wal.validFrames[wal.commitBoundary - 1];
  if (
    commitFrame === undefined ||
    commitFrame.index !== wal.commitBoundary ||
    !commitFrame.isCommit
  ) {
    return notEstablished(
      "invalid_argument",
      `WAL result has no commit frame at its commit boundary ${String(wal.commitBoundary)}`,
    );
  }
  if (commitFrame.commitSize > MAXIMUM_PAGE_COUNT) {
    return notEstablished(
      "page_count_exceeds_maximum",
      `wal-commit page count ${String(commitFrame.commitSize)} exceeds the maximum ${String(MAXIMUM_PAGE_COUNT)}`,
    );
  }
  return established({ pageCount: commitFrame.commitSize, source: "wal-commit" });
}

/**
 * Builds the page source from the main file's bytes and the listed WAL's
 * bytes (`null` when no WAL is listed). Copies both inputs, parses the
 * database header and the WAL from the copies, selects N, builds sel(p) for
 * frames 1..C, and selects and validates page 1. Any failure is Not
 * established; no partial source is returned.
 *
 * Memory: the main file and the WAL are each copied once and held for the
 * life of the source.
 */
export function createPageSource(
  mainFile: Uint8Array,
  walBytes: Uint8Array | null,
): Outcome<PageSource> {
  // Private copies: every step below uses these, never the caller's buffers.
  // `new Uint8Array(x)` always copies into a new plain Uint8Array, including
  // for a Node Buffer, whose `.slice()` would return a view (F6).
  const mainData = new Uint8Array(mainFile);
  const walCopy = walBytes === null ? null : new Uint8Array(walBytes);

  // Bootstrap only (F5): the text encoding is checked on the selected page 1.
  const header = parseBootstrapHeader(mainData);
  if (!header.ok) return header;
  const pageSize = header.value.pageSize;

  const wal = walState(walCopy, pageSize);
  if (!wal.ok) return wal;

  const databaseSize = selectDatabaseSize(header.value, mainData.length, wal.value);
  if (!databaseSize.ok) return databaseSize;
  const pageCount = databaseSize.value.pageCount;

  // sel(p) = max{ i <= C : page(i) = p } for p <= N. Frames are in index
  // order, so a later frame overwrites an earlier one. Frames after C, and
  // frames for pages above N, are never selected. The map holds copied
  // values, not the parsed frame objects.
  const commitBoundary = wal.value.kind === "with-header" ? wal.value.commitBoundary : 0;
  const selectedFrames = new Map<number, SelectedFrame>();
  if (wal.value.kind === "with-header") {
    for (const frame of wal.value.validFrames) {
      if (frame.index > commitBoundary) break;
      if (frame.pageNumber <= pageCount) {
        selectedFrames.set(frame.pageNumber, { index: frame.index, dataOffset: frame.dataOffset });
      }
    }
  }
  const walData = walCopy ?? new Uint8Array(0);

  const readPage = (pageNumber: number): Outcome<PageImage> => {
    if (!Number.isSafeInteger(pageNumber) || pageNumber < 1) {
      return notEstablished(
        "invalid_argument",
        `page number ${String(pageNumber)} is not a positive integer`,
      );
    }
    if (pageNumber > pageCount) {
      return notEstablished(
        "page_beyond_database_size",
        `page ${String(pageNumber)} is above the database size ${String(pageCount)}`,
      );
    }

    const frame = selectedFrames.get(pageNumber);
    if (frame !== undefined) {
      const view = subrange(walData, frame.dataOffset, pageSize);
      if (!view.ok) return view;
      return established(
        pageImage(pageNumber, { kind: "wal-frame", frameIndex: frame.index, dataOffset: frame.dataOffset }, view.value),
      );
    }

    if (pageNumber * pageSize > mainData.length) {
      return notEstablished(
        "page_not_obtainable",
        `page ${String(pageNumber)} has no selected WAL frame and lies beyond the ${String(mainData.length)}-byte main file`,
      );
    }
    const offset = (pageNumber - 1) * pageSize;
    const view = subrange(mainData, offset, pageSize);
    if (!view.ok) return view;
    return established(pageImage(pageNumber, { kind: "main-file", offset }, view.value));
  };

  // Page 1 (section 1.6b): selected by the same rule, then validated against
  // the main file's header. Every inspection needs it, so it is checked here.
  const page1 = readPage(1);
  if (!page1.ok) return page1;
  const page1Bytes = page1.value.bytes();
  const page1Header = validatePage1Header(page1Bytes, header.value);
  if (!page1Header.ok) return page1Header;
  // Section 1.6b: the selected page 1 is a table B-tree page (type 5 or 13),
  // its B-tree header after the 100-byte database header. Only the type is
  // checked here; the full page is parsed when it is read (btree.ts).
  const page1Type = tableBtreePageType(page1Bytes, 1);
  if (!page1Type.ok) return page1Type;

  const selection: readonly SelectionEntry[] = Object.freeze(
    [...selectedFrames]
      .sort((a, b) => a[0] - b[0])
      .map(([page, frame]): SelectionEntry => Object.freeze([page, frame.index] as const)),
  );

  // Detached, frozen metadata: nothing a caller can reach is shared with the
  // internal state, and nothing it can reach can be changed.
  const source: PageSource = {
    header: Object.freeze({ ...header.value }),
    wal: detachedWalState(wal.value),
    pageSize,
    databaseSize: Object.freeze({ ...databaseSize.value }),
    commitBoundary,
    selection,
    page1Header: Object.freeze({ ...page1Header.value }),
    readPage,
  };
  return established(Object.freeze(source));
}

/** A frozen copy of the WAL state, its frame list and each frame. */
function detachedWalState(wal: WalState): WalState {
  if (wal.kind === "absent") return Object.freeze({ kind: "absent" });
  const validFrames = Object.freeze(wal.validFrames.map((frame) => Object.freeze({ ...frame })));
  return Object.freeze({ ...wal, validFrames });
}

function pageImage(pageNumber: number, origin: PageOrigin, view: Uint8Array): PageImage {
  return Object.freeze({
    pageNumber,
    origin: Object.freeze(origin),
    length: view.length,
    bytes: () => new Uint8Array(view),
  });
}
