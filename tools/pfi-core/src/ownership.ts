/**
 * Page ownership and role conflicts for the pages an inspection touches (D14).
 *
 * Source: P-FI Revision 6
 *   - section 1.7a: "Single page role (D14)";
 *   - section 1.8, chain checks: "no repeats, and no role conflict";
 *   - register D14 (founder decision, 2026-11-30): option "pages touched". A
 *     page is touched when an inspection interprets it as a structure (a table
 *     B-tree page on a search path, an overflow page of a chain read). Pages
 *     only scanned as raw bytes (the section 1.9 search) are not touched.
 *
 * A ledger holds one claim per touched page: its role and owner.
 *   - table-interior / table-leaf: the tree (its root page), the page's position
 *     (root; left child of cell i of a parent; or the parent's right-most
 *     pointer) and its cell count;
 *   - overflow: the owning cell (leaf page, cell index, cell offset, rowid) and
 *     the page's position in the chain (sequence 1, 2, ...).
 * A new claim for a page already claimed must be identical (accepted, nothing
 * changes); otherwise:
 *   1. a different role is page_role_conflict;
 *   2. a B-tree page in another tree,
 *   3. a B-tree page with another parent or child position,
 *   4. a root claimed as a child (or a child as a root),
 *   5. an overflow page with another owner or chain position
 *   are page_owner_conflict.
 * Every rule compares a new claim only with existing claims for the same page,
 * so the result does not depend on the order of claims. The one ordering rule:
 * an overflow chain is accepted only after its owner leaf has been claimed as a
 * table-leaf, with the owner's cell index below that leaf's cell count
 * (otherwise invalid_argument, with no claim added).
 *
 * The ledger is intentionally partial: it holds what has been claimed so far,
 * and later stages may extend it. An accepted claim can never become invalid,
 * so there is no finalisation step.
 *
 * Ledgers and claims are frozen; every function returns a new ledger (or the
 * same one when nothing changed) or Not established. Not-established details
 * give page numbers, roles, tree roots, cell indexes and chain positions, never
 * rowids, keys or page content.
 *
 * Not here: schema lookup, record decoding, freelist or pointer-map pages, and
 * pages of trees an inspection does not touch.
 */
import { established, notEstablished, type Outcome } from "./outcome.ts";
import { PAGE_TYPE_INTERIOR_TABLE, PAGE_TYPE_LEAF_TABLE, type TableLeafCell } from "./btree.ts";
import { searchRowid, type RowidSearchResult } from "./rowid-search.ts";
import { readOverflowChain, type OverflowChain, type OverflowOwner } from "./overflow.ts";
import type { PageSource } from "./page-source.ts";

export type ChildPosition =
  | { readonly kind: "root" }
  | { readonly kind: "left-child"; readonly parentPage: number; readonly cellIndex: number }
  | { readonly kind: "right-most"; readonly parentPage: number };

export interface BtreePageClaim {
  readonly pageNumber: number;
  readonly role: "table-interior" | "table-leaf";
  /** The root page of the tree the page belongs to. */
  readonly treeRoot: number;
  readonly position: ChildPosition;
  /** The page's cell count (from the search step). */
  readonly cellCount: number;
}

export interface OverflowPageClaim {
  readonly pageNumber: number;
  readonly role: "overflow";
  readonly owner: OverflowOwner;
  /** Position in the chain, from 1. */
  readonly sequence: number;
}

export type PageClaim = BtreePageClaim | OverflowPageClaim;

export interface PageLedger {
  /** One claim per touched page, sorted by page number. */
  readonly claims: readonly PageClaim[];
}

export interface RowTrace {
  readonly search: RowidSearchResult;
  readonly chain: OverflowChain;
  readonly ledger: PageLedger;
}

const index = new WeakMap<PageLedger, ReadonlyMap<number, PageClaim>>();

function makeLedger(byPage: ReadonlyMap<number, PageClaim>): PageLedger {
  const claims = Object.freeze([...byPage.values()].sort((a, b) => a.pageNumber - b.pageNumber));
  const ledger: PageLedger = Object.freeze({ claims });
  index.set(ledger, byPage);
  return ledger;
}

function lookup(ledger: PageLedger): ReadonlyMap<number, PageClaim> {
  const cached = index.get(ledger);
  if (cached !== undefined) return cached;
  // A ledger not made here (for example deserialised): rebuild its index.
  const rebuilt = new Map(ledger.claims.map((c) => [c.pageNumber, c]));
  index.set(ledger, rebuilt);
  return rebuilt;
}

