# Bharat Notice — Security Review 5: Notice Integrity, Publication and User-Facing Safety

> **INVESTIGATION ONLY — NOT APPROVED**

| Field | Value |
|---|---|
| Review | Security Review 5: source authenticity, transformation integrity, verification, publishing authority, corrections and takedowns, delivery integrity and user-facing harm |
| Status | Investigation only; NOT APPROVED |
| Prepared | 24 November 2026, by the AI assistant (Claude), as review assistant to the founder |
| Related | Security Reviews 1 to 4; UQ-03 decision document |

**Central question.** Can an incorrect, outdated, manipulated, unauthorised or insufficiently verified government notice reach users, remain visible after a correction or takedown, or lead users to act on misleading information?

**Short answer.** Yes. The documents say so themselves in several places, and this review finds further paths. The design has real strengths:
- a single database publish function;
- immutable published versions;
- structured facts rendered in every language;
- no "partially verified" state;
- candid statements of what cannot be recalled.

None of it is built or tested. Its weakest points are:
- every fact rests on one person's reading;
- the three-language assumption is untested;
- no document bounds the window in which a source change goes unnoticed, and no window has been accepted;
- corrections and withdrawals are not protected against a database rollback;
- a compromised founder identity can, by the documented design, pass the publication checks and publish false notices. A stolen `api` database credential is documented as allowing verification-record inserts and a call to the publish function. Successful publication through it is **INFERENCE — NOT TESTED**.

---

## 1. Review status and limitations

**What this review is not:**
- **AI-assisted and preliminary.** The founder is conducting the review, with Claude as an AI review assistant. It is a preliminary review for founder-led examination.
- **Not an independent human security audit.** UQ-03 remains **OPEN**.
- **Not provider verification.** No provider behaviour has been verified by this review. Provider statements quoted here come from the source documents, which mark them [V] (documented by the provider) or [P]/[T] (to be prototyped or tested).
- **Not tested.** No test has been run by this review or by anyone. The audit states: "No test or prototype has been executed" [AUD L436]. The final review states: "Nothing was executed. … No test has been run, and none is recorded as passed" [REV L28]. This includes:
  - the role tests;
  - the device test of withdrawal without opening the app;
  - the cache-purge tests;
  - the takedown drills;
  - the three-language trial.
- **Nothing is implemented.** The audit records that "The project folder contains no code" [AUD L436]. Every safeguard in this review is therefore **proposed**, whatever the document calls it.
- **Not an approval.** This review approves no architecture, implementation, decision or option. It changes no decision status.

**Two baselines are assessed, and they differ.**
- **Version 1.0 (V1.0)** is the architecture document.
- **Revision 5 (R5)** is the founder's Stage 1 plan, which adopts several of the proposal's publication corrections (PUB-1 to PUB-7) and the final review's simplifications. R5 is not approved.

  Where V1.0 and R5 differ, both are recorded. Neither is treated as having replaced the other (NIP-16).

**Evidence labels:**
- **CONFIRMED:** stated by the source.
- **PARTIALLY ESTABLISHED:** some evidence; details missing.
- **NOT ESTABLISHED:** the sources don't show the control.
- **CONFLICT:** the sources disagree.
- **UNVERIFIED:** needs provider evidence or testing.

**Finding types:**
- architectural weakness;
- operational weakness;
- documentation gap;
- unverified provider dependency.

Source facts are separated from inference, and **inference is labelled** ("Inference:").

