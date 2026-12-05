# Reference search (§1.9): implementation specification, revision 3.4

**Status: planning document.** No implementation is authorised. P-D and P-F are not granted. This document does not modify Revision 6.

**What this revision is:** a decisions-only revision of Revision 3.3. It does three things:
- records confirmations C1–C3 and makes the section-level changes that follow from them;
- corrects one inconsistency so that section 13 agrees with the approved D-R7 (section 13.2);
- keeps Revision 3.3's change history as Appendix A.

No other technical content of Revision 3.3 is changed.

## Provenance
- **Source:** this revision is derived from the complete Revision 3.3 text supplied in the planning conversation in which Revision 3.3 was written. It is **not** derived from a project-file copy. A read-only search of `C:\Projects\bharat-notice` on 2026-12-01 found no copy of Revision 3.3 in the project.
- **G1, no other copy compared:** no other copy of Revision 3.3 was compared, such as one held in another conversation or tool. If such a copy exists and differs, this document follows the conversation text.
- **G2, outside references:** this document refers to material it does not contain. These remain references and are not reconstructed, so the document is not fully self-contained:
  - A1–A17 and "Revision 2, section 3";
  - the evidence report;
  - Revision 6 §1.10 and Revision 6 decision numbers (for example D2, D5 and D13).
- **G3, carried facts not re-checked:** these facts come from an earlier read-only evidence round and were not re-checked for this revision:
  - the project line numbers in sections 4.2 and 12;
  - the baseline counts in section 12.5.

## Confirmation record (2026-12-01)
| # | Decision | Confirmed wording |
|---|---|---|
| C1 | D-SEQ-A1 | **Approved.** The KMP prefix table is removed. The algorithm uses steps S1–S12, and the memory figures in sections 8.1–8.3 apply |
| C2 | Allocator contract | **Approved.** An allocator either throws or returns a genuine typed array of exactly the requested length. The core does not re-check its length |
| C3 | ClaimedLength getter counter | **Not approved.** The test class stays exactly as previously approved. The read-once rule (IL) is checked by code review only, and no getter-count instrumentation is added |

**What these confirmations do not grant:** C1–C3 are planning decisions only. They grant **no** P-D, **no** P-F, **no** implementation permission, and **no** permission to edit Revision 6.

**Step numbering (C1):** the KMP prefix table is removed, and the steps are numbered **S1–S12**:
- the scan (S12 in the earlier numbering) is **S11**;
- building the result (S13 in the earlier numbering) is **S12**.

**Notation:**
| Symbol | Meaning |
|---|---|
| S | Page size |
| Lm, Lw | Stored byte lengths of the main file and the WAL (section 3.1) |
| F | Lm + Lw |
| L | Reference length |
| m | L − 15, the number of reference windows |
| N, V, C | As defined by the accepted page source |
| T | Total complete matches |
| c_u | Complete matches in unit u |
| c_max | The largest c_u |
| K_s | Capacity of the offset scratch buffer |

---

## 1. Decisions
### 1.1 Approved planning decisions
| # | Decision |
|---|---|
| D-R6 | All window hashes must be distinct. A duplicate gives `invalid_reference`, detected at S10. **Consequence (corrected in Revision 3.3):** two complete matches never share a 16-byte window, and their starts are at least m apart. Their byte ranges **may overlap by up to 15 bytes** (section 5.3) |
| D-R7 | No numeric maximum length. The structural limit m ≤ 2³¹ and runtime allocation checks remain |
| D-R5F (Q1) | The caller supplies **one contiguous `Uint8Array` of exactly 32 × m bytes** |
| D-RS | A private `Float64Array` of offsets per unit, read through a copying accessor |
| D-LK | Binary search |
| D-FC | The search keeps its own copies of the input files |
| D-FR (Q6) | Four reasons **appended** to `src/outcome.ts`. Existing reasons are unchanged, and their §1.10 categories are approved |
| D-SEQ | **Approved with amendment D-SEQ-A1 (C1, 2026-12-01):** the prefix table is removed and the steps are S1–S12 (section 3) |
| D-AS | An internal function with an injectable allocator |
| Allocator contract (C2) | **Approved (2026-12-01):** an allocator either throws or returns a genuine typed array of exactly the requested length. The core does not re-check its length (section 2) |
| D-TD (Q2) | Provisionally the arrangement in section 10. **If a compiler command fails, stop and report the exact error. No fallback change is made** |
| D-OG | One shared offset scratch buffer, reused between units. **Revision 3.3 defines exactly when it grows:** immediately before an offset is recorded, if the unit already fills the buffer (section 5.4) |
| IL | **Input-length contract** (section 3.1): each relevant `.length` is read exactly once, stored, and used for every later validation and allocation decision. Deliberately misreported lengths are outside the production input contract and are not guaranteed to be detected |
| Q4 | A labelled test-only `Uint8Array` subclass (`ClaimedLength`) is used **only** as a test that exits early at S3. It is never copied or scanned. **There is no getter counter (C3): the class body stays exactly as approved** |
| Q5 | Controls may use labelled derived segment references of at most 271 bytes. Long whole blobs are used as intentional R6-invalid controls |
| Q7 | No counter for failed H checks. The result shape is unchanged |
| B-AUTH | Benchmarking is deferred. No performance figure is verified |

### 1.2 Accepted in principle and carried over
A1–A17 from Revision 2 still apply, narrowed by these approvals: binary search, no numeric maximum, and D-OG.

### 1.3 Confirmation status
The confirmation questions C1–C3 from Revision 3.3 are resolved (see the confirmation record). That resolves nothing else:
- **Open decisions:** the deferred decisions in section 13.1 remain open and unchanged.
- **Register entries:** the entries in section 13.2 have approved substance. Only recording them in Revision 6 is pending, and that needs separate authorisation.
- **D-TD:** remains provisional until compiler commands 5 and 6 are run under a separate P-F grant (section 10).
- **Evidence labels:** those marked conditional or unverified in section 12.3 keep those labels.

---

## 2. Public interface and internal seam (`src/reference-search.ts`, new)
```ts
export interface ReferenceInput {
  readonly rowid: bigint;            // echoed only; the search never uses it (A11)
  readonly length: number;           // L
  readonly wholeHash: Uint8Array;    // H, 32 bytes
  readonly windowHashes: Uint8Array; // w[0..m-1] contiguous, exactly 32·m bytes
}
export function searchReference(mainFile: Uint8Array, walBytes: Uint8Array | null,
  reference: ReferenceInput): Outcome<ReferenceSearchResult>;

/** @internal Test seam (D-AS); not public API; used only by test/reference-search.test.ts. */
export function searchReferenceWith(allocator: Allocator, mainFile: Uint8Array,
  walBytes: Uint8Array | null, reference: ReferenceInput): Outcome<ReferenceSearchResult>;
export type AllocationPoint = "main-copy" | "wal-copy" | "window-copy" | "whole-hash" | "sort-index"
  | "sort-scratch" | "sort-counts" | "symbols" | "offset-scratch" | "offset-scratch-grow" | "offset-final";
export interface Allocator {
  uint8(point: AllocationPoint, length: number): Uint8Array;
  int32(point: AllocationPoint, length: number): Int32Array;
  float64(point: AllocationPoint, length: number): Float64Array;
}
```
**How the seam works:**
- `searchReference` calls `searchReferenceWith(REAL_ALLOCATOR, …)`. Each real method makes exactly one typed-array constructor call.
- Every allocation in the core goes through a private `tryAllocate`, whose `try` contains only the allocator call.
- A `RangeError` becomes `resource_exhausted`, with detail `<point>: <type> of <length> elements`. Any other exception propagates.