const EMPTY: PageLedger = makeLedger(new Map());

/** A ledger with no claims. */
export function emptyLedger(): PageLedger {
  return EMPTY;
}

function describeClaim(claim: PageClaim): string {
  if (claim.role === "overflow") {
    return `overflow page ${String(claim.sequence)} of the chain of leaf ${String(claim.owner.leafPage)} cell ${String(claim.owner.cellIndex)}`;
  }
  const p = claim.position;
  const where =
    p.kind === "root" ? "root" : p.kind === "left-child" ? `left child of cell ${String(p.cellIndex)} of page ${String(p.parentPage)}` : `right-most child of page ${String(p.parentPage)}`;
  return `${claim.role} of tree ${String(claim.treeRoot)} (${where}, ${String(claim.cellCount)} cells)`;
}

function samePosition(a: ChildPosition, b: ChildPosition): boolean {
  if (a.kind === "root" || b.kind === "root") return a.kind === b.kind;
  if (a.kind === "right-most" || b.kind === "right-most") return a.kind === b.kind && a.parentPage === b.parentPage;
  return a.parentPage === b.parentPage && a.cellIndex === b.cellIndex;
}

function sameOwner(a: OverflowOwner, b: OverflowOwner): boolean {
  return a.leafPage === b.leafPage && a.cellIndex === b.cellIndex && a.cellOffset === b.cellOffset && a.rowid === b.rowid;
}

function identical(a: PageClaim, b: PageClaim): boolean {
  if (a.role === "overflow" || b.role === "overflow") {
    return a.role === "overflow" && b.role === "overflow" && a.sequence === b.sequence && sameOwner(a.owner, b.owner);
  }
  return a.role === b.role && a.treeRoot === b.treeRoot && a.cellCount === b.cellCount && samePosition(a.position, b.position);
}

function validClaim(claim: PageClaim): boolean {
  const integer = (n: number, min: number): boolean => Number.isSafeInteger(n) && n >= min;
  if (claim.role === "overflow") {
    return integer(claim.pageNumber, 2) && integer(claim.sequence, 1) && integer(claim.owner.leafPage, 1) && integer(claim.owner.cellIndex, 0);
  }
  if (claim.role !== "table-interior" && claim.role !== "table-leaf") return false;
  if (!integer(claim.pageNumber, 1) || !integer(claim.treeRoot, 1) || !integer(claim.cellCount, 0)) return false;
  const p = claim.position;
  if (p.kind === "root") return claim.pageNumber === claim.treeRoot;
  if (p.kind === "left-child") return integer(p.parentPage, 1) && integer(p.cellIndex, 0);
  return p.kind === "right-most" && integer(p.parentPage, 1);
}

function frozenClaim(claim: PageClaim): PageClaim {
  if (claim.role === "overflow") {
    return Object.freeze({ pageNumber: claim.pageNumber, role: "overflow", owner: Object.freeze({ ...claim.owner }), sequence: claim.sequence });
  }
  return Object.freeze({
    pageNumber: claim.pageNumber,
    role: claim.role,
    treeRoot: claim.treeRoot,
    position: Object.freeze({ ...claim.position }),
    cellCount: claim.cellCount,
  });
}

/** Adds one claim, or reports the conflict with the existing claim for the same page. */
export function claimPage(ledger: PageLedger, claim: PageClaim): Outcome<PageLedger> {
  if (!validClaim(claim)) {
    return notEstablished("invalid_argument", `page ${String(claim.pageNumber)}: the claim's fields are not valid`);
  }
  const byPage = lookup(ledger);
  const existing = byPage.get(claim.pageNumber);
  if (existing === undefined) {
    const next = new Map(byPage);
    next.set(claim.pageNumber, frozenClaim(claim));
    return established(makeLedger(next));
  }
  if (identical(existing, claim)) return established(ledger);
  if (existing.role !== claim.role) {
    return notEstablished(
      "page_role_conflict",
      `page ${String(claim.pageNumber)}: claimed as ${describeClaim(claim)}, already claimed as ${describeClaim(existing)}`,
    );
  }
  return notEstablished(
    "page_owner_conflict",
    `page ${String(claim.pageNumber)}: claimed as ${describeClaim(claim)}, already claimed as ${describeClaim(existing)}`,
  );
}

function claimAll(ledger: PageLedger, claims: readonly PageClaim[]): Outcome<PageLedger> {
  let current = ledger;
  for (const claim of claims) {
    const next = claimPage(current, claim);
    if (!next.ok) return next;
    current = next.value;
  }
  return established(current);
}

