/**
 * Fail-closed result type for the P-FI core.
 *
 * Source: P-FI Revision 6, section 1.10 ("Not established, with a reason").
 * Every check that cannot be completed returns Not established; nothing is
 * guessed or repaired.
 *
 * Privacy (Revision 6 section 1.1, "Bytes are never recorded"): a `detail`
 * string may give offsets, lengths and counts. It must never contain file
 * bytes or decoded content.
 *
 * Reason codes are added as the modules that need them are written.
 */

export const NOT_ESTABLISHED_REASONS = [
  /** A read would fall outside the bytes supplied (section 1.7a). */
  "out_of_bounds",
  /** A caller-supplied argument is outside its domain. */
  "invalid_argument",
  /** Checksum input is not a positive multiple of 8 bytes (section 1.4; vector C5). */
  "checksum_input_length",
  /** The WAL magic is neither 0x377f0682 nor 0x377f0683 (sections 1.4 and 1.10). */
  "invalid_wal_magic",
  /** A varint needs a byte beyond the end of its container (section 1.7.7 step 7). */
  "truncated_varint",
  /** A varint size field decoded to a negative value (section 1.7.7 step 9). */
  "negative_varint_field",
  /** The varint accumulator left the unsigned 64-bit range. Unreachable by construction (step 5). */
  "varint_out_of_range",
  /** The main file, or a page-1 image, is shorter than the 100-byte header (sections 1.6b and 1.10). */
  "database_header_too_short",
  /** The first 16 bytes are not the SQLite signature (section 1.6b). */
  "invalid_database_magic",
  /** The page-size field is not a valid database page size (sections 1.3 and 1.10). */
  "invalid_page_size",
  /** Page size minus reserved bytes is below 480 (section 1.3). */
  "invalid_usable_size",
  /** Text encoding 2 (UTF-16le) or 3 (UTF-16be): valid but unsupported (section 1.6b; D10). */
  "unsupported_text_encoding",
  /** Text encoding other than 1, 2 or 3 (section 1.6b). */
  "invalid_text_encoding",
  /** The actual file size is used, and the file length is not a multiple of the page size (section 1.5.2). */
  "file_length_not_page_multiple",
  /** A page-1 image disagrees with the main file's page size or reserved bytes (section 1.6b). */
  "page1_header_mismatch",
  /**
   * The selected database page count exceeds 4,294,967,294, SQLite's maximum
   * page number (SQLite file format section 1.2; founder decision).
   */
  "page_count_exceeds_maximum",
  /** The WAL is shorter than its 32-byte header (sections 1.4 and 1.10). */
  "wal_header_too_short",
  /** The WAL format version is not 3007000 (sections 1.4 and 1.10). */
  "invalid_wal_version",
  /** The WAL page size is not a power of two from 512 to 65,536 (sections 1.3 and 1.10). */
  "invalid_wal_page_size",
  /** The WAL page size differs from the database page size (sections 1.3 and 1.10). */
  "wal_page_size_mismatch",
  /** 65,536-byte pages with a WAL are outside the initial scope (section 1.3; D1). */
  "wal_page_size_65536_unsupported",
  /** The WAL header checksum does not match bytes 0-23 (sections 1.4 and 1.10). */
  "wal_header_checksum_mismatch",
  /** A page above the database size N was requested; such pages are excluded (section 1.5.5). */
  "page_beyond_database_size",
  /** A needed page p <= N has no selected frame and lies beyond the main file (section 1.5.4). */
  "page_not_obtainable",
  /** A B-tree page type other than 2, 5, 10 or 13 (section 1.7.3: "any other is an error"). */
  "invalid_btree_page_type",
  /** An index B-tree page (type 2 or 10), as used by WITHOUT ROWID tables (sections 1.7.2 and 1.10). */
  "index_btree_page_unsupported",
  /** The B-tree page header or cell-pointer array does not lie inside the page (section 1.7a). */
  "btree_header_out_of_bounds",
  /** A cell pointer does not fall after the pointer array and within U (section 1.7a). */
  "cell_pointer_out_of_bounds",
  /** A cell does not lie within U (section 1.7a). */
  "cell_out_of_bounds",
  /** Two cells overlap (section 1.7a). */
  "cells_overlap",
  /** A child page number is outside 2 to N (section 1.7a: "Children lie from 2 to N"). */
  "child_page_out_of_range",
  /** Keys or rowids are not strictly ascending in pointer-array order (sections 1.7.4 and 1.7.6). */
  "keys_not_ascending",
  /** The rowid searched for is not in the leaf it routes to (sections 1.7.6 step 4 and 1.10). */
  "row_not_found",
  /** An interior table page with 0 cells, met during a search (section 1.7.6 step 3; D19 option (a)). */
  "empty_interior_page",
  /** A key or rowid is outside the bounds inherited from the parent pages (sections 1.7.6 steps 3-4 and 1.10). */
  "key_outside_bounds",
  /** A page is reached twice on one search path (sections 1.7.6 step 6 and 1.7a). */
  "btree_cycle",
  /** A search path is longer than N pages. Unreachable by construction (no revisits; pages 1 to N). */
  "btree_depth_exceeded",
  /** An overflow page number is outside 2 to N (section 1.8: "every page lies from 2 to N"). */
  "overflow_page_out_of_range",
  /** A page appears twice in one overflow chain (section 1.8: "no repeats"). */
  "overflow_chain_cycle",
  /** A next-page pointer of 0 before the required number of overflow pages (section 1.8 page count). */
  "overflow_chain_too_short",
  /** A non-zero next-page pointer on the last required overflow page (section 1.8: "the final pointer is 0"). */
  "overflow_chain_too_long",
  /** P - local exceeds (N - 1) * (U - 4), the approved overflow-capacity bound (section 1.7.7 step 9; G1). */
  "payload_size_exceeds_bound",
  /** Local and overflow content do not add up to P (section 1.8: "the bytes add up exactly"). Unreachable when the walk succeeds. */
  "overflow_accounting_mismatch",
  /** A touched page is claimed with two different roles (sections 1.7a and 1.8: single page role; D14 "pages touched"). */
  "page_role_conflict",
  /** A touched page is claimed with the same role but a different owner: another tree, parent, child position, chain owner or chain position (D14). */
  "page_owner_conflict",
  /** A self-consistent record header would continue past the local part into overflow (section 1.8). */
  "record_header_out_of_local",
  /** The record header size is below its own varint's length or above the payload size (section 1.7a; R2). */
  "record_header_invalid",
  /** Serial type 10 or 11 (reserved) in a record header (sections 1.7a and 1.10). */
  "reserved_serial_type",
  /** The header size plus the content sizes do not equal the payload size (section 1.7a). */
  "record_size_mismatch",
  /** No sqlite_schema row of type 'table' has exactly the requested name (section 1.7.2; G3). */
  "schema_table_not_found",
  /** More than one sqlite_schema row of type 'table' has exactly the requested name (G3). */
  "schema_table_ambiguous",
  /** A sqlite_schema row is not five columns of text, text, text, integer, text-or-NULL (section 1.10: an undecodable schema row). */
  "schema_row_invalid",
  /** The matched table's rootpage is not from 2 to N (section 1.7.2). */
  "schema_root_out_of_range",
  /** The record has no column at the requested blob-column position (section 1.8; G2). */
  "blob_column_missing",
  /** The column at the requested position is not a BLOB (section 1.10: blob-column mismatch). */
  "blob_column_not_blob",
  /** The blob column's length differs from the expected (reference) length (section 1.8: "L must equal the reference length"). */
  "blob_length_mismatch",
  /** The section 1.9 reference is malformed (reference search S2), or two of its window hashes are equal (D-R6, S10). */
  "invalid_reference",
  /** A calculated offset or bound can't be represented exactly or doesn't lie within its file (reference search S6, S11). */
  "offset_arithmetic_unsafe",
  /** The reference has more than 2^31 windows: beyond the inspector's structural capacity (D-R7, reference search S3). */
  "reference_exceeds_capacity",
  /** An allocation was refused by the runtime: a resource limit (D-AS, reference search). */
  "resource_exhausted",
] as const;

export type NotEstablishedReason = (typeof NOT_ESTABLISHED_REASONS)[number];

export interface Established<T> {
  readonly ok: true;
  readonly value: T;
}

export interface NotEstablished {
  readonly ok: false;
  readonly reason: NotEstablishedReason;
  /** Offsets, lengths and counts only; never file bytes or content. */
  readonly detail: string;
}

export type Outcome<T> = Established<T> | NotEstablished;

export function established<T>(value: T): Established<T> {
  return { ok: true, value };
}

export function notEstablished(
  reason: NotEstablishedReason,
  detail: string,
): NotEstablished {
  return { ok: false, reason, detail };
}