**Allocator contract (approved, C2):**
- An allocator either throws or returns a genuine typed array of exactly the requested length.
- The core does not re-read or re-check the length of what is returned. This follows from IL: allocation decisions use stored values.
- Test allocators meet the contract by recording each call or deciding to refuse it, and otherwise delegating to the real allocator.

**Who uses it:**
- Unit tests import `searchReferenceWith` from `../src/reference-search.ts`.
- Controls import only `searchReference`, and a control check confirms that.

**What does not change:** the public signature, the result type, and every accepted module.

---

## 3. Execution order, validation and failure precedence (D-SEQ with D-SEQ-A1, approved)
The first failure decides the outcome. No failure returns a partial result.

| Step | Action | Failure |
|---|---|---|
| S1 | `mainFile instanceof Uint8Array`; `walBytes` is null or a `Uint8Array`; `reference` is a non-null object. Its four properties `rowid`, `length`, `wholeHash` and `windowHashes` are each read **once** into constants (section 3.1), and the type checks use the constants: a bigint, a number, and two `Uint8Array`s | `invalid_argument` |
| S2 | Read the stored lengths **exactly once** each: Lm, Lw (only if `walBytes` is not null), Lh and Lwin (section 3.1). Check that rowid is from −2⁶³ to 2⁶³ − 1, L is a safe integer ≥ 16, Lh = 32, Lwin mod 32 = 0, and Lwin / 32 = L − 15. Nothing is allocated and no content is read | `invalid_reference` |
| S3 | m = L − 15; m ≤ 2³¹; `safeMul(32, m)` | `reference_exceeds_capacity`. `offset_arithmetic_unsafe` cannot occur here, since 32 × 2³¹ = 2³⁶ |
| S4 | Allocate `main-copy` with length **Lm** and copy into it. If `walBytes` is not null, allocate `wal-copy` with length **Lw** (possibly 0) and copy into it | `resource_exhausted` |
| S5 | Call `createPageSource(mainCopy, walCopy)` directly | Its result is passed on unchanged; its exceptions propagate |
| S6 | Geometry, from the stored Lm and Lw (section 4.1) | `offset_arithmetic_unsafe` |
| S7 | Allocate `window-copy` (32m) and `whole-hash` (32), then copy | `resource_exhausted` |
| S8 | Allocate `sort-index` I (m), `sort-scratch` R (m) and `sort-counts` (257). Radix sort | `resource_exhausted` |
| S9 | The final order is in I, because 32 passes is an even number. Drop R and the count array | — |
| S10 | Allocate `symbols` P (m). Walk the sorted order: **the first pair of equal neighbours gives `invalid_reference` (D-R6)**. Otherwise set P[I[r]] = r | `resource_exhausted`, then `invalid_reference` |
| S11 | Scan the units in file order (sections 5.3 and 5.4) | `offset_arithmetic_unsafe`; `resource_exhausted`; `node:crypto` exceptions propagate |
| S12 | Drop the scratch buffer; build and freeze the result | — |

**Precedence:**
- **Before any allocation:** failures at S1–S3.
- **Ahead of an R6 violation:** page-source failures (S5), geometry failures (S6), and every refused allocation at S4, S7, S8 and `symbols`.
- **After an R6 violation:** everything in the scan.

### 3.1 Input-length contract (IL)
**What is read, and when.** Each value is read exactly once, stored in a constant, and never read from the caller's object again:
| Stored value | Source | Read at |
|---|---|---|
| `rowid`, `L`, `hashArg`, `windowsArg` | `reference.rowid`, `.length`, `.wholeHash`, `.windowHashes` | S1 |
| Lm | `mainFile.length` | S2 |
| Lw | `walBytes.length`, only if `walBytes` is not null | S2 |
| Lh | `hashArg.length` | S2 |
| Lwin | `windowsArg.length` | S2 |

The reference's properties are read once at S1, so that each stored length belongs to the same array that is later copied.

**Where the stored values are used.** No later step reads a caller array's `.length`.
| Use | Values |
|---|---|
| S2 validation | L, Lh, Lwin |
| S3 capacity | m = L − 15, 32m |
| S4 allocation | Lm, Lw |
| S6 geometry | Lm, Lw. Lw is also checked against `source.wal.walLength` |
| S7 allocation | 32m, 32 |
| S11 unit bounds | Lm, Lw, checked with `fits` |

**Copies:**
- After S2, each caller array is touched once more: a single copy into its own allocation at S4 or S7, using `target.set(source)`.
- The target has the stored length. For an in-contract input, the stored length equals the source's internal length, so every byte is copied exactly once.
- From then on, everything (including `createPageSource`) works only on the copies.

**The contract:**
- **Production inputs** are genuine `Uint8Array`s whose `.length` is not overridden. For these, each stored length is exact.
- **Deliberately misreported lengths** fall outside the production input contract and **are not guaranteed to be detected**. Behaviour for such inputs is unspecified. It may be:
  - a refusal at S2 or S3;
  - an exception propagated from a copy;
  - a result that does not describe the caller's bytes.

**ClaimedLength (Q4):**
- It is test-only and used **solely as the S3 early-exit case** (section 9, test 5).
- It is never passed to a call that can reach S4, so it is never copied or scanned.
- It is not exported and is not used in controls.

**Verification (C3):** the read-once rule is verified by code review against the tables above. No getter counter or other test instrumentation is used.

---

## 4. Search units, classes and status
### 4.1 Geometry (S6)
**Main file:**
- whole pages P_w = ⌊Lm/S⌋;
- `safeMul(P_w, S)` must succeed;
- tail length = Lm − P_w·S, which lies in [0, S).

The page source has already guaranteed that Lm ≥ 100.

**WAL, by `source.wal.kind`:**
- **Absent (`walBytes` is null):** Lw = 0, and there are no WAL units.
- **Empty (a zero-byte WAL):** Lw = 0, with no header, no frames and no partial tail. There are no WAL units and no WAL arithmetic.
- **With a header:** all of the following must hold, using safe arithmetic, or the result is `offset_arithmetic_unsafe`:
  - frame size = `safeAdd(24, S)`;
  - end = `safeAdd(safeAdd(32, safeMul(completeFrameCount, frameSize)), partialTailBytes)`;
  - end = Lw = `source.wal.walLength`;
  - 0 ≤ partialTailBytes < frame size;
  - C ≤ V ≤ completeFrameCount.

  These are consistency checks against the accepted contract and are expected never to fail.
