# G7: result composition — specification, Revision 6

**Status: planning/specification document only. Not implementation-authorised.**
No P-D or P-F is granted by this document.

- This is **Revision 6 of the G7 composition specification**. It is a separate
  document from the SQLite inspection specification also called "Revision 6",
  which is not a project file and is **not approved**. Nothing here implies
  approval of that document, and nothing here treats Revision 3.4 as its
  approval.
- **G7-A founder decisions D-G7-1 to D-G7-16 and D-G7-18 to D-G7-25 are
  incorporated** as requirements (section 2).
- **G7-B is deliberately deferred** (D-G7-17 open; section 12).
- **Revision 5** (`docs/G7_COMPOSITION_SPEC_DRAFT.md`, marked DRAFT — NOT
  APPROVED) is retained unchanged as historical input.
- Approving the G7-A decisions resolves **none** of the external dependencies
  in section 16.
- **Data restriction:** synthetic SQLite fixtures only (the existing D6-A and
  D6-C SQLite-generated test fixtures). No real user databases, personal data,
  production data, Android, ADB or device access.
- Where a founder decision and a Revision 5 technical requirement could be
  read in more than one way, the case was listed in section 17 and marked
  **[C-n]**. The founder clarified C-1 to C-6; section 17 records each
  resolution. Corrections from the final specification review (findings
  D1-D4, including the founder-approved seam extension) are recorded in
  section 18.

**Markers used throughout:**

| Marker | Meaning |
|---|---|
| **[F]** | Existing fact, verified by reading the cited project file |
| **[R]** | Requirement from an incorporated founder decision (D-G7-n) |
| **[P]** | Proposed detail not fixed by a founder decision or clarification |
| **[A]** | Assumption; stated so it can be checked or rejected |
| **[C-n]** | Interpretation item, resolved by founder clarification (section 17) |

All paths are relative to `tools/pfi-core/` unless they start with `docs/`.

---

## 1. Purpose, scope and non-goals

**Purpose [R] (D-G7-1):** specify G7-A, the composition of the accepted P-FI
modules on one set of in-memory inputs into one composed inspection result,
as required by G7 in Revision 3.4 section 13.1 (line 692): "combining results,
presenting Not-established parts, checking that the blob location's L equals
the reference's L, and ensuring every part comes from the same bytes."

- **G7-A (this document):** snapshots, call sequence, failure handling,
  consistency checks, logical-blob verification, reconciliation and the
  composed record. **G7-A produces no final verdict and no classification.**
- **G7-B (deferred):** the final classification. Not specified; no verdict
  rules are invented (section 12).

**Non-goals:** no change to any accepted module's interface or implementation
(RS-1, RS-2 and earlier stages); no resolution of any external dependency
(section 16); no acquisition of files (G7 receives bytes already in memory);
no real data.

---

## 2. Founder decisions incorporated

| Decision | Requirement | Sections |
|---|---|---|
| D-G7-1 | Split G7 into G7-A (this document) and G7-B (deferred) | 1, 12 |
| D-G7-2 | The located row is the reference's own rowid; no separate rowid input | 4, 8.1 |
| D-G7-3 | Validate the reference (S1-S3 rules) and the values of `tableName` and `blobColumn` before any allocation or search | 4, 5.1, 6.1, 13.2 |
| D-G7-4 | Any invalid reference, including the search's S10, stops the whole composition | 6.3, 8.4 |
| D-G7-5 | Build G7's page source first, then run the reference search | 6.1, 6.2 |
| D-G7-6 | Test-only seams for allocation failures, `safeAdd` failures, cursor/guard failures and counter-update failures, through the internal variant `composeInspectionWith` (C-2); extended by founder approval of option (a) with a named check hook and page-source and search delegation hooks | 4, 6.1, 13.1, 13.2 |
| D-G7-7 | Throw for genuine internal defects, except the cases D-G7-24 part B assigns to `verification-interrupted`; error messages name the check point and give numeric details only (C-6) | 6.3, 6.4, 13.1 |
| D-G7-8 | Verify the complete logical blob, including multi-portion blobs, without modifying accepted modules | 9 |
| D-G7-9 | Result structure of exactly six parts: input, reference, structure, search, verification, reconciliation; no `classification` field in G7-A (C-1) | 7 |
| D-G7-10 | Show the rowid once, in `reference` only; `structure` and `search` projections omit their rowid fields; `schemaRowid` is kept (C-5) | 7.2, 13.2 |
| D-G7-11 | Show L and m | 7.2 |
| D-G7-12 | Keep offsets, page numbers, hit counts and verification counts | 7.2 |
| D-G7-13 | Keep the page-ownership ledger private (not in the result) | 7.2 |
| D-G7-14 | Replace the S10 duplicate-position detail with the fixed text "Reference contains duplicate window hashes" (C-6) | 6.5 |
| D-G7-15 | Best-effort zeroing of G7's own buffers on every exit (C-3); never described as secure erasure; performance cost unmeasured | 6.4, 10.3 |
| D-G7-16 | Pass through other Not-established details, except D-G7-14 | 6.5, 7.2, 10.1 |
| D-G7-17 | **Deferred** (G7-B source) | 12, 16 |
| D-G7-18 | Add G7 controls and the one-line addition to the accepted RS-2 `ALLOWED_SOURCES` list | 13.3, 14 |
| D-G7-19 | Accept the Revision 5 names: `composeInspection`, `src/composition.ts`, `test/composition.test.ts`, `controls/composition.controls.test.ts`, and the outcome labels in section 9.4; plus the internal test variant `composeInspectionWith` (C-2) and the allocation-point names (C-6) | 4, 5, 9.4, 13.1, 14 |
| D-G7-20 | Calculated memory figures accepted for synthetic fixtures only; B-AUTH required before real-data use | 13.4, 13.5, 16 |
| D-G7-21 | No new `outcome.ts` failure reasons | 6.2, 14 |
| D-G7-22 | Reject `SharedArrayBuffer`-backed inputs | 4, 5.1, 5.2, 6.1, 13.2 |
| D-G7-23 | Pin `NOT_ESTABLISHED_REASONS` in a G7 test | 6.2, 13.2 |
| D-G7-24 | (a) `layout-inconsistent` and `not-reconstructable` are outcomes only, not defects; (b) second `traceRow`/ledger failures and section 9.3 guard, cursor, counter and whole-blob failures give `verification-interrupted`, keeping the other parts and the last consistent counts | 6.3, 9.1, 9.3, 9.4 |
| D-G7-25 | Report mismatch counts only, never window indices | 9.4, 10.1, 13.2 |

---

## 3. Existing interfaces used (facts)