/**
 * Claims every page of one search path: the root with no parent, then each
 * page as the child of the step before it. A step's chosenIndex below its cell
 * count is the left child of that cell; equal to its cell count, the
 * right-most pointer.
 */
export function claimSearchPath(ledger: PageLedger, result: RowidSearchResult): Outcome<PageLedger> {
  const steps = result.steps;
  if (steps.length === 0 || steps.length !== result.path.length || steps[0]?.pageNumber !== result.rootPage) {
    return notEstablished("invalid_argument", `search from root ${String(result.rootPage)}: the steps do not match the path`);
  }
  const claims: BtreePageClaim[] = [];
  for (let i = 0; i < steps.length; i += 1) {
    const step = steps[i];
    if (step === undefined || step.pageNumber !== result.path[i]) {
      return notEstablished("invalid_argument", `search from root ${String(result.rootPage)}: step ${String(i)} does not match the path`);
    }
    const last = i === steps.length - 1;
    let role: BtreePageClaim["role"];
    if (step.pageType === PAGE_TYPE_INTERIOR_TABLE && !last) role = "table-interior";
    else if (step.pageType === PAGE_TYPE_LEAF_TABLE && last) role = "table-leaf";
    else return notEstablished("invalid_argument", `search from root ${String(result.rootPage)}: page ${String(step.pageNumber)} has page type ${String(step.pageType)} at step ${String(i)}`);

    let position: ChildPosition = { kind: "root" };
    if (i > 0) {
      const parent = steps[i - 1];
      if (parent === undefined || parent.childPage !== step.pageNumber) {
        return notEstablished("invalid_argument", `search from root ${String(result.rootPage)}: the child of step ${String(i - 1)} is not page ${String(step.pageNumber)}`);
      }
      if (!Number.isSafeInteger(parent.chosenIndex) || parent.chosenIndex < 0 || parent.chosenIndex > parent.cellCount) {
        return notEstablished("invalid_argument", `search from root ${String(result.rootPage)}: step ${String(i - 1)} chose child ${String(parent.chosenIndex)} of ${String(parent.cellCount)} cells`);
      }
      position =
        parent.chosenIndex < parent.cellCount
          ? { kind: "left-child", parentPage: parent.pageNumber, cellIndex: parent.chosenIndex }
          : { kind: "right-most", parentPage: parent.pageNumber };
    }
    claims.push({ pageNumber: step.pageNumber, role, treeRoot: result.rootPage, position, cellCount: step.cellCount });
  }
  return claimAll(ledger, claims);
}

/**
 * Claims every page of one overflow chain. The owner leaf must already be
 * claimed as a table-leaf, with the owner's cell index below its cell count.
 */
export function claimOverflowChain(ledger: PageLedger, chain: OverflowChain): Outcome<PageLedger> {
  const owner = chain.owner;
  const leaf = lookup(ledger).get(owner.leafPage);
  if (leaf === undefined || leaf.role !== "table-leaf") {
    return notEstablished(
      "invalid_argument",
      `the owner leaf ${String(owner.leafPage)} of a chain is not claimed as a table-leaf; claim its search path first`,
    );
  }
  if (!Number.isSafeInteger(owner.cellIndex) || owner.cellIndex < 0 || owner.cellIndex >= leaf.cellCount) {
    return notEstablished(
      "invalid_argument",
      `the owner cell ${String(owner.cellIndex)} is not below the ${String(leaf.cellCount)} cells of leaf ${String(owner.leafPage)}`,
    );
  }
  return claimAll(
    ledger,
    chain.pages.map((page) => ({ pageNumber: page.pageNumber, role: "overflow" as const, owner: page.owner, sequence: page.sequence })),
  );
}

/**
 * One row: search, its overflow chain, then the search path's claims and the
 * chain's claims (in that order) added to `ledger`.
 */
export function traceRow(source: PageSource, rootPage: number, rowid: bigint, ledger: PageLedger = EMPTY): Outcome<RowTrace> {
  const search = searchRowid(source, rootPage, rowid);
  if (!search.ok) return search;
  const cell: TableLeafCell = search.value.cell;
  const chain = readOverflowChain(source, search.value.leafPage, cell);
  if (!chain.ok) return chain;
  const withPath = claimSearchPath(ledger, search.value);
  if (!withPath.ok) return withPath;
  const withChain = claimOverflowChain(withPath.value, chain.value);
  if (!withChain.ok) return withChain;
  return established(Object.freeze({ search: search.value, chain: chain.value, ledger: withChain.value }));
}