- **A WAL of 1–31 bytes** never reaches S6: the page source refuses it with `wal_header_too_short`.

### 4.2 Units, in scan order
A unit of n bytes has max(0, n − 15) windows. No window crosses a unit boundary, and units do not overlap one another.

| Unit | Bytes | Class | Status |
|---|---|---|---|
| Main page p, 1 ≤ p ≤ P_w | [(p − 1)S, pS) | main file | Current if p ≤ N and p has no selected frame; otherwise historical |
| Main tail (if its length > 0) | [P_w·S, Lm) | main file | Historical |
| WAL header (with-header only) | [0, 32) | WAL header/frame metadata | Historical |
| Frame header i ≤ V | 24 bytes at 32 + (i − 1)(24 + S) | WAL header/frame metadata | Historical |
| Frame data i ≤ C | The S bytes that follow | WAL committed | Current only if the selection maps this frame's page to frame i |
| Frame data C < i ≤ V | As above | WAL valid uncommitted | Historical |
| Frame header and data, V < i ≤ complete frames | As above | WAL beyond the valid prefix | Historical |
| Partial tail (if > 0) | [Lw − tail, Lw) | WAL beyond the valid prefix | Historical |

**Where the inputs come from:**
- **Page numbers:** from `source.wal.validFrames`. Frames after V get `pageNumber: null`.
- **The selection:** from `source.selection`, searched by binary search with no allocation.
- **The main tail is reachable** through the in-header path (`db-header.ts` lines 260–265) and the WAL-commit path (`page-source.ts` lines 161–188). This is verified by code reading and by the accepted tests at `page-source.test.ts` lines 103–110 and 273–276.

---

## 5. Algorithm
### 5.1 Sorting
- **Key order:** the 32 raw digest bytes, compared as unsigned bytes, byte 0 first.
- **Sort:** set I[k] = k, then run a stable least-significant-digit counting sort, one pass per byte from 31 down to 0. The passes alternate between I and R and use the 257-entry count array.
- **Lookup:** binary search uses the same comparison.

### 5.2 Symbols and D-R6
- **R6 check:** for r from 1 to m − 1, if the window hash at I[r] equals the one at I[r − 1], the result is `invalid_reference`. The detail gives the two window positions only.
- **Symbols:** P[I[r]] = r.
- **Lookup:** binary search returns the rank r, or −1 if the digest is absent.

### 5.3 Matching with the prefix table removed (D-SEQ-A1, approved by C1); the algorithm is unchanged
**Why the prefix table is all zeros.** Under D-R6, the symbols P[0..m−1] are pairwise distinct. A non-empty proper border would need P[0] = P[j] for some j > 0. So π[k] = 0 for every k, and KMP's fallback chain always goes straight to 0.

**The transition.** For each unit, start with q = 0. Then, for each position t from 0 to n − 16:
1. **Hash the window:** d = `createHash("sha256").update(view.subarray(t, t + 16)).digest()`.
2. **Look it up:** sym = lookup(d). If sym ≥ 0, count a hit.
3. **Update the state:**
   - if sym = P[q], set q to q + 1;
   - otherwise, if sym = P[0], set q to 1;
   - otherwise, set q to 0.

   The value −1 never equals any P value.
4. **Check for a candidate,** after every transition including the restart branch. If q = m:
   1. The start is s = t − m + 1, and s + L = t + 16 ≤ n.
   2. Hash bytes [s, s + L). If the result equals H, compute the file offset `safeAdd(unitStart, s)` and record it as a complete match (section 5.4). The offset is computed before the storage step.
   3. **Then set q to 0, whether or not the whole-blob hash matched.**

   When m = 1, every hit is a candidate.

**Invariant I-q:**
1. At the start of each unit, q = 0.
2. **Before each window is processed, 0 ≤ q < m,** so P[q] in step 3 is always a valid index.
3. After step 3, 0 ≤ q ≤ m. If q = k > 0, the windows starting at positions t − k + 1 to t have the symbols P[0], …, P[k − 1]. Therefore t − k + 1 ≥ 0, and s ≥ 0 whenever k = m.
4. **After every complete candidate, q resets to 0,** whether the whole-blob hash matched or not. If computing that hash throws, the exception propagates and no state survives the call.
5. **Why it holds:**
   - If q < m before step 3, the three branches give q + 1 ≤ m, 1 ≤ m (because m ≥ 1), or 0.
   - The value m is reset to 0 in step 4 before the next window.
   - So point 2 holds again at t + 1, and at the next unit by point 1.

**Candidate separation and overlap (corrected in Revision 3.3).** Let s < s′ be the starts of two candidates in the same unit, whether their H checks passed or failed.
- **Separation:** s′ − s ≥ m.
  - Suppose 0 < s′ − s < m.
  - The window at s′ would have symbol P[0], as the first window of candidate s′.
  - It would also have symbol P[s′ − s], as a window of candidate s.
  - Those two symbols are different under D-R6, so this is impossible.
  - This argument uses only the distinct symbols. It does not depend on SHA-256 being collision-free.
- **No shared window:** the window starts of candidate s are s to s + m − 1, and those of candidate s′ begin at s′ ≥ s + m. So two complete matches never share a 16-byte window.
- **Byte overlap is possible:** candidate s covers [s, s + L) and candidate s′ starts at s′ ≥ s + L − 15. **Two complete matches can therefore overlap by up to 15 bytes.** They overlap whenever s′ − s < L.
  - **Example:** for L = 16 (m = 1) and a reference of 16 equal bytes, a run of 17 such bytes gives complete matches at s and s + 1, which overlap by 15 bytes.
- **The reset to 0 loses nothing:** no candidate can start in (s, s + m), so restarting from q = 0 at window s + m is enough. A candidate at exactly s + m is found.
- **Across units:** units are disjoint byte ranges and no candidate crosses a unit. Matches in different units never overlap.
- **The algorithm itself is unchanged.**

**Bound on whole-blob hashing (16F bytes, unchanged; re-derived in Revision 3.3).** In a unit of n ≥ L bytes:
1. Candidate starts lie in [0, n − L] and are at least m apart.
2. So there are at most ⌊(n − L)/m⌋ + 1 ≤ (n − L + m)/m = (n − 15)/m candidates.
3. Each candidate hashes L bytes, so the total is at most L(n − 15)/m = (L/(L − 15))·(n − 15).
4. Since L ≥ 16, L/(L − 15) ≤ 16, with equality at L = 16.
5. So a unit's whole-blob hashing is at most 16(n − 15), which is 16 × the unit's windows.

Units with n < L have no candidates. Summed over all units, whole-blob hashing is at most 16 × the total windows, which is ≤ 16F.

**Consequences:**
- Complete matches never share a 16-byte window. Their starts are at least m apart, and they may overlap by up to 15 bytes.
- Separate matches, overlapping or not, are each reported.
- Whole-blob checks total at most 16F bytes.
- A failed H check after every window matched counts only as a partial match, with no counter (Q7).