| Module | Call | Value used by G7 | Source |
|---|---|---|---|
| `src/outcome.ts` | — | `Outcome<T>` = `{ ok: true, value }` or `{ ok: false, reason, detail }`; detail is "offsets, lengths and counts only". `NOT_ESTABLISHED_REASONS` is a `const` list; `NotEstablishedReason` is its union type | lines 15, 141-155 |
| `src/page-source.ts` | `createPageSource(mainFile, walBytes)` | `PageSource`: `header` (including `usableSize`), `wal`, `pageSize`, `databaseSize` (N, source), `commitBoundary`, `selection`, `page1Header`, `readPage(p)`. Copies both inputs with `new Uint8Array(...)` (not through any allocation seam) and copies page 1's image once (`bytes()`, line 278) | lines 119-143, 201-209, 278 |
| `src/page-source.ts` | `source.readPage(p)` | `PageImage`: `pageNumber`, `origin` (`{ kind: "main-file", offset }` with offset (p - 1) x S, or `{ kind: "wal-frame", frameIndex, dataOffset }` for the selected frame), `length` (S), `bytes()`. `readPage` makes a view only; `bytes()` copies S bytes on each call | lines 84-108, 239-272, 315-321 |
| `src/wal.ts` | (inside `PageSource.wal`) | kind; for with-header: `walLength`, `completeFrameCount`, `partialTailBytes`, `validFrames` (frames 1..V with `index`, `offset`, `dataOffset`, `pageNumber`, `commitSize`, `isCommit`), `validPrefixLength` (V), `commitBoundary` (C), `prefixEnd`, salts, checkpoint sequence | lines 78-141 |
| `src/schema.ts` | `lookupTable(source, tableName, ledger)` | `TableLookup`: `rootPage`, `rootPageType`, `schemaRowid`, `schemaLeafPage`, `schemaCellIndex`, `schemaRowCount`, `ledger`. An empty name or one that is not well-formed UTF-16 is `invalid_argument`; details never repeat names | lines 23-25, 45-48, 76-86, 308 |
| `src/ownership.ts` | `traceRow(source, rootPage, rowid, ledger)` | `RowTrace`: `search`, `chain` (`OverflowChain`), `ledger` | lines 80-84, 270 |
| `src/overflow.ts` | (inside `RowTrace.chain`) | `OverflowChain`: `owner`, `payloadSize` (P), `usableSize`, `localLength`, `overflowLength`, `requiredPages`, `pages`, `segments` | lines 90-104 |
| `src/overflow.ts` | (inside `OverflowChain.segments`) | `PayloadSegment`: `kind` (`local`/`overflow`), `pageNumber`, `pageOffset`, `length`, `payloadStart`. One `local` segment first (leaf page, `pageOffset` = the cell's local payload offset, `payloadStart` 0), then one `overflow` segment per chain page in chain order (`pageOffset` 4, length min(remaining, U - 4), `payloadStart` = running total). Accounting enforced: contiguous from 0, total = P, no page repeated within the chain | lines 80-88, 136-142, 186-260 |
| `src/blob-location.ts` | `locateBlob(source, tableRoot, rowid, blobColumn, expectedLength, ledger)` | `BlobLocation`: `rowid`, `leafPage`, `cellIndex`, `payloadSize`, `usableSize`, `maxLocal`, `localLength`, `blobOffset` (b_off), `blobLength` (L), `location`, `overflowPageCount`, `blobPageCount`, `ledger`. `blobColumn` must be a safe integer >= 0 (`invalid_argument`). It does not expose the chain, the segments or any page origin | lines 47-69, 76-89, 105-110 |
| `src/reference-search.ts` | `searchReference(mainFile, walBytes, reference)` | `ReferenceSearchResult`: `rowid` (echoed), `referenceLength`, `windowCount`, `verdict`, five `classes`, `unitsWithHits` (frozen objects, each with `file`, `kind`, `pageNumber`, `frameIndex`, `fileOffset`, `length`, `class`, `status`, `windowsScanned`, `hits`, `verdict`, `completeMatchCount`, `completeMatchOffsets()`). It does not expose its page source, hit positions or matched window indices | lines 49-58, 103-145, 177, 862-952 |
| `src/node-crypto.d.ts` | `createHash("sha256")` | `Hash` with `update(data: Uint8Array): Hash` and `digest(): Uint8Array` | lines 11-17 |

**Further facts relied on [F]:**
- `locateBlob` returns `blob_length_mismatch` when the blob column's length
  differs from `expectedLength` (`src/blob-location.ts` lines 105-107).
- The search requires L >= 16 (S2) and distinct window hashes (S10); its rowid
  is "echoed only" (Revision 3.4 line 89; `src/reference-search.ts` lines
  50-51). The S10 detail is "window hashes at window positions i and j are
  equal (D-R6)" (lines 337-340).
- The search copies its inputs (S4) and calls `createPageSource` on its copies
  (S5), passing a failure on unchanged (lines 278-297).
- The search throws an `Error` on an internal invariant violation (line 910):
  existing practice for internal defects.
- Pages only scanned as raw bytes are not "touched" (D14; `src/ownership.ts`
  line 10). A ledger claim identical to an existing one is accepted and
  leaves the ledger unchanged (README, "Page ownership (D14)").
- `PageImage.bytes()` (an S-byte copy) is called by `src/btree.ts` line 404,
  `src/overflow.ts` line 209, `src/record.ts` lines 120 and 228,
  `src/schema.ts` line 288 and `src/page-source.ts` line 278.
- A page origin's offset addresses the same bytes in the G7 snapshot, because
  the page source copies its input byte for byte (`src/page-source.ts` lines
  208-209).
- A pattern search of `src/` found no Not-established detail that prints a
  rowid value (searched for `String(rowid)`, `String(cell.rowid)`, `${rowid`
  and `owner.rowid)`). This is a search result, not a proof.

---

## 4. Interface and inputs [R]

```ts
composeInspection(mainFile, walBytes, reference, tableName, blobColumn)
```
(D-G7-19). This is the only public entry point. The internal test variant
`composeInspectionWith` (D-G7-6, C-2) is specified in section 13.1;
`composeInspection` calls it with the real seam, so its behaviour is exactly
the production behaviour.

| Input | Type | Rule |
|---|---|---|
| `mainFile` | `Uint8Array` | Not backed by a `SharedArrayBuffer` (D-G7-22) |
| `walBytes` | `Uint8Array \| null` | `null` when no WAL is listed; not backed by a `SharedArrayBuffer`; never an SHM file (D13 open) |
| `reference` | `ReferenceInput` | Section 1.9 reference; its two arrays not backed by a `SharedArrayBuffer` |
| `tableName` | `string` | Non-empty and well-formed UTF-16 (the `lookupTable` rule, D-G7-3); D22 open |
| `blobColumn` | `number` | A safe integer >= 0 (the `locateBlob` rule, D-G7-3); G2 position; D22 open |

**Rowid [R] (D-G7-2):** the row located is the reference's own rowid. There is
no separate rowid input.

---

## 5. Snapshots

### 5.1 Reference snapshot [R] (D-G7-3, D-G7-22)
1. **R1, read once.** `reference` is a non-null object (`invalid_argument`).
   Its properties `rowid`, `length`, `wholeHash` and `windowHashes` are each
   read exactly once into constants. Type checks use the constants: a bigint,
   a number, two `Uint8Array`s (`invalid_argument`). For each array, `.buffer`
   is read once and must not be a `SharedArrayBuffer` (`invalid_argument`).
2. **R2, lengths read once.** Lh = `wholeHash.length`, Lwin =
   `windowHashes.length`.
3. **R3, validation before any allocation:** the search's S2 and S3 rules
   (`src/reference-search.ts` lines 234-276) on stored values: rowid from
   -2^63 to 2^63 - 1, L a safe integer >= 16, Lh = 32, Lwin mod 32 = 0 and
   Lwin / 32 = L - 15 (`invalid_reference`); m = L - 15 <= 2^31 and 32m a safe
   integer (`reference_exceeds_capacity`).
4. **R4, private copies.** Allocate 32 bytes and copy `wholeHash`; then
   allocate Lwin bytes and copy `windowHashes`, each with one
   `target.set(source)`. A `RangeError` gives `resource_exhausted` naming the
   point: `g7-whole-hash` or `g7-window-hashes` (C-6); any other exception
   propagates. Each buffer is registered for cleanup (section 10.3) by
   assigning the allocation result directly to its pre-declared cleanup slot
   (`hashCopy`, `windowCopy`) in the same statement, before its copy is made;
   registration cannot fail under the JavaScript model stated in section 10.3.
5. **R5, snapshot object.** A new plain object `{ rowid, length: L,
   wholeHash: hashCopy, windowHashes: windowCopy }`. Every later step uses only
   this object, the stored values and the private buffers.

**What the copies protect, and what they do not:**
- After R4, later processing uses only private copies: they are never
  returned, logged or passed to anything except `searchReference` (through
  `seam.search`, section 13.1; it runs synchronously and copies them again at
  its S7) and G7's own verification (section 9.3).
- **The copies are not an atomic snapshot.** Each `set()` reads the source
  while it runs, and the two copies are made one after the other. If another
  agent writes the caller's arrays during R4, a copy may be torn, and H and the
  window hashes may come from different moments. Rejecting
  `SharedArrayBuffer`-backed arrays (D-G7-22) closes the most direct route but
  is **not a full guarantee**: other ways of sharing memory are not detected.
- Freezing the snapshot object would not make typed-array contents immutable;
  nothing here relies on freezing.

### 5.2 File snapshot: the same-byte guarantee [R] (D-G7-5, D-G7-22)
1. **F1.** `mainFile instanceof Uint8Array`; `walBytes` is `null` or a
   `Uint8Array`; each one's `.buffer` is read once and is not a
   `SharedArrayBuffer` (`invalid_argument`).
2. **F2.** Lm = `mainFile.length` and, if not null, Lw = `walBytes.length`,
   each read once.
3. **F3.** Allocate a private `Uint8Array(Lm)` and copy; if `walBytes` is not
   null, allocate `Uint8Array(Lw)` (possibly 0) and copy. A `RangeError` gives
   `resource_exhausted` naming `g7-main` or `g7-wal` (C-6). Each buffer is
   registered for cleanup (section 10.3) by assigning the allocation result
   directly to its pre-declared cleanup slot (`mainCopy`, `walCopy`) in the
   same statement, before its copy is made; registration cannot fail under the
   JavaScript model stated in section 10.3.
4. **F4.** **Only these two private buffers** are passed to `createPageSource`
   and `searchReference` (through `seam.pageSource` and `seam.search`,
   section 13.1), and read by G7's verification. The caller's buffers are not
   touched again.

**Guarantee:** every part of the composed result is computed from the same
in-memory bytes, the G7 snapshot. **Not guaranteed:** that the snapshot is an
atomic or consistent picture of the database files on disk (D9, D20, D21, all
open), or of a caller buffer written concurrently during F3.

**Input contract (IL, Revision 3.4 section 3.1):** production inputs are
genuine typed arrays whose `.length` is not overridden and that are not written
concurrently. Deliberately misreported lengths and concurrent writes are
outside the contract and are not guaranteed to be detected.

[A] `createPageSource` is a deterministic function of its input bytes (no
clock, randomness or external state; to be confirmed by code review of
`src/page-source.ts`, `db-header.ts`, `wal.ts`, `wal-checksum.ts`, `btree.ts`
and `byte-reader.ts`).

---

## 6. Call sequence and failure handling

### 6.1 Sequence [R] (D-G7-3, D-G7-5)

| Step | Action | Failure | Effect |
|---|---|---|---|
| G1 | Argument checks: F1; R1; `tableName` is a non-empty, well-formed UTF-16 string; `blobColumn` is a safe integer >= 0 | `invalid_argument` | Stops everything |
| G2 | Reference lengths and validation (R2, R3) | `invalid_reference`, `reference_exceeds_capacity` | Stops everything |
| G3 | Reference copies (R4, R5) | `resource_exhausted` | Stops everything |
| G4 | File snapshot (F2, F3) | `resource_exhausted` | Stops everything |
| G5 | `createPageSource(snapshotMain, snapshotWal)`, called as `seam.pageSource(...)` (section 13.1; the real function in production) | its reason, unchanged; a `RangeError` inside it propagates as an exception | Stops everything |
| G6 | Part R: `searchReference(snapshotMain, snapshotWal, snapshotRef)`, called as `seam.search(...)` (section 13.1; the real function in production) | section 6.2 | section 6.3 |
| G7 | Part S: `lookupTable(source, tableName, emptyLedger())` → `locateBlob(source, root, rowid, blobColumn, L, ledger)` | first failing call's reason | Part S Not established |
| G8 | Consistency checks (section 8) | defect | Throw (D-G7-7) |
| G9 | Logical-blob verification (section 9), if Part S is established; reconciliation (section 9.5), if Part R is also established | section 9.4 | Otherwise "not evaluated" |
| G10 | Build and return the frozen record (section 7). Best-effort zeroing then runs in the cleanup step of section 10.3, on this and every other exit | — | — |

**D-G7-3 rule duplication [R]:** the G1 value rules repeat those of
`lookupTable` (`src/schema.ts` lines 23-25) and `locateBlob`
(`src/blob-location.ts` lines 84-86), so that a certain failure is caught
before allocation and search. A G7 test must show that G7 rejects exactly the
inputs these modules reject (section 13.2), to detect drift.

### 6.2 Failure origin [R] (D-G7-5, D-G7-21, D-G7-23)
**Reason sets compared [F]** (candidate set from inspection, not a
reachability proof):

| Set | Reasons |
|---|---|
| Search S1 | `invalid_argument` |
| Search S2-S3 | `invalid_reference`, `reference_exceeds_capacity` |
| Search, its own after S3 | `resource_exhausted` (S4, S7, S8, S10, S11), `offset_arithmetic_unsafe` (S6, S11), `invalid_reference` (S10) |
| Search S5 | every reason `createPageSource` can return, unchanged |
| `createPageSource` and dependencies | `invalid_argument`, `page_count_exceeds_maximum`, `page_beyond_database_size`, `page_not_obtainable`, `out_of_bounds`, `invalid_page_size`, `database_header_too_short`, `invalid_database_magic`, `invalid_usable_size`, `unsupported_text_encoding`, `invalid_text_encoding`, `file_length_not_page_multiple`, `page1_header_mismatch`, `invalid_wal_page_size`, `wal_header_too_short`, `wal_header_checksum_mismatch`, `invalid_wal_version`, `wal_page_size_mismatch`, `wal_page_size_65536_unsupported`, `invalid_wal_magic`, `checksum_input_length`, `btree_header_out_of_bounds`, `index_btree_page_unsupported`, `invalid_btree_page_type` |

Inferring a failure's origin from its reason name is not safe as a lasting
rule. Instead:
1. **No inference.** G7's own page source (G5) runs first; any G5 failure
   stops everything with that reason, identified by where it occurred.
2. **Expected search failures:** after G1, G2 and G5 succeed, only
   `resource_exhausted`, `offset_arithmetic_unsafe` and `invalid_reference`
   are expected from the search, listed in one constant typed
   `readonly NotEstablishedReason[]`.
3. **Any other search reason is a defect:** G7 throws (D-G7-7, section 6.4).
   This is check point `search-reason-expected` (section 13.1).
4. **Review trigger (D-G7-23):** a G7 unit test pins the full
   `NOT_ESTABLISHED_REASONS` list, so adding any reason to `outcome.ts` fails
   it until G7's expected list is reviewed.
5. **No new reasons (D-G7-21):** G7 uses only existing reasons.

### 6.3 What stops everything, what is part-level, what is a defect [R]
- **Stops everything** (the composed result is Not established with one reason
  and detail; no parts):
  1. G1 to G5 failures, in that order;
  2. `invalid_reference` from the search (only S10 can occur there), with the
     fixed detail of section 6.5 (D-G7-4).
- **Part-level** (recorded in that part; the other part still runs):
  - Part R: `resource_exhausted`, `offset_arithmetic_unsafe`;
  - Part S: every reason `lookupTable`, `traceRow` and `locateBlob` can return
    (including `blob_length_mismatch`). After G1, their argument checks cannot
    fail for `tableName` and `blobColumn`.
- **`verification-interrupted`** (D-G7-24 part B; an outcome inside an
  established result, not a throw): the section 9.1 second `traceRow` call is
  Not established or returns different ledger claims; any section 9.3 guard,
  cursor, counter or whole-blob check fails; or zero windows were checked.
  The other parts and the last consistent counts are kept.
- **Outcomes, not defects** (D-G7-24 part A): `layout-inconsistent` and
  `not-reconstructable` (section 9.4).
- **Defects that throw** (D-G7-7): an unexpected search reason (6.2 item 3);
  any consistency-check failure in section 8 (rowid, L, m, class and status);
  any reconciliation-check failure in section 9.5.

### 6.4 Throwing and exceptions [R] (D-G7-7)
- A defect throws an `Error`. Its message names the failed check by its
  check point (section 13.1) and gives **numeric details only**. It never
  includes file bytes, blob bytes, hashes, digests, table names or rowid
  values (C-6).
- Exceptions the modules already propagate (`node:crypto`, a `RangeError`
  inside `createPageSource`, a non-`RangeError` allocator exception) and
  exceptions from G7's own `node:crypto` calls propagate unchanged. So does
  any exception thrown by a seam hook (only a test seam's hooks can throw
  other than through the real functions). G7 catches nothing else.
- **Cleanup on every exit (C-3):** best-effort zeroing runs in a `finally`
  block (section 10.3) after a normal return, a Not-established return, a
  defect throw and a propagated exception. It never swallows, replaces or
  alters the original return value or exception. Buffers are registered in
  fixed slots that cannot fail to register; engine-level termination, where no
  cleanup runs, is the stated limit (section 10.3).

### 6.5 Not-established details [R] (D-G7-14, D-G7-16)
- **S10:** when the search returns `invalid_reference`, the composed result's
  detail is replaced by the exact fixed text
  `Reference contains duplicate window hashes` (C-6). The positions are never
  reported.
- **All other details** are passed through unchanged. Some contain lengths
  (for example `blob_length_mismatch` gives the stored length and L), which
  D-G7-11 permits, and some Part S details contain the numeric blob column
  position and leaf page and cell numbers (section 10.1). None contains a
  table name [F].

---

## 7. Result structure [R] (D-G7-9 to D-G7-13)

### 7.1 Shape
`composeInspection` returns `Outcome<ComposedInspection>`. Not established:
one of the stop-everything failures (6.3). Established: a frozen record of
**exactly six parts**: `input`, `reference`, `structure`, `search`,
`verification` and `reconciliation` (C-1). There is **no `classification`
field** in G7-A.

| Part | Content | When a part fails |
|---|---|---|
| `input` | Lm; WAL kind, Lw, V, C, complete frames, partial tail; S; N and its source (from G7's `PageSource`; no bytes, no salts) | — |
| `reference` | rowid, L, m | — |
| `structure` | `Outcome` of: the `TableLookup` fields except `ledger`; the `BlobLocation` fields except `ledger` and `rowid`; and `portions` (section 9.2: page number, file, file offset, length, logical start), **only when section 9.2 checks 1-15 all passed** (section 7.2) | Holds the Part S reason; no portions |
| `search` | `Outcome` of: the `ReferenceSearchResult` fields except `rowid` (`referenceLength`, `windowCount`, `verdict`, `classes`, `unitsWithHits`, reusing the accepted frozen objects) | Holds the Part R reason |
| `verification` | The section 9.4 outcome, the four counts and the whole-blob hash state; or "not evaluated" naming the Not-established part | — |
| `reconciliation` | The section 9.5 results, or "not evaluated" naming the reason | — |

### 7.2 Field rules
- **Rowid once (D-G7-10, C-5):** the located row's rowid appears only in
  `reference`. The `structure` projection omits `BlobLocation.rowid` and the
  `search` projection omits `ReferenceSearchResult.rowid`.
  `TableLookup.schemaRowid` is the schema row's rowid, not the located row's,
  and is kept. A unit test asserts that the located row's rowid appears
  nowhere else in the result (section 13.2).
- **Portions only when the layout is established:** `structure.portions` is
  present only when every section 9.2 check (1-15) passed, which is when each
  portion's page, file, file offset, length and logical start are all
  established and lie within the snapshot. Otherwise the `portions` property
  is omitted (not empty, not null):
  - Part S Not established: `structure` holds the Part S reason only;
  - `layout-inconsistent` or `not-reconstructable` (any of checks 1-15
    failed);
  - `verification-interrupted` from the section 9.1 `second-trace` failure
    (checks 1-15 never ran).

  Portions are present for `verified`, `window-mismatch`,
  `whole-hash-mismatch` and `verification-interrupted` from a section 9.3
  guard, counter or whole-blob failure (checks 1-15 had passed). The section
  9.4 table repeats this.
- **L and m shown (D-G7-11):** in `reference`; also present as `blobLength`,
  `referenceLength` and `windowCount` in the projections.
- **Kept (D-G7-12):** offsets, page numbers, hit counts, complete-match
  offsets and verification counts.
- **Ledger private (D-G7-13):** no ledger or claim appears anywhere in the
  result.
- **Never present:** file bytes, blob bytes, hashes, digests, the table name,
  snapshot buffers, page sources or page images. No `Uint8Array` is reachable
  from the result. (`completeMatchOffsets()` returns a new `Float64Array` of
  offsets on each call, as accepted in RS-1.)
- **Details:** section 6.5.
- **Mismatch indices:** never reported (D-G7-25).

---

## 8. Consistency checks (defects throw, D-G7-7)

Each check in this section has a stable check point, evaluated through
`seam.check` (section 13.1): 8.1 `rowid-location`, `rowid-search`; 8.2
`length-location`, `length-search`, `window-count`; 8.3 `unit-descriptor`,
`unit-match-unique`, `wal-units-absent`, `selection-entries`,
`class-totals-scanned`, `class-totals-sums`, `current-complete-classes`. The
location checks run only when Part S is established, and the search checks
only when Part R is established.

### 8.1 Rowid [R] (D-G7-2)
`BlobLocation.rowid` and `ReferenceSearchResult.rowid` must equal the snapshot
rowid.

### 8.2 Length [R]
- **Primary check [F]:** G7 passes the stored L as `expectedLength`; any other
  stored length gives `blob_length_mismatch` (Part S).
- **Assertions:** `BlobLocation.blobLength` = L; `referenceLength` = L;
  `windowCount` = L - 15.
- **Reconstructed length:** section 9.2 check 9 and the whole-blob `hashed` = L
  check.

### 8.3 Class and status checks, in both directions [R]
Compare the search's result with G7's own page source (same snapshot).

**Terms [F]** (`src/reference-search.ts` lines 84-101, 730-845; Revision 3.4
section 4.2): classes "main file", "WAL header/frame metadata", "WAL
committed", "WAL valid uncommitted", "WAL beyond the valid prefix"; kinds
`main-page`, `main-tail`, `wal-header`, `frame-header`, `frame-data`,
`wal-partial-tail`; statuses `current`, `historical`.

**Notation:** S; N; Lm; P_w = floor(Lm / S); tail_m = Lm - P_w x S; for a WAL
with a header: Lw, F = `completeFrameCount`, tail_w = `partialTailBytes`, V,
C; pg(i) = `validFrames[i - 1].pageNumber` for i <= V; sel(p) = the frame
paired with p in `selection`.

**(a) Every reported unit equals its expected descriptor:**

| Kind | Offset, length | pageNumber, frameIndex | Class | Status |
|---|---|---|---|---|
| `main-page`, p | (p - 1)S, S; 1 <= p <= P_w | p, null | "main file" | `current` **iff** p <= N and sel(p) absent |
| `main-tail` | P_w x S, tail_m > 0 | null, null | "main file" | `historical` |
| `wal-header` | 0, 32 | null, null | "WAL header/frame metadata" | `historical` |
| `frame-header`, i | 32 + (i - 1)(24 + S), 24; 1 <= i <= F | pg(i) if i <= V else null; i | "WAL header/frame metadata" if i <= V; "WAL beyond the valid prefix" if i > V | `historical` |
| `frame-data`, i | that + 24, S | as above | "WAL committed" if i <= C; "WAL valid uncommitted" if C < i <= V; "WAL beyond the valid prefix" if i > V | `current` **iff** i <= C and sel(pg(i)) = i |
| `wal-partial-tail` | Lw - tail_w, tail_w > 0 | null, null | "WAL beyond the valid prefix" | `historical` |

Both directions of every "iff" are checked: a selected frame must be
`current` in "WAL committed"; a non-selected frame (superseded, page above N,
valid uncommitted, beyond the prefix) must be `historical`; a main page is
`current` exactly when p <= N and sel(p) is absent. No WAL unit may appear for
an absent or zero-byte WAL; every reported `(file, fileOffset)` matches exactly
one row.

**(b) Selection entries:** every (p, i) has 1 <= i <= C, pg(i) = p, p <= N.

**(c) Class totals cover units without hits:**

| Class | `unitsScanned` | `windowsScanned` |
|---|---|---|
| "main file" | P_w + (1 if tail_m > 0) | P_w(S - 15) + max(0, tail_m - 15) |
| "WAL header/frame metadata" | 1 + V (with-header), else 0 | 17 + 9V (with-header), else 0 |
| "WAL committed" | C | C(S - 15) |
| "WAL valid uncommitted" | V - C | (V - C)(S - 15) |
| "WAL beyond the valid prefix" | 2(F - V) + (1 if tail_w > 0), else 0 | (F - V)(9 + S - 15) + max(0, tail_w - 15), else 0 |

S >= 512, so S - 15 > 0. Each value is bounded by Lm or Lw (stored safe
integers), so ordinary arithmetic here is exact.

**(d) Totals agree with reported units:** per class, `unitsWithHits`, `hits`,
`completeMatches` and `currentCompleteMatches` equal the sums over reported
units; `unitsWithoutHits` = `unitsScanned` - `unitsWithHits`; only "main file"
and "WAL committed" may have `currentCompleteMatches` > 0.

**Limit:** a unit without hits is checked only through (c).

### 8.4 Short blobs and repeated windows [R] (D-G7-4)
- L < 16: G2 stops everything with `invalid_reference`; no location is
  reported.
- L >= 16 but a different stored length: `blob_length_mismatch` (Part S).
- Repeated windows: the search's S10 stops everything (section 6.3). Revision
  3.4 line 690: under D24, a real blob must have no repeated 16-byte window.

---

## 9. Logical-blob verification and reconciliation [R] (D-G7-8)

### 9.1 Layout source
- **Segments:** `RowTrace.chain.segments`; **origins:**
  `source.readPage(p).value.origin`. `BlobLocation` exposes neither.
- After `locateBlob` succeeds, G7 calls `traceRow(source, rootPage, rowid,
  location.ledger)` once more; identical claims leave the ledger unchanged
  [F]. If this call is Not established or its ledger claims differ,
  verification does not start: outcome `verification-interrupted` (D-G7-24
  part B).
- G7 calls `readPage` only to read `origin`; it never calls `bytes()`.
- No accepted interface changes.

### 9.2 Layout checks and portions
Let P = `chain.payloadSize`, S, N from G7's page source, Lm and Lw stored.

**Safe arithmetic (G7-local, private):**
- `safeAdd(a, b)`: a + b only if a, b and the result are safe integers,
  otherwise null;
- `fits(offset, length, total)`: all three are safe integers, offset >= 0,
  length >= 0, offset <= total and length <= total - offset (exact
  subtraction).

Every addition for a coordinate, range end, bound, cursor or counter uses
`safeAdd` (or is replaced by `fits`); a null result is a check failure. No
ordinary addition is followed by an overflow comparison. Subtractions are used
only where both operands are validated safe integers and the result is known
to lie in [0, minuend].

**No reliance on unverified module guarantees [A]:** `localPayloadOffset`
(`src/btree.ts` line 361), WAL `dataOffset` (`src/wal.ts` line 328) and the
main-file origin (`src/page-source.ts` line 268) are produced with ordinary
arithmetic; G7 validates each itself.

**Outcome mapping (D-G7-24 part A):** geometry failures (phases A, B, D) give
`layout-inconsistent`; page-origin or snapshot-range failures (phases C, E)
give `not-reconstructable`. Phases run in order; the first failure decides;
the check is named by its check point (`layout-1-segment-kinds` to
`layout-15-snapshot-range`, section 13.1), each evaluated through
`seam.check`. A null `safeAdd` result fails the numbered check that uses it:
`segment-next-start` check 5, `payload-end` check 6, `blob-end` check 8,
`file-offset` and `file-end` check 13; in phase B, a null at `segment-end`,
`portion-end` or `in-page-start` fails check 9, because the portion layout
cannot be formed.

**Phase A: segment geometry** (`layout-inconsistent`):
1. At least one segment; the first `local`, the rest `overflow`.
2. Per segment: `pageNumber` a safe integer (the `local` one in 1..N and equal
   to `BlobLocation.leafPage`; each `overflow` one in 2..N); `pageOffset` a
   safe integer >= 0; `length` a safe integer >= 0 (>= 1 for `overflow`);
   `payloadStart` a safe integer >= 0.
3. `fits(pageOffset, length, S)`.
4. P is a safe integer >= 0 and equals `BlobLocation.payloadSize`.
5. The first `payloadStart` is 0; each later one equals
   `safeAdd(previous payloadStart, previous length)` (non-null).
6. `safeAdd(last payloadStart, last length)` is non-null and equals P.
7. All segment page numbers are distinct.
8. b_off is a safe integer >= 0; blobEnd = `safeAdd(b_off, L)` is non-null and
   <= P.

**Phase B: portions** (`layout-inconsistent`). For each segment in order:
segEnd = `safeAdd(payloadStart, length)`; start = max(b_off, payloadStart);
end = min(blobEnd, segEnd). If start < end, portion j has a_j = start - b_off,
len_j = end - start (both exact), e_j = `safeAdd(a_j, len_j)`, q_j =
`safeAdd(pageOffset, start - payloadStart)` (both non-null).

9. **Tiling:** Pc >= 1; a_1 = 0; a_(j+1) = e_j for j < Pc; e_Pc = L.
10. No two portions share a page.

**Phase C: page origins** (`not-reconstructable`):
11. `readPage(pageNumber)` is established for every portion's page.

**Phase D: origin geometry** (`layout-inconsistent`):
12. The origin is `main-file` with `offset` or `wal-frame` with `dataOffset`,
    a safe integer >= 0; the portion's file is `main` or `wal`.
13. o_j = `safeAdd(origin offset, q_j)` and f_j = `safeAdd(o_j, len_j)` are
    non-null.
14. No two portions in the same file overlap ([o_j, f_j), compared without
    addition).

**Phase E: snapshot ranges** (`not-reconstructable`):
15. The portion's file exists in the snapshot; `fits(origin offset, S, Lfile)`
    and `fits(o_j, len_j, Lfile)`.

No snapshot byte is read until checks 1-15 pass.

### 9.3 Verification
All reads are `subarray` views of G7's snapshot; all comparisons use G7's
private reference copies. The logical blob is the concatenation, in portion
order, of [o_j, f_j) of each portion's file; local and overflow portions, and
main-file and WAL-frame origins, are treated alike apart from the buffer and
origin used.

**Counters and their invariants.** windowsChecked, windowsEqual,
windowsNotEqual, and withinEqual_j per portion; all start at 0; each is at
most m <= 2^31. Invariants after every committed update:
windowsChecked = windowsEqual + windowsNotEqual, and the sum of withinEqual_j
<= windowsEqual.

**All-or-nothing counter update, once per window (step 7):**
1. Compute, assigning nothing: nextChecked = `safeAdd(windowsChecked, 1)`;
   for an equal window nextEqual = `safeAdd(windowsEqual, 1)` (windowsNotEqual
   unchanged), for an unequal window nextNotEqual = `safeAdd(windowsNotEqual,
   1)` (windowsEqual unchanged); for an equal window within portion j,
   nextWithin_j = `safeAdd(withinEqual_j, 1)`.
2. Every computed result must be non-null.
3. Only then assign all of them together.
4. Otherwise assign none: the previous, consistent values are kept and the
   outcome is `verification-interrupted`.

**Window loop.** Pc portions indexed 1..Pc; kLast = L - 16 (exact) = m - 1. k
starts at 0. After window k: if k = kLast the loop ends; otherwise nextK =
`safeAdd(k, 1)` must be non-null and <= kLast, then k = nextK. Exactly m
windows.

**Two cursors:**
- **Starting-portion pointer s:** starts at 1, only moves forward. Before
  window k, while e_s <= k: nextS = `safeAdd(s, 1)` must be non-null and
  <= Pc before s = nextS. Then a_s <= k < e_s must hold.
- **Per-window cursor j, with pos and need:** reset per window to j = s,
  pos = k, need = 16; moving it never changes s.

**For each window k:**
1. windowEnd = `safeAdd(k, 16)`, non-null and <= L.
2. While need > 0, for portion j:
   1. 1 <= j <= Pc, checked before access;
   2. a_j <= pos < e_j, checked before any subtraction; then d = pos - a_j
      (exact, 0 <= d < len_j);
   3. n = min(need, e_j - pos) (exact; 1 <= n <= 16);
   4. `fits(d, n, len_j)`;
   5. pieceStart = `safeAdd(o_j, d)`, non-null;
   6. pieceEnd = `safeAdd(pieceStart, n)`, non-null and <= f_j;
   7. `fits(pieceStart, n, Lfile)`;
   8. nextPos = `safeAdd(pos, n)`, non-null and <= windowEnd; pos = nextPos;
      need = need - n (exact); if need > 0, nextJ = `safeAdd(j, 1)` must be
      non-null and <= Pc before j = nextJ; if need = 0, j is not advanced.

   A window may span any number of consecutive portions, including portions
   shorter than 16 bytes.
3. One `subarray(pieceStart, pieceEnd)` view per piece.
4. `createHash("sha256")`, `update(piece)` for each piece in order,
   `digest()`. No 16-byte working buffer; no L-byte allocation.
5. Compare with w[k], bytes [32k, 32k + 32) of the private window copy
   (32k + 32 <= 32m, established safe at R3).
6. **Within portion j:** the window produced exactly one piece, from portion
   j. A window with two or more pieces is within no portion.
7. The all-or-nothing counter update.

**Whole logical blob:** one `createHash("sha256")`, then a separate loop with
its own index j and a running count `hashed`:
1. j = 1, hashed = 0;
2. 1 <= j <= Pc before access;
3. `update(subarray(o_j, f_j))`; hashed = `safeAdd(hashed, len_j)`, non-null
   and <= L;
4. if j = Pc, end; otherwise nextJ = `safeAdd(j, 1)`, non-null and <= Pc,
   before j = nextJ;
5. hashed = L; then `digest()` and compare with the private H.

Every portion is hashed exactly once, in logical order; exactly L bytes.

**Any failed check in this section** (window loop, cursors, steps 1-2,
counter update, whole-blob steps 2-5): verification stops at once; no
further window or whole-blob digest is computed or reported as equal; the
outcome is `verification-interrupted` (D-G7-24 part B), never `verified`.
Each guard is evaluated through `seam.guard` and each counter update through
`seam.counterAdd` (section 13.1). A null `safeAdd` result fails the guard that
checks it: `next-k` → `next-k-bound`; `next-s` → `next-s-bound`;
`window-end` → `window-end-bound`; `piece-start` and `piece-end` →
`piece-end-bound`; `next-pos` → `next-pos-bound`; `next-j` → `next-j-bound`;
`whole-hashed` → `whole-hashed-bound`; `whole-next-j` → `whole-next-j-bound`.

**Streaming [F]/[A]:** `src/node-crypto.d.ts` declares `update` returning
`Hash`. [A] Several `update` calls give the same digest as one call over the
concatenation; a unit test confirms this with split NIST vectors; if it fails,
this method stops and an alternative must be approved.

**Distinctness:** this check compares window k with w[k] directly and does not
rely on D-R6.

### 9.4 Outcomes (G7-A facts, not G7-B verdicts) [R] (D-G7-19, D-G7-24, D-G7-25)
**Counts:** always (required, checked, equal, not equal) = (m,
windowsChecked, windowsEqual, windowsNotEqual), the last committed values, so
checked = equal + not equal. **Whole-blob hash:** equal, not equal, or not
computed. **Mismatch indices are never reported (D-G7-25).**

| Outcome | Condition | Counts | Whole-blob hash | `structure.portions` |
|---|---|---|---|---|
| `not-evaluated` | Part S is Not established (its reason named) | not reported | not computed | absent (no `structure` value) |
| `layout-inconsistent` | a check in phases A, B or D (1-10, 12-14) failed (named) | (m, 0, 0, 0) | not computed | absent |
| `not-reconstructable` | a check in phases C or E (11, 15) failed (page or range named by number and offset only) | (m, 0, 0, 0) | not computed | absent |
| `verification-interrupted` | the section 9.1 second `traceRow`/ledger check, or any section 9.3 guard, cursor, counter or whole-blob check, failed; or zero windows checked (the failed check named) | last committed; checked < m possible | not computed, or computed but not reported as equal | absent after a section 9.1 failure; present after a section 9.3 failure |
| `verified` | checked = m, equal = m, m >= 1, whole-blob hash equal to H | (m, m, m, 0) | equal | present |
| `window-mismatch` | checked = m, not equal >= 1 | (m, m, equal, not equal) | equal or not equal | present |
| `whole-hash-mismatch` | checked = m, equal = m, whole-blob hash not equal | (m, m, m, 0) | not equal | present |

**Meaning of `verified`:** all m window digests equal w[0..m - 1] and the
whole-blob digest equals H. This is **cryptographic hash verification**, not a
proof of byte-for-byte identity; reading it as "the same bytes" relies on
SHA-256 collision resistance [A] (Revision 3.4 section 12.3, oracle limitation
1). Under section 5.1's torn-copy limitation, the reference itself may not
describe one consistent blob.

**Rules:** no zero-check success; partial results are never upgraded; both
checks run once checks 1-15 pass unless interrupted;
`whole-hash-mismatch` with all windows equal means H does not describe the
same blob as the window hashes, or a collision [A]; `layout-inconsistent` and
`not-reconstructable` are outcomes only (D-G7-24 part A).

### 9.5 Reconciliation with the search result [R]
**What the search result says [F]:** per unit with hits, a hit count and the
complete-match offsets only; no hit positions, no window indices. Hit counts
are never proof that the located blob matches; section 9.3 alone is that
evidence.

**Run only when Part R is established and the outcome is `verified`,
`window-mismatch` or `whole-hash-mismatch`. Each failure is a defect and
throws (D-G7-7). Check points (section 13.1): `reconcile-1-within-hits`,
`reconcile-2-single-verified-offset`, `reconcile-3-single-offset-verified`:**
1. **Within-portion equal windows are hits:** each window counted in
   withinEqual_j lies in portion j's page image, which is exactly one search
   unit (the `main-page` unit at (p - 1)S or the `frame-data` unit at the
   selected frame's `dataOffset`); its digest is found by the search's
   lookup. If withinEqual_j > 0, that unit must be in `unitsWithHits` with
   `hits` >= withinEqual_j. Crossing windows are excluded: portions are on
   distinct pages (checks 7, 10), each unit covers at most one page image, and
   no search window crosses a unit (Revision 3.4 section 4.2).
2. **Single portion (Pc = 1), outcome `verified`:** o_1 is among its unit's
   complete-match offsets.
3. **Single portion, o_1 among its unit's complete-match offsets:** the
   outcome is `verified`.
4. **Pc >= 2:** no complete match can exist at the location; nothing further.

Checks 2 and 3 compare digest equalities computed by two methods over the same
snapshot bytes; neither is a byte-identity proof. These are one-way
consistency checks by the same author (Revision 3.4 section 12.3, limitation
4); no evidence label is raised; hits beyond withinEqual_j are not attributed
to the blob. Reconciliation is not run for `verification-interrupted`.

---

## 10. Privacy

**SR-REF-1 remains outstanding.** The privacy decisions D-G7-10 to D-G7-16,
D-G7-22 and D-G7-25 apply to G7-A on synthetic fixtures; they do not resolve
SR-REF-1, which must be resolved before real data.

### 10.1 Sensitive values

| Value | Rule [R] |
|---|---|
| H and window hashes | Never in any result, detail, error message or log; G7's digests are compared and dropped |
| L and m | Shown in `reference` (D-G7-11) |
| Rowid | Shown once, in `reference` (D-G7-10) |
| Offsets, page numbers, hit and verification counts | Kept (D-G7-12) |
| Mismatching window indices | Never reported (D-G7-25) |
| Ledger | Never in the result (D-G7-13) |
| S10 duplicate positions | Replaced by fixed text (D-G7-14) |
| Table name | Never echoed in any result, detail or error message (schema details already never repeat names [F]; G7 adds none) |
| Blob column position | Not added by G7 to the result or to any G7-written detail or error message. Numeric column positions **may** appear in Part S failure details passed through unchanged under D-G7-16 (for example `blob_column_missing`, `blob_column_not_blob` and `blob_length_mismatch`, `src/blob-location.ts` lines 100-106 [F]); this accepted pass-through is not prohibited |
| Snapshot buffers | Never exposed; zeroed best-effort (10.3) |
| Other details | Passed through (D-G7-16) |

### 10.2 Limits [F]
JavaScript gives no guarantee that memory is erased.

### 10.3 Best-effort zeroing on every exit [R] (D-G7-15, C-3)
**Scope:** G7's **own** buffers only: the private H copy (`g7-whole-hash`),
the private window-hash copy (`g7-window-hashes`) and the main and WAL
snapshots (`g7-main`, `g7-wal`).

**Design (fixed cleanup slots and a `finally` block):**
```ts
// Four fixed cleanup slots, declared and initialised before the `try`.
let hashCopy: Uint8Array | null = null;   // g7-whole-hash
let windowCopy: Uint8Array | null = null; // g7-window-hashes
let mainCopy: Uint8Array | null = null;   // g7-main
let walCopy: Uint8Array | null = null;    // g7-wal
try {
  // G1 ... G10. Each allocation is registered in the same statement that
  // performs it, and before its copy is made (sections 5.1 R4 and 5.2 F3), e.g.
  //   mainCopy = seam.uint8("g7-main", Lm);
  //   mainCopy.set(mainFile);
  return outcome;                         // normal or Not-established return
} finally {
  if (hashCopy !== null)   { try { hashCopy.fill(0); }   catch { /* ignored */ } }
  if (windowCopy !== null) { try { windowCopy.fill(0); } catch { /* ignored */ } }
  if (mainCopy !== null)   { try { mainCopy.fill(0); }   catch { /* ignored */ } }
  if (walCopy !== null)    { try { walCopy.fill(0); }    catch { /* ignored */ } }
}
```
- **Registration cannot fail (the allocation-to-registration gap):** G7 does
  not register buffers by appending to a growable list. `Array.prototype.push`
  may need to allocate and could, in principle, throw after the allocation had
  succeeded, leaving that buffer outside cleanup. Instead each buffer is
  registered by assignment to one of four `let` bindings declared and
  initialised to `null` before the `try`:
  - Under ECMAScript semantics, assigning to an initialised, mutable,
    declarative binding cannot throw (only an uninitialised `let` or a `const`
    can). Declaring the slots before the `try` rules out the uninitialised
    case.
  - In `slot = seam.uint8(point, n)`, nothing that can throw runs between the
    allocation returning and the slot holding the buffer. If the allocation
    throws, the slot stays `null` and no G7 buffer exists to zero.
  - Registration happens before the buffer's copy (`set`), so a failure during
    or after the copy still leaves a registered, partly or fully filled buffer
    that is zeroed.
  - A buffer becomes G7's own only when `seam.uint8` returns it. `REAL_SEAM`
    allocates once and returns; a test seam that allocates and then throws
    keeps that buffer as its own, and G7 has nothing to register.
  - No statement other than its allocation statement assigns to a slot, so a
    registered buffer cannot be dropped from cleanup before the `finally`
    block runs. (The buffers themselves are still passed as data to
    `createPageSource`, `searchReference` and the verification, section 5.2 F4.)
- **Limitation: engine-level termination.** The guarantee above is a
  JavaScript-level guarantee. If the engine or process stops without
  completing JavaScript execution (for example a fatal out-of-memory abort, a
  process kill or `worker.terminate()`), no `finally` block runs and **no**
  G7 buffer is zeroed, whether or not it was registered. G7 cannot prevent or
  detect this; the memory then goes back to the operating system without G7
  writing zeros to it. A V8 heap-exhaustion abort is the most likely such case
  under memory pressure, and it is not a catchable exception.
- **Every exit:** while JavaScript execution completes, the `finally` block
  runs after a normal return, a Not-established return, a defect throw
  (D-G7-7) and a propagated module or `node:crypto` exception. Buffers
  allocated before a failure (for example `g7-main` when `g7-wal` is refused)
  are zeroed; buffers never allocated leave their slot `null` and are not
  involved.
- **Never swallows or replaces the original outcome:** the `finally` block
  contains no `return` and no `throw`. Each `fill` is wrapped in its own
  `try`/`catch` that ignores only a failure of that cleanup step, and a
  failure on one slot does not stop the other slots being zeroed. So the
  original return value is returned unchanged, and the original exception
  propagates unchanged. [A] `fill` on G7's own private, non-detached buffers
  is not expected to throw; the inner `catch` exists only so that cleanup can
  never replace the original exception.
- **After last use:** zeroing runs only after every use of the buffers (the
  search, the page source's copying and the verification have all finished),
  and the composed result never refers to these buffers, so zeroing cannot
  change the result.

**What it is and is not:**
- It **may reduce** the time G7's own copies remain in memory.
- Its **performance cost is unmeasured** (it writes about F + 32m + 32 bytes).
- It is **best-effort only and is not secure erasure**, and must never be
  described as such.
- It **cannot** erase copies held by other modules (both page sources, the
  search's copies), garbage-collected memory, or digest buffers.

G7 logs nothing.

---

## 11. Evidence labels and limitations (controls)

G7 controls (section 13.3) keep every Revision 3.4 section 12.3 and RS-2
evidence label unchanged; none is upgraded. The labels, in the exact wording
of the RS-2 constants (`controls/reference-search.controls.test.ts` lines
79-88 [F]):
- D6-A WAL fixtures: "Verified (SQLite 3.54.1 output); D6-A checksum rule:
  Verified for the parser against that rule only".
- Fixtures needing no C: "Verified". F1, F6, F8, F10: "Conditional; V
  unverified". F5: "C conditional; V = 307 unverified".
- D6-A reference bytes: "Conditional". D6-C current-row references:
  "Verified".
- D6-C any-row reproduction: "Verified (reproduced bytes match at least one
  oracle body hash; no row claimed)".
- F5 uncommitted rows: "Conditional (interpretation: a generator fact only)".
- F7/F8 4-byte bodies: "Conditional (interpretation: generator fact only; the
  oracle records SQLite length(body) = 4 for every row)".
- NI-1, the never-inserted reference: "Conditional (interpretation:
  never-inserted reference built by the test)".
- Oracle limitations: no SHA-256 collisions assumed; V from salts only checks
  consistency with the parser's rule; C's provenance varies; "The oracle has
  the same author as the search; its independence comes from using a
  different method."; only SQLite 3.54.1 is covered.
- A G7 `verified` outcome is hash verification (section 9.4), not proof of
  byte identity.

---

## 12. G7-B: deliberately deferred (D-G7-17)

G7-A implements no final classification and no verdict rules. G7-B requires a
**separate founder specification later** (D-G7-17 remains open: an approved
SQLite Revision 6 §1.9/§1.10 in the project, or a founder specification).

**Available inputs [F]:** the per-unit current/historical status and five
classes; the search's verdict names ("complete match", "partial match", "no
detectable 16-byte reference segment"); the placement labels ("entirely
local", "crosses the local/overflow boundary", "entirely in overflow"); the
section 9.4 outcomes; D24.

**Missing (not in any project file):** final verdict names; what establishes
that the current blob is present or absent; how section 9.4 outcomes,
historical copies, WAL-uncommitted copies, copies beyond the valid prefix and
partial matches count; how Not-established parts and evidence labels appear
in a final result.

---

## 13. Test seams, tests, controls and resources

### 13.1 Test-only seam: `composeInspectionWith` [R] (D-G7-6, C-2)
**Name [F]:** `composeInspectionWith` follows the existing project convention
for an internal test variant: `searchReference` / `searchReferenceWith` in
`src/reference-search.ts` (lines 177-195), where the `...With` function is
marked `@internal`, documented as "not public API", and used only by the unit
tests. The name is therefore suitable.

**Signature [R]:**
```ts
/**
 * @internal Test seam (D-G7-6); not public API; used only by
 * test/composition.test.ts. Every G7 allocation, safeAdd, guard, counter
 * update and named check, and the calls to createPageSource and
 * searchReference, go through `seam`.
 */
export function composeInspectionWith(
  seam: CompositionSeam,
  mainFile: Uint8Array,
  walBytes: Uint8Array | null,
  reference: ReferenceInput,
  tableName: string,
  blobColumn: number,
): Outcome<ComposedInspection>;

export function composeInspection(
  mainFile: Uint8Array,
  walBytes: Uint8Array | null,
  reference: ReferenceInput,
  tableName: string,
  blobColumn: number,
): Outcome<ComposedInspection> {
  return composeInspectionWith(REAL_SEAM, mainFile, walBytes, reference, tableName, blobColumn);
}
```

**Seam object shape [R]:**
```ts
/** @internal */
export type G7AllocationPoint = "g7-whole-hash" | "g7-window-hashes" | "g7-main" | "g7-wal";

/** @internal Every safeAdd in sections 9.2 and 9.3, except the counter updates. */
export type G7SafeAddPoint =
  // section 9.2 (layout)
  | "segment-next-start" | "payload-end" | "blob-end" | "segment-end"
  | "portion-end" | "in-page-start" | "file-offset" | "file-end"
  // section 9.3 (verification)
  | "next-k" | "next-s" | "window-end" | "piece-start" | "piece-end"
  | "next-pos" | "next-j" | "whole-hashed" | "whole-next-j";

/** @internal Every comparison guard in sections 9.1 and 9.3. */
export type G7GuardPoint =
  | "second-trace"            // 9.1: second traceRow established, same claims
  | "next-k-bound" | "next-s-bound" | "start-pointer-range"
  | "window-end-bound" | "portion-index" | "pos-in-portion"
  | "piece-in-portion" | "piece-end-bound" | "piece-in-snapshot"
  | "next-pos-bound" | "next-j-bound"
  | "whole-portion-index" | "whole-hashed-bound" | "whole-next-j-bound"
  | "whole-hashed-total" | "windows-checked";

/** @internal The four counter updates of section 9.3. */
export type G7CounterPoint = "next-checked" | "next-equal" | "next-not-equal" | "next-within";

/** @internal Every named check of sections 6.2, 8, 9.2 and 9.5 (table below). */
export type G7CheckPoint =
  // section 6.2 (defect)
  | "search-reason-expected"
  // section 8.1 and 8.2 (defect)
  | "rowid-location" | "rowid-search"
  | "length-location" | "length-search" | "window-count"
  // section 8.3 (defect)
  | "unit-descriptor" | "unit-match-unique" | "wal-units-absent"
  | "selection-entries" | "class-totals-scanned" | "class-totals-sums"
  | "current-complete-classes"
  // section 9.2, checks 1-15 (layout-inconsistent or not-reconstructable)
  | "layout-1-segment-kinds" | "layout-2-segment-fields" | "layout-3-segment-in-page"
  | "layout-4-payload-size" | "layout-5-segment-contiguous" | "layout-6-segment-total"
  | "layout-7-distinct-pages" | "layout-8-blob-in-payload" | "layout-9-tiling"
  | "layout-10-portion-pages" | "layout-11-page-origin" | "layout-12-origin-kind"
  | "layout-13-file-range" | "layout-14-no-overlap" | "layout-15-snapshot-range"
  // section 9.5 (defect)
  | "reconcile-1-within-hits" | "reconcile-2-single-verified-offset"
  | "reconcile-3-single-offset-verified";

/** @internal */
export interface CompositionSeam {
  /** Allocation: must return a genuine Uint8Array of exactly `length` or throw. */
  uint8(point: G7AllocationPoint, length: number): Uint8Array;
  /** safeAdd failure: returns a + b if safe, else null; a test may return null. */
  safeAdd(point: G7SafeAddPoint, a: number, b: number): number | null;
  /** Cursor/guard failure: returns `holds`; a test may return false. */
  guard(point: G7GuardPoint, holds: boolean): boolean;
  /** Counter-update failure: returns value + 1 if safe, else null; a test may return null. */
  counterAdd(point: G7CounterPoint, value: number): number | null;
  /** Named-check failure: returns `holds`; a test may return false. */
  check(point: G7CheckPoint, holds: boolean): boolean;
  /** G5: in production exactly `createPageSource(mainFile, walBytes)`. */
  pageSource(mainFile: Uint8Array, walBytes: Uint8Array | null): Outcome<PageSource>;
  /** G6: in production exactly `searchReference(mainFile, walBytes, reference)`. */
  search(
    mainFile: Uint8Array,
    walBytes: Uint8Array | null,
    reference: ReferenceInput,
  ): Outcome<ReferenceSearchResult>;
}
```
`Outcome` comes from `src/outcome.ts`, `PageSource` from `src/page-source.ts`,
and `ReferenceInput` and `ReferenceSearchResult` from
`src/reference-search.ts` (all type-only imports in `src/composition.ts`,
alongside its value imports of `createPageSource` and `searchReference`).

**Real seam [R]:** `REAL_SEAM` is frozen and private to `src/composition.ts`
(never exported).
- `uint8` makes exactly one `new Uint8Array(length)` call;
- `safeAdd` and `counterAdd` call G7's private `safeAdd` (section 9.2);
- `guard` and `check` return `holds` unchanged;
- `pageSource` returns `createPageSource(mainFile, walBytes)` unchanged;
- `search` returns `searchReference(mainFile, walBytes, reference)` unchanged.

So `composeInspection` behaves exactly as specified for production and always
uses the real implementations; the seam adds no behaviour of its own. G7
always calls the hook (it is not skipped when `holds` is already false), and
treats a guard or check as passed only when `holds` is true **and** the hook
returned true. A hook can therefore force a failure but can never hide a real
one. These are the only production consequences of the seam, and they are
neutral for `REAL_SEAM`.

**Hook reference [R]:**

| Hook | Allowed inputs (from G7) | Production (`REAL_SEAM`) | Allowed test behaviour |
|---|---|---|---|
| `uint8` | A `G7AllocationPoint` and a length (a safe integer >= 0) | One `new Uint8Array(length)` | Return a genuine `Uint8Array` of exactly `length` (may record it); throw a `RangeError` (refusal); or throw another exception (propagation) |
| `safeAdd` | A `G7SafeAddPoint` and two numbers | G7's private `safeAdd` | Return the real result (may record), or `null` |
| `guard` | A `G7GuardPoint` and the guard's computed boolean | `holds` | Return `holds` or `false` |
| `counterAdd` | A `G7CounterPoint` and the current counter | G7's private `safeAdd(value, 1)` | Return the real result, or `null` |
| `check` | A `G7CheckPoint` and the check's computed boolean | `holds` | Return `holds` or `false` |
| `pageSource` | G7's two snapshot buffers (section 5.2 F3), exactly | `createPageSource` | Delegate to the real `createPageSource` (may record argument identity and read the arguments' bytes, and may read and write the **caller's original** arrays before delegating, for the snapshot-isolation test of section 13.2; never writes the snapshot arguments); return a Not-established outcome with any existing reason; or throw (propagation). Never a fabricated `PageSource` |
| `search` | G7's two snapshot buffers and the R5 snapshot reference, exactly | `searchReference` | Delegate to the real `searchReference` (may record argument identity and read the arguments' bytes; never writes them, except the cleanup-failure detach below); return a Not-established outcome with any existing reason and any detail; return an established result built by the test from a real result with named fields changed (it must satisfy the accepted `ReferenceSearchResult` type, with frozen objects as in RS-1); or throw (propagation) |

For the cleanup-failure test only (section 13.2), a test hook may detach the
`ArrayBuffer` of a buffer its own `uint8` returned earlier, at a point after
which G7 does not use that buffer on the path under test. A test seam that
returns `true` from `guard` or `check` when `holds` is false has no effect
(see above). An injected value that does not satisfy the
hook's declared type is a test error, as under the D-AS allocator contract.

**Check points and their consequences [R]** (the consequence is fixed by the
point, not by the seam; a forced failure has exactly the consequence of a
real failure of that check):

| Check point | Section | Condition checked | Consequence on failure |
|---|---|---|---|
| `search-reason-expected` | 6.2 item 2-3 | A Not-established search reason is in G7's expected list | Defect: throw |
| `rowid-location` | 8.1 | `BlobLocation.rowid` = snapshot rowid | Defect: throw |
| `rowid-search` | 8.1 | `ReferenceSearchResult.rowid` = snapshot rowid | Defect: throw |
| `length-location` | 8.2 | `BlobLocation.blobLength` = L | Defect: throw |
| `length-search` | 8.2 | `referenceLength` = L | Defect: throw |
| `window-count` | 8.2 | `windowCount` = L - 15 | Defect: throw |
| `unit-descriptor` | 8.3 (a) | Each reported unit equals its expected descriptor, both directions of each "iff" | Defect: throw |
| `unit-match-unique` | 8.3 (a) | Each reported `(file, fileOffset)` matches exactly one descriptor row | Defect: throw |
| `wal-units-absent` | 8.3 (a) | No WAL unit for an absent or zero-byte WAL | Defect: throw |
| `selection-entries` | 8.3 (b) | Every (p, i) has 1 <= i <= C, pg(i) = p, p <= N | Defect: throw |
| `class-totals-scanned` | 8.3 (c) | `unitsScanned` and `windowsScanned` per class equal the formulas | Defect: throw |
| `class-totals-sums` | 8.3 (d) | Per-class totals equal the sums over reported units; `unitsWithoutHits` = `unitsScanned` - `unitsWithHits` | Defect: throw |
| `current-complete-classes` | 8.3 (d) | Only "main file" and "WAL committed" have `currentCompleteMatches` > 0 | Defect: throw |
| `layout-1-segment-kinds` ... `layout-10-portion-pages` | 9.2 checks 1-10 (number in the name) | As numbered | `layout-inconsistent` |
| `layout-11-page-origin` | 9.2 check 11 | As numbered | `not-reconstructable` |
| `layout-12-origin-kind`, `layout-13-file-range`, `layout-14-no-overlap` | 9.2 checks 12-14 | As numbered | `layout-inconsistent` |
| `layout-15-snapshot-range` | 9.2 check 15 | As numbered | `not-reconstructable` |
| `reconcile-1-within-hits` | 9.5 check 1 | Within-portion equal windows are hits | Defect: throw |
| `reconcile-2-single-verified-offset` | 9.5 check 2 | Pc = 1 and `verified` implies o_1 among the complete-match offsets | Defect: throw |
| `reconcile-3-single-offset-verified` | 9.5 check 3 | Pc = 1 and o_1 among the complete-match offsets implies `verified` | Defect: throw |

A check is evaluated only where the section that defines it runs it (for
example, the 8.1 and 8.2 location checks only when Part S is established, the
9.5 checks only when reconciliation runs). A defect's `Error` message names
the check point and gives numeric details only (section 6.4). A layout
outcome names the check point (section 9.2). The guards of sections 9.1 and
9.3 stay on `guard` with their `verification-interrupted` consequence; no
check point maps to `verification-interrupted`, and no guard point maps to a
defect or a layout outcome.

**Rules [R]:**
- **Allocation errors:** only a `RangeError` from `seam.uint8` becomes
  `resource_exhausted` naming the point; any other exception propagates (the
  allocator contract of D-AS, Revision 3.4 section 2).
- **`safeAdd` failure:** a null from `seam.safeAdd` is treated exactly as a
  null from the real `safeAdd`: `layout-inconsistent` in section 9.2,
  `verification-interrupted` in section 9.3.
- **Guard failure:** a `false` from `seam.guard` is treated exactly as the
  guard failing: `verification-interrupted` (D-G7-24 part B).
- **Counter failure:** a null from `seam.counterAdd` triggers the
  all-or-nothing rule: no counter value is committed, and the outcome is
  `verification-interrupted`.
- **Check failure:** a `false` from `seam.check` is treated exactly as that
  check failing, with the consequence in the check-point table: a defect
  throws (D-G7-7); a layout check gives `layout-inconsistent` or
  `not-reconstructable` (D-G7-24 part A). Layout outcomes are never turned
  into defects and defects never into outcomes.
- **Page-source result:** whatever `seam.pageSource` returns is handled
  exactly as G5 handles a `createPageSource` result (section 6.1); an
  exception from it propagates unchanged (section 6.4).
- **Search result:** whatever `seam.search` returns is handled exactly as G6
  handles a `searchReference` result: sections 6.2 and 6.3 for a
  Not-established outcome (including the S10 fixed text of section 6.5), and
  sections 8 and 9.5 for an established one. An exception from it propagates
  unchanged.
- **Data through the seam:** `uint8`, `safeAdd`, `guard`, `counterAdd` and
  `check` receive point names, lengths, numbers and booleans only; never
  bytes, hashes, digests, the table name or the rowid. `pageSource` and
  `search` receive exactly the arguments the real calls receive in production
  (the snapshot buffers and the R5 snapshot reference, which holds the private
  hash copies and the rowid); in production they pass them straight to the
  real functions, so no data reaches anything it did not reach before. In
  tests these values come from synthetic fixtures only (section 15); a test
  seam must not log or persist them, and G7 still zeroes the buffers on exit
  (section 10.3).
- **Not public API:** `composeInspectionWith`, `CompositionSeam` and the
  `G7*Point` types are exported from `src/composition.ts` only because the
  unit test must import them (as `searchReferenceWith` is). They are marked
  `@internal`, are not documented as API in the README, and are not
  re-exported from anywhere else. `REAL_SEAM` is not exported.
- **Unit tests only:** imported only by `test/composition.test.ts`. From
  `src/composition.ts`, the G7 controls import only `composeInspection` at run
  time, and a control check asserts this (section 13.3).
- **No production behaviour for tests:** the seam adds no step, check or
  data flow to production; every hook routes an operation G7 already performs
  (section 6.1, 9.2, 9.3, 9.5) and `REAL_SEAM` performs it unchanged.

### 13.2 Unit tests [R] (builders only; `test/composition.test.ts`)
Every injected condition below names the hook that produces it (section
13.1). A forced failure proves the check's consequence, not its comparison
logic. What each test proves, and what is covered by code review only, is
classified under "Coverage of each check" at the end of this section.

- **Snapshot isolation (sections 5.1, 5.2; one test, run on a builder input
  with a WAL and a multi-portion blob whose expected outcome is `verified`):**
  Terms: the **caller's originals** are the four arrays the test passes in
  (`mainFile`, `walBytes`, `wholeHash`, `windowHashes`); the **snapshot** is
  the four buffers G7 allocates through `seam.uint8` (`g7-main`, `g7-wal`,
  `g7-whole-hash`, `g7-window-hashes`). This test writes only the caller's
  originals; it never writes a snapshot buffer.
  1. **Setup:** before the call, the test keeps its own test-local copies of
     the four originals' bytes (the "expected bytes"). A recording
     `seam.uint8` keeps each buffer it returns, by point. `seam.pageSource`
     and `seam.search` record their arguments and then delegate to the real
     functions, as described in step 3.
  2. **The originals are copied, not shared** (checked inside
     `seam.pageSource`, which runs at G5, after G3 and G4 have copied all
     four): each snapshot buffer is a different object from its original
     (`!==`) and has a different `ArrayBuffer` (`.buffer !==`), and its bytes
     equal the expected bytes.
  3. **The originals are then mutated:** still inside `seam.pageSource`, the
     test overwrites every byte of all four originals (each byte b replaced
     by 255 - b, so every byte changes), and only then delegates to the real
     `createPageSource`.
  4. **The snapshot is unaffected:** inside `seam.search` (G6, after the
     mutation and after G5), each snapshot buffer's bytes still equal the
     expected bytes. (Checks of snapshot contents are made inside the hooks,
     because G7 zeroes the snapshot on exit.)
  5. **Both delegates receive the same snapshot references:** the
     `mainFile` and `walBytes` arguments recorded by `seam.pageSource` and
     by `seam.search` are each the same object (`===`) as the `g7-main` and
     `g7-wal` buffers; the reference recorded by `seam.search` has
     `wholeHash` === the `g7-whole-hash` buffer and `windowHashes` === the
     `g7-window-hashes` buffer; and none of these arguments is a caller's
     original.
  6. **The inspection result is unaffected:** the composed result is
     `verified` and is deep-equal to the result of a second, identical run in
     which the hooks only delegate and nothing is mutated. Because every byte
     of the originals was changed, any read of an original by the page
     source, the search, Part S or the verification after G4 would have
     changed the result or made it fail (for example, the header would no
     longer parse, or windows would no longer match).
  7. **After return:** mutating the originals again changes nothing in the
     returned (frozen) result, which holds no buffer.
- **Shared memory (D-G7-22):** each of the four arrays backed by a
  `SharedArrayBuffer` gives `invalid_argument`.
- **Argument values (D-G7-3):** an empty or ill-formed-UTF-16 `tableName` and
  a negative, non-integer or unsafe `blobColumn` give `invalid_argument` at
  G1 with no allocation; a drift test shows G7 rejects exactly the inputs
  `lookupTable` and `locateBlob` reject.
- **Reference rules (R1-R3), one per rule:** non-object; each wrong type;
  rowid range; L not safe and L = 15; Lh != 32; Lwin not a multiple of 32;
  Lwin / 32 != L - 15; `reference_exceeds_capacity` with a labelled test-only
  input claiming a large length (as Revision 3.4 test 5, ClaimedLength), used
  only for this early exit. No allocation in each case.
- **Failure order and origin:** each G1-G5 failure stops everything (G5 from
  invalid fixture bytes, and from `seam.pageSource` returning a
  Not-established outcome); a G5 failure is reported from G5; an unexpected
  search reason throws: `seam.search` returns a Not-established outcome with a
  reason outside G7's expected list (for example `out_of_bounds`), and
  separately `seam.search` returns an expected reason (`resource_exhausted`)
  while `seam.check("search-reason-expected")` returns false (the check is
  evaluated only on a Not-established search outcome); the pinned
  `NOT_ESTABLISHED_REASONS` list (D-G7-23).
- **S10 (D-G7-4, D-G7-14):** a duplicate-window reference (a genuine input)
  stops everything with `invalid_reference` and the fixed detail; and
  `seam.search` returning `invalid_reference` with a detail containing window
  positions gives the same fixed detail; no positions appear.
- **Part-level failures:** each Part S failure with Part R established
  (genuine inputs: wrong table name, wrong column, length mismatch, and the
  other `lookupTable`/`locateBlob` reasons the builders can produce); Part R
  `resource_exhausted` and Part R `offset_arithmetic_unsafe`, each from
  `seam.search` returning that Not-established outcome, with Part S
  established and verified.
- **Allocation seams:** each G7 point refused (`seam.uint8` throwing a
  `RangeError`) gives `resource_exhausted` naming it.
- **Length and rowid:** `blob_length_mismatch` (genuine input). Each section
  8.1-8.2 check point (`rowid-location`, `rowid-search`, `length-location`,
  `length-search`, `window-count`) forced false through `seam.check` throws.
  In addition, `seam.search` returning a real result with `rowid`,
  `referenceLength` or `windowCount` changed throws at `rowid-search`,
  `length-search` or `window-count` respectively.
- **Class and status (section 8.3):** every row of the table, both directions
  of each "iff", totals (c) and (d), on genuine builder inputs (all pass).
  Each 8.3 check point forced false through `seam.check` throws. In addition,
  `seam.search` returning a real result with one reported unit's `status`
  flipped throws at `unit-descriptor`, and one with a class's `hits` total
  changed throws at `class-totals-sums`.
- **Streaming hash:** split NIST vectors, including 1-byte pieces.
- **Verification:** expected values from a test helper that assembles the
  blob into a test-local array (a different method):
  - placements: entirely local; crossing; one overflow page; several overflow
    pages; a short local part; a short last portion; a WAL-selected page;
    page 1;
  - every crossing window checked (checked = m); a window spanning three or
    more portions;
  - boundaries: m = 1; blob ending at P; blob starting at an overflow
    segment; a 1-byte portion; pieces ending at portion ends; a window whose
    first byte is a portion's last byte;
  - outcomes: `verified`; `window-mismatch` (one changed byte, in a single
    portion and in a crossing window); `whole-hash-mismatch` (wrong H);
    `not-evaluated` (a genuine Part S failure);
  - `layout-inconsistent`: each of `layout-1-segment-kinds` to
    `layout-10-portion-pages` and `layout-12-origin-kind` to
    `layout-14-no-overlap` forced false through `seam.check`; and each
    section 9.2 `G7SafeAddPoint` (`segment-next-start` to `file-end`) forced
    null through `seam.safeAdd`. In each case the outcome names the check,
    counts are (m, 0, 0, 0), no snapshot byte is hashed (a recording
    `seam.guard` sees no section 9.3 guard), and the result is not a throw;
  - `not-reconstructable`: `layout-11-page-origin` and
    `layout-15-snapshot-range` forced false through `seam.check`, with the
    same assertions;
  - `verification-interrupted`: each `G7GuardPoint` forced false through
    `seam.guard` (including `second-trace`, which stands for both forms of
    the section 9.1 failure, and `windows-checked`, which stands for zero
    windows checked); each section 9.3 `G7SafeAddPoint` (`next-k` to
    `whole-next-j`) forced null through `seam.safeAdd`; in each case the other
    parts are kept, counts are the last committed values, the outcome is
    never `verified`, `window-mismatch` or `whole-hash-mismatch`, and the
    result is not a throw;
  - **failed later counter update:** after at least one committed window, a
    null from `seam.counterAdd` at each of `next-checked`, `next-equal`,
    `next-not-equal` and `next-within` gives `verification-interrupted` with
    the counts committed before that window, checked = equal + not equal, and
    the sum of withinEqual_j <= equal.
- **Reconciliation:** a copy of one portion elsewhere in the same unit
  (genuine input; its hits are not attributed). Each of
  `reconcile-1-within-hits`, `reconcile-2-single-verified-offset` and
  `reconcile-3-single-offset-verified` forced false through `seam.check`
  throws. In addition, through `seam.search` returning a real result with
  consistent changes (the unit's values and its class totals changed together,
  so that every section 8 check still passes): a unit's `hits` lowered below
  withinEqual_j throws at `reconcile-1-within-hits`; for a single-portion
  `verified` blob, o_1 removed from its unit's complete-match offsets throws
  at `reconcile-2-single-verified-offset`.
- **Structure portions (section 7.2):** present, with the expected values,
  for `verified`, `window-mismatch`, `whole-hash-mismatch` and for
  `verification-interrupted` from a section 9.3 guard; absent for
  `layout-inconsistent` and `not-reconstructable` (each forced through
  `seam.check`) and for `verification-interrupted` from `second-trace`; and
  no portions anywhere when Part S is Not established (`structure` then holds
  only the Part S reason).
- **Privacy:** frozen result; no `Uint8Array` reachable; rowid only in
  `reference`; no ledger; no hash bytes in any detail or error message;
  table name never echoed; no mismatch indices.
- **Zeroing on every exit (D-G7-15, C-3):** a recording `seam.uint8` keeps
  references to G7's own buffers; after each of the following, every buffer
  it returned contains only zeros, and the original outcome is unchanged:
  - a normal return (established result);
  - a Not-established return (a G5 failure; and `g7-wal` refused after
    `g7-main` was allocated, where only allocated buffers are zeroed);
  - a defect throw, at G8 (`unit-descriptor` forced false through
    `seam.check`) and at G9 (`reconcile-1-within-hits` forced false): the
    test catches the thrown value and asserts that it is a plain `Error`
    (not a `TypeError`, `SuppressedError` or `AggregateError`) whose message
    names that check point, so that no cleanup error replaced it;
  - a defect throw while one cleanup step fails: in the same G8 case,
    `seam.search` (after delegating) detaches the `g7-whole-hash` buffer's
    `ArrayBuffer`, which G7 no longer needs on this path, so that its
    `fill(0)` throws. The same defect `Error` still propagates and the other
    three buffers are still zeroed. [A] A detach method (for example
    `ArrayBuffer.prototype.transfer()` or `structuredClone` with a transfer
    list) is available to the test under Node 22 and its type declarations;
    to be confirmed at implementation;
  - a propagated exception: `seam.uint8` throwing a non-`RangeError`,
    `seam.pageSource` throwing, and `seam.search` throwing, each a
    test-created exception object; the test asserts that the caught value is
    the same instance (`===`).
  This checks G7's own buffers only; it proves nothing about other copies.
  G7's own `node:crypto` calls have no seam (D-G7-6), so an exception from
  them is not injected; its path is the same `finally` block.
- **Seam neutrality (C-2):** for representative inputs, `composeInspection`
  and `composeInspectionWith` called with a recording seam whose every hook,
  including `check`, `pageSource` and `search`, delegates to the real
  operations give equal results. A seam cannot hide a failure: with `check`
  and `guard` always returning `true`, `seam.safeAdd` returning null at
  `segment-next-start` still gives `layout-inconsistent` naming
  `layout-5-segment-contiguous`, and null at `next-k` still gives
  `verification-interrupted` naming `next-k-bound`.
- **Rowid once (C-5):** the located row's rowid appears only in `reference`;
  `schemaRowid` is present in `structure`.
- **S10 text (C-6):** the detail equals exactly
  `Reference contains duplicate window hashes`.
- **Defect messages (C-6):** for every defect check point (the
  `search-reason-expected`, section 8 and `reconcile-*` points) forced false
  through `seam.check`, using a fixture with a distinctive table name and a
  distinctive large rowid, the `Error` message names the check point and
  contains no table name, rowid value, hash, digest or byte content.

**Coverage of each check: what each kind of test proves [R]**

Three kinds of evidence are kept apart. None is counted as another.

1. **Forced failure (`seam.check`, `seam.guard`, `seam.safeAdd`,
   `seam.counterAdd` returning false or null).** This proves only that G7
   applies the check's **fixed consequence** when the check fails: the
   defect throw or the outcome, the named check point, the kept parts and
   counts, the message rules and the cleanup. It **does not** prove that the
   check's comparison is computed correctly, because the comparison's own
   result is overridden.
2. **Comparison logic exercised by real values.** The check's own
   comparison runs on values G7 did not override:
   - **(2N) natural, synthetic builder inputs:** the accepted modules produce
     the values. On every builder input in this section, every check that
     runs is evaluated and must **pass**; where a genuine input makes a check
     **fail**, that is stated below.
   - **(2C) controlled search results (`seam.search`):** the test supplies a
     changed `ReferenceSearchResult` or Not-established outcome, and G7's real
     comparison detects the change. This exercises the comparison logic on
     controlled values; it is **not** natural generation, and it covers only
     the fields the test changes.
3. **Code review only.** The failing direction of the comparison cannot be
   generated through the accepted module interfaces (there is no hook for
   `lookupTable`, `traceRow`, `locateBlob` or a fabricated `PageSource`, and
   the accepted modules do not produce such values on builder inputs), and no
   controlled search result reaches it. The comparison's failing branch is
   covered by code review of `src/composition.ts` only.

| Check point | Forced failure (kind 1) | Pass direction (2N) | Failing direction exercised by real values | Code review only |
|---|---|---|---|---|
| `search-reason-expected` | Yes | Genuine S10 input (`invalid_reference` is expected) | 2C: `seam.search` returns `out_of_bounds` | — |
| `rowid-location` | Yes | Every run with Part S established | None | Failing direction |
| `rowid-search` | Yes | Every run with Part R established | 2C: changed `rowid` | Other mismatch forms |
| `length-location` | Yes | Every run with Part S established | None (a genuine length difference gives `blob_length_mismatch` in `locateBlob` instead, 2N) | Failing direction |
| `length-search` | Yes | As `rowid-search` | 2C: changed `referenceLength` | — |
| `window-count` | Yes | As `rowid-search` | 2C: changed `windowCount` | — |
| `unit-descriptor` | Yes | Every reported unit (unit with hits) of every builder input, current and historical (both sides of each "iff" evaluated) | 2C: one unit's `status` flipped | Failing direction for every other descriptor field |
| `unit-match-unique` | Yes | Every builder input | None | Failing direction |
| `wal-units-absent` | Yes | Builder inputs with an absent and with a zero-byte WAL | None | Failing direction |
| `selection-entries` | Yes | Every builder input with committed WAL frames | None | Failing direction |
| `class-totals-scanned` | Yes | Every builder input | None | Failing direction |
| `class-totals-sums` | Yes | Every builder input | 2C: a class's `hits` total changed | Failing direction for the other totals |
| `current-complete-classes` | Yes | Builder inputs with complete matches | None | Failing direction |
| `layout-1-segment-kinds` to `layout-15-snapshot-range` | Yes (each) | Every placement in the verification list (local, crossing, overflow, WAL-selected page, page 1, short portions) | None. A null at a section 9.2 `safeAdd` point is a forced failure (kind 1), not a real non-safe value | Failing direction of every layout check, including real non-safe, negative, overlapping or out-of-range values |
| `reconcile-1-within-hits` | Yes | Every evaluated outcome with Part R established, including a copy of one portion elsewhere in the same unit | 2C: a unit's `hits` lowered below withinEqual_j (totals adjusted) | — |
| `reconcile-2-single-verified-offset` | Yes | Single-portion `verified` blobs | 2C: o_1 removed from the unit's offsets (counts and totals adjusted) | — |
| `reconcile-3-single-offset-verified` | Yes | Single-portion `verified` blobs (o_1 present), and the `whole-hash-mismatch` test (wrong H) run on an entirely local blob (o_1 absent) | None | Failing direction (o_1 among the offsets while the outcome is not `verified`) |

"Every run" and "every builder input" in the table mean every such run in
which the check is evaluated (section 13.1: location checks only with Part S
established, search checks only with Part R established, reconciliation
checks only when section 9.5 runs).

**Guards, `safeAdd` and counters (sections 9.1 and 9.3):** the same three
kinds apply. Every guard and counter update runs and passes on every builder
input that reaches verification (2N); the `window-mismatch` and
`whole-hash-mismatch` inputs exercise the equal/not-equal comparisons in both
directions (2N). Forcing a guard false, or a `safeAdd` or counter update
null, is kind 1 only. The failing direction of each guard's comparison, a
real non-safe `safeAdd` result, and the two forms of the section 9.1 failure
(second `traceRow` Not established; different ledger claims, both
represented by forcing `second-trace`) are code review only.

**Not injected at all:** a failure inside G7's own `node:crypto` calls (no
crypto seam, D-G7-6); its path is covered by code review and by the same
`finally` block that the propagated-exception tests exercise.

