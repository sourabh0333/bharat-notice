/**
 * Schema lookup: walk sqlite_schema and find a table's root page by its exact
 * name.
 *
 * Source: P-FI Revision 6
 *   - section 1.7.1: sqlite_schema has root page 1, columns type, name,
 *     tbl_name, rootpage, sql;
 *   - section 1.7.2: the table is identified by its exact name; its row must
 *     have type 'table' and a root page from 2 to N; the root page type must be
 *     5 or 13 (2 or 10, WITHOUT ROWID: index_btree_page_unsupported; any other:
 *     invalid_btree_page_type, both from src/btree.ts);
 *   - section 1.7.5: a table interior cell is a 4-byte left child and a key
 *     varint; it holds no record. Rows are read from leaf cells only;
 *   - section 1.7.6 (bounds), 1.7a, D19 option (a), D14 ("pages touched");
 *   - section 1.10: an undecodable schema row is Not established.
 *
 * Founder decisions (2026-11-30):
 *   - G3: the name matches only if the stored UTF-8 bytes of `name` equal the
 *     UTF-8 encoding of the requested name exactly. Case matters (SQLite itself
 *     matches identifiers without regard to case; P-FI deliberately requires the
 *     exact stored name from its design configuration). No Unicode
 *     normalisation and no case folding, ever. `type` must be exactly 'table'.
 *     0 matches: schema_table_not_found; more than 1: schema_table_ambiguous.
 *     A requested name that is empty or not well-formed UTF-16 (an unpaired
 *     surrogate) is invalid_argument; it is never encoded with replacement.
 *   - G4: one walk in key order with one visited set. For each page p reached
 *     at a position with inherited bounds: (1) the child number was checked
 *     from 2 to N when the parent was parsed; (2) p already visited:
 *     btree_cycle (before p is read, whatever else is wrong with it); (3) depth
 *     above N: btree_depth_exceeded; (4) p parsed (src/btree.ts); (5) interior:
 *     0 cells is empty_interior_page, keys outside the bounds key_outside_bounds;
 *     leaf: rowids outside the bounds key_outside_bounds; (6) p claimed in the
 *     ledger; (7) interior: children in order (left child of cell i with
 *     (K(i-1), K(i)], then the right-most pointer with (Kn, upper]); leaf: each
 *     cell in order: overflow chain, chain claim, record decode, row check, then
 *     the caller's step (matching).
 *   - R3: a private comparison reads only a text column's payload range through
 *     the chain's pieces and returns true or false; no text or bytes are
 *     returned or stored.
 *   - G8: the needed columns (type, name, rootpage) may lie in overflow.
 *   - Every schema row is checked (five columns: text, text, text, integer,
 *     text or NULL; otherwise schema_row_invalid), also after a match. The
 *     matched table's root page is parsed and claimed in the shared ledger.
 *
 * walkSchema and lookupTable share one private traversal. Results are frozen
 * and hold rowids, page numbers, cell indexes and counts; never names, SQL,
 * payload bytes or record data. Not-established details never repeat names
 * or schema text.
 */
import { established, notEstablished, type Outcome } from "./outcome.ts";
import { subrange } from "./byte-reader.ts";
import {
  PAGE_TYPE_INTERIOR_TABLE,
  readTableBtreePage,
  type TableLeafCell,
  type TablePageType,
} from "./btree.ts";
import { readOverflowChain, type OverflowChain } from "./overflow.ts";
import { decodeRecord, readIntegerColumn, type DecodedRecord, type RecordColumn } from "./record.ts";
import { claimOverflowChain, claimPage, type ChildPosition, type PageLedger } from "./ownership.ts";
import type { PageSource } from "./page-source.ts";

/** One visited schema row: its identity only. */
export interface SchemaRowRef {
  readonly rowid: bigint;
  readonly leafPage: number;
  readonly cellIndex: number;
}

export interface SchemaWalk {
  /** Every schema row, in walk (key) order. */
  readonly rows: readonly SchemaRowRef[];
  readonly ledger: PageLedger;
}