### 5.4 Offset storage (D-OG); growth defined exactly in Revision 3.3
**State:**
- the scratch buffer, which is absent until the first complete match of the whole search;
- its capacity K_s;
- the current unit's count k, which is set to 0 at the start of each unit.

**To record an offset o in the current unit (after its `safeAdd` succeeded):**
1. **If there is no scratch buffer yet** (the first complete match of the whole search, so k = 0): allocate `offset-scratch` with capacity 1, giving K_s = 1.
2. **Otherwise, if k = K_s,** meaning the current unit already holds k offsets in a buffer of capacity k, grow **immediately before recording**:
   1. allocate `offset-scratch-grow` with capacity 2k;
   2. copy the existing k entries;
   3. drop the old buffer;
   4. K_s becomes 2k.
3. **Write o at index k,** then add 1 to k.

**Growth happens only when another offset must be recorded.** So after a unit with c offsets, K_s is the larger of its previous value and the smallest power of two ≥ c. Equivalently, K_s is the smallest power of two that is at least the largest c_u seen so far. For c_max ≥ 2 that is at most 2c_max − 2.

**At the end of a unit with k > 0:**
1. allocate `offset-final` with length k;
2. copy from the scratch buffer;
3. **keep the scratch buffer.** The next unit starts again at k = 0 and writes from index 0, so earlier entries are never read.

**At S12:** drop the scratch buffer.

**Units with hits but no complete match** get no offset array.

**Offsets within a unit** are recorded in scan order. They are strictly ascending, with consecutive offsets at least m apart (section 5.3).

---

## 6. Safe arithmetic (A12)
These helpers are private to the module:
- `safeMul` and `safeAdd` return null unless the result is a safe integer.
- `fits(offset, length, total)` holds when offset ≥ 0, length ≥ 0, offset ≤ total and length ≤ total − offset.

They are used at:
- **S3:** 32m.
- **S6:** all geometry.
- **S11:** each unit's start and length (checked with `fits` against the stored Lm or Lw), window and candidate ranges, and file offsets.

Any failure gives `offset_arithmetic_unsafe`, with numbers only.

---

## 7. Result shape (unchanged, frozen, never contains bytes)
```ts
type SearchClass = "main file" | "WAL header/frame metadata" | "WAL committed" | "WAL valid uncommitted" | "WAL beyond the valid prefix";
interface ClassSummary { class; unitsScanned; unitsWithHits; unitsWithoutHits; windowsScanned; hits; completeMatches; currentCompleteMatches }
interface UnitWithHits {
  file: "main" | "wal"; kind: "main-page" | "main-tail" | "wal-header" | "frame-header" | "frame-data" | "wal-partial-tail";
  pageNumber: number | null; frameIndex: number | null; fileOffset: number; length: number;
  class: SearchClass; status: "current" | "historical"; windowsScanned: number; hits: number;
  verdict: "complete" | "partial"; completeMatchCount: number;
  completeMatchOffsets(): Float64Array; // new copy on each call; strictly ascending file offsets, consecutive ones ≥ m apart
}
interface ReferenceSearchResult {
  rowid: bigint; referenceLength: number; windowCount: number;
  verdict: "complete match" | "partial match" | "no detectable 16-byte reference segment";
  classes: readonly ClassSummary[];       // five, fixed order
  unitsWithHits: readonly UnitWithHits[]; // file order
}
```
**Invariants:**
- For each class, `unitsScanned` = `unitsWithHits` + `unitsWithoutHits`.
- The overall verdict is "complete match" if any unit is complete; otherwise "partial match" if there is any hit; otherwise "no detectable 16-byte reference segment".
- Offsets may describe byte ranges that overlap by up to 15 bytes.

---

## 8. Memory accounting (binary search, D-FC, D-OG, D-SEQ-A1 approved)
**What is counted:** live allocations, meaning typed arrays reachable from the search or its result, plus the page source's copies. This is a calculated bound, not a guarantee about process memory.

**What is excluded:**
- **Caller-owned:** the caller's buffers and accessor copies.
- **V8 objects (unmeasured):** the page source's frame list and selection, unit and result objects, views, `Hash` objects and digests, garbage-collector headroom, and fragmentation.

### 8.1 Offset term Ω (re-checked against section 5.4's exact growth rule; unchanged)
T_b is the number of complete matches in earlier units, so T_b ≤ T − c_u.

| Moment | Live offset bytes |
|---|---|
| Growth in unit u, while the old buffer (k entries, capacity k) and the new one (capacity 2k) are both live | 8T_b + 8k + 16k = 8T_b + 24k. Growth happens only before recording another offset, so k ≤ c_u − 1. **At most 8(T − c_u) + 24(c_u − 1) ≤ 8T + 16c_max − 24** |
| Recording an offset | No allocation |
| Finalising unit u (scratch plus the new final array) | 8T_b + 8K_s + 8c_u. **At most 8T + 8K_s** |
| Between units, and after the last unit until S12 | 8T_b + 8K_s, at most 8T + 8K_s |

**Capacity bound:** K_s = 1 if c_max = 1. If c_max ≥ 2, K_s is at most the smallest power of two ≥ c_max, which is ≤ 2c_max − 2.

**Ω:**
- Ω = 0 if T = 0.
- Ω = 8T + 8 if c_max = 1.
- **Ω = 8T + 16c_max − 16 if c_max ≥ 2.** This is reached at finalisation or after it. Growth always stays lower.

These formulas hold unchanged under the exact growth rule.

### 8.2 Step by step
| After | Total live |
|---|---|
| S4 | F |
| S5 | 2F |
| S7 | 2F + 32m + 32 |
| S8 | **2F + 40m + 1,060** |
| S9 | 2F + 36m + 32 |
| S10 | 2F + 40m + 32 |
| S11 (scan) | **2F + 40m + 32 + Ω** |
| S12 | 2F + 40m + 32 + 8T until the function returns. Afterwards only the result's 8T stays reachable |

**Peak: 2F + 40m + 32 + max(1,028, Ω).**

### 8.3 Released but not yet reclaimed
| Source | Bytes |
|---|---|
| R and the count array, after S9 | 4m + 1,028 |
| Superseded scratch buffers during S11 (capacities 1, 2, …, K_s/2) | 8(K_s − 1) < 16c_max |
| All scratch buffers after S12 | 8(2K_s − 1) < 32c_max |
| `node:crypto` objects | Unmeasured |

If no garbage collection runs at all, total allocation stays below 2F + 44m + 1,060 + 8T + 32c_max.

**Unverified:** whether V8 collects garbage before refusing a typed-array allocation.

### 8.4 Speed
- about F window hashes;
- O(F log m) lookups;
- at most 16F bytes of whole-blob checks (section 5.3).

All of these are unverified until B-AUTH.

---