### 13.3 Independent controls [R] (D-G7-18; `controls/composition.controls.test.ts`)
- **Fixtures:** the accepted D6-A and D6-C1 SQLite-generated test fixtures,
  unchanged. No SQLite run. Synthetic fixtures only; this does not authorise
  testing on real user databases or personal data.
- **Oracle:** the D6-C2 oracle's leaf page, overflow pages, `bodyBytes` and
  `bodySha256` (where present), plus portion offsets worked out independently
  from the raw fixture bytes; the expected outcome comes from assembling the
  blob bytes in the control and comparing them by bytes.
- **Positive cases:** a selected subset of rows across local, crossing and
  overflow placements, including F1 row 2 and rows entirely in overflow.
- **Negative cases:** wrong table name; wrong blob column; length mismatch;
  NI-1; R6-invalid whole blobs; F7/F8 4-byte bodies (L < 16); the D1 fixture;
  a reference for a different row of the same length.
- **Class and status checks** on every fixture against the oracle's unit
  layout.
- **Public entry point only (C-2):** from `src/composition.ts`, the G7
  controls import only `composeInspection`:
  - **Run time:** exactly one value import from that file, the line
    `import { composeInspection } from "../src/composition.ts";` with no
    inline `type` names and no other value names.
  - **Types:** type-only imports from that file **are allowed**, but only as
    one separate `import type { ComposedInspection } from
    "../src/composition.ts";` line naming only the public result type
    `ComposedInspection`. Type-only imports are erased at run time
    (`erasableSyntaxOnly`), so they cannot reach the seam. `CompositionSeam`,
    the `G7*Point` types and `composeInspectionWith` are never imported, as
    values or as types.
  - **Other imports are unaffected:** `node:test`, `node:assert`, `node:fs`,
    `node:path`, `node:url`, `test/helpers.ts` and type imports from
    `src/outcome.ts`, as other controls use them, subject to the RS-2 rules
    below.
  - **Enforcement:** a control check reads the controls file's own text and
    asserts that (1) every line naming the composition module is one of the
    two permitted lines above, (2) the value line appears exactly once, and
    (3) the text contains none of `composeInspectionWith`, `CompositionSeam`,
    `REAL_SEAM` or the `G7*Point` names anywhere, including a dynamic
    `import()`. As in RS-2, the check builds the module name and the
    forbidden names from parts so that its own text does not trip it.