export interface TableLookup {
  readonly rootPage: number;
  readonly rootPageType: TablePageType;
  /** The matched sqlite_schema row. */
  readonly schemaRowid: bigint;
  readonly schemaLeafPage: number;
  readonly schemaCellIndex: number;
  /** Schema rows walked and checked. */
  readonly schemaRowCount: number;
  readonly ledger: PageLedger;
}

const SCHEMA_ROOT = 1;
/** 'table' in UTF-8. */
const TABLE_BYTES = Uint8Array.from([0x74, 0x61, 0x62, 0x6c, 0x65]);

interface VisitedRow {
  readonly ref: SchemaRowRef;
  readonly chain: OverflowChain;
  readonly record: DecodedRecord;
}

type RowStep = (row: VisitedRow) => Outcome<true>;

function aboveLower(lower: bigint | null, value: bigint): boolean {
  return lower === null || value > lower;
}

function withinUpper(upper: bigint | null, value: bigint): boolean {
  return upper === null || value <= upper;
}

function isText(column: RecordColumn | undefined): boolean {
  return column !== undefined && column.kind === "text";
}

function isTextOrNull(column: RecordColumn | undefined): boolean {
  return column !== undefined && (column.kind === "text" || column.kind === "null");
}

function isInteger(column: RecordColumn | undefined): boolean {
  return column !== undefined && (column.kind === "integer" || column.kind === "integer-zero" || column.kind === "integer-one");
}

/** The one private traversal shared by walkSchema and lookupTable (G4). */
function traverse(source: PageSource, ledger: PageLedger, step: RowStep): Outcome<{ readonly rows: SchemaRowRef[]; readonly ledger: PageLedger }> {
  const pageCount = source.databaseSize.pageCount;
  const visited = new Set<number>();
  const rows: SchemaRowRef[] = [];
  let current = ledger;

  const visit = (page: number, position: ChildPosition, lower: bigint | null, upper: bigint | null, depth: number): Outcome<true> => {
    // (2) revisit, before the page is read.
    if (visited.has(page)) {
      return notEstablished("btree_cycle", `sqlite_schema walk: page ${String(page)} is reached a second time`);
    }
    // (3) depth.
    if (depth > pageCount) {
      return notEstablished("btree_depth_exceeded", `sqlite_schema walk: depth exceeds N = ${String(pageCount)}`);
    }
    visited.add(page);
    // (4) parse.
    const parsed = readTableBtreePage(source, page);
    if (!parsed.ok) return parsed;
    const { header, cells } = parsed.value;
    const interior = header.pageType === PAGE_TYPE_INTERIOR_TABLE;
    // (5) D19 and inherited bounds.
    const first = cells[0];
    const last = cells[cells.length - 1];
    if (interior) {
      if (first === undefined || last === undefined) {
        return notEstablished("empty_interior_page", `sqlite_schema page ${String(page)} is an interior table page with 0 cells (D19)`);
      }
    }
    if (first !== undefined && last !== undefined) {
      const firstKey = first.kind === "table-leaf" ? first.rowid : first.key;
      const lastKey = last.kind === "table-leaf" ? last.rowid : last.key;
      if (!aboveLower(lower, firstKey) || !withinUpper(upper, lastKey)) {
        return notEstablished("key_outside_bounds", `sqlite_schema page ${String(page)}: its keys are not within the bounds inherited from its parent`);
      }
    }
    // (6) claim.
    const claimed = claimPage(current, {
      pageNumber: page,
      role: interior ? "table-interior" : "table-leaf",
      treeRoot: SCHEMA_ROOT,
      position,
      cellCount: header.cellCount,
    });
    if (!claimed.ok) return claimed;
    current = claimed.value;

    // (7) children, or leaf cells.
    if (interior) {
      let previousKey = lower;
      for (const cell of cells) {
        if (cell.kind !== "table-interior") {
          return notEstablished("invalid_argument", `sqlite_schema page ${String(page)}: an interior page holds a leaf cell`);
        }
        const child = visit(cell.leftChild, { kind: "left-child", parentPage: page, cellIndex: cell.index }, previousKey, cell.key, depth + 1);
        if (!child.ok) return child;
        previousKey = cell.key;
      }
      if (header.rightMostPointer === null) {
        return notEstablished("invalid_argument", `sqlite_schema page ${String(page)}: an interior page without a right-most pointer`);
      }
      return visit(header.rightMostPointer, { kind: "right-most", parentPage: page }, previousKey, upper, depth + 1);
    }
    for (const cell of cells) {
      if (cell.kind !== "table-leaf") {
        return notEstablished("invalid_argument", `sqlite_schema page ${String(page)}: a leaf page holds an interior cell`);
      }
      const row = processRow(source, page, cell);
      if (!row.ok) return row;
      rows.push(row.value.ref);
      const done = step(row.value);
      if (!done.ok) return done;
    }
    return established(true);
  };

  const processRow = (source_: PageSource, leafPage: number, cell: TableLeafCell): Outcome<VisitedRow> => {
    const chain = readOverflowChain(source_, leafPage, cell);
    if (!chain.ok) return chain;
    const claimedChain = claimOverflowChain(current, chain.value);
    if (!claimedChain.ok) return claimedChain;
    current = claimedChain.value;
    const record = decodeRecord(source_, chain.value);
    if (!record.ok) return record;
    const c = record.value.columns;
    if (c.length !== 5 || !isText(c[0]) || !isText(c[1]) || !isText(c[2]) || !isInteger(c[3]) || !isTextOrNull(c[4])) {
      return notEstablished(
        "schema_row_invalid",
        `sqlite_schema leaf ${String(leafPage)} cell ${String(cell.index)}: not five columns of text, text, text, integer, text or NULL`,
      );
    }
    const ref: SchemaRowRef = Object.freeze({ rowid: cell.rowid, leafPage, cellIndex: cell.index });
    return established({ ref, chain: chain.value, record: record.value });
  };

  const walked = visit(SCHEMA_ROOT, { kind: "root" }, null, null, 1);
  if (!walked.ok) return walked;
  return established({ rows, ledger: current });
}