## 9. Allocation points and D-AS tests
**The 11 points:** `main-copy`, `wal-copy`, `window-copy`, `whole-hash`, `sort-index`, `sort-scratch`, `sort-counts`, `symbols`, `offset-scratch`, `offset-scratch-grow` and `offset-final`.

**Every refusal test checks** for `resource_exhausted` with the point named in the detail, and that no result is returned.

### Test 1: one refusal at each point
`wal-copy` is tested with a zero-byte WAL as well as a non-empty one.

### Test 2: precedence with a duplicate reference
- A refusal at `sort-index`, `sort-scratch`, `sort-counts` or `symbols` gives `resource_exhausted`.
- With no refusal, the result is `invalid_reference`. The recording allocator shows that no offset allocation was attempted.

### Test 3: shared scratch reuse
This uses a recording allocator and a synthetic main file. Test-local copies of the reference blob are written into pages 2, 3 and 4, at least L apart, so this test's copies do not overlap. These steps follow from section 5.4's exact rule:

| Unit | Matches | Offset 1 | Offset 2 | Offset 3 | Offset 4 | Offset 5 | End of unit |
|---|---|---|---|---|---|---|---|
| A | c = 3 | `offset-scratch` (capacity 1) | k = 1 = K_s, so grow to 2 | k = 2 = K_s, so grow to 4 | — | — | `offset-final(3)` |
| B | c = 2 | k = 0 < 4, so record | k = 1 < 4, so record | — | — | — | `offset-final(2)`, no scratch allocation |
| C | c = 5 | k = 0, record | k = 1, record | k = 2, record | k = 3, record | k = 4 = K_s, so grow to 8 (**growth in a later unit**) | `offset-final(5)` |

**Expected allocation sequence:**
1. `offset-scratch`, once;
2. `offset-scratch-grow`, twice (unit A);
3. `offset-final` (A);
4. `offset-final` (B);
5. `offset-scratch-grow`, once (unit C);
6. `offset-final` (C).

**Contents:** B's and C's offsets are exactly their own, with nothing left over from A.

**Refusals,** each giving `resource_exhausted` and no result:
- at unit C's growth, before its fifth offset is recorded, while A's and B's final arrays exist;
- at unit B's `offset-final`, while A's final array exists.

### Test 4: narrowness
An allocator that throws a `TypeError` lets it propagate.

### Test 5: Q4, `reference_exceeds_capacity` (S3 early exit only)
- **The input:** the labelled **test-only** subclass `class ClaimedLength extends Uint8Array { get length() { return 32 * (2 ** 31 + 1); } }`, built with `super(0)`, with L = 2³¹ + 16. That L is a safe integer, and m = 2³¹ + 1 > 2³¹.
- **The path:** S1 passes (it is a `Uint8Array`), S2 passes (the claimed length matches), and S3 refuses.
- **What the test asserts:**
  - the reason;
  - **zero allocator calls**, so no copy was attempted;
  - that S3 takes precedence over a deliberately invalid main file.
- **Scope:** this is the subclass's only use. It is never used in a test that can reach S4, so it is never copied or scanned, and it is not used in controls.
- **Why it is test-only:** it breaks the typed-array contract and allocates none of the 2³⁶ bytes it claims. It exists only because a genuine array that size cannot be allocated in a test.
- **No getter counter (C3):** the test does not count getter calls. The read-once rule is checked by code review (section 3.1).

**Not testable through the seam:** allocations inside `createPageSource` and `node:crypto`, and V8 running out of heap.

---

## 10. D-TD: type declarations (provisional, Q2)
**The constraints:**
- `tsconfig.json` includes `src` and `test`, so a declaration in `src` is also visible to `test/`. The tests need it there anyway, for NIST test vectors and for building references.
- `controls/tsconfig.json` type-checks any `src` file a control imports.
- The existing `node:crypto` declaration there offers only `digest("hex"): string`.

**The arrangement, with no change to existing files:**
- **`src/node-crypto.d.ts`** declares only `createHash(algorithm: "sha256"): Hash`, `update(data: Uint8Array): Hash` and `digest(): Uint8Array`.
- **`src/reference-search.ts`** starts with `/// <reference path="./node-crypto.d.ts" />`.

**In the controls program:**
- The two ambient declarations of `node:crypto` are expected to merge, because ambient-module members are always exported. The result would be one added `digest()` overload there.
- **This is unverified.**

**Stop rule:** if command 5 or 6 exits non-zero or reports any diagnostic:
- **Stop immediately and report the exact error:** the command as run, its exit code, and the complete compiler output, verbatim.
- **Make no fallback change.** In particular:
  - do not extend `controls/node-builtins.d.ts`;
  - do not add a separate tsconfig, or any other tsconfig;
  - do not use a local type assertion;
  - do not edit `src/node-crypto.d.ts`, the triple-slash reference, or any other file to work around the error;
  - do not retry, re-run, or run additional checks.
- **Any alternative must be proposed separately for approval,** as its own planning item. This specification names no fallback as an available option.

---

## 11. Proposed Revision 6 wording (not applied)
**This section is proposal wording only.** Revision 6 and its decision register, including D24–D26, are untouched by this document. Any change to Revision 6 needs separate authorisation.

**§1.9, Reference:**
> The rowid (a signed 64-bit integer), the length L (an integer, at least 16), the whole-blob SHA-256 H (32 bytes), and the SHA-256 w[k] of every 16-byte window for k = 0 to L − 16, given as one contiguous byte string of exactly 32 × (L − 15) bytes. No two window hashes may be equal. No copy of the blob is kept. A reference that does not satisfy these conditions is invalid.

**Classes, Search units, Current or historical, Hits and complete matches, Prerequisite:** as in Revision 2, section 3.

**"Complete match" adds (corrected in Revision 3.3):**
> Because window hashes are distinct, two complete matches in the same search unit never share a 16-byte window: their starting offsets differ by at least L − 15 bytes. Their byte ranges may therefore overlap by up to 15 bytes. Every complete match is reported separately, including overlapping ones.

**§1.10 additions:**
- a calculated offset or bound that can't be represented exactly or doesn't lie within its file;
- a reference exceeding the inspector's structural capacity (more than 2³¹ windows);
- an allocation refused by the runtime (a resource limit).