- **RS-2 source-set rules [F]:** the new file must be added to
  `ALLOWED_SOURCES` in `controls/reference-search.controls.test.ts` (line 59;
  test at line 883); it must not contain the search module's file name
  anywhere, including comments (test at line 888); it must not import the
  checksum module or the synthetic WAL builder (`controls/controls.test.ts`
  lines 215-235).
- Evidence labels and limitations: section 11.

### 13.4 Memory and hashing work (calculated only)
**Basis:** no garbage collection assumed during the call; typed-array payload
bytes only; **no bounded total is claimed**.

1. **Caller-owned, excluded:** `mainFile`, `walBytes` (F = Lm + Lw), the
   caller's `wholeHash` (32), `windowHashes` (32m), the reference object.
2. **Guaranteed live until return:** G7 reference copies 32m + 32; file
   snapshot F; G7's page source F + S (two input copies and page 1's image):
   **2F + 32m + 32 + S**. Zeroing (10.3) allocates nothing.
3. **May remain live:** the search's typed arrays, below 2F + 44m + 1,060 +
   8T + 32c_max (Revision 3.4 section 8.3, excluding digests), plus S for its
   page 1; Part S page-image copies S x Q (Q input-dependent; no closed-form
   bound); G7's views and working buffer: 0.
4. **Digest buffers:** G7 m + 1 (32(m + 1) payload bytes); the search one per
   window scanned (at most F) and per candidate; backing memory unmeasured.