**Abbreviations:**
- **V1.0:** `TECHNICAL_ARCHITECTURE.md` (the founder's `TECHNICAL_ARCHITECTURE(9).md`); line numbers are given as L.
- **R5:** `FOUNDER_DECISIONS_STAGE_1.md`, Revision 5.
- **FDR:** `FOUNDER_DECISION_REGISTER_STAGE_1.md`.
- **AUD:** `TECHNICAL_ARCHITECTURE_AUDIT_V1.0.md`.
- **PROP:** `TECHNICAL_ARCHITECTURE_V1.1_CORRECTION_PROPOSAL.md`.
- **REV:** `TECHNICAL_ARCHITECTURE_V1.1_FINAL_REVIEW.md`.
- **SR1 to SR4:** Security Reviews 1 to 4.

**Scope limits.**
- **Stage 1 is the main subject.** Stage 2 items (automated collection, OCR, AI drafting, push) are assessed only where the documents describe them, and are marked as Stage 2.
- **Some areas are not examined in depth.** These are the legal position on republishing (D14, Q-L1 to Q-L10) and copyright takedowns. They are referenced only where they affect what users see.

---

## 2. Source documents inspected

| Document | Parts read for this review |
|---|---|
| V1.0 | §7.5; §8.5–8.8 (offline, sync); §9 (admin dashboard); §10.1–10.6 (API, caching); §12 (document processing); §13 (source monitoring, collection policy); §14 in full (lifecycle, "verified", enforcement, languages, corrections, solo reviewer, category rules, operating limits and stop rules); §15 (notifications, including §15.7); §16.2–16.6, §16.9, §16.12 (procedures T and C; "What cannot be promised"); §16.13 (register scope); §17.8 (recovery points, L3596–3604) |
| R5 | §1 summary and simplifications (SIM-1 to SIM-7); §3 D27, D36, D51, D52; §4.3 template withdrawal; §5 rollback scenarios and serving table (selected); §7.3 incident weeks; §8 Stage 1 scope and protections; §8.1 manual intake in full; §12 open questions (selected) |
| FDR | Rows and entries for D14, D18, D24, D27, D36, D39, D43, D48, D50, D51, D52, D55, R-POL, UQ-03 |
| AUD | R-08 to R-12, R-19, R-25 to R-29, R-45; §C.8; test table (L436–459); §F |
| PROP | PUB-1 to PUB-7; REG-1 and REG-4 (cache and rollback text); OPR-1 to OPR-11; DAT-4, DAT-5, DAT-7; D27, D36, D18; risks L1019–1037 |
| REV | §1 verdict; §2.4 absence table; C-1; H-4, H-8 to H-11; M-5, M-6, M-11, M-12, M-14; §7 decisions; §9 simplifications; test table |
| SR1 to SR4 | Finding headings and the findings cross-referenced in section 11 |

**Method.**
- **Delegated extraction.** Two read-only extraction passes were delegated to sub-agents.
- **Spot-checks.** Every quotation used here was spot-checked against the source by line number.
- **Files left unmodified.** No source document was modified (section 16 records the check).

---

## 3. Existing notice discovery and publication architecture

### 3.1 Stage 1 (manual) as documented

| Step | What the documents say | Source |
|---|---|---|
| Discovery | "In Stage 1 the admin watches sources personally and enters corrections by hand". R5: "A short named list watched by hand on weekdays" | V1.0 L1772; R5 L1095 |
| Intake | R5 §8.1, nine steps (retrieve, identify, inspect for personal data, preserve or not, extract facts, OCR uncertainty, second pass, verify each language, publish). "No automated extraction or OCR is trusted to publish without a human check" | R5 L1120–1136 |
| Document entry | "The official URL must be recorded. In Stage 1 this is the only way documents enter." V1.0 stores the original in R2. Under R5 D43 (6), "store no original" and "nothing is uploaded to R2" | V1.0 L1352, L1663; R5 L1129, L1144 |
| Fact entry | "The admin types the structured fields and the text for each language while viewing the original." Dates, amounts and links "are never typed into a language version" | V1.0 L1664, L1353 |
| Verification | Per field group, against the original displayed alongside; stored "against the specific version and the specific document hashes shown at the time" | V1.0 L2036–2049 |
| Publication | "the only way a version becomes published is a database function, proposed as `publish_notice_version`" | V1.0 L2092 |
| Delivery | Read-only public API; edge cache (proposed 60 s lists, 5 min detail); app offline copy replaced at sync; local deadline reminders; in-app inbox filled at sync | V1.0 L2644, L1444, L1127, L2436, L2459 |
| Corrections | New version with "a mandatory reason and a public change note"; earlier versions kept | V1.0 L1435, L2225 |
| Takedown | Procedure T through the register: record, copy to witness, read back, then enforce; cache purge; offline phones keep what they downloaded | V1.0 L2805–2808 |

### 3.2 Stage 2 (documented, not in Stage 1)

These items are deferred in R5: "Everything already in Version 1.0's Stage 2 (processor, OCR, AI, push, automated collection)" [R5 L1173].
- **Automated collection** from registered sources.
- **Text extraction:** `pypdfium2`.
- **An OCR benchmark gate.**
- **AI field extraction** with snippet checks.
- **AI-drafted translations entering as "draft".**
- **Change events.**
- **Push** through FCM with an outbox [V1.0 L1702–1716, L1731, L2195, L2446–2451].

### 3.3 Who can publish

- **Roles.** "At launch the founder holds the Owner role" [V1.0 L1346]. The Verifier role can "approve, publish, correct and withdraw" [V1.0 L1343]. R5: Verifier is "held by the founder. A paid second reader (D36) is not a system user" [R5 L118].
- **Two-person rule.** It is "Deferred, in neither stage" [V1.0 L1012].
- **Request authentication.** Cloudflare Access, then an allow-listed admin row, then a role check in the Worker, then the database function re-checks the role of the identifier it is given [V1.0 L1334–1336, L2099, L2119–2120].

---

## 4. Source authenticity and provenance

**What is documented (all proposed, none implemented):**

| Control | Source | Status |
|---|---|---|
| The verifier confirms "Source is official and the URL is correct" for every notice | V1.0 L2040 | Proposed; human check |
| Every category requires "Original source URL on an official domain" | V1.0 L2267 | Proposed |
| "only `https` links to an allow-list of official domains are accepted as source links without an explicit override, which is audit-logged" | V1.0 L2662 | Proposed. Who builds the allow-list, from what, and how it is maintained: **NOT ESTABLISHED** |
| R5 step 1 records "Source page address and file address; retrieval date and time; SHA-256 of the file; size; page count" | R5 L1126 | Proposed |
| R5 step 2 checks duplicates "by hash and by reference number", with a stated limit: "Different files for the same notice (re-scans) are not caught by the hash alone" | R5 L1127 | Proposed |
| Collected and uploaded documents are "untrusted input, even from government sites, which are sometimes compromised" | V1.0 L2677 | A statement about malicious files (§16.6), not about false content |
| A domain policy record "created by a human who has read the site's terms" | V1.0 L1850 | About collection and reuse terms, **not** authenticity |
| "The app does not use government emblems, logos or look-alike names" | V1.0 L2727 | About Bharat Notice's own presentation |

**What is not documented:**
- **What counts as "official".** No definition of an official source or domain.
- **Look-alike domains.** No handling of look-alike or typo-squatted domains.
- **Reposts.** No handling of notices reposted on aggregator, social-media or coaching sites.
- **Compromised official sites.** No handling of a compromised official site carrying false content, as opposed to a malicious file.
- **Corroboration.** No second-source corroboration (for example, the department's notice board, the gazette or an RTI-traceable memo number).
- **Allow-list mapping.** No link between R5's "short named list" and V1.0's allow-list.

**Assessment.**
- **What exists.** Provenance recording (address, time, hash) is well specified in R5.
- **What is missing.** Authenticity, meaning a judgement that the source is the real issuing authority, is a single human tick with no stated criteria (NIP-07).
- **Inference.** In Stage 1 the risk is reduced by the short named list and by manual retrieval from known sites. It grows with every source added, and sharply with Stage 2 collection.

---

## 5. Extraction, translation and transformation integrity

### 5.1 Extraction

**Stage 1 extraction is human reading.**
- **R5 step 5:** "Record each with the text exactly as printed and the page reference. Any copied or extracted text is compared with the rendered page"; "Ambiguities (no year, conflicting dates) are flagged and not guessed" [R5 L1130].
- **R5 step 6:** OCR "is used only as a typing aid. Every field is checked against the image. Illegible fields are not published"; "OCR quality for Bengali script is unknown [A]" [R5 L1131].
- **PROP PUB-7:** "No PDF is parsed. Uploads are checked for type, size and hash only [A]" [PROP L542].

**What intake leaves behind under D43 (6).** Four things need to be kept apart:
- **The original file is not retained.** Under (6): "store no original, even if it passes step 3; keep only the permitted verified facts, the official source address, and the file's hash and size" [R5 L1129]. The downloaded file is "deleted once step 7 has passed" [R5 L1140].
- **The hash and size identify the file; they cannot reconstruct it.** They show whether a later download is the same file. They cannot show what a different or vanished file said.
- **Step 5 records some of the text.** It records each decision-critical field "with the text exactly as printed and the page reference" as its evidence [R5 L1130]. That may preserve decision-relevant wording for those fields.
- **R5 does not say whether that text is kept.** Its working-copy rules state that extraction intermediates (including "copied text") are "deleted with the file", that "Only the verified fact fields are entered in the dashboard", and that "under (6) no full extracted text is stored in the database" [R5 L1142]. R5 neither states that step 5's as-printed text is kept after the working copy is deleted, nor that it is deleted. Its retention is therefore **NOT ESTABLISHED** (NIP-14).

**Extracts are not the original.** Even if step 5's text is kept, it covers only the fields extracted, as read by one person. It does not include the document's layout, surrounding clauses, tables, annexures, images, signatures, seals or other material.

**Structural rules limit what transformation can change.**
- **"One set of facts."** "A translator never types a date, an amount, an age, a fee or a link into a language version" [V1.0 L2177].
- **Lists item by item.** "An item whose text is empty in a language makes that language version incomplete; it cannot disappear quietly" [V1.0 L2178].
- **Field statuses.** "A blank field is 'missing'. It is never treated as verified, and it is never treated as not applicable" [V1.0 L2250]. "Not stated in the source" is itself a verified statement [V1.0 L2243, L2252].
- **No partial publication.** "There is no 'partially verified' state for citizens" [V1.0 L2322].

**Limits stated by the sources.**
- **The consistency check.** "It will not notice a wrong word such as 'maximum' for 'minimum'" [V1.0 L2180].
- **The database.** It "cannot judge whether a translation is accurate" [V1.0 L2197].
- **Structural completeness.** "Structural completeness only. The database can see that a determination such as 'not applicable' was recorded; it cannot judge whether it is right" [V1.0 L2115].

### 5.2 Translation (three languages)

**The policy.**
- Every published notice has verified Bengali, Hindi and English versions [V1.0 L1143; R5 L1101].
- "No text is machine-translated to fill a gap, on the phone or on the server" [V1.0 L2217].
- "An unverified translation is never shown" [V1.0 L1143].

**Who verifies.**
- V1.0: "Only someone who reads and writes it. This document assumes the founder can verify all three. [A]" [V1.0 L2194].
- R5 D36 recommends that the founder "states ability per language and runs a timed trial on real notices with an independent reader; then (a) if the trial supports it, otherwise (b)" [R5 L312].
- **D36 is OPEN** [FDR L76]. The founder has not stated their ability, and the trial has not been run.

**Templates (SIM-7).**
- Language templates are bundled with the app, "with a server flag to withdraw a template version. Withdrawal cannot reach copies already on phones" [R5 L149].
- Templates are "verified once" [R5 L1101].
- An older app version without the flag check "keep[s] showing the withdrawn wording" [R5 §4.3, L529].

**Reference text.** V1.0 verifies the non-reference languages "against the reference text and the facts" [V1.0 L2181]. R5 step 8 compares "with the original's facts, not only with the English version" [R5 L1133]. These are compatible; R5 is the stricter wording.

### 5.3 AI and OCR (Stage 2 only)

**Stage 2 design (proposed):**
- The model has "no tools and no ability to act". Its output "must cite snippets that exist in the source text, and is reviewed by a human" [V1.0 L2685].
- "A field value that originated from AI is marked as such until a human confirms or edits it" [V1.0 L2138].
- AI-drafted translations "enter as 'draft'" and are "never shown to citizens before that" [V1.0 L2195].
- OCR is not relied on until a benchmark is recorded [V1.0 L1731, L1762].

**Not assessed in depth.** These are outside Stage 1. Showing an AI draft labelled "unverified" remains V1.0's decision D8, "not proposed" [V1.0 L2217].

---

## 6. Verification and approval controls

**Is there a human review process?** The documents establish one, as a **proposal**. They also establish that, in Stage 1, it is **one person**:

| Check | What it establishes | Independent? (R5's own table) |
|---|---|---|
| Original-source verification (steps 1, 2, 5) | Facts read from the official document, as printed | "Not by itself; it is the first reading" |
| Same-person second pass (step 7) | A fresh look found no discrepancy | "**No.** It catches slips, not the reader's own misreadings" |
| Independent second reader | A different person reached the same facts | "Only under D36 (b) or with a volunteer reader; not assumed in Stage 1" |
| Language verification (step 8) | Each language states the facts correctly | "A founder checking their own templated text is a same-person check" |

Source: R5 L1150–1155. "R5's 'verified' means checked by a competent reader against the original. It does not mean independently verified" [R5 L1157].

**What the database guarantees (design only).**
- **Structural completeness.** Verification records exist for every required field group, every R and D field is resolved, evidence is linked, three language versions are verified with hash-matched records, and the admin is active with the Verifier or Owner role [V1.0 L2096–2099].
- **No human comparison.** "The verifier genuinely compared the fields with the original | No | No | A human duty… nothing can enforce it" [V1.0 L2121].
- **Not observed.** "None has been observed on a running system" [V1.0 L2110].

**Approval rules in V1.0:**
- "There is no bulk 'approve all' action in the MVP" [V1.0 L2139].
- A notice with no verifiable closing date in the deadline categories "is not publishable" [V1.0 L2287].
- A notice whose closing date is less than 48 hours away "is not published" [V1.0 L2363].

**Solo-reviewer limitation (V1.0 §14.6).**
- "With one person, the reviewer checks their own data entry. A second pair of eyes is not available" [V1.0 L2232].
- Its listed mitigations include "AI-versus-rules disagreement flags", which PROP marks as Stage 2 [PROP L537; AUD R-27].

**Second-pass timing (CONFLICT, NIP-16):**
- V1.0's mitigation is a "'published today' list for a next-day re-read of high-impact notices" [V1.0 L2232], which is **after** publication.
- R5 step 7 is "A second review pass, the next day for new notices", which must pass **before** step 9 publishes [R5 L1132, L1134].

**Workload.** The time available to verify carefully is itself unresolved:
- AUD R-11: "An overloaded single reviewer approves rechecks without reading" [AUD L70].
- REV H-9 finds the proposal's budget exceeded [REV L285].
- R5 says the three-language estimate is "**Unknown**" in realism [R5 L976].
- D27 is **OPEN**.

---

## 7. Publishing authority and access control

**Layered design (V1.0 §14.3, proposed):**
1. **Privileges.** `api` has "No direct write" to publication state [V1.0 L2066].
2. **One function per state change.** `SECURITY DEFINER`, executable only by `api` [V1.0 L2092].
3. **Immutability triggers** on published versions, verification records, audit rows and documents [V1.0 L2104].
4. **Constraints,** including one current version per notice [V1.0 L2106].
5. **API.** Access JWT, admin mapping, role check, idempotency keys [V1.0 L2108].

**Known gaps in V1.0's design:**
- **The insert path.** AUD R-08: "Nothing stated prevents it inserting a row that is already in the published state". "The publish function is the only way to publish" is therefore "not established" [AUD L67]. PROP PUB-1 proposes column-level insert privileges, an insert trigger that "raises an error", and child-table insert triggers [PROP L480–484]. REV accepts PUB-1 "with the child-table triggers" [REV L391]. R5 lists "the publishing guard including insert and child-table triggers" as required for Stage 1 [R5 L1094]. **V1.0 itself is not yet corrected**, and the role tests are "NOT RUN" [AUD L456] (NIP-06).
- **Two compromise paths, kept distinct (NIP-04).** The control layers involved are separate: authentication (Access), application checks (the Worker), database-enforced checks (the publish function, privileges, triggers), human verification, and detection.
  - **Path A: a compromised founder identity.** This means the founder's identity-provider account with its second factor, or a live session. Admin sessions are "bound to the identity provider's multi-factor authentication" [V1.0 L2638]. An attacker on this path presents a valid Access JWT, which is the layer that establishes "The request really comes from that admin" [V1.0 L2120]. The Worker maps the email to the founder's admin row and role [V1.0 L1334–1336, L2108]. The function sees an active Owner [V1.0 L2099]. Whatever the attacker enters in the checklist satisfies the database's structural checks [V1.0 L2115]. Human verification doesn't apply, because the attacker acts as the verifier [V1.0 L2121]. The API-computed stop rules apply on this path, but the Owner can override them [V1.0 L2422].
  - **Path B: a stolen `api` database credential.** "An attacker holding it could insert verification records and call the function" [V1.0 L2122]. The function checks the role of the identifier it is given, and "PostgreSQL cannot tell whether that identifier belongs to the person who sent the request" [V1.0 L2119]. **INFERENCE — NOT TESTED:** successful publication on this path would depend on the attacker supplying an identifier that passes the function's role check (an active Verifier or Owner). No source states that this works, and it has not been tested. This review does not state that path B bypasses Access or the Worker; the sources don't establish it. V1.0 states only that Neon's IP allow-list is not available on the Free or Launch plans, "so network restriction is not relied on" [V1.0 L3374, §17.8]. Inference, also untested: no documented control prevents a direct database connection that never passes Access or the Worker.
  - **Detection on both paths.** Mitigations are "secret handling, alerts and the audit trail" [V1.0 L2122]. No alert for publication or verification-record insertion is specified in the ranges read (NIP-04; SR3 CDR-05).
- **Migration and Neon administrative roles.** They "can disable triggers" and are "outside the threat model of running services" [V1.0 L2123] (SR3 CDR-06).
- **Stop rules are not a control against the operator.** The Owner override "needs a typed reason, is written to the audit log"; the rules "are not a control against the operator" [V1.0 L2422]. Inference: they are also not a control against someone holding the Owner's identity.

**Stage 2 processor.** It has "no publish privilege" [V1.0 L1428]. "The processor cannot publish, verify, or alter published content… Holds even if the processor is fully compromised" [V1.0 L2114]. That is a design guarantee, untested.

---

## 8. Source changes, corrections and takedowns

### 8.1 Detecting changes at source

**Stage 1 rechecks.**
- Rechecks are manual. A recheck means "opening the official source, confirming that the notice is still there, that no corrigendum, extension or cancellation has appeared, and that the dates are unchanged" [V1.0 L2369].
- The cadence for open recruitment, examinations, admissions and scholarships is "Every 7 days; again 3 days before the closing date; again on the closing date". Closed notices get "Once, within 7 days after closing, to catch a late extension; then none" [V1.0 L2373–2377].

**PROP PUB-3:**
- A recheck must record "the hash of the official document downloaded again **or** a snapshot of the source page" [PROP L506].
- "The founder accepts a stated longest undetected-change window per category" [PROP L507].
- Further rechecks after closing "only for notices the founder flags as having later stages" [PROP L508].

**R5:**
- R5 adopts "rechecks with recorded evidence; the 'last checked' label; one recheck after closing for every notice" [R5 L1095].
- Its workload estimate assumes notices "cadenced weekly with event rechecks [V1.0 §14.8]" [R5 L974].
- The window is **D52, OPEN** [R5 L348; FDR L85].

**Three different things, kept apart:**

| | What the sources say | Status |
|---|---|---|
| (1) Documented recheck cadence | V1.0: every 7 days for open notices in the four high-impact categories (plus 3 days before and on the closing date); every 14 days for other open notices with a closing date; every 30 days for ongoing notices; once within 7 days after closing, then none; withdrawn notices, none [V1.0 L2373–2377] | CONFIRMED as a proposal; not built |
| (2) Actual maximum undetected-change window | **No source states one.** AUD R-10 says "up to seven days, longer in some classes" [AUD L69]. Inference from (1): for a change just after a recheck, at least the cadence interval (up to 7, 14 or 30 days by category). It is longer whenever a recheck is overdue. The stale banner appears only after 3 days overdue [V1.0 L2386], and S3 stops new publishing but does not perform the recheck [V1.0 L2412]. Rechecks lapse during a publishing pause [R5 L1024–1028], and after the single post-closing recheck no further recheck is scheduled unless a notice is flagged [PROP L508]. No document gives an upper bound | NOT ESTABLISHED |
| (3) Per-category window the founder accepts | The founder is to accept "a stated longest undetected-change window per category" [PROP L507]. D52 asks for "The longest accepted window… per category" [R5 L348] | **D52 OPEN**; not accepted |

A documented recheck schedule is not the founder's acceptance of the risk that results from it.

**Fees and application links on recheck.** The recheck definition names presence, corrigenda, extensions, cancellations and dates. Re-checking fees, eligibility wording or the application link on a recheck: **NOT ESTABLISHED** (NIP-08).

**During a publishing pause** [R5 L1023–1028]:
- "Changes by issuing authorities (a deadline extension or a corrigendum) are missed until rechecks resume. The app shows the label but not the change."
- "**Users may act on a stale deadline. The labels warn them; they do not correct the data.**"

### 8.2 Corrections

**V1.0:**
- A notice being updated "stays published in its current version until the new version is approved" [V1.0 L2026].
- An authority's update shows "Updated on (date)". Bharat Notice's own error shows "Correction by Bharat Notice on (date)" [V1.0 L2389–2390].
- The under-correction marker: "a Verifier **can** set" it [V1.0 L2224] (optional).
- Carry-forward: language verification "when the text hash is identical" [V1.0 L2223].

**AUD R-26:** "a language version whose text hash is unchanged keeps its 'verified' status, even if its prose now contradicts changed facts", and "The 'under correction' marker is optional" [AUD L90].

**PROP PUB-4 (adopted by R5 L1096):**
- Prose returns to "awaiting verification" for decision-critical corrections.
- The marker is automatic.
- "prose that cannot be re-verified in time is dropped from the corrected version rather than waited for" [PROP L513–515].

**Lifecycle gaps.** REV M-11: "withdrawn is terminal in Version 1.0; an abandoned correction has no path from update pending back to published without a new version" [REV L307].

### 8.3 Takedowns and withdrawals

**Procedure T** [V1.0 L2805–2808, L2813]:
- **Order:** record, then witness copy and read-back, then enforce.
- **If the witness cannot be written:** the status "is **not** set", and the Owner uses the emergency withhold list.
- **Cache:** "The dependable upper bound is therefore the cache lifetime itself, proposed as one hour for files and five minutes for notice details. [A] How quickly a purge takes effect for this API is to be tested. [T]"
- **Phones:** "A phone that stays offline, or from which the app has been removed, keeps what it downloaded. That cannot be recalled."
- **Targets:** same day for personal data; two working days otherwise [A].

**Withdrawal.** It deletes nothing. The notice "remains reachable with a visible 'withdrawn' status and explanation" [V1.0 L1436].

**Scope of the register.** It covers takedowns, access restored, and language versions withheld or released, plus deletion kinds [V1.0 L2964]. **Corrections and withdrawals are not register events.** PROP L164 states: "A rollback that crosses no register event, such as one that undoes a correction or a withdrawal, is not a register matter and is not caught by these rules" (NIP-03).

**R5's preserved protections** include "withdrawn and taken-down content is not served from the server" and "corrections are marked" [R5 L1108–1110]. R5 qualifies only the takedown protection for rollbacks: "This is not a guarantee in RB-3, RB-4 or RB-8" [R5 L1114]. It does not qualify withdrawals or corrections (NIP-03).

---

## 9. API, cache and delivery integrity

| Layer | Documented behaviour | Status |
|---|---|---|
| Public API | "read-only and return only published data. Unpublished identifiers return 'not found'". "Draft and awaiting-review text never leaves the server" | V1.0 L2644, L2214; proposed |
| Edge cache | Proposed 60 s lists, 5 min detail [A]. "Before it returns a cached response the Worker consults the public-access switch, the emergency withhold list and the register gate" | V1.0 L1444; proposed |
| Cache contradictions | AUD R-28: the diagrams place the edge cache in front of the Worker while the text places the Worker first [AUD L92]. REV H-4: Workers Cache "checks the cache before running your Worker"; "Hyperdrive query caching is on by default (60 seconds)" [REV L280] | **UNVERIFIED**; REV's correction is "Forbid Workers Cache on public routes and test it" |
| App offline copy | "The local copy is replaced, not merged, when a newer version arrives" | V1.0 L1127 |
| Sync | V1.0: "everything changed since timestamp T". PROP PUB-5 and R5: a server-issued sync cursor | V1.0 L1445; PROP L524; R5 L1097 |
| Staleness on the phone | V1.0: "several days". R5: "may be out of date" after 3 days without a sync | V1.0 L1124; R5 L1097 |
| Background sync | Not in Stage 1. **D51, OPEN**: "Play rules unverified" | R5 L1171; FDR L84 |
| Local reminders | "cannot be recalled or reworded from the server once scheduled". Their text "never asserts that a notice is still valid". Cancelled when the notice is closed, withdrawn or taken down "in the local copy" | V1.0 L2394, L2465 |
| In-app inbox (Stage 1) | Filled "by a comparison performed at each sync" | V1.0 L2459 |
| Push (Stage 2) | Text "written per language at publish time and reviewed by the verifier"; deduplication key per notice, version, event and target. **Recall or correction of a delivered push: NOT ESTABLISHED** (not found in §15, including §15.7) | V1.0 L2451, L2450 |
| Older app versions | A withdrawn template is applied "only if that version already contains the flag check"; "a forced update is not assumed [A]" | R5 §4.3 |
| What cannot be reached | "files already downloaded to users' phones; copies held by other people, search engines or web archives; content already sent to an AI provider" | V1.0 L2886 |

**AUD R-19 (High):** "A local reminder fires on the old date for a notice that was withdrawn or corrected, a deadline brought forward is missed" [AUD L78]. Its required device test is "BLOCKED" [AUD L458].

---

## 10. Attack and failure scenario assessment

**Status vocabulary:**
- **Proposed (V1.0)** or **Proposed (R5)**: the control is described but not built.
- **Proposed, conflicting**: the documents describe it differently.
- **Unverified**: it depends on untested provider or device behaviour.
- **Absent**: no document describes a control.

No control is **implemented** (section 1).

**Number of scenarios: 23.** Scenarios 1 to 17 are required by the task. Scenarios 18 to 23 are additional scenarios the documents reveal.

| # | Scenario | What can happen | Documented safeguards | Status | Residual risk | Related |
|---|---|---|---|---|---|---|
| 1 | A fake source is mistaken for an official source | A notice from a look-alike domain, repost or compromised site is published as official | Human check "Source is official" [L2040]; "official domain" required [L2267]; https allow-list with audit-logged override [L2662]; R5 short named list | Proposed (V1.0, R5). Allow-list content and maintenance: Absent | Medium in Stage 1 (short list, manual); higher as sources grow and in Stage 2 | NIP-07 |
| 2 | An official PDF is replaced or changed after initial retrieval | Published facts no longer match the source; the change goes unnoticed until a recheck | SHA-256 at step 1 [R5 L1126]; step-7 re-download compares the hash (under D43 (6)); PUB-3 recheck records a hash or snapshot [PROP L506] | Proposed (R5, PROP). Window **D52 OPEN**. Under (6): "no retained copy to compare with" [R5 L1141] | The change is unnoticed until the next recheck. No document states a maximum (section 8.1). Inference from V1.0's cadence [L2373–2376]: at least up to 7, 14 or 30 days depending on category, longer if rechecks are overdue, and not bounded after the single post-closing recheck. Under (6), the original file can't be compared. The hash shows only that the file differs. Any retained as-printed text of the decision-critical fields (section 5.1) may show whether those fields changed, but nothing else | NIP-05, NIP-14 |
| 3 | OCR extracts the wrong application deadline | A wrong date is published | Stage 1: OCR only a typing aid; every field checked against the image; illegible fields not published [R5 L1131]; dates entered once as structured values [V1.0 L2177]; same-person second pass | Proposed (R5) | A misreading by the same reader is not caught: "It catches slips, not the reader's own misreadings" [R5 L1153] | NIP-01 |
| 4 | AI translation changes an eligibility condition | A language version states a different condition | Stage 1: no AI; no machine translation [V1.0 L2217]. Stage 2: AI translations enter as draft and are verified [V1.0 L2195]. Item-by-item lists [V1.0 L2178]. Per-language verification [R5 L1133] | Proposed. Founder ability in each language: **D36 OPEN**, trial not run | A human translation error has the same effect; a word-level error is not caught by the consistency check [V1.0 L2180] | NIP-02, NIP-13 |
| 5 | A summary omits an important restriction | The user reads a summary without a limit (for example a domicile or category condition) | Conditions are structured list items [V1.0 L2178]; R/D field matrix [V1.0 §14.7]; PROP: conditions outside the fixed list "block publication unless their text is verified" [PROP L496] | Proposed | Omissions from free prose are a human-only check; nothing structural detects a summary that is accurate but incomplete | NIP-13 |
| 6 | An unverified notice reaches publication | A draft becomes visible without full checks | Publish function as the only write path [V1.0 L2092]; PUB-1 insert guards [PROP L480–484]; no public "unverified" listing [V1.0 L2318] | Proposed. V1.0's insert gap (R-08) is corrected only in PROP/R5; role tests NOT RUN | Low if PUB-1 is built and tested; not established today | NIP-06 |
| 7 | An unauthorised account publishes a fake notice | A person without the Verifier role publishes | Access allow-list; admin row; role check in API and function [V1.0 L1334–1336, L2099] | Proposed; untested | Low for a genuinely unauthorised account; see 8 for a stolen authorised one | NIP-06 |
| 8 | An authorised account is compromised | Two distinct paths (section 7): (A) someone holding the founder's identity passes Access, the admin and role checks, and publishes through the dashboard; (B) someone holding the `api` database credential is documented as able to insert verification records and call the publish function [V1.0 L2122]. On path A, false facts or scam links can be published or "corrected" in, per the documented design. On path B, successful publication is **INFERENCE — NOT TESTED** | Authentication: Access with identity-provider multi-factor sign-in [V1.0 L2638] (path A only). Database: structural checks, immutable history (both paths). Detection: audit trail; "secret handling, alerts" [V1.0 L2122] | Detection: **Absent** (no publish alert specified); two-person rule deferred [V1.0 L1012] | Path A: false notices can pass the documented publication checks. Path B: they may also pass the database-enforced checks (inferred, untested). Separately, no detection is specified, so users act on them until the founder notices | NIP-04; SR3 CDR-01, CDR-05 |
| 9 | A deadline changes but the old notice remains visible | Users rely on an old date | Rechecks [V1.0 L2373]; stale banner after 3 days overdue [V1.0 L2386]; "last checked" label; "Closed — later dates may change" [R5 L1027] | Proposed. Cadence documented [V1.0 L2373–2377]; maximum window not stated; accepted window **D52 OPEN** | REV: "Old facts are served with no warning" until a recheck is 3 days overdue [REV L184]; R5: "Users may act on a stale deadline" [R5 L1028] | NIP-05 |
| 10 | A takedown does not reach cached or offline copies | Taken-down content stays visible | Purge; cache lifetime as the bound [V1.0 L2807]; gate consulted before cached responses [V1.0 L1444]; app removes local copies at sync [V1.0 L2808]; "may be out of date" after 3 days | Edge: **Unverified**. Phones: **CONFIRMED limitation**: a phone that stays offline "keeps what it downloaded. That cannot be recalled" [V1.0 L2808] | Edge: minutes to an hour if purge works; unbounded if Workers Cache is in front. Phones: until the app syncs; indefinitely if it is never opened again or has been removed [V1.0 L2808] | NIP-09, NIP-10 |
| 11 | A push notification contains outdated information | A user acts on an alert after the notice was corrected | Stage 1 has no push. Local reminders say "confirm on the official site" [V1.0 L2394]. Stage 2 push text reviewed at publish [V1.0 L2451] | Local reminders: Proposed; cancellation at sync untested. Push recall or correction: **NOT ESTABLISHED**. No document describes a recall or replacement mechanism or tests one. V1.0's Stage 2 flow sends a new push to installations tracking a notice after a high-impact change [V1.0 L1837], which is a follow-up message, not recall | A local reminder on a phone that has not synced may fire on the old date (AUD R-19). A delivered push may not reliably be corrected. R5 states that "notifications already delivered cannot be recalled" [R5 L532]; that is a design statement, not verified provider behaviour | NIP-09 |
| 12 | Bengali, Hindi and English versions disagree | Users in different languages get different conditions | Structured facts rendered identically [V1.0 L2177]; item lists [L2178]; consistency check [L2180]; per-language verification; language withholding with fallback [V1.0 L2205, L2215] | Proposed. **D36 OPEN** | Wording disagreements in prose rest on one reader's competence in three languages | NIP-02, NIP-11 |
| 13 | A user follows a malicious or incorrect application link | A user pays or submits data to a fraudulent or wrong portal | "Application method and official application link" is a high-impact check [V1.0 L2045]; links never typed into language text [V1.0 L1353]; https allow-list "as source links" [V1.0 L2662] | Application-link-specific validation: **Absent**. Recheck of link destination: **Absent** | A wrongly entered or later-hijacked link is served until noticed | NIP-08 |
| 14 | A correction is made but the previous version cannot be identified | A user or the founder cannot see what changed or why | Immutable versions; mandatory reason and change note; "earlier versions on request" [V1.0 L1435, L2225, L2389] | Proposed | Good in a stable database; lost after a rollback (scenario 16). Under D43 (6), the original file the earlier version was checked against is not kept. Its hash and size remain, and the as-printed field text may remain if it is retained (retention NOT ESTABLISHED, section 5.1) | NIP-03, NIP-14 |
| 15 | A source becomes unavailable after publication | The notice can no longer be checked; users cannot reach the official text | Recheck confirms "the notice is still there" [V1.0 L2369]; Stage 2: "never an automatic withdrawal" [V1.0 L1803]. Stage 1 outcome when the source is gone: not defined | Stage 1 handling: **Absent**. Under D43 (6): no retained original file | The notice stays published with a dead official link. Its facts can no longer be checked against the source, only against whatever intake record survives | NIP-14 |
| 16 | A notice is restored from an older backup after being corrected or withdrawn | The wrong version, or a cancelled notice, is served again | Register re-applies takedowns and withheld languages after restore [V1.0 L3146]; RB-1 detection for takedowns [R5 L1114]; a new epoch after any restore [R5 L416] | Corrections and withdrawals: **Absent** ("not a register matter", PROP L164). The audit log is in the same database | Silent reappearance of corrected errors and withdrawn notices; the record needed to redo the work may be lost with them | NIP-03; SR1 CPB-09; SR2 RIE-12 |
| 17 | A malicious or accidental bulk edit affects multiple notices | Many notices changed or hidden at once | No bulk approve [V1.0 L2139]; per-version publish; stop-rule limits computed by the API [V1.0 L2422]; no automatic register import in Stage 1 (SIM-4) | Proposed. On path A (compromised Owner identity), the API-computed limits apply but the Owner can override them [V1.0 L2422]. On path B (`api` credential), API-computed limits are not in the path (inference) | A compromised Owner identity can publish many notices, within limits the Owner can override. A stolen `api` credential may also be able to (inference, not tested). A template or label error changes every notice at once (scenario 20) | NIP-04, NIP-12 |
| 18 | A notice is extended after its single post-closing recheck | Users see "Closed" while applications are open | "Closed — later dates may change" [R5 L1027]; one recheck after closing [R5 L1095]; flagged later-stage notices [PROP L508] | Proposed | REV: "On the closing date the app labels the notice 'Closed', even if it was extended" [REV L184]; the label reduces but does not remove this | NIP-05 |
| 19 | A local reminder fires for a corrected or withdrawn notice | The user is prompted with an old date | Reminder text avoids asserting validity [V1.0 L2394]; cancelled at sync [V1.0 L2465]; background sync **D51 OPEN** | Proposed; device test BLOCKED [AUD L458] | Reminders cannot be recalled from the server once scheduled [V1.0 L2394]. Cancellation happens only when the local copy syncs [V1.0 L2465], so a reminder may fire on the old date if the app is not opened (AUD R-19). Whether cancellation at sync works is untested | NIP-09 |
| 20 | A bundled template or localised label is wrong | Every notice using it shows the error, in one language or all | Templates "verified once" [R5 L1101]; withdrawal flag [R5 §4.3] | Proposed. Older app versions without the flag keep the wording | One error reaches every notice; correction needs an app release; fallback is "Explanation withdrawn" | NIP-12 |
| 21 | A correction keeps a language verification whose prose now contradicts the new facts | A corrected notice still carries the old meaning in prose | V1.0 carry-forward by hash [V1.0 L2223]; PROP/R5 re-verification for decision-critical fields [PROP L513; R5 L1096] | Proposed, conflicting | Depends on which rule is built and on the definition of "decision-critical" | NIP-11, NIP-16 |
| 22 | Genuine notices are withheld or shown as taken down by forged register events | Users miss real opportunities | SIM-4: no automatic import in Stage 1; R-POL (i-c) closes serving instead [R5 L222, L368] | Proposed. R-POL **OPEN** | A Worker-key holder can still "serve or close anything" [R5 L223] | SR2 RIE-01; SR3 CDR-02 |
| 23 | A user's error report is not seen or acted on in time | A reported wrong fact stays live | "Report a problem" email link [R5 L1096; PROP L531]; inbox read daily, including weekends [PROP L534]; S1 stops publishing after 24 hours of a waiting correction [V1.0 L2410] | Proposed. No response target from report to marker; no incident procedure | Error stays live during founder absence; REV: "A takedown email raises no alarm" [REV L286] | NIP-15 |

---

## 11. Cross-reference to Security Reviews 1–4

| Topic | Earlier finding | Effect on notice integrity (this review) |
|---|---|---|
| Restore undoing corrections and withdrawals | SR1 CPB-09 (truncation plus matching rollback undetectable); SR1 CPB-17 (restore under-specified); SR2 RIE-12 (state models differ); SR4 DD-07 (re-application after restore differs) | Those findings concern register events. SR5 adds that corrections and withdrawals are **outside** the register, so even a detected restore does not restore them (NIP-03) |
| Recovery from retained originals | SR4 DD-03 (deferral; data persists); R5 D43 (6) | V1.0 assumes lost entry "can be re-entered from the retained originals" [V1.0 L3604]; under (6) no original files are retained; only the hash, size and any retained as-printed extracts remain (NIP-03, NIP-14) |
| Register integrity | SR2 RIE-01 (one Worker-held key; order, not authority); RIE-10 (forged event with database row not flagged) | Forged takedowns or withheld languages can hide genuine notices (scenario 22). Takedown integrity is only as strong as RIE-01 allows |
| Compromised credentials | SR3 CDR-01 (detection relies on Worker-written audit rows); CDR-05 (credential concentration); CDR-06 (migration role); CDR-08 (one-person response) | A compromised founder identity (path A) can pass the documented publication checks. A stolen `api` credential (path B) is documented as allowing verification-record inserts and a publish-function call; successful publication through it is inference, not tested. Separately, detection relies on the same audit rows (NIP-04) |
| Deletion versus takedown | SR4 DD-03, DD-14 | A takedown removes public access; it does not delete. A **withdrawal** is neither: it stays public with a label [V1.0 L1436]. Users must be able to tell the three apart (section 8.3) |
| Stop rules | SR1–SR3 (S7, S8, S9 interactions); AUD R-25 | S1 protects correction priority, but the Owner override exists [V1.0 L2422]; stop rules do not constrain a compromised Owner identity (NIP-04) |
| Backups | SR1 CPB-05 (no backup or restore ever run) | Recovery of publication state is untested (NIP-18) |
| Absence and single person | SR3 CDR-08; SR4 DD-13 | The same person verifies, rechecks, reads reports and responds to compromise (NIP-01, NIP-15) |

---

## 12. New findings and severity summary

**Summary:**
- **18 findings** (NIP-01 to NIP-18): Critical 0, High 5, Medium 11, Low 1, Informational 1.
- **23 scenarios** (17 required and 6 additional).

| ID | Title | Severity | Evidence |
|---|---|---|---|
| NIP-01 | Every published fact rests on one person's reading; Stage 1 has no independent check | High | CONFIRMED |
| NIP-02 | Three-language verification rests on unstated ability; D36 OPEN; trial not run | High | NOT ESTABLISHED |
| NIP-03 | A database rollback or restore silently undoes corrections and withdrawals, and can lose the record needed to redo them | High | CONFIRMED; CONFLICT (V1.0 L3604 vs R5 D43 (6)) |
| NIP-04 | A compromised founder identity can pass the documented publication checks; a stolen `api` credential may also enable publication (inferred, untested); no publish-specific detection | High | CONFIRMED (path A, as documented design); INFERENCE — NOT TESTED (path B publication); NOT ESTABLISHED (detection) |
| NIP-05 | A recheck cadence is documented, but no maximum undetected-change window is stated and no per-category window has been accepted (D52 OPEN) | High | CONFIRMED (cadence; D52 OPEN); NOT ESTABLISHED (maximum window) |
| NIP-06 | The "only through the publish function" guarantee is not yet in the architecture and is untested | Medium | PARTIALLY ESTABLISHED |
| NIP-07 | Source authenticity has no criteria; the official-domain allow-list has no owner, content or maintenance rule | Medium | PARTIALLY ESTABLISHED |
| NIP-08 | Application links have no specific validation and are not re-checked after publication | Medium | NOT ESTABLISHED |
| NIP-09 | Offline copies can't be recalled while a phone stays offline; corrections may not reliably reach scheduled reminders, older app versions or delivered alerts; D51 OPEN | Medium | CONFIRMED (offline limit; older-version limit); UNVERIFIED (reminder cancellation at sync); NOT ESTABLISHED (push recall or correction) |
| NIP-10 | Edge and query caching may serve corrected or taken-down content; the reach of purges is unverified | Medium | UNVERIFIED; CONFLICT (diagrams vs text) |
| NIP-11 | Correction rules differ between V1.0 and R5; prose can be dropped; "decision-critical" isn't defined in one place | Medium | CONFLICT |
| NIP-12 | Shared rendering elements (templates, labels) and compromised write paths can change many notices at once | Medium | PARTIALLY ESTABLISHED |
| NIP-13 | Omissions and wrong words in prose aren't caught by any structural control | Medium | CONFIRMED |
| NIP-14 | Under D43 (6), or when a source disappears, only partial evidence of the original remains; Stage 1 has no "source gone" handling | Medium | PARTIALLY ESTABLISHED |
| NIP-15 | No incident procedure for a wrong published fact; the report channel has no response target | Medium | NOT ESTABLISHED |
| NIP-16 | V1.0 and R5 describe several publication controls differently; no reconciled Stage 1 specification exists | Medium | CONFLICT |
| NIP-17 | Public "verified" wording may convey more assurance than R5's definition supports | Low | CONFLICT (label wording); PARTIALLY ESTABLISHED |
| NIP-18 | No publication-integrity control has been tested | Informational | CONFIRMED |

**Severity notes.**
- **No Critical rating.** Each High finding needs either a human error, a compromise or a rollback to cause harm, and each is already partly stated as a limitation in the sources.
- **Why NIP-05 and NIP-01 stay High.** They concern the product's central promise (AUD §C.8: "Incorrect government information published… These concern the product's central promise" [AUD L353]).
- **NIP-09 is rated Medium, below AUD R-19's High.** R5 has since added labels, a sync cursor and reminder wording. Those mitigations are untested, and the rating should rise if the device test shows they don't work.

### NIP-01 — Every published fact rests on one person's reading; Stage 1 has no independent check

| Field | Content |
|---|---|
| Severity / Evidence / Type | High / CONFIRMED / Operational weakness |
| Sources | V1.0 L2121: "A human duty… nothing can enforce it". V1.0 L2232: "With one person, the reviewer checks their own data entry. A second pair of eyes is not available". R5 L1132: step 7 "In Stage 1, with the founder alone, it is always same-person". R5 L1153: "It catches slips, not the reader's own misreadings". V1.0 L1012: two-person rule "Deferred, in neither stage" |
| Scenario | 3, 4, 5, 12 |
| Impact | A misread date, fee or eligibility condition is published in all three languages and stays until a recheck or a user report. Users act on it |
| Existing safeguards | Side-by-side display; field-group checklist; as-printed text with page references; ambiguities flagged; next-day same-person second pass; rechecks; "report a problem" |
| Why insufficient | All are checks by the same person. Workload is unresolved (D27, REV H-9), and the realism of the language estimate is "Unknown" [R5 L976] |
| Recommendation | Record the founder's explicit acceptance of solo verification as a stated launch risk, with conditions. Consider an independent sample check (for example a paid or volunteer reader re-reading a fixed share of high-impact notices against the original) and record its results. Bring forward the two-person rule for high-impact categories as soon as any second reader exists |
| Related | D27, D36 (OPEN); AUD R-11; REV H-9 |

### NIP-02 — Three-language verification rests on unstated ability; D36 OPEN; trial not run

| Field | Content |
|---|---|
| Severity / Evidence / Type | High / NOT ESTABLISHED / Operational weakness |
| Sources | V1.0 L2194: "This document assumes the founder can verify all three. [A]". AUD R-09: "A translation error has no check. A wrong deadline or eligibility rule in one language harms real people" [AUD L68]. R5 L308: "(a) depends on ability the founder has not yet stated". FDR L76: D36 OPEN |
| Scenario | 4, 12, 20 |
| Impact | Users of one language receive a different condition, restriction or instruction |
| Existing safeguards | Structured facts; item-by-item lists; numeral and link consistency check; language withholding with fallback |
| Why insufficient | They protect numbers and links, not meaning. "It will not notice a wrong word such as 'maximum' for 'minimum'" [V1.0 L2180] |
| Recommendation | Complete R5's own prerequisite: the founder states their ability per language, and the timed trial with an independent reader is run and recorded before any publication. Do not publish in a language that has not passed the trial unless D36 (b) is in place |
| Related | D36 (OPEN); AUD R-09; PROP PUB-2; R5 §12 Q11 |

### NIP-03 — A database rollback or restore silently undoes corrections and withdrawals, and can lose the record needed to redo them

| Field | Content |
|---|---|
| Severity / Evidence / Type | High / CONFIRMED; CONFLICT / Architectural weakness |
| Sources | PROP L164: "A rollback that crosses no register event, such as one that undoes a correction or a withdrawal, is not a register matter and is not caught by these rules". REV L188: "Corrections and withdrawals are silently undone (REG-1 admits this)". V1.0 L2964: register kinds are takedown, access restored, language withheld or released and deletion kinds; corrections and withdrawals are not listed. V1.0 L3604: "What could be lost in Stage 1 is the founder's own recent data entry, which can be re-entered from the retained originals". R5 L1129: under D43 (6), "store no original". R5 L1108: "withdrawn and taken-down content is not served from the server", qualified for takedowns only (L1114) |
| Scenario | 14, 16 |
| Impact | A corrected wrong deadline, or a recruitment the authority cancelled, is served again as current. The audit log and version history are in the same database and roll back with it, so the founder may not know which corrections to redo. Under D43 (6), no original file is retained, so re-entry "from the retained originals" is not possible. It would depend on whatever intake record survives, such as step 5's as-printed field text if that is kept (NIP-14) |
| Existing safeguards | Point-in-time restore; the founder's own notes; R5's new epoch after any restore |
| Why insufficient | None identifies lost publication-state changes. **CONFLICT:** V1.0's recovery-point reasoning assumes retained originals that R5 option (6) removes |
| Recommendation | Before any restore is put into service, reconcile publication state against an independent record: for example, include publication, correction and withdrawal events in the witness or in an off-database log written at publish time, or compare against the last backup set and the founder's offline log. Qualify R5's "withdrawn… not served" and "corrections are marked" protections for rollbacks, as it already does for takedowns. Add a restore drill case: correct a notice, restore to before the correction, and confirm detection |
| Related | D24, D43, R-POL (OPEN); SR1 CPB-09, CPB-17; SR2 RIE-12; SR4 DD-07 |

### NIP-04 — A compromised founder identity can pass the documented publication checks; a stolen `api` credential may also enable publication, but that path is inferred and untested; no publish-specific detection

| Field | Content |
|---|---|
| Severity / Evidence / Type | High / CONFIRMED (path A, as documented design, untested); INFERENCE — NOT TESTED (path B successful publication; any bypass of Access and the Worker); NOT ESTABLISHED (detection) / Architectural weakness |
| Sources | **Path A (compromised identity):** V1.0 L2120 (the guarantee that "The request really comes from that admin" rests on the API: "Access JWT verified on every request"); V1.0 L2638 (sessions "bound to the identity provider's multi-factor authentication"); V1.0 L1334–1336, L2099, L2108 (allow-list, admin row, role checks); V1.0 L2115, L2121 (structural checks only; comparison is "A human duty"); V1.0 L2422 (stop rules "are not a control against the operator"; Owner override). **Path B (`api` credential):** V1.0 L2122 ("An attacker holding it could insert verification records and call the function. Mitigations are secret handling, alerts and the audit trail"); V1.0 L2119 ("PostgreSQL cannot tell whether that identifier belongs to the person who sent the request"); V1.0 L3374 ("network restriction is not relied on"). **Both:** V1.0 L1012 (two-person rule deferred) |
| Scenario | 8, 17 |
| Impact | Fake recruitment or scheme notices, or "corrections" inserting scam application links, could be published in all three languages under Bharat Notice's name: on path A per the documented design, and on path B if the inferred path works. Users may pay fees or submit personal data |
| Existing safeguards, by layer | **Authentication:** Access with identity-provider multi-factor sign-in (path A only). **Application:** Worker role checks and API-computed stop rules (path A; the Owner can override them). **Database:** structural completeness checks; immutable history, so the change cannot be hidden later (both paths). **Human verification:** none on the attacker's input. **Detection:** audit trail |
| Why insufficient | **Path A:** an attacker holding the founder's identity satisfies authentication and the role checks as the founder, and the database checks only structure. **Path B:** per V1.0, the credential is enough to insert verification records and call the function. Successful publication is **INFERENCE — NOT TESTED**: it depends on supplying an identifier that passes the function's role check (inference from L2119). Any bypass of Access and the Worker is also inference, not established: no network restriction is relied on (L3374). **Detection, on both paths, as a separate gap:** no alert is specified for publications, corrections or verification-record inserts outside the founder's normal pattern. The audit rows are written by the same path the attacker uses (SR3 CDR-01). The founder is the only responder (SR3 CDR-08) |
| Recommendation | Specify an out-of-band notification to the founder for every publication and correction (for example an email or monitor alert written by the database or a separate path), so that an unexpected one is seen. Define a daily publication count alarm independent of the API. Add a "suspected false publication" step to the compromise procedure: closing public serving, then reviewing every version published since the last known-good time |
| Related | SR3 CDR-01, CDR-05, CDR-06, CDR-08, CDR-09; D27 (OPEN) |

### NIP-05 — A recheck cadence is documented, but no maximum undetected-change window is stated and no per-category window has been accepted

| Field | Content |
|---|---|
| Severity / Evidence / Type | High / CONFIRMED (cadence; D52 OPEN); NOT ESTABLISHED (maximum window) / Operational weakness |
| Sources | V1.0 L2373–2377 (cadence); V1.0 L2386 (stale banner after 3 days overdue); V1.0 L2412 (S3); R5 L974 (weekly cadence assumed for workload); R5 L1024–1028 (rechecks lapse during a pause; "Users may act on a stale deadline. The labels warn them; they do not correct the data"); AUD R-10: "A corrigendum, cancellation or changed date can remain shown as current for up to seven days, longer in some classes"; "The exposure window is not stated as a risk for the founder to accept" [AUD L69]. PROP L507, L508. R5 L348: D52 "The longest accepted window… per category". FDR L85: D52 OPEN. REV L184 |
| Scenario | 2, 9, 18 |
| Impact | Users miss an extended or brought-forward deadline, apply to a cancelled recruitment, or skip an extended one |
| Existing safeguards | Recheck cadence; stale banner after 3 days overdue; "last checked" label; "Closed — later dates may change"; S3 stops new publishing when rechecks fall behind |
| Why insufficient | Section 8.1 separates three things. (1) **The cadence** is documented: 7, 14 or 30 days by category, and one recheck after closing. (2) **The actual maximum window** is not stated anywhere. By inference it is at least the cadence interval, longer whenever rechecks are overdue or lapse in incident weeks and absences (R5 §7.3), and unbounded for closed notices after their single recheck unless flagged. (3) **The accepted window** (D52) is OPEN. The cadence is set by workload; it is not an accepted risk |
| Recommendation | Decide D52 per category, with the effect on users stated. To do so, first state the maximum window that the chosen cadence actually produces, including overdue rechecks, pauses and closed notices, then accept or reduce it. Measure late-found changes for four weeks as AUD R-10 suggests. Make "last checked" prominent on every deadline-bearing screen and reminder |
| Related | D52, D27 (OPEN); AUD R-10; PROP PUB-3; REV H-8 |

### NIP-06 — The "only through the publish function" guarantee is not yet in the architecture and is untested

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / PARTIALLY ESTABLISHED / Architectural weakness |
| Sources | AUD R-08 (High) [AUD L67]; PROP PUB-1 [PROP L480–484]; REV L391; R5 L1094; AUD L456: role tests "NOT RUN" |
| Scenario | 6, 7 |
| Impact | If PUB-1 is not built as specified, an `api` insert could create a published row without verification |
| Existing safeguards | PUB-1's column privileges, insert trigger and child-table triggers; role tests including "every insert case of PUB-1" [PROP L903] |
| Why insufficient | V1.0 has not been revised (REV: "FURTHER CORRECTION REQUIRED" [REV L42]), and no test has run |
| Recommendation | Carry PUB-1 into Version 1.1. Run T1 with the insert cases before any public notice |
| Related | AUD R-08; PROP PUB-1; T1 |

### NIP-07 — Source authenticity has no criteria; the official-domain allow-list has no owner, content or maintenance rule

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / PARTIALLY ESTABLISHED / Documentation gap |
| Sources | V1.0 L2040, L2267, L2662 (allow-list, override audit-logged); V1.0 L2677 (government sites "sometimes compromised"); R5 L1095 (short named list). No document defines an official domain or handles look-alikes, reposts or false content on a genuine site |
| Scenario | 1 |
| Impact | A fake recruitment notice reaches users with Bharat Notice's verification |
| Existing safeguards | Human tick; https allow-list; audit-logged override |
| Why insufficient | The tick has no criteria. The override exists without stated conditions. The allow-list's source and maintenance are not described |
| Recommendation | Define, for Stage 1, the named source list as the allow-list, with each entry's evidence of officialness (for example linked from a known state portal), who added it and when. Forbid overrides in Stage 1, or require a recorded reason and a second check. State what is done when an official site appears compromised |
| Related | D14 (OPEN, collection terms); V1.0 §13.6 |

### NIP-08 — Application links have no specific validation and are not re-checked after publication

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / NOT ESTABLISHED / Documentation gap |
| Sources | V1.0 L2045 (high-impact check of the "official application link"); V1.0 L2662 (allow-list stated for "source links"); V1.0 L2369 (recheck covers presence, corrigenda, extensions, cancellations, dates) |
| Scenario | 13 |
| Impact | A mistyped, outdated or later-hijacked application link sends users to a wrong or fraudulent portal |
| Existing safeguards | The human check at publication; links never typed into language text |
| Why insufficient | Nothing states whether application links must be on the allow-list (some legitimate portals may not be government domains: inference). Rechecks don't look at the link |
| Recommendation | State the rule for application links (the allow-list, or a recorded justification). Add the link's destination to each recheck. Show the domain of the link to users before they leave the app |
| Related | NIP-07; PROP PUB-3 |

### NIP-09 — Offline copies can't be recalled while a phone stays offline; corrections may not reliably reach scheduled reminders, older app versions or delivered alerts

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / CONFIRMED (offline limit; older-version limit); UNVERIFIED (reminder cancellation at sync); NOT ESTABLISHED (push recall or correction) / Architectural weakness |
| Sources | V1.0 L2808, L2205, L2886 (offline copies); V1.0 L2394, L2465 (reminders); R5 §4.3, L529, L532; R5 L149 (older versions, templates); V1.0 L1134, L1837, L2455 (push, Stage 2); AUD R-19 [AUD L78]; AUD L458 (device test BLOCKED); R5 L1171 (D51) |
| Scenario | 10, 11, 19 |
| The four reaches, kept distinct | **(1) Offline copies: CONFIRMED limitation.** A phone that stays offline, or from which the app has been removed, "keeps what it downloaded. That cannot be recalled" [V1.0 L2808]; for a withheld language, "which cannot be prevented" [V1.0 L2205]. **(2) Local reminders: documented mitigation, untested.** They "cannot be recalled or reworded from the server once scheduled" [V1.0 L2394], and are cancelled or rescheduled when the change reaches "the local copy" at sync [V1.0 L2465]. Before that sync, a reminder may fire on the old date (AUD R-19). **(3) Older app versions: CONFIRMED conditional limitation.** A version without the flag check keeps showing withdrawn template wording; "a forced update is not assumed [A]" [R5 §4.3]. **(4) Delivered push (Stage 2): NOT ESTABLISHED.** No document describes or tests a recall or replacement mechanism. R5's "notifications already delivered cannot be recalled" [R5 L532] is a design statement, not verified provider behaviour. V1.0's Stage 2 flow sends a new push for high-impact changes to tracking installations [V1.0 L1837]; that is a follow-up, not a correction of the earlier message, and delivery is best-effort [V1.0 L1134, L2455] |
| Impact | Users whose phones stay offline see old dates until they sync. Users who don't open the app may get reminders on an old date for withdrawn or changed notices. Older app versions keep withdrawn template wording. A delivered alert may not reliably be corrected |
| Existing safeguards | "May be out of date" after 3 days; reminder wording that never asserts validity; reminder cancellation at sync; server-issued cursor; inbox comparison at sync; Stage 2 follow-up push for high-impact changes |
| Why insufficient | Labels warn; they don't correct. Cancellation at sync depends on the app being opened. D51 is OPEN. No minimum supported version is enforced. Push correction is not established either way. Nothing has been tested on a device |
| Recommendation | Run the device test (bookmark, withdraw or change the date, do not open the app). Decide D51 with that result. Decide whether to announce and enforce a minimum app version for template-flag support |
| Related | D51 (OPEN); AUD R-19; PROP PUB-5 |

### NIP-10 — Edge and query caching may serve corrected or taken-down content; purge reach is unverified

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / UNVERIFIED; CONFLICT / Unverified provider dependency |
| Sources | V1.0 L1444; V1.0 L2807 ("How quickly a purge takes effect for this API is to be tested. [T]"); AUD R-28 [AUD L92]; REV H-4 [REV L280]; R5 SIM-4 removes the head-hash cache key [R5 L368] |
| Scenario | 10 |
| Impact | Taken-down or corrected content stays visible for the cache lifetime, or longer if a cache sits in front of the Worker |
| Existing safeguards | Short proposed lifetimes; purge; the gate checked before cached responses (in the text) |
| Why insufficient | The diagrams and text disagree on where the cache sits; Workers Cache and Hyperdrive caching behaviour are untested |
| Recommendation | Adopt REV H-4's correction (forbid Workers Cache on public routes) and test it. Measure the time from takedown to absence at the edge. Correct the diagrams |
| Related | AUD R-28; REV H-4; PROP REG-4 |

### NIP-11 — Correction rules differ between V1.0 and R5; prose can be dropped; "decision-critical" isn't defined in one place

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / CONFLICT / Documentation gap |
| Sources | V1.0 L2223 (carry-forward by hash), L2224 (marker optional: "a Verifier can set"); AUD R-26 [AUD L90]; PROP L513–515; R5 L1096 (automatic marker; "re-verification of prose on such corrections"); R5 L1130 (step 5's field list) |
| Scenario | 12, 21 |
| Impact | A correction can keep prose that contradicts the new facts (V1.0), or drop prose that explained a restriction (PROP L515) |
| Existing safeguards | The under-correction marker; structured facts |
| Why insufficient | The two rules are not reconciled. PROP's "dropped" prose has no stated minimum. The list of decision-critical fields that triggers re-verification is not stated alongside the rule |
| Recommendation | State in one place the decision-critical field list (R5 step 5 is a candidate) and the re-verification rule. Specify what must remain in a corrected version if prose is dropped (at minimum, the structured conditions and the under-correction notice) |
| Related | AUD R-26; PROP PUB-4; NIP-16 |

### NIP-12 — Shared rendering elements and compromised write paths can change many notices at once

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / PARTIALLY ESTABLISHED / Architectural weakness |
| Sources | V1.0 L2177 (facts rendered "from localised labels and formats"); R5 L1101 (templates "verified once"); R5 §4.3; V1.0 L2139 (no bulk approve); V1.0 L2122 |
| Scenario | 17, 20 |
| Impact | A wrong label (for example an age label) or template appears on every notice. A compromised Owner identity can publish many notices in a loop (NIP-04, path A). A stolen `api` credential may be able to as well (path B, inference, not tested) |
| Existing safeguards | Template withdrawal flag; no bulk approve; immutable history |
| Why insufficient | Verification of labels and templates is once only, with no stated reviewer independence. The withdrawal flag doesn't reach older versions. No rate limit is specified for the inferred Path B route if it can operate without passing through the API. Whether that route exists and bypasses the API is not established and has not been tested |
| Recommendation | Treat label and template changes as releases requiring the same per-language verification record as notices, and test them against sample notices. Add the publication alarm of NIP-04 |
| Related | SIM-7; D36 (OPEN); NIP-04 |

### NIP-13 — Omissions and wrong words in prose aren't caught by any structural control

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / CONFIRMED / Architectural weakness (inherent) |
| Sources | V1.0 L2180; V1.0 L2197; V1.0 L2115 |
| Scenario | 4, 5 |
| Impact | A summary that is accurate but incomplete leads a user to apply when they are ineligible, or not to apply when they are eligible |
| Existing safeguards | Conditions as structured items; R/D matrix; PROP: conditions outside the fixed list block publication unless verified |
| Why insufficient | The completeness of prose against the original is a human-only judgement |
| Recommendation | Keep prose short and subordinate to the structured conditions. Show the structured conditions above any summary. State in the app that the official notice prevails |
| Related | NIP-01; NIP-02 |

### NIP-14 — Under D43 (6), or when a source disappears, only partial evidence of the original remains; Stage 1 has no "source gone" handling

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / PARTIALLY ESTABLISHED / Documentation gap |
| Sources | R5 L1126 (step 1: addresses, time, SHA-256, size, page count); R5 L1129 (under (6): "store no original"; keep the verified facts, the source address, and "the file's hash and size"); R5 L1130 (step 5: "Each field with the as-printed text and page reference"); R5 L1140 (file "deleted once step 7 has passed"); R5 L1141 ("If the source has changed or disappeared, there is no retained copy to compare with"); R5 L1142 (intermediates "deleted with the file"; "under (6) no full extracted text is stored in the database"); V1.0 L2289 (reference-only record); V1.0 L2369 (recheck: "still there"); V1.0 L1803 (Stage 2 only: "never an automatic withdrawal") |
| Scenario | 2, 14, 15 |
| Impact | When a user disputes a fact, or the source changes or vanishes, the founder can show only part of what the original said. A notice whose source has vanished stays published with a dead link |
| What can later be shown under (6) | That a file with the recorded hash, size and page count was retrieved from the recorded address at the recorded time. This is the founder's own record, not independent proof. Also: whether a later download is the same file; the verified facts as published; and, **only if it is retained**, the as-printed text and page reference of each decision-critical field from step 5 |
| What cannot be shown under (6) | The original document itself (a hash cannot reconstruct it). Its layout, surrounding clauses, tables, annexures, images, signatures, seals and any field not extracted. What a changed or vanished source said beyond the extracted fields. That the extracts match the original, since they are one reader's record |
| Existing safeguards | Step 1 provenance (address, time, hash, size, page count); step 5's as-printed text and page references; earlier versions kept |
| Why insufficient | R5 does not state whether step 5's as-printed text survives the deletion of the working copy, or where it is kept (retention **NOT ESTABLISHED**, section 5.1). Even if it is kept, it is not equivalent to the complete original. No Stage 1 state or label for "source no longer available" is defined |
| Recommendation | State whether step 5's as-printed text and page references are kept after the working copy is deleted, where and for how long, under each D43 option. If they are kept, name them as the evidence of record and state their limits (above). Define the Stage 1 handling and label for a source that disappears |
| Related | D43, D14 (OPEN); SR4 DD-03 |

### NIP-15 — No incident procedure for a wrong published fact; the report channel has no response target

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / NOT ESTABLISHED / Operational weakness |
| Sources | PROP L531, L534; R5 L1096; V1.0 L2410 (S1); REV H-10 [REV L286]; AUD R-27 [AUD L91] |
| Scenario | 23 |
| Impact | A reported error stays live; users who already acted aren't told |
| Existing safeguards | Email link; daily inbox reading; S1; the under-correction marker; the inbox entry at sync for bookmarked notices |
| Why insufficient | There is no target from report to marker; no severity classes for factual errors; no step to tell affected users beyond the inbox; no post-incident review. During absence, corrections wait (PROP L785) |
| Recommendation | Write a short procedure: triage within a stated time; set the marker first; correct; record cause; review weekly. Give the caretaker (if appointed) the marker permission, as REV H-8 suggests |
| Related | D27 (OPEN); REV H-8, H-10, M-5 |

### NIP-16 — V1.0 and R5 describe several publication controls differently; no reconciled Stage 1 specification exists

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / CONFLICT / Documentation gap |
| Sources | (1) Second pass: V1.0 L2232 after publication, high-impact only; R5 L1132–1134 before publication, every new notice. (2) Marker: V1.0 L2224 optional; R5 L1096 automatic. (3) Carry-forward: V1.0 L2223; R5 L1096. (4) Sync: V1.0 L1445 timestamp; R5 L1097 server cursor. (5) "Last updated" banner: V1.0 L2400 after 3 days; R5 L1026 after 24–36 hours [A], cited alongside V1.0 §14.8. (6) Label: V1.0 L2385 "Last verified on"; PROP L505 and R5 L1095 "last checked". (7) Templates: PROP L494 server-side; R5 SIM-7 bundled |
| Scenario | 9, 21 and others |
| Impact | An implementation from V1.0 would publish before the second pass and keep stale prose on corrections |
| Existing safeguards | REV's verdict that further correction is required [REV L42] |
| Why insufficient | Version 1.1 doesn't exist; R5 is not approved |
| Recommendation | Produce one Stage 1 publication specification, reconciling these seven points, before schema work starts. This review doesn't choose between them |
| Related | REV §1; AUD L536 |

### NIP-17 — Public "verified" wording may convey more assurance than R5's definition supports

| Field | Content |
|---|---|
| Severity / Evidence / Type | Low / CONFLICT (label wording); PARTIALLY ESTABLISHED / Documentation gap |
| Sources | V1.0 L2385 ("Last verified on (date)"); R5 L1157 ("does not mean independently verified, and the publish record must not say so"); PROP L505; V1.0 §16.9 (non-affiliation) |
| Scenario | 9, 12 |
| Impact | Users may read "verified" as confirmed by the government or by an independent party |
| Existing safeguards | Non-affiliation statement on every notice; "confirm on the official site" warnings |
| Why insufficient | R5 restricts the publish record, not the public wording |
| Recommendation | Use "last checked against the official notice on (date)" in the app, and avoid "verified" alone in user-facing text |
| Related | NIP-16 |

### NIP-18 — No publication-integrity control has been tested

| Field | Content |
|---|---|
| Severity / Evidence / Type | Informational / CONFIRMED / Documentation gap |
| Sources | AUD L436, L456, L458; REV L28, L353; V1.0 L2110 |
| Scenario | All |
| Impact | Every safeguard in section 10 is a design statement |
| Recommendation | Before launch, run: T1 role tests with PUB-1 insert cases; the device test of withdrawal and date change; cache purge timing; timed takedown and correction drills; the three-language trial; the restore drill of NIP-03 |
| Related | SR1 CPB-05; SR3 CDR-13; SR4 DD-15 |

---

## 13. Recommended corrections

These are recommendations for the founder's consideration. None is approved, and none changes a decision status.

1. **Reconcile the publication specification** (NIP-16, NIP-11) in Version 1.1. It must include the decision-critical field list and the second-pass timing.
2. **Protect corrections and withdrawals across restores** (NIP-03). Keep an off-database record of publication events and reconcile it before a restored database serves. Qualify R5's protections for rollbacks.
3. **Add out-of-band publication alerts** (NIP-04, NIP-12) and a "suspected false publication" step in the compromise procedure.
4. **Decide D36 with the founder's stated ability and a recorded trial** (NIP-02) before the first public notice.
5. **Decide D52 per category** (NIP-05), with the user effect stated, and measure late-found changes.
6. **Write source-authenticity criteria** and an owned allow-list; restrict overrides (NIP-07). **State the application-link rule** and recheck links (NIP-08).
7. **Run the device test and decide D51** (NIP-09). Decide on a minimum app version.
8. **Fix cache placement and test purges** (NIP-10).
9. **Define the evidence of record under D43 (6)** and the "source gone" handling (NIP-14).
10. **Write a short wrong-fact incident procedure** with a response target (NIP-15).
11. **Use "last checked against the official notice"** in user-facing wording (NIP-17).
12. **Consider an independent sample check** of high-impact notices (NIP-01), and record the founder's acceptance of solo verification as a launch risk.
13. **Run the tests listed in NIP-18** before launch.

---

## 14. Unresolved founder decisions and questions

**Decisions (all OPEN; this review changes none):**
- **D36:** language verification.
- **D52:** undetected-change window.
- **D51:** background sync.
- **D27:** limits, caretaker and second alarm contact.
- **D43:** deletion strategy, and with it whether originals are kept.
- **D14:** legal review, including collection terms.
- **D24:** recovery point.
- **R-POL:** register recovery.
- **D39** and **D55:** serving rules.
- **UQ-03:** independent human security reviewer.

V1.0's D8 (showing AI drafts labelled "unverified") is not in the Stage 1 register and is not proposed.

**Questions for the founder:**
1. Do you accept that, in Stage 1, every fact is checked only by you, and under what conditions (NIP-01)?
2. Which languages can you verify at notice grade, and when will the trial run (NIP-02)?
3. After a restore, how will you know which corrections and withdrawals to redo (NIP-03)?
4. Do you want an alert for every publication, so that one you did not make is noticed (NIP-04)?
5. What undetected-change window will you accept for each category (NIP-05)?
6. What makes a source "official" for this service, and who keeps the list (NIP-07)?
7. Must application links be on the allow-list (NIP-08)?
8. Should a second pass come before or after publication (NIP-16)?
9. Under D43 (6), what record will show what the original said (NIP-14)?
10. Who reads "report a problem" emails when you are away, and within what time (NIP-15)?

---

## 15. Overall assessment

**Material weaknesses identified; correction required.**

**Reasons:**
1. **The central promise rests on one person.** "Verified" means one person's reading, in three languages whose competence is unstated (NIP-01, NIP-02). The sources state this.
2. **Several paths let a wrong notice stay or return without a warning.**
   - A source change unnoticed for a window that no document bounds and the founder hasn't accepted (NIP-05).
   - A rollback silently reverting corrections and withdrawals (NIP-03).
   - A compromised founder identity publishing false notices through the documented checks, and possibly a stolen `api` credential (inferred, untested), with no specific alert in either case (NIP-04).
3. **Corrections can't reach everything.**
   - A phone that stays offline keeps what it downloaded; the sources state this candidly (NIP-09).
   - Corrections may not reliably reach scheduled reminders, older app versions or caches, and the mitigations are untested (NIP-09, NIP-10).
   - Recall or correction of a delivered push is not established (NIP-09).
4. **The specification is not settled.** V1.0 and R5 conflict on several controls (NIP-16).
5. **"Insufficient evidence" was considered.** Nothing is built or tested (NIP-18). But the weaknesses above follow from the documented design and its own stated limits, not from missing evidence.

**Positive observations (design intent only, untested):**
- one publish function; immutable versions;
- structured facts rendered identically in every language;
- item-by-item lists that cannot lose an item quietly;
- "not stated" as a verified status;
- no partially verified or unverified public state;
- no machine translation to fill gaps;
- reminder text that never asserts validity;
- R5's honest table separating same-person checks from independent ones;
- candid statements of what cannot be recalled.

No decision is approved by this review. UQ-03 remains OPEN.

---

## 16. Source references

| Ref | Location | Used for |
|---|---|---|
| V1.0 L1012, L1124, L1127, L1134, L1143 | §7–8 | Deferred two-person rule; offline freshness; replacement; best-effort push; languages |
| V1.0 L1334–1376, L1428 | §9, §10 | Access, roles, upload, editor, audit, idempotency; processor privileges |
| V1.0 L1435–1445 | §10.4–10.5 | Versions; withdrawal; caching; sync |
| V1.0 L1656–1762 | §12 | Stage 1 manual path; Stage 2 extraction, OCR, AI |
| V1.0 L1772–1850 | §13 | Manual watching; change events; collection policy |
| V1.0 L1983–2139 | §14.1–14.3 | Lifecycle; "verified"; enforcement layers and guarantees |
| V1.0 L2141–2226 | §14.4–14.5 | Language policy; corrections |
| V1.0 L2230–2322 | §14.6–14.7 | Solo reviewer; category rules; evidence records |
| V1.0 L2324–2422 | §14.8 | Limits; rechecks; display states; absence banners; stop rules |
| V1.0 L2428–2585 | §15 | Notifications; reminders; push |
| V1.0 L2644, L2662, L2677–2685, L2727 | §16.2–16.9 | Read-only API; URL validation; malicious documents; non-affiliation |
| V1.0 L2757–2891 | §16.12 | Procedures T and C; what cannot be promised |
| V1.0 L2964, L3146 | §16.13 | Register kinds; re-application after restore |
| V1.0 L3596–3604 | §17.8 | Recovery points; re-entry from retained originals |
| R5 L118, L149, L301–312, L347–348, L368, L371 | §1, §3 | Roles; SIM-4, SIM-7; D36; D51; D52 |
| R5 L222–223 | §3 R-POL | Verifying events; Worker-key holder |
| R5 L416 | §4.1 | New epoch after restore |
| R5 L522–537 | §4.3 | Template withdrawal effects |
| R5 L966–976, L1023–1028 | §7 | Language-review time; freshness during a pause |
| R5 L1090–1119 | §8 | Stage 1 scope; protections preserved and changed |
| R5 L1120–1176 | §8.1 | Manual intake; working copies; kinds of check; deferred items |
| FDR L67–85 | Register | Status of D14, D18, D24, D27, D36, D39, D43, D48, D50, D51, D52, D55, R-POL (all OPEN) |
| AUD L16, L39, L67–71, L78, L89–93, L114, L353–354, L436–459, L478–536 | Audit | R-08 to R-12, R-19, R-25 to R-29, R-45; tests |
| PROP L54, L75, L164, L241–247, L480–542, L552–588, L711–746, L785, L903–904, L1019–1037 | Proposal | PUB-1 to PUB-7; REG-1, REG-4; OPR; DAT; D36, D27, D18; risks |
| REV L12, L28, L42, L184–198, L268, L280, L284–287, L301–310, L343–347, L386, L391–393, L415 | Final review | Verdict; absence effects; C-1; H-4, H-8 to H-11; M-5, M-6, M-11, M-12, M-14; decisions; simplifications |
| SR1 to SR4 | Earlier reviews | Section 11 |

---

*INVESTIGATION ONLY — NOT APPROVED. This is an AI-assisted preliminary review for founder-led examination. It is not an independent human security audit, provider verification or proof of security.*