**Register (proposed wording only):**
- **D24, reference uniqueness (R6):** approved. Consequence: complete matches share no window, and may overlap by up to 15 bytes.
- **D25, reference maximum (R7):** no numeric maximum. The structural limit of 2³¹ and runtime checks apply.
- **D26, search storage and lookup:** D-RS (c), D-LK (a), D-OG (with section 5.4's growth rule), and D-SEQ-A1 (approved, C1).

---

## 12. The future implementation stage
### 12.1 Files
| File | Change |
|---|---|
| `src/reference-search.ts` | New |
| `src/node-crypto.d.ts` | New |
| `src/outcome.ts` | **Append** `invalid_reference`, `offset_arithmetic_unsafe`, `reference_exceeds_capacity` and `resource_exhausted`, with comments. Existing reasons are unchanged |
| `test/reference-search.test.ts` | New |
| `controls/reference-search.controls.test.ts` | New. `controls/tsconfig.json` already includes `.` |
| `README.md` | Status and a section. Its wording on complete matches follows section 11 (no shared window, overlap of up to 15 bytes) |

**Builders are unchanged.** Tests make labelled edits to their own copies only.

### 12.2 Unit tests
**Inputs and setup:**
- SHA-256 against NIST test vectors.
- Each rule in S1–S3, including the Q4 subclass, used only as the S3 early-exit case.
- Copying: changing the caller's inputs after the call has no effect.
- The full precedence chain in section 3.
- **S6:**
  - an absent WAL;
  - a zero-byte WAL (no WAL units, and zero WAL counts in every class);
  - a WAL with a header (frames and a partial tail).
- **Units, classes and status** for:
  - committed, uncommitted and beyond-prefix frames;
  - frames for pages above N, and redundant main-file copies.

**Matching:**
- one hit per position;
- m = 1 (L = 16): every hit is a candidate, including through the restart branch;
- the state transition, including a restart at P[0] after a mismatch (for example windows w0 w1 w0 w1 w2 …);
- separate matches that do not overlap, including two adjacent copies at s and s + L;
- **overlapping complete matches (Revision 3.3):**
  1. **L = 16, constant bytes.** The reference is 16 equal bytes, so m = 1 and R6 holds trivially. A run of 16 + r such bytes gives r + 1 complete matches at consecutive offsets, each overlapping the next by 15 bytes.
  2. **The minimum separation for m > 1.** L = 31, with first 15 bytes equal to last 15 bytes. The bytes are x0..x14, y, x0..x14, with the xᵢ pairwise distinct and y different from every xᵢ. The test confirms by bytes that all 16 windows are distinct. Two occurrences at s and s + 16 = s + m overlap by 15 bytes, and both must be reported at offsets s and s + 16.
- a blob split across units;
- H wrong while every window matches, giving a partial match.

**Checks on the result:**
- **Result:** the invariants; the offset contract, including the ≥ m spacing of consecutive offsets within a unit; the frozen result; and no bytes anywhere.
- **Allocation:** everything in section 9.
- **Expected values:** a brute-force byte-equality helper in the test. It checks **every start position independently** and never skips ahead after a match, so overlapping occurrences are counted.

**Invariant I-q** has no separately observable effect in the result: Q7 means there is no failed-H counter. It holds by construction (section 5.3). The tests above cover its observable consequences only, including the reset at s + m in overlapping test 2. No test claims to observe the reset directly.

**T-TAIL tests** (their test-local references have distinct windows):

| Test | Input | Expected | Status |
|---|---|---|---|
| T-TAIL-0 | `buildMainFile({ inHeaderDatabaseSize: 0, extraBytes: t })`, no WAL | `file_length_not_page_multiple`: Not established, no hits | Verified path |
| T-TAIL-1 | `buildMainFile({ pages, extraBytes: t })`, with the default in-header size and counters | A tail unit at pages·S, historical | Verified path |
| T-TAIL-2 | `buildMainFile({ pages: k, extraBytes: t })` + `buildWal({ pageSize: S, frames: [{ pageNumber: 2, commitSize }] })` | A tail unit at k·S | Verified path |
| T-TAIL-3 | `buildPage1(spec).slice(0, len)` with 100 ≤ len < S (a labelled cut); a WAL frame for page 1 with `data: buildPage1(spec)` | One tail unit [0, len), and no page units. Uses D2's behaviour as implemented, without approving it | Conditional: no accepted test exercises this path |

- **Tail contents:** the tail is filled with `0xcd`, so the test writes a reference segment into its own copy.
- **Preconditions:** each test first asserts what the page source returns.

### 12.3 Controls: the independent oracle
**Method:** the oracle uses no search code and no SHA-256 for matching. It works out:
- **Geometry** from the raw bytes.
- **V_salt:** the number of leading frames whose salts match the header.
- **N:** SQLite's page count.
- **C:** from the provenance table below.
- **Hits:** byte-level 16-byte keys at every position of every unit.
- **Complete matches:** byte-for-byte equality with the reference, tested at **every start position independently**. The oracle never skips ahead after a match, so occurrences overlapping by up to 15 bytes are all counted (Revision 3.3).

**What is compared:**
- every unit's and every class's figures, and the verdict;
- V_salt against the page source's V;
- C_oracle against the page source's C.

**Separation check (Revision 3.3):** the control asserts that consecutive complete-match offsets within a unit differ by at least m. This is the D-R6 consequence. The control does **not** assert that matches are free of overlap.

**Provenance, exactly as in the evidence report:**

| Fixtures | Evidence | Label |
|---|---|---|
| D6-A `wal-committed-4096`/`-1024`, `wal-repeated-versions`, `wal-after-passive-checkpoint`, `wal-after-reset`, `wal-uncommitted-tail` | C from SQLite's PASSIVE `log`; C/V asserted by the existing controls (16/16, 38/38, 6/6, 10/10, 1/1, 6/61) | **Verified** (SQLite 3.54.1 output) |
| D6-A checksum rule | Real checksums accepted. The derived in-memory controls follow Revision 6's rule (D5); SQLite never ran on the changed bytes | **Verified for the parser against that rule only** |
| C-F5 `d6c-overflow-wal-uncommitted` | C = 19 from a measured length plus the generator's sequence; D6-C2 confirms commit size 17 | **C conditional; V = 307 unverified** |
| C-F1/F6/F8/F10 | C = 70/3/289/134 (the last frame), from generator facts and SQLite's WAL design; D6-C2's SQLite sees the last transaction's rows | **Conditional; V unverified** |
| DELETE-mode, empty and D1 fixtures | No C needed | Verified |

**The three reference categories:**

Both generators produce blob byte j as (c + 17j) mod 256, so windows starting at j and j′ are equal exactly when j ≡ j′ (mod 256).
1. **Valid whole-blob references:** whole blobs with 16 ≤ L ≤ 271. Every window start lies in [0, 255], so every window is distinct.
   - **D6-A:** `wal-repeated-versions` (200 bytes) and `wal-after-reset` row 31 (100).
   - **D6-C:** F1 rows 8 (64) and 10 (100); F2 rows 7 and 9; F3 rows 7 and 8 (40); F4 row 4; F6 (16 each); F9 and F10/F11 (100).
2. **Valid derived segment references,** labelled: contiguous ranges of at most 271 bytes inside a single blob. Examples include a segment straddling the local/overflow boundary, or one inside F5's uncommitted rows.
   - The test computes H and w[k] from the segment.
   - **The segment inherits its parent blob's label.**
3. **Intentionally invalid references:**
   - whole blobs of 272 bytes or more (for example 500, 700, 1,000, 3,000, 5,000 and 20,000 bytes) are **R6-invalid and expect `invalid_reference` at S10**;
   - F7 and F8 bodies of 4 bytes **expect `invalid_reference` at S2**.

**Rules for every reference:**
- **The oracle checks windows by bytes before use.**
  - For categories 1 and 2, the set of distinct 16-byte keys must have size m, or the control fails.
  - For category 3, the oracle must find a duplicate, which confirms the expected invalidity independently.
- **A never-inserted reference** is built by the test with distinct windows. Its expected hits are computed, not assumed to be zero.
- **Cross-row hits are expected,** because every row comes from the same arithmetic family. Tier 1 expectations are stated as "includes".
- **Expected complete matches** in fixtures are whatever the oracle's position-by-position comparison finds. No expectation assumes that matches do not overlap.

**Where the reference bytes come from:**
- **D6-C current rows:** the generator's formula, whose hash equals SQLite's `bodySha256` (D6-C2). **Verified.**
- **D6-A rows:** the formula is reproduced in the control and cross-checked against bytes from the accepted record and chain code, with no SQLite hash. **Conditional.**
- **F5's uncommitted rows:** a generator fact only.

**Oracle limitations:**
1. It assumes no SHA-256 collisions.
2. V_salt only checks consistency with the parser's checksum rule.
3. C's provenance varies, as shown in the table.
4. The oracle has the same author as the search; its independence comes from using a different method.
5. D6-A reference bytes are conditional.
6. Only SQLite 3.54.1 is covered.

**Reporting:** the summary prints the verified or conditional label for each fixture and each reference.

### 12.4 Command candidates
These run from `tools/pfi-core`, only once P-F is granted:
1. `node --test "test/reference-search.test.ts"`
2. `node --test "test/**/*.test.ts"`
3. `node --test "controls/reference-search.controls.test.ts"`
4. `node --test "controls/**/*.test.ts"`
5. `node ../../node_modules/typescript/bin/tsc -p tsconfig.json`
6. `node ../../node_modules/typescript/bin/tsc -p controls/tsconfig.json`

### 12.5 Acceptance criteria
- All six commands exit with code 0, and nothing fails: the existing 407 unit tests in 90 suites and 225 control checks in 81 suites, plus the new ones.
- The oracle agrees for every fixture and reference, with labels.
- Every reference has the expected window status.
- All 11 allocation points are tested, including the scratch-reuse sequence.
- Overlapping complete matches are reported (section 12.2).
- No result contains bytes.
- Code review records that each value in the section 3.1 tables is read exactly once. This is not verified by any test (C3).
- None of the exclusions below is breached.

**On any failure:** stop immediately and report the exact command, exit code and complete output, verbatim. Do not repair, retry, re-run, run additional checks, or make any fallback change (section 10).

### 12.6 Exclusions
**Not changed:**
- `page-source.ts`, `db-header.ts`, `wal.ts`, `wal-checksum.ts` and every other accepted module, apart from the additive `outcome.ts` change;
- the builders, fixtures, manifests and oracles;
- the existing controls;
- both tsconfig files, `node-builtins.d.ts` and `node-test.d.ts`;
- Revision 6.

**Not done:** no SQLite execution, no new fixtures, no benchmark, no Git, no installs, no Android or device access, and no personal data.

---

## 13. Deferred and unaffected decisions
### 13.1 Deferred decisions (open, unchanged)
- **D22:** the real table, column and reference source. Under D24, the real blob must have no repeated 16-byte window.
- **D23 and D11:** the WAL checksum rule, and Android.
- **G7:** combining results, presenting Not-established parts, checking that the blob location's L equals the reference's L, and ensuring every part comes from the same bytes.
- **D9, D20 and D21:** file-set stability and scan time.
- **D13:** the SHM file is never searched.
- **D2:** T-TAIL-3 uses the current implementation without approving it.
- **D18 and D3:** unaffected.
- **B-AUTH:** benchmarking.
- **All other register decisions:** unchanged.

### 13.2 Register entries pending in Revision 6 (substance approved; not open decisions)
- **D24, reference uniqueness:** its substance is the approved D-R6.
- **D25, reference maximum:** its substance is the approved D-R7. **There is no numeric maximum length.** The structural limit m ≤ 2³¹ and runtime allocation checks apply.
  - Revision 3.3 listed "D25: the numeric maximum reference length" among the deferred decisions. That entry contradicted the approved D-R7 and section 11, and is corrected here. **No new decision is made.**
  - D25 is not a separate open decision. Only its recording in Revision 6 is pending.
- **D26, search storage and lookup:** its substance is the approved D-RS (c), D-LK (a), D-OG and D-SEQ-A1 (C1).

Recording D24–D26 in Revision 6 needs separate authorisation (section 11).

---

## 14. Consistency check
| Area | Result |
|---|---|
| D-R6 timing | Checked at S10, after `symbols`. Nothing that could fail in the scan comes before it. The precedence tests match section 3 |
| Overlap (Revision 3.3) | Every statement says that complete matches share no window, start at least m apart, and may overlap by up to 15 bytes: sections 1.1, 5.3, 7, 11, 12.1, 12.2, 12.3 and 12.5. No operative text in sections 1–14 claims that matches never overlap. Appendix A quotes superseded wording only as history. The algorithm is unchanged |
| 16F bound | Re-derived from candidate separation: at most (n − 15)/m candidates per unit, times L, and L/(L − 15) ≤ 16. Total ≤ 16 × windows ≤ 16F |
| IL | Each length is read once (S1–S2). All later validation and allocation use stored values. Each caller array is touched only by one copy. ClaimedLength exits at S3 with zero allocator calls. The read-once rule is checked by code review only (C3) |
| Invariant I-q | 0 ≤ q < m before every window. The reset to 0 after every candidate is unconditional and, given the separation, loses no match |
| D-OG growth (Revision 3.3) | Growth happens immediately before recording, only when k = K_s: allocate 2k, copy k, drop the old buffer, record. Test 3's sequence and the bounds in section 8.1 were re-checked under this rule and are unchanged |
| Bounds | Growth is at most 8T + 16c_max − 24, below finalisation's 8T + 16c_max − 16. Unreachable memory is stated separately |
| Prefix table (C1) | No operational prefix-table allocation or computation remains in the approved S1–S12 algorithm |
| D-AS coverage | The 11 points match the allocations at S4–S11 |
| Allocator contract | Approved (C2). The text is unchanged |
| D-R7 / D25 | Sections 1.1, 11 and 13.2 agree: no numeric maximum length, with the structural limit and runtime checks. D25 is not an open decision; only its Revision 6 recording is pending |
| D-TD | Provisional. On failure, stop and report the exact error, with no fallback change |
| Evidence labels | Unchanged |
| Revision 6 | Untouched. Section 11 is proposal wording only |

---

## Changes from Revision 3.3
1. **Header:**
   - The per-round status lines are replaced by a document status.
   - Added a **Provenance** section covering the source, G1, G2 and G3.
   - Added the **confirmation record** for C1–C3 (2026-12-01). It states that C1–C3 grant no P-D, no P-F, no implementation permission and no Revision 6 editing permission.
   - The conditional step-numbering paragraph is replaced by the approved S1–S12 numbering.
2. **Section 1.1:**
   - The D-SEQ row is now "approved with D-SEQ-A1 (C1)".
   - Added an allocator contract row (C2).
   - The Q4 row records that there is no getter counter (C3).
3. **Section 1.3:** records that C1–C3 are resolved; that the deferred decisions in section 13.1 remain open; that the section 13.2 entries are pending only for Revision 6; that D-TD remains provisional; and that the evidence labels keep their status.
4. **Section 2:** the allocator contract heading is now "approved, C2". The contract text is unchanged.
5. **Section 3:** the heading is now "D-SEQ-A1, approved".
6. **Section 3.1:** added a verification paragraph: code review only (C3).
7. **Section 5.3:** the heading is now "approved by C1".
8. **Section 8:** the heading is now "approved". The alternative figures for an unconfirmed D-SEQ-A1 are removed from section 8.4, which is renamed **Speed** with its content unchanged.
9. **Section 9, test 5:** added the C3 sentence.
10. **Section 11:** added a statement that Revision 6 and its D24–D26 register are untouched; the register is labelled "proposed wording only"; D26 now reads "D-SEQ-A1 (approved, C1)".
11. **Section 12.5:** added the code-review criterion.
12. **Section 13:**
    - Split into **13.1**, the open deferred decisions (unchanged apart from removing the D25 line), and **13.2**, the register entries D24–D26 pending recording in Revision 6.
    - The D25 entry is corrected to match the approved D-R7, and no new decision is made.
13. **Section 14:**
    - The prefix-table row uses the confirmed wording.
    - The allocator contract row now reads "approved".
    - The IL row adds code review.
    - The overlap row now says "no operative text in sections 1–14", because Appendix A quotes superseded wording.
    - Added the D-R7/D25 and Revision 6 rows.
14. **Closing sections:** Revision 3.3's remaining questions are replaced by "Open items" (they are answered in the confirmation record). Revision 3.3's change history from Revision 3.2 is kept verbatim as **Appendix A**.

## Open items
- No confirmation questions remain from Revision 3.3.
- The deferred decisions in section 13.1 remain open, and D-TD remains provisional.
- Recording D24–D26 in Revision 6 needs separate authorisation.
- No implementation is authorised. P-D and P-F are not granted.

---

## Appendix A: Revision 3.3 change history from Revision 3.2 (historical, verbatim)
This appendix reproduces, unchanged, the "Exact changes from Revision 3.2" section of Revision 3.3.
- It was addressed to the founder ("your item"), and its section references are to Revision 3.3.
- Statements in it about items awaiting confirmation are superseded by the confirmation record.
- Quoted superseded wording in it, such as "Complete matches cannot overlap", is history, not operative text.

> **1. Overlap correction (your item 1):**
> - **Section 1.1, D-R6 row:** added the corrected consequence: no shared window, starts at least m apart, possible overlap of up to 15 bytes.
> - **Section 5.3:**
>   - The heading now notes the algorithm is unchanged.
>   - Added **"Candidate separation and overlap"**:
>     - a proof that candidate starts are at least m apart, using only distinct symbols;
>     - no shared window;
>     - possible overlap of up to 15 bytes, with an L = 16 example;
>     - the reset to 0 loses nothing;
>     - units never overlap one another.
>   - Added a re-derivation of the 16F whole-blob hashing bound: at most (n − 15)/m candidates per unit, times L, and L/(L − 15) ≤ 16. This gives at most 16 × windows ≤ 16F.
>   - "Consequences" now reads: "Complete matches never share a 16-byte window. Their starts are at least m apart, and they may overlap by up to 15 bytes." Revision 3.2's "Complete matches cannot overlap" is removed.
>   - Point 4 of the transition now says the file offset is computed before the storage step.
> - **Section 4.2:** states that units do not overlap one another.
> - **Section 7:** the offset comment adds "consecutive ones ≥ m apart". Added the invariant that offsets may describe ranges overlapping by up to 15 bytes.
> - **Section 8.4:** the speed line now cites section 5.3 for the 16F bound.
> - **Section 11:**
>   - The "Complete match" wording is replaced: no shared window, starts at least L − 15 apart, overlap of up to 15 bytes, every match reported separately.
>   - D24 now carries the consequence.
>   - D26 now names the growth rule.
> - **Section 12.1:** the README row now says its wording follows section 11.
> - **Section 12.2:**
>   - added two overlap tests: the L = 16 constant-byte run, and L = 31 with a 15-byte border at separation m;
>   - the offset contract now includes the ≥ m spacing;
>   - the brute-force helper checks every start position independently;
>   - the I-q note now cites overlap test 2.
> - **Section 12.3:**
>   - the oracle tests every start position independently and never skips ahead after a match;
>   - added the separation check, with no assertion that matches are overlap-free;
>   - expectations never assume non-overlap.
> - **Section 12.5:** added "Overlapping complete matches are reported".
> - **Section 14:** added the Overlap and 16F rows.
>
> **2. Offset-buffer growth (your item 2):**
> - **Section 5.4:** rewritten as an exact procedure. For each offset:
>   - if there is no scratch buffer, allocate one with capacity 1;
>   - otherwise, if k = K_s, allocate 2k, copy k entries and drop the old buffer;
>   - then write the offset at index k.
>
>   It also states that K_s is the smallest power of two that is at least the largest c_u seen so far (≤ 2c_max − 2 when c_max ≥ 2), and that offsets within a unit are at least m apart.
> - **Section 1.1, D-OG row:** notes the exact rule.
> - **Section 8.1:** re-checked under the exact rule:
>   - growth gives 8T_b + 24k with k ≤ c_u − 1;
>   - recording an offset allocates nothing;
>   - finalisation is unchanged;
>   - the capacity bound is stated.
>
>   **Ω, the step-by-step table, the peak and the unreachable-memory bounds are all unchanged.**
> - **Section 8.3:** lists the superseded scratch capacities (1, 2, …, K_s/2). The bounds are unchanged.
> - **Section 9, test 3:** added a table showing each offset's step under the exact rule. The expected sequence (1 → 2 → 4 in A, reuse in B, 4 → 8 in C) is unchanged. The copies are placed at least L apart, so this test has no overlap. The growth refusal is now described as occurring "before its fifth offset is recorded".
> - **Section 1.1 and section 14:** gained rows for this change.
>
> **3. Allocator contract (your item 3):**
> - The section 2 text is unchanged.
> - It is listed in section 1.3 as still awaiting confirmation (see question 2).
>
> **4. Preserved unchanged:**
> - IL, ClaimedLength's scope, and invariant I-q;
> - the zero-byte WAL handling and D-SEQ-A1;
> - the 11 allocation points and tests 1, 2, 4 and 5;
> - the memory formulas and the T-TAIL table;
> - every evidence label and provenance entry, and the three reference categories;
> - the D-TD stop rule, section 13, all exclusions and all stop rules.