5. **Unmeasured:** `Hash` objects and native state; view objects; G7's
   counters (Pc + 3 numbers); page sources' lists; result objects; closures;
   GC headroom and fragmentation.

**Calculated typed-array subtotal, excluding 4 and 5:** below
4F + 76m + 1,092 + 8T + 32c_max + S(Q + 2). **Not a bound on process memory.**
Reachable peak, only if reclaimed promptly (not guaranteed):
4F + 72m + 64 + 2S + max(1,028, Omega). Whether V8 reclaims memory before
refusing an allocation is unverified.

**Hashing work (estimate, not benchmarked):** m window digests (16m bytes) +
one whole-blob digest (L bytes) = 17L - 240 bytes hashed and m + 1 digests,
plus zeroing writes of about F + 32m + 32 bytes (cost unmeasured).

### 13.5 Acceptance of these figures [R] (D-G7-20)
Accepted for the synthetic fixtures only. **B-AUTH (benchmarking) is required
before any real-data use.** No deadline or cancellation (A-D9 unresolved).

---

## 14. Implementation scope (not authorised)

| File | Change |
|---|---|
| `src/composition.ts` | New. `composeInspection` and its public result type `ComposedInspection`; the `@internal` test variant `composeInspectionWith`, `CompositionSeam` and the `G7*Point` types (allocation, `safeAdd`, guard, counter and check points), and the private, unexported `REAL_SEAM` (section 13.1); triple-slash reference to `src/node-crypto.d.ts` |
| `test/composition.test.ts` | New. Section 13.2 |
| `controls/composition.controls.test.ts` | New. Section 13.3 |
| `controls/reference-search.controls.test.ts` | One-line addition of the new controls file name to `ALLOWED_SOURCES` only (D-G7-18) |
| `README.md` | Status, module row, section |