/**
 * Walks every sqlite_schema row (checking each as lookupTable does) and returns
 * their identities in walk order, with the ledger extended by the pages
 * touched.
 */
export function walkSchema(source: PageSource, ledger: PageLedger): Outcome<SchemaWalk> {
  const walked = traverse(source, ledger, () => established(true));
  if (!walked.ok) return walked;
  return established(Object.freeze({ rows: Object.freeze([...walked.value.rows]), ledger: walked.value.ledger }));
}

/** UTF-8 bytes of a well-formed UTF-16 string; null if it holds an unpaired surrogate. */
function utf8Bytes(text: string): Uint8Array | null {
  const out: number[] = [];
  for (let i = 0; i < text.length; i += 1) {
    const unit = text.charCodeAt(i);
    let codePoint: number;
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = text.charCodeAt(i + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return null;
      codePoint = 0x10000 + (unit - 0xd800) * 0x400 + (next - 0xdc00);
      i += 1;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) {
      return null;
    } else {
      codePoint = unit;
    }
    if (codePoint < 0x80) out.push(codePoint);
    else if (codePoint < 0x800) out.push(0xc0 | (codePoint >> 6), 0x80 | (codePoint & 0x3f));
    else if (codePoint < 0x10000) out.push(0xe0 | (codePoint >> 12), 0x80 | ((codePoint >> 6) & 0x3f), 0x80 | (codePoint & 0x3f));
    else out.push(0xf0 | (codePoint >> 18), 0x80 | ((codePoint >> 12) & 0x3f), 0x80 | ((codePoint >> 6) & 0x3f), 0x80 | (codePoint & 0x3f));
  }
  return Uint8Array.from(out);
}

function sameOwner(chain: OverflowChain, record: DecodedRecord): boolean {
  const a = chain.owner;
  const b = record.owner;
  return (
    a.leafPage === b.leafPage &&
    a.cellIndex === b.cellIndex &&
    a.cellOffset === b.cellOffset &&
    a.rowid === b.rowid &&
    chain.payloadSize === record.payloadSize &&
    chain.localLength === record.localLength
  );
}

/**
 * R3: does the text column's stored content equal `expected`? Reads only the
 * column's payload range, piece by piece, through the chain; returns no text.
 * Private: called only with the chain and record just produced for a cell.
 */
