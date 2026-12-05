/**
 * Rowid search through one table B-tree (root to leaf, one path).
 *
 * Source: P-FI Revision 6, section 1.7.6 [Doc fileformat2 section 1.6: an
 * interior page holds K keys and K+1 pointers; keys are unique and ascending;
 * left-pointer keys are "less than or equal to X"; right-pointer keys are
 * "greater than X"; the right-most pointer is held separately]. Procedure
 * [Choice]:
 *   1. Start at the root with bounds lower = -infinity (exclusive) and
 *      upper = +infinity (inclusive).
 *   2. All key comparisons are signed 64-bit (bigint here).
 *   3. Interior page (type 5), cells (L1, K1) ... (Ln, Kn):
 *      - n = 0 is Not established (D19, founder decision 2026-11-30: option (a));
 *      - require K1 < ... < Kn (checked by src/btree.ts), lower < K1 and
 *        Kn <= upper;
 *      - descend to Li for the first i with r <= Ki, with bounds (K(i-1), Ki]
 *        (equality goes to Li); if r > Kn, descend to the right-most pointer
 *        with bounds (Kn, upper].
 *   4. Leaf page (type 13): rowids strictly ascending (checked by
 *      src/btree.ts) and within the bounds; find rowid = r. Not found is Not
 *      established.
 *   5. Any other page type is Not established (src/btree.ts).
 *   6. Children lie from 2 to N (src/btree.ts); a revisit is a cycle; depth is
 *      at most N.
 *
 * The depth check cannot fail: every page on a path is distinct (a revisit is
 * reported as a cycle first) and lies from 1 to N, so a path holds at most N
 * pages. It is kept so the rule is enforced rather than assumed.
 *
 * Scope: one search path in one table B-tree. The root page is supplied by the
 * caller; the section 1.7.2 rule that a table's root lies from 2 to N belongs
 * to the schema lookup (a later stage), so any page from 1 to N is accepted as
 * a root here. Not here: schema lookup, record decoding, overflow pages (a
 * leaf cell's overflow page number is returned as recorded by src/btree.ts,
 * not followed) and page ownership across trees or chains (D14). The cycle
 * check covers only revisits on this one path.
 *
 * Results hold page numbers, header values, bounds, cell indexes and the
 * found leaf cell as parsed by src/btree.ts; never page bytes. Not-established
 * details give page numbers and cell indexes, never keys or rowids.
 */
import { established, notEstablished, type Outcome } from "./outcome.ts";
import {
  PAGE_TYPE_INTERIOR_TABLE,
  readTableBtreePage,
  type TableLeafCell,
  type TablePageType,
} from "./btree.ts";
import type { PageSource } from "./page-source.ts";

export interface SearchStep {
  readonly pageNumber: number;
  readonly pageType: TablePageType;
  readonly cellCount: number;
  /** Exclusive lower bound inherited from the parents; null means -infinity. */
  readonly lowerBound: bigint | null;
  /** Inclusive upper bound inherited from the parents; null means +infinity. */
  readonly upperBound: bigint | null;
  /**
   * Interior page: the child taken, 0 to n - 1 for the left child of cell i,
   * n for the right-most pointer. Leaf page: the index of the found cell.
   */
  readonly chosenIndex: number;
  /** Interior page: the child page descended to. Leaf page: null. */
  readonly childPage: number | null;
}

export interface RowidSearchResult {
  readonly rootPage: number;
  readonly rowid: bigint;
  /** Page numbers from the root to the leaf. */
  readonly path: readonly number[];
  /** One step per page in `path`. */
  readonly steps: readonly SearchStep[];
  readonly leafPage: number;
  /** The leaf cell whose rowid equals the one searched for. */
  readonly cell: TableLeafCell;
}

const INT64_MIN = -(1n << 63n);
const INT64_MAX = (1n << 63n) - 1n;

function aboveLower(lower: bigint | null, value: bigint): boolean {
  return lower === null || value > lower;
}

function withinUpper(upper: bigint | null, value: bigint): boolean {
  return upper === null || value <= upper;
}

/**
 * Searches the table B-tree rooted at `rootPage` for `rowid` (section 1.7.6).
 * Any structural failure on the path, or a rowid that is not present, is Not
 * established.
 */