**Not changed:** `src/outcome.ts` (D-G7-21); every accepted module
(`page-source.ts`, `schema.ts`, `ownership.ts`, `rowid-search.ts`,
`overflow.ts`, `record.ts`, `blob-location.ts`, `reference-search.ts`, ...);
`src/node-crypto.d.ts`; builders, fixtures, manifests, oracles, tsconfig files,
other declarations; Revision 3.4; the SQLite Revision 6 document.

**Command candidates (only under a separate P-F grant), from
`tools/pfi-core`:**
1. `node --test "test/composition.test.ts"`
2. `node --test "test/**/*.test.ts"`
3. `node --test "controls/composition.controls.test.ts"`
4. `node --test "controls/**/*.test.ts"`
5. `node ../../node_modules/typescript/bin/tsc -p tsconfig.json`
6. `node ../../node_modules/typescript/bin/tsc -p controls/tsconfig.json`

**Stop rule:** on any failure, stop and report the exact command, exit code and
complete output; no repair, retry or fallback change.

**Excluded:** G7-B; real data; SQLite runs; new fixtures; benchmarks; Git;
installs; Android, ADB or device access; personal data.

---

## 15. Data restrictions
Synthetic SQLite fixtures only. No real user databases, personal data,
production data, Android, ADB or device access, under any part of this
document.