function textColumnEquals(source: PageSource, chain: OverflowChain, record: DecodedRecord, column: RecordColumn, expected: Uint8Array): Outcome<boolean> {
  if (!sameOwner(chain, record) || record.columns[column.index] !== column || column.kind !== "text") {
    return notEstablished("invalid_argument", `column ${String(column.index)}: record, chain and column do not belong together`);
  }
  if (column.length !== expected.length) return established(false);
  const start = column.payloadOffset;
  const n = column.length;
  let compared = 0;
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
    for (let j = 0; j < piece.value.length; j += 1) {
      if (piece.value[j] !== expected[s - start + j]) return established(false);
    }
    compared += e - s;
  }
  if (compared !== n) {
    return notEstablished("invalid_argument", `column ${String(column.index)}: the chain's pieces cover ${String(compared)} of its ${String(n)} bytes`);
  }
  return established(true);
}

/**
 * Finds the root page of the table whose sqlite_schema row has type 'table'
 * and exactly the name `tableName` (G3), walking and checking every schema row
 * (G4), then parses and claims the root page.
 */
export function lookupTable(source: PageSource, tableName: string, ledger: PageLedger): Outcome<TableLookup> {
  if (typeof tableName !== "string" || tableName.length === 0) {
    return notEstablished("invalid_argument", "the table name must be a non-empty string");
  }
  const expectedName = utf8Bytes(tableName);
  if (expectedName === null) {
    return notEstablished("invalid_argument", "the table name is not well-formed UTF-16 (unpaired surrogate)");
  }

  const matches: VisitedRow[] = [];
  const walked = traverse(source, ledger, (row) => {
    const typeColumn = row.record.columns[0];
    const nameColumn = row.record.columns[1];
    if (typeColumn === undefined || nameColumn === undefined) {
      return notEstablished("schema_row_invalid", "a schema row lost its columns");
    }
    const isTable = textColumnEquals(source, row.chain, row.record, typeColumn, TABLE_BYTES);
    if (!isTable.ok) return isTable;
    if (!isTable.value) return established(true);
    const isName = textColumnEquals(source, row.chain, row.record, nameColumn, expectedName);
    if (!isName.ok) return isName;
    if (isName.value) matches.push(row);
    return established(true);
  });
  if (!walked.ok) return walked;

  const match = matches[0];
  if (match === undefined) {
    return notEstablished("schema_table_not_found", `no sqlite_schema row of type 'table' has exactly the requested name (${String(walked.value.rows.length)} rows checked)`);
  }
  if (matches.length > 1) {
    return notEstablished("schema_table_ambiguous", `${String(matches.length)} sqlite_schema rows of type 'table' have exactly the requested name`);
  }

  const rootColumn = match.record.columns[3];
  if (rootColumn === undefined) return notEstablished("schema_row_invalid", "the matched schema row has no rootpage column");
  const rootValue = readIntegerColumn(source, match.chain, match.record, rootColumn);
  if (!rootValue.ok) return rootValue;
  const pageCount = source.databaseSize.pageCount;
  if (rootValue.value < 2n || rootValue.value > BigInt(pageCount)) {
    return notEstablished("schema_root_out_of_range", `the matched table's rootpage is not from 2 to N = ${String(pageCount)}`);
  }
  const rootPage = Number(rootValue.value);
  const root = readTableBtreePage(source, rootPage);
  if (!root.ok) return root;
  const claimed = claimPage(walked.value.ledger, {
    pageNumber: rootPage,
    role: root.value.header.pageType === PAGE_TYPE_INTERIOR_TABLE ? "table-interior" : "table-leaf",
    treeRoot: rootPage,
    position: { kind: "root" },
    cellCount: root.value.header.cellCount,
  });
  if (!claimed.ok) return claimed;

  return established(
    Object.freeze({
      rootPage,
      rootPageType: root.value.header.pageType,
      schemaRowid: match.ref.rowid,
      schemaLeafPage: match.ref.leafPage,
      schemaCellIndex: match.ref.cellIndex,
      schemaRowCount: walked.value.rows.length,
      ledger: claimed.value,
    }),
  );
}
