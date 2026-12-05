# G7: result composition — specification draft, Revision 5

**DRAFT — NOT APPROVED.** Planning document only. It grants no P-D, no P-F and
no implementation permission. It does not modify Revision 3.4
(`docs/REFERENCE_SEARCH_SPEC_REVISION_3.4.md`) or Revision 6. Revision 6 is not
a project file and is not approved; nothing here assumes its content, and
nothing here treats Revision 3.4 as approval of Revision 6. Neither G7-A nor
G7-B is approved.

**Markers used throughout:**

| Marker | Meaning |
|---|---|
| **[F]** | Existing fact, verified by reading the cited project file |
| **[P]** | Proposed rule; not in force until approved |
| **[A]** | Assumption; stated so it can be checked or rejected |
| **[D-G7-n]** | Unresolved decision for the founder (section 11) |

All paths are relative to `tools/pfi-core/` unless they start with `docs/`.

**Revision 5** is a documentation-only correction of Revision 4, resolving
the findings of the read-only consistency review of Revision 4: the scope of
D-G7-7 and D-G7-24, a proposed representation for interrupted verification
with one count tuple, explicit checks before subtractions in section 7.3,
section 7.5's naming and reasoning, [D-G7-8] tags, the change log, and test
and precision additions. The design is unchanged (see "Changes from
Revision 4"; earlier change lists are in Appendices A to C).

---

## 1. Purpose, scope and non-goals

**Purpose [P]:** define how the accepted P-FI modules are called together, on
one set of in-memory inputs, to produce one composed inspection result, as
required by G7 in Revision 3.4 section 13.1.

**What Revision 3.4 says about G7 [F]** (`docs/REFERENCE_SEARCH_SPEC_REVISION_3.4.md`
line 692): "combining results, presenting Not-established parts, checking that
the blob location's L equals the reference's L, and ensuring every part comes
from the same bytes." G7 is listed as deferred and open. No other project
document specifies G7.

**Proposed split [P], [D-G7-1]:**
- **G7-A, composition:** the snapshots, the call sequence, failure handling,
  consistency checks, the correlation facts (section 7) and the composed
  record. Specified by this draft.
- **G7-B, final classification:** the final verdict. **Not specified here**,
  because its rules are missing from the project (section 9). G7-A produces no
  final verdict.

**Non-goals:** no change to any accepted module; no resolution of D22, D9, D20,
D21, D23, D11, D13, D2, A-D9, B-AUTH or SR-REF-1; no real data; no
acquisition of files (G7 receives bytes already in memory).

---

## 2. Existing interfaces used (facts)

| Module | Call | Established value used by G7 | Source |
|---|---|---|---|
| `src/outcome.ts` | — | `Outcome<T>` = `{ ok: true, value }` or `{ ok: false, reason, detail }`; detail is "offsets, lengths and counts only". `NOT_ESTABLISHED_REASONS` is a `const` list; `NotEstablishedReason` is its union type | lines 15, 141-155 |
| `src/page-source.ts` | `createPageSource(mainFile, walBytes)` | `PageSource`: `header` (including `usableSize`), `wal` (state), `pageSize`, `databaseSize` (N, source), `commitBoundary`, `selection`, `page1Header`, `readPage(p)`. Copies both inputs with `new Uint8Array(...)` (not through any allocation seam) and copies page 1's image once (`bytes()`, line 278) | lines 119-143, 201-209, 278 |
| `src/page-source.ts` | `source.readPage(p)` | `PageImage`: `pageNumber`, `origin` (`{ kind: "main-file", offset }` with offset (p - 1) x S, or `{ kind: "wal-frame", frameIndex, dataOffset }` for the selected frame), `length` (S), `bytes()`. `readPage` makes a view only; `bytes()` copies S bytes on each call | lines 84-108, 239-272, 315-321 |
| `src/wal.ts` | (inside `PageSource.wal`) | kind; for with-header: `walLength`, `completeFrameCount`, `partialTailBytes`, `validFrames` (frames 1..V with `index`, `offset`, `dataOffset`, `pageNumber`, `commitSize`, `isCommit`), `validPrefixLength` (V), `commitBoundary` (C), `prefixEnd`, salts, checkpoint sequence | lines 78-141 |
| `src/schema.ts` | `lookupTable(source, tableName, ledger)` | `TableLookup`: `rootPage`, `rootPageType`, `schemaRowid`, `schemaLeafPage`, `schemaCellIndex`, `schemaRowCount`, `ledger`. Never names or SQL; details never repeat names | lines 45-48, 76-86, 308 |
| `src/ownership.ts` | `traceRow(source, rootPage, rowid, ledger)` | `RowTrace`: `search` (`RowidSearchResult`), `chain` (`OverflowChain`), `ledger` | lines 80-84, 270 |
| `src/overflow.ts` | (inside `RowTrace.chain`) | `OverflowChain`: `owner`, `payloadSize` (P), `usableSize`, `localLength`, `overflowLength`, `requiredPages`, `pages`, **`segments`** | lines 90-104 |
| `src/overflow.ts` | (inside `OverflowChain.segments`) | `PayloadSegment`: `kind` (`local`/`overflow`), `pageNumber`, **`pageOffset`**, `length`, **`payloadStart`**. Built as: one `local` segment first (leaf page, `pageOffset` = the cell's local payload offset, `payloadStart` 0, length = local length), then one `overflow` segment per chain page in chain order (`pageOffset` 4, length min(remaining, U - 4), `payloadStart` = running total). Accounting enforced: segments contiguous from 0, total = P, no page repeated within the chain, every overflow page but the last holds exactly U - 4 bytes | lines 80-88, 136-142, 186-260 |
| `src/blob-location.ts` | `locateBlob(source, tableRoot, rowid, blobColumn, expectedLength, ledger)` | `BlobLocation`: `rowid`, `leafPage`, `cellIndex`, `payloadSize`, `usableSize`, `maxLocal`, `localLength`, `blobOffset` (b_off, an offset within the payload), `blobLength` (L), `location`, `overflowPageCount`, `blobPageCount`, `ledger`. **It does not expose the chain, the segments or any page origin** | lines 47-69, 76, 109-110 |
| `src/reference-search.ts` | `searchReference(mainFile, walBytes, reference)` | `ReferenceSearchResult`: `rowid` (echoed), `referenceLength`, `windowCount`, `verdict`, five `classes` (per class: `unitsScanned`, `unitsWithHits`, `unitsWithoutHits`, `windowsScanned`, `hits`, `completeMatches`, `currentCompleteMatches`), `unitsWithHits` (only units with at least one hit; each with `file`, `kind`, `pageNumber`, `frameIndex`, `fileOffset`, `length`, `class`, `status`, `windowsScanned`, `hits`, `verdict`, `completeMatchCount`, `completeMatchOffsets()`). **It does not expose its page source, the positions of hits, or which reference window matched** | lines 49-58, 103-145, 177, 862-952 |
| `src/node-crypto.d.ts` | `createHash("sha256")` | A `Hash` with `update(data: Uint8Array): Hash` and `digest(): Uint8Array`. `update` returns the `Hash`, so it can be called repeatedly before `digest()` | lines 11-17 |

**Further facts relied on:**
- [F] `locateBlob` returns `blob_length_mismatch` when the blob column's
  length differs from `expectedLength` (`src/blob-location.ts` lines
  105-107). It accepts any `expectedLength` >= 0 (lines 87-89).
- [F] The reference search requires L >= 16 (S2) and distinct window hashes
  (S10); its rowid is "echoed only; the search never uses it" (Revision 3.4
  line 89; `src/reference-search.ts` lines 50-51).
- [F] The reference search copies its inputs (S4, lines 278-293) and calls
  `createPageSource` on its copies (S5, lines 295-297), passing a failure on
  unchanged.
- [F] The S10 failure detail is "window hashes at window positions i and j
  are equal (D-R6)" (`src/reference-search.ts` lines 337-340).
- [F] The search hashes each window with one `update` of a 16-byte view, and
  each candidate with one `update` of an L-byte view (lines 873, 890).
- [F] Pages only scanned as raw bytes by section 1.9 are not "touched" and are
  not claimed in the ledger (D14; `src/ownership.ts` line 10; README "D14" row).
- [F] A ledger claim identical to an existing one is accepted and leaves the
  ledger unchanged (README, "Page ownership (D14)").
- [F] `PageImage.bytes()` is called (copying S bytes) by `src/btree.ts` line
  404, `src/overflow.ts` line 209, `src/record.ts` lines 120 and 228,
  `src/schema.ts` line 288 and `src/page-source.ts` line 278.
- [F] The page source's copies are made with `new Uint8Array(input)`
  (`src/page-source.ts` lines 208-209), so a page origin's offset is also the
  offset of the same bytes in the G7 snapshot that was passed in.

---

## 3. Inputs (proposed)

[P] `composeInspection(mainFile, walBytes, reference, tableName, blobColumn)`;
the function name is a placeholder ([D-G7-19]).

| Input | Type | Notes |
|---|---|---|
| `mainFile` | `Uint8Array` | Main-file bytes |
| `walBytes` | `Uint8Array \| null` | `null` when no WAL is listed; never an SHM file (D13 open) |
| `reference` | `ReferenceInput` (from `src/reference-search.ts`) | Section 1.9 reference |
| `tableName` | `string` | D22 open: a parameter, never a built-in name |
| `blobColumn` | `number` | G2: 0-based stored-record position; D22 open |

**Which rowid is located [D-G7-2]:**
- **Option A [P], recommended:** the row to locate is the reference's own
  rowid. G7 passes the snapshot rowid to `locateBlob`, then checks that
  `BlobLocation.rowid` equals it (section 6).
- **Option B:** a separate `rowid` input; G7 then requires it to equal the
  reference's rowid before any work, failing with a reason to be decided
  (no existing reason names this case).

---

## 4. Snapshots

### 4.1 Reference snapshot [P]
Order, each step after the previous one succeeds:

1. **R1, read once.** `reference` must be a non-null object
   (`invalid_argument` otherwise). Its four properties `rowid`, `length`,
   `wholeHash` and `windowHashes` are each read exactly once into constants.
   Type checks use the constants: a bigint, a number, and two `Uint8Array`s
   (`invalid_argument`).
2. **R2, lengths read once.** `Lh = wholeHash.length` and
   `Lwin = windowHashes.length`, each read once and stored.
3. **R3, validation before any allocation** [D-G7-3]: the same conditions as
   the search's S2 and S3 (`src/reference-search.ts` lines 234-276), using
   only stored values: rowid from -2^63 to 2^63 - 1, L a safe integer >= 16,
   Lh = 32, Lwin mod 32 = 0 and Lwin / 32 = L - 15 (`invalid_reference`);
   m = L - 15 <= 2^31 and 32m a safe integer (`reference_exceeds_capacity`).
   Nothing is allocated if this fails.
4. **R4, private copies.** Allocate a 32-byte buffer and copy `wholeHash` into
   it; then allocate an Lwin-byte buffer and copy `windowHashes` into it, each
   with one `target.set(source)`. An allocation refused with a `RangeError`
   gives `resource_exhausted` naming the point ([D-G7-6]); any other exception
   propagates.
5. **R5, snapshot object.** Build a new plain object
   `{ rowid, length: L, wholeHash: hashCopy, windowHashes: windowCopy }` from
   the stored values and the private buffers. Every later step uses only this
   object, the stored values and the private buffers.

**What the copies protect, and what they do not:**
- **After R4 completes,** later processing is protected: the private buffers
  are never returned, logged or passed to anything except `searchReference`
  (which runs synchronously and copies them again at its S7) and G7's own
  logical-blob verification (section 7.3). Nothing outside G7 holds a
  reference to them.
- **The copies are not an atomic snapshot of the caller's arrays.** Each
  `set()` reads the source array while it runs, and the two copies are made
  one after the other. If the caller's arrays can be written by another agent
  during R4, for example because they are views of a `SharedArrayBuffer`
  written by a worker thread, or views sharing backing memory with something
  such a thread writes, then:
  - a copy may mix bytes from before and after a write (a torn copy);
  - `wholeHash` and `windowHashes` may be copied from different moments, so
    the private H and window hashes may not describe the same blob.
  Copying alone does **not** guarantee an atomic reference snapshot. G7
  guarantees only that every later step uses the same private copies.
- **Freezing** the snapshot object would only stop its properties being
  reassigned; it would **not** make the typed arrays' contents immutable. This
  draft does not rely on freezing.
- **Optional guard [D-G7-22]:** G7 could refuse, with `invalid_argument`,
  input arrays whose `.buffer` is a `SharedArrayBuffer` (read once at R1 or
  F1). This would not cover every way memory can be shared, and it is not
  proposed as a guarantee. Not recommended or rejected here.

**Input contract [P]:** as Revision 3.4 section 3.1 (IL): production inputs
are genuine typed arrays whose `.length` is not overridden and that are not
written concurrently; deliberately misreported lengths and concurrent writes
are outside the contract and are not guaranteed to be detected.

### 4.2 File snapshot (same-byte guarantee) [P]
1. **F1.** `mainFile instanceof Uint8Array`; `walBytes` is `null` or a
   `Uint8Array` (`invalid_argument`).
2. **F2.** `Lm = mainFile.length` and, if not null, `Lw = walBytes.length`,
   each read once.
3. **F3.** Allocate a private `Uint8Array(Lm)` and copy `mainFile` into it; if
   `walBytes` is not null, allocate `Uint8Array(Lw)` (possibly 0) and copy.
   Refusal: `resource_exhausted` naming the point ([D-G7-6]).
4. **F4.** **Only these two private buffers** are passed to
   `createPageSource` and to `searchReference`, and read by G7's
   logical-blob verification (section 7.3). The caller's buffers are not
   touched again.

**What this guarantees:** every part of the composed result is computed from
the same in-memory bytes: the G7 snapshot. No part reads the caller's buffers
after F3.

**What this does not guarantee:**
- that the snapshot is an atomic or consistent picture of the database files
  on disk (acquisition, D9, D20 and D21, all open and unaffected);
- that the snapshot equals any single instant of a caller buffer written by
  another agent during F3 (the same torn-copy limitation as section 4.1;
  [D-G7-22] applies). Even then, all parts still see the same snapshot.

[A] `createPageSource` is a deterministic function of its input bytes: it
reads no clock, randomness or external state (code review of
`src/page-source.ts` and its imports `db-header.ts`, `wal.ts`,
`wal-checksum.ts`, `btree.ts` and `byte-reader.ts` would confirm this). So the
page source G7 builds and the one the search builds at its S5 describe the
same N, C, V, S and selection. Section 6.3 checks this against everything the
search exposes.

---

## 5. Call sequence and failure handling

### 5.1 Sequence [P], [D-G7-5]
**Recommended order:** G7 builds its own page source **before** the search.
Revision 1's opposite order depended on garbage collection for its memory
advantage, which is not guaranteed (section 10.3), and required inferring
where a search failure came from (section 5.2).

| Step | Action | Failure | Effect |
|---|---|---|---|
| G1 | Argument types: `mainFile`, `walBytes` (F1), `reference` (R1), `tableName` is a string, `blobColumn` is a number | `invalid_argument` | Stops everything |
| G2 | Reference lengths and validation (R2, R3) | `invalid_reference`, `reference_exceeds_capacity` | Stops everything |
| G3 | Reference copies (R4, R5) | `resource_exhausted` | Stops everything |
| G4 | File snapshot (F2, F3) | `resource_exhausted` | Stops everything |
| G5 | `createPageSource(snapshotMain, snapshotWal)` | its reason, passed on unchanged; a `RangeError` from its internal copies propagates as an exception | Stops everything |
| G6 | Part R: `searchReference(snapshotMain, snapshotWal, snapshotRef)` | see 5.2 | see 5.2 |
| G7 | Part S: `lookupTable` → `locateBlob` → `traceRow` → `readPage` origins (section 7.1) | first failing call's reason | Part S Not established |
| G8 | Consistency checks (section 6) | [D-G7-7] | [D-G7-7] |
| G9 | Logical-blob verification (section 7.3), if Part S is established; reconciliation with the search (section 7.5), if Part R is also established | section 7.4 outcomes | Otherwise recorded as not evaluated |
| G10 | Build the composed record (section 5.3) | — | — |

**Alternative (Revision 1's order 1):** the search before G5. Not
recommended: it gives no guaranteed memory saving (section 10.3) and requires
inferring a failure's origin from its reason (section 5.2).

### 5.2 Failure origin and which failures stop everything

**Reason sets, compared [F]** (from the literal reasons and pass-throughs in
the cited files; the page-source set is a **candidate set from inspection**,
not a proof that each reason is reachable):

| Set | Reasons | Source |
|---|---|---|
| Search, S1 | `invalid_argument` | `src/reference-search.ts` lines 200-224 |
| Search, S2-S3 | `invalid_reference`, `reference_exceeds_capacity` | lines 234-276 |
| Search, S4 and after, its own | `resource_exhausted` (S4, S7, S8, S10, S11, through `tryAllocate`, line 434), `offset_arithmetic_unsafe` (S6, S11, line 462), `invalid_reference` (S10, lines 337-340) | as cited |
| Search, S5 | **every reason `createPageSource` can return**, passed on unchanged | line 297 |
| `createPageSource` and its dependencies | `invalid_argument` (page-source lines 156-178, 241; `byte-reader.ts` 25-32; `wal.ts` 190; `wal-checksum.ts` 90), `page_count_exceeds_maximum`, `page_beyond_database_size`, `page_not_obtainable`, `out_of_bounds`; `invalid_page_size`, `database_header_too_short`, `invalid_database_magic`, `invalid_usable_size`, `unsupported_text_encoding`, `invalid_text_encoding`, `file_length_not_page_multiple`, `page1_header_mismatch` (`db-header.ts`); `invalid_wal_page_size`, `wal_header_too_short`, `wal_header_checksum_mismatch`, `invalid_wal_version`, `wal_page_size_mismatch`, `wal_page_size_65536_unsupported` (`wal.ts`); `invalid_wal_magic`, `checksum_input_length` (`wal-checksum.ts`); `btree_header_out_of_bounds`, `index_btree_page_unsupported`, `invalid_btree_page_type` (`btree.ts` lines 165-183) | as cited |

**Comparison [F]:** today the search's own reasons after S3
(`resource_exhausted`, `offset_arithmetic_unsafe`, `invalid_reference`) do not
appear in the page-source candidate set, and `invalid_argument` appears in
both (search S1 and page source). So an origin rule "outside the search's own
set means page source" happens to be correct today **only** because G1-G2
make S1-S3 impossible to fail. It is **not safe** as a lasting rule:
- a future reason added to `createPageSource` or any of its dependencies could
  equal one of the search's own reasons and be silently misattributed;
- a future reason added to the search after S3 would be silently treated as a
  page-source failure.

**Mechanism proposed instead [P]:**
1. **No inference.** G7 builds its own page source at G5, on the same
   snapshot. Any G5 failure stops everything with that reason, identified by
   where it occurred, not by its name.
2. **Expected search failures.** After G5 succeeds, the search's S1-S3 cannot
   fail (G1-G2 applied the same rules to the same stored values) and its S5
   cannot fail [A: determinism, section 4.2]. G7 therefore expects only
   `resource_exhausted`, `offset_arithmetic_unsafe` or `invalid_reference`
   from the search, listed in one constant typed as
   `readonly NotEstablishedReason[]` (so every name must exist in
   `src/outcome.ts`).
3. **Anything else is a defect,** never a part-level result: a search reason
   outside that list (for example, a page-source reason despite G5 having
   succeeded, or a reason added to the search in future) is handled as a
   consistency failure under [D-G7-7]. It fails loudly; it is never silently
   attributed to the page source.
4. **Review trigger.** A G7 unit test pins the full `NOT_ESTABLISHED_REASONS`
   list. Adding any reason to `src/outcome.ts` then fails that test until
   G7's expected-reason list has been reviewed ([D-G7-23]).

**Which failures stop everything [P], [D-G7-4]:**
- **Stop everything** (the composed result is Not established with that
  single reason and detail; no parts):
  1. G1 to G5 failures, in that order;
  2. **recommended:** `invalid_reference` from the search (only S10,
     duplicate window hashes, can occur there). Under this option an invalid
     reference never yields a structural result.
- **Part-level** (recorded in that part; the other part still runs):
  - Part R: `resource_exhausted`, `offset_arithmetic_unsafe`;
  - Part S: every reason `lookupTable`, `traceRow` and `locateBlob` can return
    (schema, B-tree, rowid-search, overflow, ownership, record and
    blob-location reasons, including `blob_length_mismatch`).
- **Defects:** section 5.2 item 3, section 6, the section 7.1 second
  `traceRow` and ledger check, the section 7.3 guard, cursor, counter and
  whole-blob checks (`verification-interrupted`) and section 7.5, under
  [D-G7-7] (and [D-G7-24] for how section 7 defects are reported).
- **Observation on argument values [P], [D-G7-3]:** G1 checks only the
  types of `tableName` and `blobColumn`. Their values are checked by
  `lookupTable` (for example, an empty name) and `locateBlob` (a negative or
  non-integer column), so such inputs become part-level Part S failures, and
  only after the search (G6) has run. Whether G7 should check these values
  itself before allocating, as it does for the reference (R3), is part of
  [D-G7-3]; this draft does not decide it.
- **Exceptions:** exceptions the modules already propagate (from
  `node:crypto`, a `RangeError` inside `createPageSource`, or a
  non-`RangeError` allocator exception) propagate out of G7 unchanged, as do
  exceptions from G7's own `node:crypto` calls in section 7.3. G7 catches
  nothing else.

**Alternative to item 2 ([D-G7-4]):** treat S10 as part-level, so Part S is
still reported for a reference with repeated windows.

### 5.3 Representation [P], [D-G7-9]
The composition returns `Outcome<ComposedInspection>`:
- **Not established:** one of the stop-everything failures in 5.2.
- **Established:** a frozen record with these parts (field exposure is
  subject to the privacy decisions in section 8):

| Part | Content | When absent |
|---|---|---|
| `input` | Lm; WAL kind, Lw, V, C, complete frames, partial tail; S; N and its source (all from G7's `PageSource`; no bytes, no salts unless approved) | Never |
| `reference` | rowid, L, m (subject to [D-G7-10], [D-G7-11]) | Never |
| `structure` | `Outcome<{ table, location, portions }>`: `TableLookup` and `BlobLocation` fields without ledgers unless [D-G7-13] approves, plus the blob's portions (section 7.2) | Never: holds the Not-established reason when Part S fails |
| `search` | `Outcome<ReferenceSearchResult>` | Never: holds the part-level reason when Part R fails |
| `verification` | Section 7.4 outcome and counts, or "not evaluated" naming the Not-established part | Never |
| `reconciliation` | Section 7.5 facts, or "not evaluated" naming the Not-established part | Never |
| `classification` | **None in G7-A** (section 9) | Always, in G7-A |

Not-established details are passed through unchanged, except as decided in
[D-G7-14] (the S10 detail) and [D-G7-16].

There is **no composed final reason** for an established composed result:
each part keeps its own reason. Any single overall verdict belongs to G7-B.

---

## 6. Reference, blob and source consistency

### 6.1 Rowid [P], [D-G7-2]
Under option A, G7 locates the snapshot rowid and asserts
`BlobLocation.rowid === snapshot rowid` and
`ReferenceSearchResult.rowid === snapshot rowid`. These can only differ through
a defect; handling is [D-G7-7].

### 6.2 Length [P]
- **Primary check [F, used as is]:** G7 passes the stored L as
  `expectedLength` to `locateBlob`. A blob column of any other length gives
  `blob_length_mismatch` in Part S (`src/blob-location.ts` lines 105-107).
- **Consistency assertions [P]:** when established,
  `BlobLocation.blobLength === L`, `ReferenceSearchResult.referenceLength === L`
  and `windowCount === L - 15`. Failure is a defect ([D-G7-7]).
- **Reconstructed length [P]:** section 7.2 requires the portions to total
  exactly L.

### 6.3 Class and status checks, in both directions [P]
These compare the search's result with G7's own page source (same snapshot).
They check consistency; they do not prove byte identity, which section 4.2
provides by construction. Any failure is a defect ([D-G7-7]).

**Exact terms [F]** (`src/reference-search.ts` lines 84-101 and 730-845;
Revision 3.4 section 4.2):
- classes: "main file", "WAL header/frame metadata", "WAL committed", "WAL
  valid uncommitted", "WAL beyond the valid prefix";
- kinds: `main-page`, `main-tail`, `wal-header`, `frame-header`, `frame-data`,
  `wal-partial-tail`;
- statuses: `current`, `historical`.

**Notation** (all from G7's `PageSource`): S; N; Lm; P_w = floor(Lm / S);
tail_m = Lm - P_w x S; for a WAL with a header: Lw, F = `completeFrameCount`,
tail_w = `partialTailBytes`, V, C, frame i's page `pg(i)` =
`validFrames[i - 1].pageNumber` for i <= V; `sel(p)` = the frame index paired
with p in `selection`, if any.

**(a) Every reported unit equals its expected descriptor [F rule, P check].**
For each entry of `unitsWithHits`, G7 derives the expected descriptor from
`file`, `kind` and `fileOffset`, and requires `pageNumber`, `frameIndex`,
`length`, `class` and `status` to be exactly equal:

| Kind | Offset and length | pageNumber, frameIndex | Class | Status |
|---|---|---|---|---|
| `main-page`, page p | (p - 1)S, S; 1 <= p <= P_w | p, null | "main file" | `current` **if and only if** p <= N and sel(p) is absent; otherwise `historical` |
| `main-tail` | P_w x S, tail_m (> 0) | null, null | "main file" | `historical` |
| `wal-header` | 0, 32 | null, null | "WAL header/frame metadata" | `historical` |
| `frame-header`, frame i | 32 + (i - 1)(24 + S), 24; 1 <= i <= F | pg(i) if i <= V, else null; i | "WAL header/frame metadata" if i <= V; "WAL beyond the valid prefix" if i > V | `historical` |
| `frame-data`, frame i | that + 24, S; 1 <= i <= F | pg(i) if i <= V, else null; i | "WAL committed" if i <= C; "WAL valid uncommitted" if C < i <= V; "WAL beyond the valid prefix" if i > V | `current` **if and only if** i <= C and sel(pg(i)) = i; otherwise `historical` |
| `wal-partial-tail` | Lw - tail_w, tail_w (> 0) | null, null | "WAL beyond the valid prefix" | `historical` |

The "if and only if" rows check both directions: a `current` unit must meet
the condition, and a unit meeting it must be `current`. In particular:
- **a selected frame** (i <= C, sel(pg(i)) = i) reported as `historical`, or
  in any class other than "WAL committed", fails;
- **a non-selected frame** reported as `current` fails, whether it is
  committed but superseded (sel(pg(i)) = j, j != i), committed for a page
  above N (no selection entry), valid uncommitted, or beyond the valid prefix;
- **a main page** reported as `current` while p > N or sel(p) exists fails,
  and one with p <= N and no sel(p) reported as `historical` fails;
- no WAL unit may be reported for an absent or zero-byte WAL;
- every reported `(file, fileOffset)` must match exactly one row above.

**(b) Selection entries are consistent with the frame list [P].** For every
selection entry (p, i): 1 <= i <= C, pg(i) = p and p <= N. (These are
page-source facts; checking them guards G7's own use of the selection.)

**(c) Units without hits are covered by class totals [P].** `unitsWithHits`
omits units without hits, so (a) cannot see them. Each class's
`unitsScanned` and `windowsScanned` are exact functions of the geometry
[F, lines 730-845 and 867] and are compared in full:

| Class | `unitsScanned` | `windowsScanned` |
|---|---|---|
| "main file" | P_w + (1 if tail_m > 0) | P_w(S - 15) + max(0, tail_m - 15) |
| "WAL header/frame metadata" | 1 + V (with-header), else 0 | 17 + 9V (with-header), else 0 |
| "WAL committed" | C | C(S - 15) |
| "WAL valid uncommitted" | V - C | (V - C)(S - 15) |
| "WAL beyond the valid prefix" | 2(F - V) + (1 if tail_w > 0) (with-header), else 0 | (F - V)(9 + S - 15) + max(0, tail_w - 15) (with-header), else 0 |

S >= 512 for every accepted page size, so S - 15 > 0. These expected values
use ordinary multiplication and addition, but each is bounded by Lm or Lw
(each term counts windows inside bytes of the file), which are stored safe
integers, so every intermediate value is a safe integer and exact. (P_w,
F, V and C are themselves bounded by Lm / S or Lw / S.)

**(d) Class totals agree with the reported units [P].** Per class:
`unitsWithHits` = the number of reported units in that class;
`unitsWithoutHits` = `unitsScanned` - `unitsWithHits`; `hits` = the sum of
their `hits`; `completeMatches` = the sum of their `completeMatchCount`;
`currentCompleteMatches` = the sum over reported `current` units. Only "main
file" and "WAL committed" may have `currentCompleteMatches` > 0.

**Limit:** a unit without hits is checked only through (c); its status is
not visible in the result, so its classification cannot be checked
individually. This is a limit of the existing interface, not resolved here.

### 6.4 Short blobs and repeated windows [P]
- **A blob shorter than 16 bytes cannot have a valid reference [F]:** a
  reference needs L >= 16 (S2). If the caller supplies L < 16, G2 stops
  everything with `invalid_reference`, before any snapshot or structural work.
  G7 never reports a location for such a blob ([D-G7-4] alternative: a
  structure-only result).
- **A reference whose L >= 16 but whose row's blob is shorter or longer:**
  Part S gives `blob_length_mismatch`.
- **A reference with repeated windows:** detected only by the search's S10.
  Recommended: stops everything (5.2). Revision 3.4 line 690 already records
  that, under D24, the real blob must have no repeated 16-byte window.

---

## 7. Logical-blob verification and correlation [D-G7-8]

The correlation method in this section (sections 7.1-7.5) is a proposal
under the open decision [D-G7-8]; nothing here treats it as approved.

### 7.1 Where the layout comes from [F] and how G7 gets it [P]
`BlobLocation` gives b_off (`blobOffset`, an offset within the payload), L,
`location` and `blobPageCount`, but **not** the payload segments or page
origins. The existing interfaces that provide them:
- **Payload segments:** `RowTrace.chain.segments` from
  `traceRow(source, rootPage, rowid, ledger)` (`src/ownership.ts` line 270;
  `src/overflow.ts` lines 80-104, 136-142, 186-260): the `local` segment
  first, then one `overflow` segment per chain page in chain order, each with
  `pageNumber`, `pageOffset`, `length` and `payloadStart`.
- **Page origins:** `source.readPage(p).value.origin`
  (`src/page-source.ts` lines 84-96, 239-272): the main-file offset
  (p - 1) x S, or the selected WAL frame's `dataOffset`. The same offset
  addresses the same bytes in G7's snapshot (section 2).

**[P]** After `locateBlob` succeeds, G7 calls `traceRow(source, rootPage,
rowid, location.ledger)` once more. Its claims are identical to those already
in the ledger, so they are accepted and the ledger is unchanged [F]. G7 asserts
that this call is established and that the returned ledger has the same
claims. If the call is Not established or the ledger differs, verification
does not start: the outcome is `verification-interrupted` (section 7.4),
handled as a defect under [D-G7-7] and [D-G7-24]. It then
calls `readPage` once for each segment page it needs and reads only `origin`;
G7 never calls `bytes()`.

**Nothing is missing [F]:** segments, payload offsets, page offsets, page
origins, b_off, L and the snapshot buffers together determine the file offset
of every logical blob byte. No accepted interface needs to change.

### 7.2 Layout checks and portions [P]
G7 validates the layout itself before reading any byte, even though
`readOverflowChain` already enforces much of it, so that a defect cannot
produce a false verification. Let P = `chain.payloadSize`, S = G7's page
source `pageSize`, N = its `databaseSize.pageCount`, and Lm, Lw the stored
snapshot lengths (section 4.2).

**Safe arithmetic (G7-local, private) [P].** G7 uses its own private helpers,
equivalent to the search's (Revision 3.4 section 6; the search's helpers are
private and not imported):
- `safeAdd(a, b)`: returns a + b only if a, b and the result are safe
  integers, otherwise null;
- `fits(offset, length, total)`: offset, length and total are all safe
  integers, offset >= 0, length >= 0, offset <= total and
  length <= total - offset (no addition is performed; the subtraction is
  exact because 0 <= offset <= total).
Every addition used for a coordinate, range end or bound goes through
`safeAdd` (or is replaced by `fits`); a null result is itself a check
failure. **No ordinary addition is performed first with overflow left to a
later comparison.** Subtractions are used only where both operands are
validated safe integers >= 0 and the result is known to lie in
[0, minuend], so they are exact.

**No reliance on unverified module guarantees [F]/[A].** Some inputs are
produced by accepted modules with ordinary arithmetic: `localPayloadOffset`
(`src/btree.ts` line 361), WAL `dataOffset` (`src/wal.ts` line 328), the
main-file origin offset (`src/page-source.ts` line 268, after the bounds
check at line 262). Whether each is always a safe integer in range is not
established by this draft [A]; G7 therefore validates every such value
itself, as below.

**Outcome mapping (unchanged distinction):** invalid segment or portion
geometry gives `layout-inconsistent`; valid geometry whose page cannot be
obtained, or whose range falls outside the snapshot, gives
`not-reconstructable` (section 7.4). Each failure names the check. The
phases run in order, and the first failure decides.

**Phase A: segment geometry, no page access** (`layout-inconsistent`):
1. **Count and kinds:** at least one segment; the first has `kind` `local`;
   every later one has `kind` `overflow`.
2. **Coordinate types and ranges, per segment:**
   - `pageNumber`: safe integer; the `local` segment's in 1..N and equal to
     `BlobLocation.leafPage`; each `overflow` segment's in 2..N;
   - `pageOffset`: safe integer >= 0;
   - `length`: safe integer >= 0, and >= 1 for an `overflow` segment;
   - `payloadStart`: safe integer >= 0.
3. **Inside the page:** `fits(pageOffset, length, S)`.
4. **Payload size:** P is a safe integer >= 0 and P = `BlobLocation.payloadSize`.
5. **Order and contiguity:** the first segment's `payloadStart` is 0; for each
   later segment, `payloadStart` equals `safeAdd(previous payloadStart,
   previous length)`, which must be non-null. This detects missing,
   duplicated, out-of-order and overlapping segments in payload order.
6. **End of payload:** `safeAdd(last payloadStart, last length)` is non-null
   and equals P.
7. **No page repeated:** all segment `pageNumber`s are distinct.
8. **Blob inside the payload:** b_off (`BlobLocation.blobOffset`) is a safe
   integer >= 0; L is the stored safe integer >= 16 (section 4.1);
   blobEnd = `safeAdd(b_off, L)` is non-null and blobEnd <= P.

**Phase B: portions, no page access** (`layout-inconsistent`). For each
segment in order, segEnd = `safeAdd(payloadStart, length)` (non-null by
checks 5-6), start = max(b_off, payloadStart), end = min(blobEnd, segEnd).
If start < end, the segment gives portion j:
- logical start a_j = start - b_off (exact: start >= b_off >= 0);
- length len_j = end - start (exact, >= 1);
- logical end e_j = `safeAdd(a_j, len_j)` (non-null required);
- in-page start q_j = `safeAdd(pageOffset, start - payloadStart)` (non-null
  required; start - payloadStart is exact, since start >= payloadStart).

9. **Tiling:** the number of portions Pc is >= 1; a_1 = 0; a_(j+1) = e_j
   for every j < Pc; e_Pc = L. So the portions cover [0, L) exactly, in
   order, with no gap or overlap, and their total length is exactly L. If
   not, no hash is computed.
10. **Distinct pages:** no two portions have the same `pageNumber` (follows
    from 7; checked again on portions).

**Phase C: page origins** (`not-reconstructable`):
11. For each portion's page, `readPage(pageNumber)` is established. A
    Not-established page gives `not-reconstructable`, naming the page number
    and the reason.

**Phase D: origin-dependent geometry** (`layout-inconsistent`):
12. **Origin coordinate:** origin kind `main-file` with `offset`, or
    `wal-frame` with `dataOffset`; that value is a safe integer >= 0. The
    portion's file is `main` or `wal` accordingly.
13. **File offset and end:** o_j = `safeAdd(origin offset, q_j)` and
    f_j = `safeAdd(o_j, len_j)` are both non-null.
14. **Disjoint file ranges:** no two portions in the same file have
    overlapping ranges [o_j, f_j) (compared without further addition).

**Phase E: snapshot ranges** (`not-reconstructable`):
15. The portion's file exists in the snapshot (a `wal` portion requires a
    non-null WAL snapshot), and `fits(origin offset, S, Lfile)` and
    `fits(o_j, len_j, Lfile)` hold, where Lfile is the stored Lm or Lw.

Only after checks 1-15 pass does G7 read any snapshot byte (section 7.3).

### 7.3 The verification [P], [D-G7-8]
Only after checks 1-15 pass. All reads are `subarray` views of G7's snapshot
(no copies); all comparisons use G7's private reference copies (section 4.1).

**Counters.** G7 keeps: windowsChecked, windowsEqual, windowsNotEqual, and,
for each portion j, withinEqual_j (the number of equal windows wholly inside
portion j, defined in step 6 below). All start at 0. Each is at most
m <= 2^31, so these values are always safe integers; the `safeAdd` and its
non-null check are still applied.

**Invariants** (hold at the start and after every committed update):
- windowsChecked = windowsEqual + windowsNotEqual;
- the sum of all withinEqual_j <= windowsEqual.

**All-or-nothing update, once per window (step 7 below) [P]:** the counters
are changed only in step 7, and only as one complete set:
1. **Compute every next value first, assigning nothing:**
   - nextChecked = `safeAdd(windowsChecked, 1)`;
   - if the window is equal: nextEqual = `safeAdd(windowsEqual, 1)` and
     nextNotEqual = windowsNotEqual; if not equal: nextNotEqual =
     `safeAdd(windowsNotEqual, 1)` and nextEqual = windowsEqual;
   - if the window is equal **and** within portion j (step 6):
     nextWithin_j = `safeAdd(withinEqual_j, 1)`; otherwise no within value
     changes.
2. **Validate:** every `safeAdd` result computed in 1 is non-null.
3. **Commit:** only if 2 holds, assign all of the computed next values
   together (windowsChecked, the one of windowsEqual or windowsNotEqual that
   changes, and withinEqual_j if computed). Each commit adds exactly 1 to
   windowsChecked and exactly 1 to one of windowsEqual and windowsNotEqual,
   and adds to withinEqual_j only when it adds to windowsEqual, so both
   invariants are preserved.
4. **On failure:** if any result in 1 is null, **none** of the next values
   is assigned. Every counter keeps its previous value, which satisfies both
   invariants, and verification stops with `verification-interrupted`
   (section 7.4), never `verified`, handled under [D-G7-7] and [D-G7-24]
   like any other failure in this section.

**Bytes and order.** The logical blob is the concatenation, in portion order
j = 1, 2, ..., of the snapshot bytes [o_j, f_j) of portion j's file (f_j =
o_j + len_j, computed by `safeAdd` in check 13).
Local and overflow portions are treated alike; a portion backed by a main-file
page and one backed by a WAL frame's data differ only in which snapshot
buffer is read (`main` or `wal`) and the origin offset used.

**Every logical window k = 0, 1, ..., L - 16 (m windows).** Let Pc be the
number of portions (Pc >= 1, from section 7.2), indexed 1..Pc, and
kLast = L - 16 (exact, since L is a validated safe integer >= 16; kLast =
m - 1).

**Window loop.** k starts at 0. After window k is compared (step 5 below):
if k = kLast, the loop ends; otherwise nextK = `safeAdd(k, 1)` must be
non-null and nextK <= kLast, and then k = nextK. So k takes exactly the
values 0, 1, ..., kLast, one at a time: exactly m windows, ending after
k = kLast. (Every k <= kLast < L is a safe integer, so the checks cannot
fail in a correct run; they are still performed.)

Two separate cursors are used:
- **the starting-portion pointer** `s`: the index of the portion containing
  logical byte k, the window's first byte. It starts at s = 1 for k = 0 and
  only moves forward. Before window k: while e_s <= k, nextS =
  `safeAdd(s, 1)` must be non-null and nextS <= Pc, and only then s = nextS
  (portion nextS is never accessed before this check). After the loop,
  a_s <= k < e_s must hold. Because the portions tile [0, L) and k <= kLast
  < L, this always holds in a correct run;
- **the per-window cursor** `j`, with logical position `pos` and `need`
  bytes still to read: a separate local variable, reset for every window to
  j = s, pos = k, need = 16. It walks forward through as many consecutive
  portions as the window spans (step 2). Moving it never changes `s`, and
  advancing `s` for the next window never affects the portions this window
  reads.

For each window k, every addition uses the G7-local `safeAdd` of section
7.2 and every bound uses `fits` or a comparison of already-validated values;
no ordinary addition is used for a coordinate, range end or cursor:
1. **Logical bytes:** windowEnd = `safeAdd(k, 16)`, which must be non-null
   and <= L. (k <= L - 16 and L is a validated safe integer, so this always
   holds; it is still computed with `safeAdd` and checked.) The window is
   logical bytes [k, windowEnd).
2. **Pieces:** while need > 0, for portion j:
   1. **Portion index:** 1 <= j <= Pc, checked before portion j is
      accessed.
   2. **Position inside the portion:** a_j <= pos < e_j must hold, checked
      by comparison before any subtraction. Then d = pos - a_j is exact and
      0 <= d < len_j.
   3. **Piece length:** n = min(need, e_j - pos). The subtraction is exact
      and >= 1 because pos < e_j (step 2.2); need >= 1 inside this loop, so
      1 <= n <= 16.
   4. **Inside the portion:** `fits(d, n, len_j)` must hold, so the piece
      lies within [o_j, f_j) in file terms.
   5. **File start:** pieceStart = `safeAdd(o_j, d)`, non-null.
   6. **File end:** pieceEnd = `safeAdd(pieceStart, n)`, non-null, and
      pieceEnd <= f_j (f_j from check 13).
   7. **Inside the snapshot:** `fits(pieceStart, n, Lfile)`, where Lfile is
      the stored Lm or Lw of portion j's file (consistent with check 15).
   8. **Advance:** nextPos = `safeAdd(pos, n)`, non-null and <= windowEnd;
      then pos = nextPos and need = need - n (exact, since n <= need). If
      need > 0, nextJ = `safeAdd(j, 1)` must be non-null and nextJ <= Pc,
      and only then j = nextJ (portion nextJ is never accessed before this
      check). If need = 0, j is not advanced.

   Because the portions tile [0, L) and windowEnd <= L, exactly 16 bytes are
   covered, and need reaches 0 with pos = windowEnd, without j passing Pc.
   A window may span **any number of consecutive portions**: one if it lies
   inside a portion, two or more if it crosses boundaries, including portions
   shorter than 16 bytes. No maximum is assumed.

   **If any check fails** — in the window loop (nextK), the starting-portion
   pointer advance (nextS, or a_s <= k < e_s), steps 1 and 2 (including
   a_j <= pos < e_j and nextJ), or a counter update — which checks 1-15
   should make impossible, the verification stops at once: no further window
   and no whole-blob hash is computed, and the outcome is
   `verification-interrupted`, **never** `verified` (section 7.4). It is
   handled as a defect under [D-G7-7]; whether it is instead or also
   reported as `layout-inconsistent` is part of [D-G7-24]. Neither decision
   is made here.
3. **Read:** one `subarray(pieceStart, pieceEnd)` view of the snapshot per
   piece. Each piece lies inside [o_j, f_j) (step 2.4 and 2.6) and inside the
   snapshot (step 2.7), as checks 13 and 15 already require for the whole
   portion.
4. **Assemble and hash, in order:** `createHash("sha256")`, then
   `update(piece)` for each piece in logical order, then `digest()`. Feeding
   the pieces in order hashes the same 16 bytes as their concatenation
   ([A], tested, below), so no 16-byte working buffer and no L-byte
   allocation are used.
5. **Compare** the 32-byte digest with w[k], bytes [32k, 32k + 32) of G7's
   private window copy: equal or not equal. (32k + 32 <= 32m, and R3
   established 32m as a safe integer, so these offsets are exact.) No
   counter is changed in this step.
6. **Within-portion window [P]:** a window is **within portion j** if step 2
   produced exactly one piece and that piece came from portion j (so the
   window's 16 bytes lie inside [o_j, f_j) of one file). A window that
   produced two or more pieces crosses a portion boundary and is within no
   portion. No counter is changed in this step.
7. **Counter update:** the all-or-nothing update described under
   "Counters" above, using the result of step 5 and the classification of
   step 6.

Each portion is passed by the starting-portion pointer once over the whole
loop; a portion may be read by several windows through the per-window cursor.

**Whole logical blob:** one `createHash("sha256")`, then a portion loop with
its own local index j (separate from the window loop's `s` and `j`, which it
does not use or change) and a running count `hashed`:
1. **Start:** j = 1, hashed = 0.
2. **Bounds:** before portion j is accessed, 1 <= j <= Pc must hold.
3. **Hash the portion:** `update(view_j)`, where view_j is the
   `subarray(o_j, f_j)` view of portion j's snapshot (a range checks 13 and
   15 have already validated); then hashed = `safeAdd(hashed, len_j)`, which
   must be non-null and <= L.
4. **Finish or advance:** if j = Pc, the loop ends; otherwise
   nextJ = `safeAdd(j, 1)` must be non-null and nextJ <= Pc, and only then
   j = nextJ (portion nextJ is never accessed before this check).
5. **End check:** hashed = L must hold; then `digest()`, and the digest is
   compared with G7's private H.

So every portion is hashed exactly once, in logical payload order
j = 1, ..., Pc: j starts at 1, moves forward by exactly 1, and stops at Pc.
Exactly L bytes are hashed: the portions tile [0, L) with no gap or overlap
(check 9), so their lengths sum to L, and step 5 confirms the running count.
No working buffer and no L-byte allocation are used.

**If any check in steps 2-5 fails** (which checks 1-15 should make
impossible), the verification stops at once: no whole-blob digest is
compared or reported as equal, and the outcome is
`verification-interrupted`, **never** `verified` (section 7.4). It is
handled as a defect under [D-G7-7]; whether it is instead or also reported
as `layout-inconsistent` is part of [D-G7-24]. Neither decision is made
here.

**Streaming [F]/[A]:** `src/node-crypto.d.ts` declares `update(data:
Uint8Array): Hash` (lines 13-16), so repeated `update` calls type-check.
[A] Node's SHA-256 over several `update` calls equals SHA-256 of their
concatenation (Node documents `hash.update` as callable many times). A unit
test confirms this with the NIST vectors split across updates (section
10.1); if it fails, this method stops and a different one must be approved.

**Distinctness not required:** this check compares window k with w[k]
directly, so it does not depend on D-R6. (Under the recommended [D-G7-4], a
reference with repeated windows has already stopped everything.)

### 7.4 Verification outcomes (G7-A facts only, not G7-B verdicts) [P], [D-G7-8]
Names below are descriptive labels proposed by this draft ([D-G7-19]); they
are not final verdict names. `verification-interrupted` is a **new proposed
label** in Revision 5; how it is ultimately represented depends on the open
decisions [D-G7-7] and [D-G7-24].

**Counts** are always the four values (required, checked, equal, not equal):
required = m; checked = windowsChecked; equal = windowsEqual; not equal =
windowsNotEqual (section 7.3), so checked = equal + not equal <= required.
These are always the last **committed** values of section 7.3's
all-or-nothing counter update, so the equality holds for every outcome,
including `verification-interrupted`.
**Whole-blob hash** is one of: equal, not equal, or not computed.

| Outcome | Condition | Counts (required, checked, equal, not equal) | Whole-blob hash |
|---|---|---|---|
| `not-evaluated` | Part S is Not established (the Part S reason is named) | not reported | not computed |
| `layout-inconsistent` | a check in phases A, B or D (checks 1-10, 12-14) failed (the check is named) | (m, 0, 0, 0) | not computed |
| `not-reconstructable` | a check in phases C or E (checks 11, 15) failed (the page or range is named, by number and offset only) | (m, 0, 0, 0) | not computed |
| `verification-interrupted` [P] | Part S is established, but a defect stopped verification: the section 7.1 second `traceRow` or ledger check (before checks 1-15), or any section 7.3 guard, cursor, counter or whole-blob check (after checks 1-15 passed); the failed check is named | (m, checked, equal, not equal) as last committed (checked = equal + not equal; checked < m possible) | not computed, or computed but **not reported as equal** |
| `verified` | checked = m, equal = m, m >= 1, **and** whole-blob hash equal to H | (m, m, m, 0) | equal |
| `window-mismatch` | checked = m, not equal >= 1; whole-blob hash computed | (m, m, equal, not equal) | equal or not equal |
| `whole-hash-mismatch` | checked = m, equal = m, whole-blob hash not equal to H | (m, m, m, 0) | not equal |

**What `verified` means.** All m logical-window SHA-256 digests equal their
corresponding reference hashes w[0], ..., w[m - 1], **and** the SHA-256 of
the whole logical blob equals H. This is **cryptographic hash
verification**, not a mathematical proof that the located bytes are
byte-for-byte identical to the blob the reference was made from. Reading it
as "the same bytes" relies on SHA-256's collision resistance [A], the same
assumption as Revision 3.4 section 12.3, oracle limitation 1. Likewise,
"equal" and "not equal" elsewhere in this section mean equal or unequal
SHA-256 digests. A not-equal digest does show that the bytes differ from
those the reference hash was computed from, but under section 4.1's torn-copy
limitation the reference itself may not describe one consistent blob.

**Rules:**
- **No zero-check success.** `verified` requires checked = m and m >= 1.
  m >= 1 always holds after G2 (L >= 16); if a defect ever produced zero
  windows checked, the outcome is `verification-interrupted`, never
  `verified` ([D-G7-7]).
- **"No windows checked" is not "all windows verified":** the four counts
  are always reported for every outcome after `not-evaluated`, so a partial
  or zero check is visible.
- **Both checks always run** once checks 1-15 pass, unless a defect
  interrupts them, so `window-mismatch` reports the hash result too.
- **Partial results are never upgraded:** for `verification-interrupted`,
  windows already found equal and any whole-blob digest already computed do
  not establish anything; the outcome is not `verified`, `window-mismatch`
  or `whole-hash-mismatch`.
- `whole-hash-mismatch` with all windows equal is possible only if H does
  not describe the same blob as the window hashes (for example, the torn
  reference copy of section 4.1) or under a SHA-256 collision [A]; it is
  reported as found, not reinterpreted.
- Whether mismatching window indices are reported, or counts only, is
  [D-G7-25] (privacy).
- Whether `layout-inconsistent` and `not-reconstructable` are also defects,
  and whether `verification-interrupted` is reported as its own outcome or as
  `layout-inconsistent`, is [D-G7-24]: given `readOverflowChain`'s own checks
  and checks 1-15, none of them should occur for an established Part S.

### 7.5 Reconciliation with the search result [P], [D-G7-8]
**What the search result can and cannot say [F]:** per unit with hits, a hit
count and the complete-match offsets only (`src/reference-search.ts` lines
933-950); no hit positions and no window indices. A unit's hits may come
from any window in the unit, including other copies of the blob or
unrelated data. **Hit counts are never treated as proof that the located blob
matches the reference.** The evidence that the located blob matches is
section 7.3's exact-offset verification alone.

**Consistency checks, run only when Part R is established and the outcome is
`verified`, `window-mismatch` or `whole-hash-mismatch`** (each failure is a
defect, [D-G7-7]):
1. **Within-portion equal windows are hits.** For each portion j, use
   withinEqual_j (section 7.3, step 6: equal windows that produced exactly
   one piece, from portion j). Each such window is a 16-byte run inside
   portion j's page image, and that page image is exactly one search unit:
   the `main-page` unit at (p - 1)S, or the `frame-data` unit at the selected
   frame's `dataOffset` (section 6.3). A window equal to w[k] has a digest
   that the search's lookup finds, so the search counted it as a hit in that
   unit. If withinEqual_j > 0, that unit must be in `unitsWithHits` with
   `hits` >= withinEqual_j.

   **Windows that cross portions are excluded,** for this reason [F]:
   portions are on distinct pages (checks 7 and 10), each search unit covers
   at most one page image (section 6.3), and no search window crosses a unit
   (Revision 3.4 section 4.2). So a window whose bytes come from two or more
   portions is never one of the search's windows. This argument does not
   depend on whether the portions happen to be adjacent in a file.
2. **Single-portion blob, outcome `verified`:** o_1 must be among the
   complete-match offsets of its unit. Both G7 and the search compute SHA-256
   over the same snapshot bytes and compare with the same w[k] and H, and the
   search finds every such occurrence within a unit (Revision 3.4 section
   5.3), so this is a consistency check between two computations of the same
   digests.
3. **Single-portion blob, o_1 among its unit's complete-match offsets:** the
   outcome must be `verified`, for the same reason: the search recorded o_1
   only because the window digests there matched w[0..m - 1] in order and the
   whole-candidate digest matched H.
4. **Multi-portion blob (Pc >= 2):** no complete match can exist at its
   location, for the same reason (its bytes lie on two or more pages, and a
   complete match lies inside one unit); nothing further is checked.

**Qualification [A]:** checks 2 and 3 compare digest equalities, not bytes. A
complete match in the search and `verified` in G7 are both SHA-256 results;
neither proves byte-for-byte identity with the reference's blob, and reading
either as such relies on SHA-256 collision resistance (section 7.4).

These are one-way consistency checks between two methods by the same author
(Revision 3.4 section 12.3, limitation 4). They do not raise any evidence
label, and hits beyond withinEqual_j are not attributed to the blob.
Reconciliation is not run for `verification-interrupted` (section 7.4).

---

## 8. Privacy

**SR-REF-1 is outstanding and not approved.** Everything in this section is
proposed; nothing here resolves SR-REF-1.

### 8.1 Sensitive values (inventory)

| Value | Where it exists today [F] | Proposed rule [P] | Decision |
|---|---|---|---|
| H and the window hashes | Caller input; G7 private copies; the search's copies; compared by section 7.3 | Never in any result, detail or log; G7's digests compared and then dropped | — (already true of the search) |
| L and m | `ReferenceSearchResult.referenceLength`, `windowCount`; `BlobLocation.blobLength`; `blob_length_mismatch` detail (`src/blob-location.ts` line 106) | Shown once in `reference` | [D-G7-11] |
| Rowid | Reference input; `BlobLocation.rowid`; `ReferenceSearchResult.rowid`; `TableLookup.schemaRowid`; overflow owners in ledger claims (`src/overflow.ts` lines 54-63) | Shown once in `reference` | [D-G7-10] |
| Offsets and page numbers | Unit offsets, complete-match offsets, b_off, leaf and overflow pages, portion offsets | Kept; they say where copies lie | [D-G7-12] |
| Hit counts and verification counts | Class summaries and units; section 7.4 counts | Kept | [D-G7-12] |
| Mismatching window indices | Section 7.3 | Counts only, no indices | [D-G7-25] |
| Ledger | `TableLookup.ledger`, `BlobLocation.ledger`: every touched page's role, tree and position, overflow owners with rowids | Not exposed | [D-G7-13] |
| S10 duplicate positions | `invalid_reference` detail at S10 (`src/reference-search.ts` lines 337-340) | Replaced by a fixed detail without positions | [D-G7-14] |
| Table name, blob column | Inputs | Never echoed; schema details already never repeat names [F] | — |
| Snapshot buffers | G7 private copies | Never exposed; references dropped before return | [D-G7-15] (zeroing) |
| Not-established details | All modules | Passed through unchanged | [D-G7-16] |

### 8.2 Limits [F]/[A]
- [F] JavaScript gives no guarantee that memory is erased: zeroing G7's own
  buffers would not reach the copies inside the page sources, the search,
  digest buffers or garbage-collected memory.
- [P] G7 logs nothing.

---

## 9. Final classification (G7-B): what exists and what is missing

**Present in Revision 3.4 or the accepted modules [F]:**
- the G7 requirements (line 692) listed in section 1;
- per-unit current/historical status and the five classes (section 4.2);
- the search's own verdict names: "complete match", "partial match", "no
  detectable 16-byte reference segment" (section 7);
- the blob-location placement labels: "entirely local", "crosses the
  local/overflow boundary", "entirely in overflow" (`src/blob-location.ts`
  line 45);
- the evidence labels for controls (section 12.3);
- D24: the real blob must have no repeated 16-byte window (line 690).

**Missing (not in any project file) [F]:**
- the Revision 6 section 1.9 final classification and the section 1.10
  categories, which are not project files and are not approved;
- final verdict names and wording (**none is proposed here**);
- what establishes that the current blob is present, or absent, and how
  section 7.4's outcomes map to it;
- how historical copies, WAL-uncommitted copies and copies beyond the valid
  prefix count;
- how partial matches count;
- how Not-established parts appear in a final verdict;
- whether and how evidence labels appear in a final result.

[D-G7-17]: G7-B needs either an approved Revision 6 section 1.9 and 1.10 in
the project, or a separate founder specification.

---

## 10. Testing, controls and resources

### 10.1 Unit tests [P] (builders only; `test/`)
- **Snapshot and same bytes:** the caller changes `mainFile`, `walBytes`,
  `wholeHash` and `windowHashes` after the call returns: no effect on the
  result. A recording seam (if [D-G7-6] approves one) shows that
  `createPageSource`, `searchReference` and the verification receive the same
  snapshot buffers and never the caller's.
- **Reference read-once:** the reference object's properties read once
  (code review, as Revision 3.4 C3, unless a test method is approved).
- **Failure order:** each G1 to G5 failure stops everything with the expected
  reason; precedence between them.
- **Failure origin:** a G5 failure is reported from G5, never from the search;
  a stubbed search reason outside the expected list is handled as a defect
  ([D-G7-7]); the pinned `NOT_ESTABLISHED_REASONS` list ([D-G7-23]).
- **Part-level failures:** each Part S failure (table not found, ambiguous,
  row not found, blob column missing, not a blob, length mismatch) with Part R
  still established; Part R `resource_exhausted` with Part S established.
- **Length:** L < 16 (G2 stop); L >= 16 with a shorter or longer blob
  (`blob_length_mismatch`); the consistency assertions.
- **Reference validation (R1-R3), one test per rule:** a non-object
  reference; each property of the wrong type; rowid outside -2^63..2^63 - 1;
  L not a safe integer, and L = 15; Lh != 32; Lwin not a multiple of 32;
  Lwin / 32 != L - 15; and `reference_exceeds_capacity` (m > 2^31), which
  needs a labelled test-only input claiming a large length, as Revision 3.4
  section 9 test 5 (ClaimedLength) did, used only for this early exit and
  never copied. In each case no allocation is attempted.
- **Rowid (section 6.1):** the `BlobLocation.rowid` and
  `ReferenceSearchResult.rowid` assertions, each exercised once by a stubbed
  inconsistent value.
- **Argument values (section 5.2 observation):** an empty `tableName` and a
  negative `blobColumn` give part-level Part S failures, as specified, until
  [D-G7-3] decides otherwise.
- **Shared memory ([D-G7-22]):** only if a guard is approved.
- **Repeated windows:** S10 handling per [D-G7-4]; the S10 detail per
  [D-G7-14].
- **Class and status checks (section 6.3):** builder inputs covering every
  row of the 6.3(a) table, including a selected frame, a superseded committed
  frame, a committed frame for a page above N, valid-uncommitted and
  beyond-prefix frames, a main page with a selected frame, a main page above
  N, the main and WAL tails; the class totals of 6.3(c) and (d); each
  "if and only if" direction exercised by a stubbed inconsistent result.
- **Streaming hash:** SHA-256 of each NIST vector equals the digest of the
  same bytes split across several `update` calls, including 1-byte pieces.
- **Verification (section 7.3):** expected values from a test helper that
  assembles the logical blob into a test-local array and hashes it whole
  and window by window (a different method from G7's streaming views):
  - placements: entirely local; crossing the local/overflow boundary;
    entirely in one overflow page; spanning several overflow pages; a blob
    whose local part is shorter than 16 bytes; a blob whose last portion is
    shorter than 16 bytes; a blob on a page selected from a WAL frame; page 1;
  - every window crossing a portion boundary is checked (windows checked = m);
  - outcomes: `verified`; `window-mismatch` from one changed byte in a test
    copy (in a single portion, and inside a crossing window); 
    `whole-hash-mismatch` from a reference whose H is deliberately wrong;
    `layout-inconsistent` for each of checks 1-10 and 12-14 using stubbed
    segments and origins, including non-safe-integer and negative values of
    `payloadStart`, `pageOffset`, `pageNumber`, b_off and origin offsets, and
    sums whose `safeAdd` returns null; `not-reconstructable` for checks 11
    and 15; `not-evaluated` when Part S fails;
  - a window spanning three or more consecutive portions (stubbed short
    portions), read correctly while the starting-portion pointer advances;
  - a zero-window situation (stubbed) is never `verified`;
  - **boundary cases:** m = 1 (L = 16, one window); a blob ending exactly at
    P; a blob starting exactly at an overflow segment's `payloadStart` (no
    local portion); a 1-byte portion; pieces that end exactly at a portion
    end; a window whose first byte is the last byte of a portion;
  - **interrupted verification (`verification-interrupted`):** using a
    test-only seam or stubbed inconsistent portions, each section 7.3 guard
    fails once: nextK, nextS, a_s <= k < e_s, windowEnd, a_j <= pos < e_j,
    each piece `fits`/`safeAdd` check, nextJ, a counter update, and the
    whole-blob checks (bounds, nextJ, `hashed` <= L, `hashed` = L). Each
    stops verification, reports the four counts as reached (including
    checked < m) and is never `verified`, `window-mismatch` or
    `whole-hash-mismatch`;
  - the section 7.1 second `traceRow` returning Not established, and
    returning a ledger with different claims: verification does not start,
    outcome `verification-interrupted`;
  - counts: (required, checked, equal, not equal) reported for every outcome
    after `not-evaluated`, with checked = equal + not equal; within-portion
    counts (withinEqual_j) only for windows that produced one piece;
  - **failed later counter update (all-or-nothing):** using a test-only seam
    that makes one `safeAdd` in the section 7.3 counter update return null,
    after at least one earlier window has been committed, once for each of:
    nextChecked; nextEqual (for an equal window); nextNotEqual (for an
    unequal window); and nextWithin_j (for an equal within-portion window,
    after nextChecked and nextEqual have been computed). Each case gives
    `verification-interrupted`; the reported counts equal the values
    committed before the failing window (none of that window's next values,
    including the ones computed successfully, is applied); checked = equal +
    not equal still holds; the sum of withinEqual_j <= equal still holds; and
    the outcome is never `verified`, `window-mismatch` or
    `whole-hash-mismatch`.
- **Reconciliation (section 7.5):** a copy of one portion placed elsewhere
  in the same unit (its hits are not attributed to the blob); each check 1-3
  exercised by a stubbed inconsistent search result.
- **Result:** frozen; no `Uint8Array` reachable from it; no hash bytes in any
  detail; table name never echoed.

### 10.2 Independent controls [P] (`controls/`)
- Fixtures: the accepted D6-A and D6-C1 fixtures, unchanged. No SQLite run.
- Oracle: the D6-C2 oracle's leaf page, overflow pages, `bodyBytes` and
  `bodySha256` (where present), plus portion offsets worked out independently
  from the raw fixture bytes (not by G7 or the search). The expected
  verification outcome comes from assembling the blob bytes in the control
  and comparing them by bytes with the reference blob; `bodySha256`, where
  the oracle has it, is compared with H. Same-author limitation carried
  forward; every Revision 3.4 and RS-2 evidence label kept, none upgraded.
- Positive cases: a selected subset of rows across local, crossing and
  overflow placements, including F1 row 2 (crossing; RS-2 C3) and the D6-C
  rows entirely in overflow.
- Negative cases: wrong table name, wrong blob column, length mismatch,
  NI-1, R6-invalid whole blobs, F7/F8 4-byte bodies (L < 16), the D1 fixture,
  and a reference for a different row of the same length (expected
  `window-mismatch` or `whole-hash-mismatch`, as the bytes dictate).
- Class and status checks (6.3) on every fixture, compared with the
  independent oracle's own unit layout.
- **Required change to an accepted file [F], [D-G7-18]:**
  `controls/reference-search.controls.test.ts` asserts that the source files
  under `controls/` are **exactly** `ALLOWED_SOURCES` (line 59; test at line
  883). A new G7 controls file makes that test fail unless its name is added
  to `ALLOWED_SOURCES`. Also, its test at line 888 requires every other
  controls source to **not contain the text** of the search module's file
  name, so the G7 controls file must import only the composition module and
  must not mention that name anywhere, including comments.
- `controls/controls.test.ts` (lines 215-235) bans control imports of the
  checksum module and the synthetic WAL builder; the G7 controls must comply.

### 10.3 Memory and hashing work (calculated only; B-AUTH deferred)
**Basis.** **No garbage collection is assumed at any point during the
call.** Calculated figures count typed-array payload bytes only. Everything
else is listed as unmeasured, and **no bounded total is claimed**, because
some categories below are unmeasured.

**(1) Caller-owned, excluded:** `mainFile` and `walBytes` (F = Lm + Lw), the
caller's `wholeHash` (32) and `windowHashes` (32m), the reference object.

**(2) Guaranteed live (reachable from G7) until G7 returns, calculated:**

| Allocation | Bytes | Source |
|---|---|---|
| G7 reference copies (R4) | 32m + 32 | Section 4.1 |
| G7 file snapshot (F3) | F | Section 4.2 |
| G7's page source: its two input copies and page 1's image | F + S | `src/page-source.ts` lines 208-209, 278 |
| **Subtotal** | **2F + 32m + 32 + S** | |

After G7 returns, only the composed result stays reachable (the search's
offset arrays, 8T, plus unmeasured objects).

**(3) May remain live (unreachable after their step, not guaranteed to be
reclaimed before G7 returns), calculated where possible:**

| Allocation | Bytes | Source |
|---|---|---|
| The search's typed arrays, including its file copies and page source | below 2F + 44m + 1,060 + 8T + 32c_max, plus S for its page source's page-1 image | Revision 3.4 section 8.3 ("If no garbage collection runs at all"; that figure excludes digests); `src/page-source.ts` line 278 |
| Part S page-image copies | S x Q, Q = the number of `bytes()` calls made by `lookupTable`, both `traceRow` runs, `locateBlob` and record decoding | Section 2; Q depends on the input (schema size, tree depth, overflow length); **no closed-form bound is given** |
| G7's verification views and working buffer | **0**: `subarray` views share the snapshot's memory, and no 16-byte working buffer is used (section 7.3) | Section 7.3 |

**(4) Digest buffers (typed arrays whose backing is not measured):**
`digest()` returns a 32-byte array per call.
- G7: m + 1 digests (m windows, 1 whole blob): 32(m + 1) payload bytes.
- The search: one digest per window scanned (at most F in total across all
  units) plus one per candidate: at most 32F + 32 x (candidates) payload
  bytes. Revision 3.4 section 8 excluded these.
- Their actual memory (pooling, backing stores, object headers) is
  **unmeasured**.

**(5) Unmeasured objects (no figure given):** `Hash` objects and their
native SHA-256 state (G7: m + 1; the search: one per window and candidate);
`subarray` view objects (G7: per window, one per piece, at most the number of
portions it spans, plus one per portion for the whole-blob hash); G7's
verification counters (three totals plus one withinEqual_j per portion, Pc in
all, held as plain numbers); the page
sources' frame lists and selections; result, unit and portion objects;
closures; garbage-collector headroom and fragmentation.

**Temporary peaks (within the figures above):** the search's S8 sort
(2F + 40m + 1,060 of its own), its offset-buffer growth (within Omega,
Revision 3.4 section 8.1), each page-image copy during Part S.

**Calculated typed-array subtotal, excluding (4) and (5):**
below 4F + 76m + 1,092 + 8T + 32c_max + S(Q + 2), with Q input-dependent.
Adding (4)'s payload bytes gives below
4F + 108m + 1,124 + 8T + 32c_max + S(Q + 2) + 32F + 32 x (candidates).
**This is not a bound on process memory:** (4)'s backing and all of (5)
are unmeasured, Q has no closed-form bound, and whether V8 reclaims memory
before refusing an allocation is unverified (Revision 3.4 section 8.3).

**Reachable peak, only if unreachable memory were reclaimed promptly (not
guaranteed):** 4F + 72m + 64 + 2S + max(1,028, Omega), plus G7's live
digests and unmeasured objects.

**Additional hashing work in G7 (estimate, not benchmarked):**
- m window digests over 16 bytes each: 16m bytes hashed, m `createHash` /
  `digest` calls, and at most (portions crossed) extra `update` calls;
- one whole-blob digest over L bytes;
- in total 16m + L = 17L - 240 bytes hashed and m + 1 digests.
- For comparison, the search computes one digest per window scanned (about F
  in total) plus at most 16F bytes of candidate hashing (Revision 3.4
  section 8.4), so G7's addition is small relative to the search when L is
  much smaller than F. No timing figure is claimed. No deadline or
  cancellation (A-D9 unresolved). [D-G7-20].

---

## 11. Decision register (all open; founder approval required)

| # | Question | Options | Draft recommendation |
|---|---|---|---|
| D-G7-1 | Split G7 into G7-A (composition, no final verdict) and G7-B (final classification)? | Split / wait for both | Split |
| D-G7-2 | Which rowid is located? | A: the reference's rowid / B: separate input plus equality check | A |
| D-G7-3 | Does G7 repeat S1-S3 before allocating? Also: should G7 check the values (not only the types) of `tableName` and `blobColumn` before allocating (section 5.2 observation)? | Yes / delegate to the search and to `lookupTable` / `locateBlob` | Yes for S1-S3; value checks: decision needed |
| D-G7-4 | Invalid references | Whole stop for every `invalid_reference` (including S10) / S10 part-level; L < 16 whole stop / structure-only | Whole stop for all |
| D-G7-5 | Call order | G7's page source before the search / the search first | Page source first |
| D-G7-6 | G7 allocation-point names for `resource_exhausted`, and an injectable allocator seam for tests (as D-AS) | Yes / no | Yes, test-only seam |
| D-G7-7 | How defects are handled. Covers: consistency-assertion failures (rowid and L/m, sections 6.1-6.2; class and status, 6.3; reconciliation, 7.5); unexpected search reasons (5.2 item 3); the section 7.1 second `traceRow` being Not established or its ledger differing; every section 7.3 failure (window loop nextK, starting pointer nextS and a_s <= k < e_s, windowEnd, a_j <= pos < e_j, `fits` and `safeAdd` piece checks, nextJ, counter updates, whole-blob bounds, nextJ and hashed = L); zero windows checked (7.4) | Throw an error / Not established with an existing reason / a new reason; in each case the composed result never reports `verified` | Decision needed; no reason invented here |
| D-G7-8 | Correlation method | Section 7.3 logical-blob verification with section 7.5 reconciliation / omit for multi-portion blobs / change the search to expose hit positions | Section 7.3 and 7.5; no module change |
| D-G7-9 | Result shape | Section 5.3 / other | Section 5.3 |
| D-G7-10 | Rowid in the result | Show / omit / show once | Show once |
| D-G7-11 | L and m in the result | Show / omit | Decision needed under SR-REF-1 |
| D-G7-12 | Offsets, page numbers, hit and verification counts | Keep / reduce | Keep |
| D-G7-13 | Ledger in the result | Expose / omit | Omit |
| D-G7-14 | S10 duplicate positions | Pass through / replace with fixed text | Replace |
| D-G7-15 | Best-effort zeroing of G7's own snapshot buffers | Yes / no (no guarantee either way) | Decision needed |
| D-G7-16 | Other Not-established details | Pass through / filter | Pass through |
| D-G7-17 | Source of the final classification (G7-B) | Approved Revision 6 §1.9/§1.10 in the project / a founder specification | Decision needed |
| D-G7-18 | Permission to add the G7 controls file to `ALLOWED_SOURCES` in the accepted RS-2 controls file | Yes / no G7 controls file | Yes |
| D-G7-19 | Names: composition function, files, and the section 7.4 outcome labels | — | Proposed in sections 7.4 and 12 |
| D-G7-20 | Accept the calculated figures (section 10.3), which give no bound on process memory, before B-AUTH, with no deadline (A-D9) | Yes / benchmark first | Decision needed |
| D-G7-21 | New `outcome.ts` reasons | None / as decided under D-G7-2, D-G7-7 | None unless required by those decisions |
| D-G7-22 | Refuse `SharedArrayBuffer`-backed inputs (section 4.1) | Refuse / accept with the stated limitation | Decision needed; not a full guarantee either way |
| D-G7-23 | Pin `NOT_ESTABLISHED_REASONS` in a G7 test as a review trigger (section 5.2) | Yes / no | Yes |
| D-G7-24 | How section 7 failures are reported: (a) are `layout-inconsistent` and `not-reconstructable` (7.4) also defects; (b) is a section 7.1 second-`traceRow`/ledger failure or a section 7.3 guard, cursor, counter or whole-blob failure reported as the proposed outcome `verification-interrupted`, as `layout-inconsistent`, or only as a defect under D-G7-7? | (a) Defect / outcome only / both; (b) `verification-interrupted` / `layout-inconsistent` / defect only | Decision needed |
| D-G7-25 | Report mismatching window indices, or counts only (7.4) | Indices / counts only | Counts only |

**Dependencies not decided here (all remain open):** D22, SR-REF-1, D9, D20,
D21, A-D9, D23, D11, D13, D2, B-AUTH, the Revision 6 recording of D24-D26,
and Revision 6 itself.

---

## 12. Proposed implementation scope (G7-A only; not authorised)

**Files (names subject to [D-G7-19]):**

| File | Change |
|---|---|
| `src/composition.ts` | New. The composition (sections 3-7), with a triple-slash reference to `src/node-crypto.d.ts` for section 7.3 |
| `src/outcome.ts` | Append reasons **only if** [D-G7-21] approves any |
| `test/composition.test.ts` | New. Section 10.1 |
| `controls/composition.controls.test.ts` | New. Section 10.2 |
| `controls/reference-search.controls.test.ts` | Add the new controls file name to `ALLOWED_SOURCES` only ([D-G7-18]) |
| `README.md` | Status, module row, section |

**Not changed:** every other accepted module (`page-source.ts`, `schema.ts`,
`ownership.ts`, `rowid-search.ts`, `overflow.ts`, `record.ts`,
`blob-location.ts`, `reference-search.ts`, ...), `src/node-crypto.d.ts`,
builders, fixtures, manifests, oracles, both tsconfig files, other
declaration files, Revision 3.4 and Revision 6.

**Command candidates (only under a separate P-F grant), from `tools/pfi-core`:**
1. `node --test "test/composition.test.ts"`
2. `node --test "test/**/*.test.ts"`
3. `node --test "controls/composition.controls.test.ts"`
4. `node --test "controls/**/*.test.ts"` (includes the RS-2 source-set check)
5. `node ../../node_modules/typescript/bin/tsc -p tsconfig.json`
6. `node ../../node_modules/typescript/bin/tsc -p controls/tsconfig.json`

**Stop rule:** on any failure, stop and report the exact command, exit code
and complete output; no repair, retry or fallback change.

**Excluded:** G7-B; real data; SQLite runs; new fixtures; benchmarks; Git;
installs; Android or device access; personal data.

---

## Changes from Revision 4
1. **Decision register (section 11):** D-G7-7 now lists every defect case the
   body refers to (sections 5.2, 6.1-6.3, 7.1, 7.3, 7.4 and 7.5); D-G7-24
   now also covers how section 7.1 and 7.3 failures are reported. D-G7-3 also
   covers value checks of `tableName` and `blobColumn` (new section 5.2
   observation). All 25 decisions remain open.
2. **Interrupted verification (section 7.4):** a new **proposed** label,
   `verification-interrupted`, for verification stopped by a section 7.1 or
   7.3 defect; its final representation depends on D-G7-7 and D-G7-24. Counts
   are defined once as (required, checked, equal, not equal) with a separate
   whole-blob hash state, for every outcome; partial results are never
   upgraded.
3. **Section 7.3:** a_j <= pos < e_j is checked before pos - a_j or
   e_j - pos is computed, so n >= 1 follows; named counters (windowsChecked,
   windowsEqual, windowsNotEqual, withinEqual_j) increased with `safeAdd`;
   "within portion j" defined as a window producing exactly one piece, from
   portion j.
4. **Section 7.5:** the equal-window count is withinEqual_j (no longer e_j,
   which is the logical portion end); the exclusion of crossing windows is
   argued from distinct pages, one-page search units and no window crossing
   a unit, not from file contiguity.
5. **Tags:** [D-G7-8] added to section 7 and to sections 7.3, 7.4 and 7.5.
6. **Precision:** `fits` requires safe-integer arguments; check 9 states
   Pc >= 1; section 6.3(c) states why its expected totals are exact.
7. **Tests (section 10.1):** boundary cases; every interrupted-verification
   path; the section 7.1 second `traceRow`/ledger check; each R1-R3 rule,
   including `reference_exceeds_capacity` with a labelled test-only input;
   the rowid assertions; argument values; counts.
8. **Change log:** the Revision 3 to 4 list (Appendix A) now includes the
   three later section 7.3 corrections made within Revision 4.
9. **Unchanged:** the design, outcome names other than the new proposed
   label, memory figures (apart from listing G7's counters as unmeasured
   objects), privacy rules, dependencies and exclusions.

## Appendix A: Changes from Revision 3 to Revision 4 (historical)
1. **Safe-coordinate validation (section 7.2):** the layout checks are
   reorganised into phases A-E (checks 1-15). Every coordinate
   (`payloadStart`, `pageOffset`, `pageNumber`, `length`, b_off, L, P, page
   origin `offset` or `dataOffset`, logical portion starts and ends, in-page
   starts, file offsets and file-range ends) must be a safe integer in its
   stated range. Every addition goes through a G7-local `safeAdd` (b_off + L,
   `pageOffset` + length, `payloadStart` + length, a_j + len_j, origin +
   in-page start, o_j + len_j), and every bound through `fits`; no unchecked
   addition precedes a comparison. Values produced by accepted modules with
   ordinary arithmetic are validated by G7 rather than assumed safe [A]. The
   `layout-inconsistent` / `not-reconstructable` distinction is kept, with
   each check assigned to one of them.
2. **SHA-256 semantics (sections 7.4 and 7.5):** `verified` is defined as all
   m logical-window digests equal to w[0..m - 1] and the whole-blob digest
   equal to H; stated as cryptographic hash verification, not proof of
   byte-for-byte identity, relying on SHA-256 collision resistance. The same
   qualification is applied to the single-portion reconciliation checks,
   whose reasoning is restated as two computations of the same digests.
   Outcome names unchanged.
3. **Window traversal (section 7.3):** separates the forward-only
   starting-portion pointer from the per-window cursor, which walks through
   any number of consecutive portions without affecting the pointer. The
   streaming `update` approach is kept; no 16-byte working buffer and no
   L-byte allocation.
4. **Cross-references and tests:** check numbers updated in sections 7.3,
   7.4 and 10.1; unit tests added for non-safe and negative coordinates, null
   `safeAdd` results, and windows spanning three or more portions.
5. **Later corrections within Revision 4 (section 7.3 only):**
   1. **Window arithmetic:** windowEnd = `safeAdd(k, 16)` (<= L); piece file
      start `safeAdd(o_j, d)`; piece file end `safeAdd(pieceStart, n)`
      (<= f_j); `fits(d, n, len_j)` and `fits(pieceStart, n, Lfile)`;
      cursor advance nextPos = `safeAdd(pos, n)` (<= windowEnd); the window
      copy offsets 32k + 32 <= 32m noted as exact.
   2. **Cursor increments:** the window loop advances with nextK =
      `safeAdd(k, 1)` (<= kLast = L - 16) and ends after kLast; the
      starting-portion pointer with nextS = `safeAdd(s, 1)` (<= Pc) and
      a_s <= k < e_s checked; the per-window cursor with nextJ =
      `safeAdd(j, 1)` (<= Pc) only while bytes remain, and 1 <= j <= Pc
      checked before access.
   3. **Whole-blob loop:** its own local index, j = 1 .. Pc, with
      1 <= j <= Pc checked before access, nextJ = `safeAdd(j, 1)` (<= Pc),
      and a running `hashed` = `safeAdd(hashed, len_j)` (<= L) that must
      equal L before `digest()`.
   In each, any failed check stops verification, never yields `verified`,
   and is left to D-G7-7 and D-G7-24.
6. **Unchanged:** all other Revision 3 content, including memory figures,
   privacy notes, open decisions (D-G7-1 to D-G7-25), dependencies and
   implementation exclusions.

## Appendix B: Changes from Revision 2 to Revision 3 (historical)
1. **Logical-blob verification (section 7.3):** replaces Revision 2's check
   of windows wholly inside one portion. Every logical window k = 0 .. L - 16
   is mapped to its pieces, read from the snapshot in order, hashed by
   streaming `update` calls and compared with w[k], including windows that
   cross portion boundaries. Revision 2's "windows that straddle two portions
   are not checkable" is withdrawn.
2. **Whole-blob hash (section 7.3):** one streaming SHA-256 over the portion
   views in payload order, compared with H, with no L-byte allocation.
3. **Layout checks (section 7.2):** explicit checks for segment order,
   contiguity, duplicates, overlap, page bounds, blob-in-payload, portion
   tiling of [0, L) with total exactly L, disjoint file ranges, and
   reconstructability; no hash is computed if any fails.
4. **Outcomes (section 7.4):** `verified` only when all m >= 1 windows are
   checked and equal and H is equal; separate `window-mismatch`,
   `whole-hash-mismatch`, `layout-inconsistent`, `not-reconstructable` and
   `not-evaluated`; counts always show windows required, checked and equal.
   These are G7-A facts, not G7-B verdicts.
5. **Reconciliation (section 7.5):** hit counts are never proof; the
   within-portion hit check, and both directions for a single-portion
   complete match; no evidence label is raised.
6. **Memory and hashing work (section 10.3):** adds G7's views and digests,
   separates calculated typed-array bytes from digest backing and unmeasured
   objects, and withdraws Revision 2's "conservative total" as a bound;
   estimates G7's added hashing as 16m + L bytes and m + 1 digests, not
   benchmarked.
7. **Register:** D-G7-7, D-G7-8, D-G7-19 and D-G7-20 updated; D-G7-24 and
   D-G7-25 added.
8. **Unchanged from Revision 2:** the non-atomic reference-copy limitation,
   page-source-first order, failure-origin handling and the
   `NOT_ESTABLISHED_REASONS` review trigger, bidirectional class and status
   checks, and every open decision.

## Appendix C: Changes from Revision 1 to Revision 2 (historical)
1. **Memory:** recalculated with no garbage collection assumed; caller-owned,
   guaranteed-live and may-remain-live allocations and temporary peaks
   separated; page-1 and Part S page-image copies added; Revision 1's lower
   peak for order 1 withdrawn.
2. **Correlation:** stated that the search exposes only hit counts and
   complete-match offsets, so a containing unit's hits do not correlate with
   a portion; Revision 1's multi-portion rule withdrawn. (Revision 2's
   replacement is itself replaced in Revision 3.)
3. **Class and status checks:** exact, bidirectional descriptor checks with
   the implementation's names; selection-entry and full class-total checks.
4. **Reference mutation:** copying is not an atomic snapshot under concurrent
   writes, including through shared backing memory; D-G7-22 added.
5. **Failure origin:** reason sets compared; inference by reason replaced by
   page-source-first order, an expected-reason list, defect handling and a
   pinned reason list (D-G7-5 recommendation changed; D-G7-23 added).