---

## 16. External dependencies (all unresolved)

Approving the G7-A decisions resolves none of these:
- **D22:** the real table, column and reference source (and, under D24, no
  repeated 16-byte window in the real blob).
- **SR-REF-1:** protection of reference material.
- **D9, D20, D21:** file-set stability and scan time.
- **A-D9:** no deadline or cancellation.
- **D23:** the WAL checksum rule.
- **D11:** Android.
- **D13:** the SHM file is never searched.
- **D2:** T-TAIL-3 uses current behaviour without approval.
- **B-AUTH:** benchmarking (required before real data, D-G7-20).
- **D24-D26:** recording in the SQLite Revision 6 document is pending.
- **The SQLite Revision 6 document itself:** not a project file; not
  approved.
- **D-G7-17:** G7-B source.
- **Assumptions [A]:** `createPageSource` determinism; streaming-hash
  equivalence; SHA-256 collision resistance; the search's "every occurrence
  found" property (Revision 3.4 section 5.3, RS-1/RS-2).

---

## 17. Interpretation items and their resolution

All six items were resolved by founder clarification. No founder decision was
found to contradict a Revision 5 safety requirement.

| # | Item | Resolution | Sections |
|---|---|---|---|
| C-1 | Result structure | **Resolved.** Exactly six parts: `input`, `reference`, `structure`, `search`, `verification`, `reconciliation`. No `classification` field in G7-A | 2, 7.1 |
| C-2 | Test seam | **Resolved.** Internal-only test variant `composeInspectionWith` (name suits the existing `searchReferenceWith` convention); `@internal`; unit tests only; not public API; not used by controls; production `composeInspection` unchanged; supports allocation, `safeAdd`, cursor/guard and counter-update failures. Extended after the final review (founder approval of option (a) for final-review finding D1, section 18) with the `check` hook and the `pageSource` and `search` delegation hooks. Signature, seam shape and check points in section 13.1 | 4, 6.1, 13.1, 13.2, 13.3, 14 |
| C-3 | Zeroing on every exit | **Resolved.** Best-effort zeroing of G7's own buffers in a `finally` block on normal return, Not-established return, defect throw and propagated exception, without swallowing or replacing the original outcome or exception; not secure erasure | 6.4, 10.3, 13.2 |
| C-4 | Duplicated validation | **Resolved.** The drift test is kept; no other change | 6.1, 13.2 |
| C-5 | Rowid once | **Resolved.** The rowid appears only in `reference`; the `structure` and `search` projections omit their rowid fields; `schemaRowid` is kept; the test is retained. (The pattern search of `src/` for printed rowid values remains a search, not a proof; the test covers it.) | 3, 7.2, 13.2 |
| C-6 | Exact wording | **Resolved.** S10 fixed detail `Reference contains duplicate window hashes`; allocation points `g7-whole-hash`, `g7-window-hashes`, `g7-main`, `g7-wal`; defect error messages give numeric details only and never file bytes, blob bytes, hashes, digests, table names or rowid values | 5.1, 5.2, 6.4, 6.5, 13.2 |