export function searchRowid(
  source: PageSource,
  rootPage: number,
  rowid: bigint,
): Outcome<RowidSearchResult> {
  if (!Number.isSafeInteger(rootPage) || rootPage < 1) {
    return notEstablished("invalid_argument", `root page ${String(rootPage)} is not a positive integer`);
  }
  if (typeof rowid !== "bigint" || rowid < INT64_MIN || rowid > INT64_MAX) {
    return notEstablished("invalid_argument", "the rowid searched for is not a signed 64-bit integer");
  }

  const pageCount = source.databaseSize.pageCount;
  const visited = new Set<number>();
  const path: number[] = [];
  const steps: SearchStep[] = [];
  let pageNumber = rootPage;
  let lower: bigint | null = null;
  let upper: bigint | null = null;

  for (;;) {
    if (visited.has(pageNumber)) {
      return notEstablished(
        "btree_cycle",
        `search from root ${String(rootPage)}: page ${String(pageNumber)} is reached a second time at depth ${String(path.length + 1)}`,
      );
    }
    if (path.length >= pageCount) {
      return notEstablished(
        "btree_depth_exceeded",
        `search from root ${String(rootPage)}: the path would exceed N = ${String(pageCount)} pages`,
      );
    }
    visited.add(pageNumber);
    path.push(pageNumber);

    const page = readTableBtreePage(source, pageNumber);
    if (!page.ok) return page;
    const { header, cells } = page.value;
    const n = cells.length;

    if (header.pageType === PAGE_TYPE_INTERIOR_TABLE) {
      if (n === 0) {
        return notEstablished(
          "empty_interior_page",
          `page ${String(pageNumber)} is an interior table page with 0 cells (D19)`,
        );
      }
      const first = cells[0];
      const last = cells[n - 1];
      if (first === undefined || last === undefined || first.kind !== "table-interior" || last.kind !== "table-interior") {
        return notEstablished("invalid_argument", `page ${String(pageNumber)}: interior page without interior cells`);
      }
      if (!aboveLower(lower, first.key) || !withinUpper(upper, last.key)) {
        return notEstablished(
          "key_outside_bounds",
          `page ${String(pageNumber)}: its keys are not within the bounds inherited from page ${String(path[path.length - 2] ?? rootPage)}`,
        );
      }

      let chosenIndex = n;
      let childPage = header.rightMostPointer;
      let childLower: bigint | null = last.key;
      let childUpper: bigint | null = upper;
      for (let i = 0; i < n; i += 1) {
        const cell = cells[i];
        if (cell === undefined || cell.kind !== "table-interior") {
          return notEstablished("invalid_argument", `page ${String(pageNumber)}: cell ${String(i)} is not an interior cell`);
        }
        if (rowid <= cell.key) {
          chosenIndex = i;
          childPage = cell.leftChild;
          const previous = i === 0 ? undefined : cells[i - 1];
          childLower = previous !== undefined && previous.kind === "table-interior" ? previous.key : lower;
          childUpper = cell.key;
          break;
        }
      }
      if (childPage === null) {
        return notEstablished("invalid_argument", `page ${String(pageNumber)}: interior page without a right-most pointer`);
      }
      steps.push(
        Object.freeze({
          pageNumber,
          pageType: header.pageType,
          cellCount: n,
          lowerBound: lower,
          upperBound: upper,
          chosenIndex,
          childPage,
        }),
      );
      pageNumber = childPage;
      lower = childLower;
      upper = childUpper;
      continue;
    }

    // Leaf page (type 13).
    if (n > 0) {
      const first = cells[0];
      const last = cells[n - 1];
      if (first === undefined || last === undefined || first.kind !== "table-leaf" || last.kind !== "table-leaf") {
        return notEstablished("invalid_argument", `page ${String(pageNumber)}: leaf page without leaf cells`);
      }
      if (!aboveLower(lower, first.rowid) || !withinUpper(upper, last.rowid)) {
        return notEstablished(
          "key_outside_bounds",
          `page ${String(pageNumber)}: its rowids are not within the bounds inherited from page ${String(path[path.length - 2] ?? rootPage)}`,
        );
      }
    }
    for (let i = 0; i < n; i += 1) {
      const cell = cells[i];
      if (cell !== undefined && cell.kind === "table-leaf" && cell.rowid === rowid) {
        steps.push(
          Object.freeze({
            pageNumber,
            pageType: header.pageType,
            cellCount: n,
            lowerBound: lower,
            upperBound: upper,
            chosenIndex: i,
            childPage: null,
          }),
        );
        return established(
          Object.freeze({
            rootPage,
            rowid,
            path: Object.freeze([...path]),
            steps: Object.freeze([...steps]),
            leafPage: pageNumber,
            cell,
          }),
        );
      }
    }
    return notEstablished(
      "row_not_found",
      `search from root ${String(rootPage)}: the rowid is not on leaf page ${String(pageNumber)} (depth ${String(path.length)}, ${String(n)} cells)`,
    );
  }
}