---

## 18. Change summary from Revision 5

| Decision | Change from Revision 5 | Sections |
|---|---|---|
| D-G7-1 | Split adopted; G7-A specified, G7-B deferred | 1, 12 |
| D-G7-2 | Option A adopted; option B removed | 4, 8.1 |
| D-G7-3 | Value checks of `tableName` and `blobColumn` moved to G1, before allocation; drift test added | 4, 5.1, 6.1, 13.2 |
| D-G7-4 | Every invalid reference stops everything; alternative removed | 6.3, 8.4 |
| D-G7-5 | Page source first adopted; alternative order removed | 6.1, 6.2 |
| D-G7-6 | `composeInspectionWith` test seam for allocation, `safeAdd`, guards and counters (C-2), extended (option (a)) with the `check` hook and the `pageSource` and `search` delegation hooks | 4, 6.1, 13.1, 13.2 |
| D-G7-7 | Defects throw, except the D-G7-24(b) cases; error messages name the check point and give numeric details only (C-6) | 6.3, 6.4, 13.1 |
| D-G7-8 | Logical-blob verification and reconciliation adopted | 9 |
| D-G7-9 | Exactly six parts, no `classification` field (C-1) | 7 |
| D-G7-10 | Rowid only in `reference`; projections drop it; `schemaRowid` kept (C-5) | 7.2, 13.2 |
| D-G7-11 | L and m shown | 7.2 |
| D-G7-12 | Offsets and counts kept | 7.2 |
| D-G7-13 | No ledger in the result | 7.2 |
| D-G7-14 | Fixed S10 detail `Reference contains duplicate window hashes` (C-6) | 6.5 |
| D-G7-15 | Best-effort zeroing on every exit in a `finally` block (C-3); not secure erasure; cost unmeasured | 6.4, 10.3 |
| D-G7-16 | Other details passed through, including numeric column positions in Part S details | 6.5, 7.2, 10.1 |
| D-G7-17 | Remains open; G7-B deferred | 12, 16 |
| D-G7-18 | G7 controls and the one-line `ALLOWED_SOURCES` addition | 13.3, 14 |
| D-G7-19 | Names adopted, plus `composeInspectionWith` (C-2) and the allocation-point names (C-6) | 4, 5, 9.4, 13.1, 14 |
| D-G7-20 | Figures accepted for synthetic fixtures only; B-AUTH before real data | 13.4, 13.5, 16 |
| D-G7-21 | No new reasons; `outcome.ts` unchanged | 6.2, 14 |
| D-G7-22 | `SharedArrayBuffer`-backed inputs rejected at G1 | 4, 5.1, 5.2, 6.1, 13.2 |
| D-G7-23 | Pinned reason list | 6.2, 13.2 |
| D-G7-24 | (a) outcomes only; (b) `verification-interrupted` | 6.3, 9.1, 9.3, 9.4 |
| D-G7-25 | Counts only | 9.4, 10.1, 13.2 |

**Unchanged in substance from Revision 5:** the same-snapshot guarantee and
its limits; reference copying and the non-atomic limitation; the read-once
contract; layout checks 1-15; safe arithmetic; streaming window and whole-blob
verification; all-or-nothing counters; reconciliation; class and status
checks; memory accounting; evidence labels; all external dependencies.
Revision 5 (`docs/G7_COMPOSITION_SPEC_DRAFT.md`) is retained unchanged.

**Founder clarifications C-1 to C-6 (applied within Revision 6):**
exactly six result parts with no `classification` field (7.1); the
`composeInspectionWith` seam with its signature and seam shape (13.1);
zeroing on every exit in a `finally` block that never replaces the original
outcome or exception (6.4, 10.3); the drift test kept (13.2); rowid only in
`reference`, `schemaRowid` kept (7.2); the exact S10 text, allocation-point
names and defect-message rule (5.1, 5.2, 6.4, 6.5). Tests added: zeroing on
every exit, seam neutrality, the exact S10 text, defect-message content, and
the controls' public-entry-point check (13.2, 13.3).

**Cleanup-registration correction (applied within Revision 6):** the growable
`owned` list is replaced by four fixed `let` slots declared before the `try`,
each assigned in the same statement as its allocation and before its copy, so
a successfully allocated buffer cannot miss registration; engine-level
termination (for example a fatal out-of-memory abort), in which no cleanup
runs, is stated as a limitation (5.1 R4, 5.2 F3, 6.4, 10.3). No test seam
was added, no `node:crypto` seam was added, and no production behaviour was
changed for testing.

**Final-review corrections, review findings D1-D4 (applied within Revision
6).** These labels name findings of the final specification review only; they
are not the project decisions D1, D2 and so on cited elsewhere (for example
D2 in section 16 or the D1 fixture in section 13.3).
- **D1, test seam (founder approval of option (a)):** `CompositionSeam` gains
  `check(point, holds)` with stable `G7CheckPoint` names for every section
  6.2, 8, 9.2 and 9.5 check, each with its fixed consequence (defect,
  `layout-inconsistent` or `not-reconstructable`), and the delegation hooks
  `pageSource` and `search`, which call the real `createPageSource` and
  `searchReference` in production. G7 treats a guard or check as passed only
  when `holds` is true and the hook returns true. The existing hooks are
  unchanged. Every section 13.2 test now names the hook that triggers it, and
  conditions no hook can produce are classified as code review only (5.1, 5.2,
  6.1, 6.2, 6.4, 8, 9.2, 9.3, 9.5, 13.1, 13.2, 14).

**Last correction (applied within Revision 6):**
- **Snapshot isolation:** the section 13.2 test is restated in seven steps.
  It distinguishes the caller's originals from the snapshot and writes only
  the originals. It checks that the originals are copied (different objects
  and `ArrayBuffer`s, equal bytes); that `seam.pageSource` and `seam.search`
  receive the same snapshot references; that mutating every byte of the
  originals after G3-G4 leaves the snapshot bytes and the `verified` result
  unchanged; and that mutation after return has no effect. The hook table
  (13.1) now states that these hooks may read their arguments and the
  caller's originals, and never write the snapshot.
- **Check-hook coverage:** section 13.2 ends with a classification of every
  check point, guard, `safeAdd` and counter update into forced failure
  (proves the consequence only), comparison logic exercised by real values
  (natural builder inputs, or controlled search results through
  `seam.search`), and code review only. It replaces the former "Not
  injectable" list. No founder decision, failure consequence, production
  behaviour, privacy rule or seam boundary changed.
- **D2, failure-detail privacy:** table names are never echoed; numeric
  column positions may appear in passed-through Part S details (6.5, 10.1).
- **D3, structure portions:** present only when section 9.2 checks 1-15 all
  passed, otherwise omitted (7.1, 7.2, 9.4, 13.2).
- **D4, controls import rule:** from `src/composition.ts`, only the value
  `composeInspection`, plus an optional separate type-only import of
  `ComposedInspection`; enforced by a text check (13.1, 13.3).
- **Consistency:** section references aligned between sections 2 and 18 for
  D-G7-3, 6, 7, 16, 20, 22 and 25; the RS-2 evidence labels quoted exactly,
  including the NI-1 label and the D6-C any-row label (11).
