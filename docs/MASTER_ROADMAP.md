# Bharat Notice — Master Roadmap (PROPOSED)

---

## 0. Document control

| Field | Value |
|---|---|
| Status | **PROPOSED — CONTENTS NOT APPROVED.** Created with the founder's permission to create this file. Creating it does not approve its contents and authorises no task, gate, command or file change listed in it |
| Version | 0.15 (Phase 1 publishing core, APP-P1-10, reference lists, phrases and golden set accepted; corrections (V6/V7) accepted; roadmap contents still not approved) |
| Date | 1 December 2026 (created); 2 December 2026 (versions 0.2 and 0.3) |
| Related documents | Entry point `CLAUDE.md`; index `docs/PROJECT_INDEX.md`; snapshot `docs/PROJECT_STATE.md`. This file remains the single task list |
| Prepared by | The AI assistant (Claude), at the founder's instruction |
| Authority for creation | Founder instruction of 1 December 2026: "You may now create only `docs/MASTER_ROADMAP.md`, using the corrected structure." The same instruction: "Do not treat this permission as permission to proceed with any subsequent task." |
| Founder directions applied | Four workstreams (GOV, APP, PFI, INT); APP is the primary product-development priority; PFI is an independent tool, parked, and never a dependency of APP; INT is inactive and undefined; G7-A must not start automatically; Phase 1 restrictions preserved exactly; unapproved specifications stay unapproved; the completion framework stays a proposal; conflicts are recorded, not resolved |
| Based on | The read-only project audit and the Founder Status Reconciliation Report of 1 December 2026 (conversation only); the project files cited below; three conversation transcripts (section 1.3) |
| Approval of contents | **Not given.** Pending founder review (gate `GATE-GOV-01`) |

**What this document is not:**
- not an approval of any architecture, specification, decision, task or test;
- not a grant of any permission (decision approval, P-D or P-F);
- not a change to any existing acceptance or approval status;
- not a resolution of any conflict (section 14 lists them).

---

## 1. How to read this roadmap

### 1.1 Status legend

| Code | Status | Meaning in this roadmap |
|---|---|---|
| **ACC** | Accepted / completed | The founder has accepted or closed it (quoted in section 4), or a founder decision record says so. A qualifier such as *(provisional)* is kept exactly as the founder worded it |
| **IMP** | Implemented but not accepted | Work exists in the project, but no founder acceptance was found |
| **DRF** | Draft | A document or design that exists but is marked draft, proposal or planning |
| **PND** | Pending approval | Waiting for a founder decision or permission |
| **BLK** | Blocked | Cannot proceed until a named gate or dependency is satisfied |
| **NS** | Not started | No work exists |
| **UNK** | Unknown | The evidence is missing, ambiguous or unverified |

### 1.2 Evidence labels

| Label | Meaning |
|---|---|
| **[F]** | Fact verified by reading the cited project file and line |
| **[R]** | Reported by a project document or by a delegated read-only reader during the audit; not re-verified line by line |
| **[C]** | Conversation record. A direct quotation of the founder's words is shown in quotation marks with its transcript and line. A paraphrase or summary is marked "(summary)" and is never presented as a quotation |
| **[P]** | Proposal made in this roadmap; not approved |
| **[O]** | Open decision or unresolved conflict |
| **[U]** | Unknown or not determinable from the available evidence |

### 1.3 Conversation transcripts used

These are Claude Code session transcripts in the user's Claude project folder. They are **not project files**. Line numbers are JSONL line numbers in each file. They were searched read-only.

| Short name | File (in `C:\Users\soura\.claude\projects\C--Projects-bharat-notice\`) | Period covered (approximate) |
|---|---|---|
| **T1** | `3d4bb50f-bf66-4d9a-a20e-ee44610f571c.jsonl` | 24–28 November 2026: relocation, founder decisions, Phase 1 preparation, Technical Decision Proposal, package readiness, P-FI proposal and P-FI stages up to the overflow plan |
| **T2** | `eb0dc0c3-6db8-4a4f-8ea7-56e17ceb1e74.jsonl` | 28–30 November 2026: B-tree acceptance through the reference-search design |
| **T3** | `ddfc3227-b9cf-4293-a0af-a6798e17a705.jsonl` | 30 November – 1 December 2026: reference search RS-1 to RS-3, G7 specification, audit, reconciliation, this roadmap |

Work before T1 (Phase 0 and earlier planning) is documented in project files only. Where no transcript exists, an item is **not** marked unaccepted for that reason alone.

### 1.4 Three separate permission controls

Every gate in section 5 is one of these. They are never combined or inferred from each other.

| Control | What it permits | Example |
|---|---|---|
| **DEC** | Approval of a specification, a decision or an acceptance | "G7-A Revision 6 is approved" |
| **P-D** | Creating or editing named files | "You may modify exactly `tools/pfi-core/README.md`" |
| **P-F** | Running named commands or tests | "Run `node --test "test/**/*.test.ts"` once" |

For the application, the founder's FD-numbered decisions serve as DEC records. Any file or command permission for APP work is recorded as P-D or P-F in the same way.

---

## 2. Project overview and the four workstreams

**The product (from unapproved documents) [F]:** "an independent Government Opportunity Intelligence Platform for India" that collects government opportunities, "explains them in plain language in Bengali, Hindi and English, and helps citizens track deadlines and changes" (`docs/MVP_BUILD_SPECIFICATION.md` line 71, quoting `TECHNICAL_ARCHITECTURE.md` line 175). The first release covers West Bengal (MVP spec line 72). Citizens use an Android app without logging in; the operator uses a web admin dashboard (MVP spec lines 73–75). **These documents are unapproved** (section 13.1).

| Workstream | Scope | Founder direction (1 December 2026) |
|---|---|---|
| **GOV** | Governance, approvals, documentation and acceptance records | Supports APP; never the primary product-development workstream. A small number of record-reconciliation tasks may come first in the proposed sequence (section 13). Nothing resolved silently |
| **APP** | The Bharat Notice application: `apps/*`, `packages/shared`, database, hosting, launch | **Primary product-development priority** |
| **PFI** | `tools/pfi-core`: the independent, read-only SQLite and WAL inspection tool | "Treat PFI as an independent tool." Remaining work recorded; **parked**; must not delay APP; **G7-A must not start automatically** |
| **INT** | Any future integration between APP and PFI | **Inactive and undefined.** "Do not invent an integration requirement" |

**Structural facts [F]:**
- `tools/pfi-core` is "an isolated external tool. It is not an npm workspace, and no application package imports it" (`tools/pfi-core/README.md` lines 3–5).
- The root `package.json` workspaces are `apps/*` and `packages/*` only.
- **No APP task in this roadmap depends on any PFI task.**

---

## 3. Identifier conventions

### 3.1 New identifiers used only in this roadmap

| Pattern | Meaning |
|---|---|
| `GOV-nn` | Governance task |
| `APP-<stage>-nn` | Application task; stages `P0` (Phase 0 carry-over), `P1` (Phase 1 preparation, offline), `P1D` (Phase 1 with a database), `GS` (golden test set), `P2`–`P7`, `REG` (register and deletion machinery), `S2` (Stage 2 features) |
| `PFI-nn` | PFI task |
| `INT-nn` | Integration placeholder |
| `GATE-<stream>-nn` | Founder gate (section 5) |

### 3.2 Existing identifiers, preserved exactly

FD-1a to FD-11 and MM-1 (`docs/FOUNDER_DECISIONS.md`); MVP-D0 to MVP-D8, CON-1 to CON-15, S1–S19, G1–G11 and M1–M22 (`docs/MVP_BUILD_SPECIFICATION.md`); D1–D55, UQ-01 to UQ-09, Q-L1 to Q-L10, R-POL (architecture, Revision 5 and the decision register); the P-FI decision numbers D1–D26, G1–G9, R1–R3, F1–F6, D-R*, D-AS, D-TD, D-SEQ, C1–C3 (`tools/pfi-core/README.md`, `docs/REFERENCE_SEARCH_SPEC_REVISION_3.4.md`); D-G7-1 to D-G7-25 and C-1 to C-6 (`docs/G7_COMPOSITION_SPEC_REVISION_6.md`).

### 3.3 Label collisions and the qualified forms used here [O]

| Label | Meanings | Written in this roadmap as |
|---|---|---|
| D1, D2, D11, D13, D14 … | P-FI register numbers and app-level register numbers are unrelated (README line 27 [F]) | "P-FI D14" or "register D14" / "V1.0 D1" |
| "D2" in FD-5 | FD-5 is labelled "(D2)" for Drizzle; FD-9 is "MVP-D2" (categories) (`FOUNDER_DECISIONS.md` lines 28, 66 [F]) | "FD-5 (D2, ORM)" and "MVP-D2 (categories)" |
| G7 | P-FI composition step; and MVP launch gate G7 (written procedures, MVP spec line 421) | "P-FI G7" (G7-A, G7-B) and "MVP gate G7" |
| G1–G9 | P-FI founder decisions (README lines 37–49); MVP launch gates G1–G11 | "P-FI G1" and "MVP gate G1" |
| "Revision 6" | The P-FI SQLite specification (not a project file); `G7_COMPOSITION_SPEC_REVISION_6.md`; and Revision 6 of the Technical Decision Proposal (T1 line 1180) | "SQLite Revision 6", "G7 spec Revision 6", "TDP Revision 6" |
| "Phase" | Project Phases 0–7 (MVP spec); and resolution-sequence Phases 0–4 in the decision register [R] | "Phase n" (project) and "register phase n" |
| S1–S12 / S1–S19 | Reference-search steps; and MVP security requirements | "search step S10" and "MVP S10" |
| R5 | Requirement R5 (three languages); and Revision 5 (`FOUNDER_DECISIONS_STAGE_1.md`) | "requirement R5" and "Revision 5 (R5)" |
| "Stage" | Architecture Stages 1–2; and P-FI implementation Stages 1–6 (T1) | "Stage 1 (architecture)" and "P-FI Stage 4" |

---

## 4. Completed-work baseline

Each row separates **historical acceptance** (what the founder said, from transcripts) from the **formal project record** (what a project file says). Neither replaces the other.

### 4.1 APP baseline

| Item | Status | Historical acceptance [C] | Formal project record | Notes |
|---|---|---|---|---|
| Phase 0 groundwork (skeleton, tooling, tokenisation check, emulator reminder test, APK size) | **ACC** (with limitations) | FD-1a/FD-1b/FD-2 wording recorded in T1 line 513 | `docs/FOUNDER_DECISIONS.md` lines 17–23 [F]: "Phase 0 outputs accepted with the limitations…"; "Phase 0 closed" | Carry-overs in APP-P0 (section 7.1). `docs/PHASE_0_REPORT.md` §9 [F] |
| Relocation to `C:\Projects\bharat-notice` | **ACC** (founder statement of completion) | T1 line 3: "We have relocated the Bharat Notice project to this permanent location… The relocation and verification are complete." | `docs/RELOCATION_REPORT.md` line 9 [F] still says "Awaiting founder review" | Record mismatch: `GOV-11`. Original-folder clean-up pending |
| Founder decisions FD-1a, FD-1b, FD-2, FD-3, FD-4, FD-5 | **ACC** (decided) | T1 lines 513, 545 | `docs/FOUNDER_DECISIONS.md` lines 14–52 [F] | FD-3 is "AUTHORISED for Phase 1 only, local, preparation-only mode" (line 32) |
| Phase 1 preparation: `packages/shared` rules (`languages`, `field-rules`, `language-readiness`, `forbidden-fields`) and 18 tests with a synthetic fixture | **IMP** | T1 line 871: "The Phase 1 preparation-only status report is received." T1 line 942: "The Phase 1 implementation audit is reviewed." No acceptance found | Source headers say "Phase 1 preparation-only (FD-3)" [F]. **No recorded test run in any project file** [F] | **Execution evidence exists in the transcript only [C]:** command output at T1 line 841 ("# tests 18 … # pass 18 # fail 0 … exit=0") and a re-run during the audit at T1 line 916 (same counts), on 25 November 2026, under the 25 November permission. The status report is a chat message (T1 line 862), not a file: "Phase 1 is **not complete**." `GOV-06` |
| Phase 1 preparation: `apps/api/db/roles.sql` | **IMP** | As above | File header: "WRITTEN, NOT EXECUTED" (line 5) [F] | Open points in lines 89–102 [F]: `GATE-APP-09` |
| Technical Decision Proposal (TDP), Revision 20 | **ACC** (as the current technical proposal) | T1 line 1600: "Revision 20 of the Technical Decision Proposal has been reviewed and accepted as the current technical proposal." | **Not a project file** [F: not in `docs/`] | Content not reproduced here [U]. `GOV-07` |
| Package Approval Readiness Check | **ACC** (passed) | T1 line 2497: "The Package Approval Readiness Check has passed." | No project record [F] | Executed under the founder's authorisation (T1 line 1977) |
| Four packages: `drizzle-orm` 0.45.4, `pg` 8.23.1 (apps/api dependencies), `@types/pg` 8.23.1 (apps/api devDependencies), `@types/node` 22.20.5 (root devDependencies) | **PND** (approved in principle; installation not approved) | T1 line 1152: "I agree with the four-package approach in principle"; T1 line 2497: "I am considering approving installation of exactly these four packages"; T1 line 5822: "…execution remains NOT APPROVED." (the r4 installation test harness) | Not installed: `package-lock.json` has no `drizzle` entry [F] | `GATE-APP-01` to `GATE-APP-03` |
| E1 process check (installation preparation) | **ACC** | T1 line 3384: "E1 preparation check has been reviewed and accepted." | No project record | Evidence file was in a session scratchpad (T1 line 3384) [U: may no longer exist] |
| Android development environment | Fact recorded | T1 line 2796 (founder): "Android Studio is already installed on my laptop, and I have already created an Android application… stored in a separate folder, outside `C:\Projects\bharat-notice`." | No project record | Relevant to APP-P4; not assessed here |

### 4.2 PFI baseline

The P-FI governing specification, **SQLite Revision 6, is NOT APPROVED and is not a project file** (README line 11 [F]). Accepted P-FI stages were accepted against it as written; that acceptance does not approve the specification.

Latest recorded full verification, covering every module together [R]: RS-2 final run on 1 December 2026 — 468 unit tests in 103 suites, 327 control checks in 89 suites, 0 failures; both type-checks exit code 0 (README lines 54, 941). RS-3 ran one controls file: 102 tests, 0 failures (README line 56). These are reported results; no test was run for this roadmap.

| Item | Files [F] | Reported tests (README line) [R] | Historical acceptance [C] | Formal project record [F] | Status |
|---|---|---|---|---|---|
| `outcome.ts`, `byte-reader.ts`, `wal-checksum.ts` | `src/`; tests for byte-reader and wal-checksum (outcome is exercised by all tests) | 21 tests / 6 suites (24) | T1 line 6764: "We have completed and verified: `src/outcome.ts` `src/byte-reader.ts` `src/wal-checksum.ts` `src/varint.ts`" | None | **ACC** (founder: "completed and verified"; the word "accepted" not used) |
| `varint.ts` | src + test | 49 / 10, 12 vectors (23) | T1 line 6720 (README recording approved); T1 line 6764 as above | README line 25: clarification "Approved… Implemented" | **ACC** (as above) |
| `db-header.ts` (with page-count limit) | src + test | 83 / 17 (22); 90 / 18 (21) | T1 line 6879: "The Stage 3 implementation is accepted provisionally." T1 line 7022: "We have completed and verified: … db-header.ts" | README line 22: "Accepted provisionally by the founder" | **ACC** (provisional) |
| `wal.ts` (P-FI Stage 4) | src + test | 122 / 24; 129 / 27 (19–20) | T1 line 7424: "The Stage 4 implementation and verification are accepted." T1 line 7431: "Stage 4 WAL is complete and accepted." | README line 26 (decisions only) | **ACC** |
| `page-source.ts` (P-FI Stage 5) with fixes F1–F4, F5–F6 | src + test | 169 / 38; 179 / 39; 193 / 42 (16–18) | T1 line 7875: "Stage 5 (P-FI page-source implementation and F1–F4 integrity corrections) is provisionally accepted." T1 line 8719: "F5 and F6 are accepted." | README lines 175, 219 (fixes approved) | **ACC** (provisional) |
| D6-A real-SQLite controls | `controls/fixtures/`, `controls/controls.test.ts` | 34 / 34 (15) | T1 line 8719: "D6-A validation against the original 34 real-SQLite controls is also accepted." | README line 15 | **ACC** |
| D6-B B-tree oracle | `controls/oracle-btree.ts`, `controls/oracles/` | (28) | T1 line 8921: "The D6-B SQLite oracle report is reviewed and accepted as independent reference evidence…" | README line 28 | **ACC** |
| `btree.ts` | src + test + controls | 248 / 50; 109 / 24 (30) | T2 line 57: "The B-tree page-structure stage is formally accepted." | None | **ACC** |
| `rowid-search.ts` | src + test + controls | 279 / 60; 139 / 35 (33) | T2 lines 206, 215: requests "before formal acceptance". T2 line 282: "Review the accepted P-FI core, D6-A controls, D6-B oracle, rowid-search implementation…" (wording ambiguous as to whether "accepted" covers the rowid-search implementation). No standalone acceptance found | None | **UNK** (acceptance wording ambiguous) — `GOV-04` |
| D6-C1 fixtures | `controls/fixtures-d6c/`, `controls/generate-d6c.ts` | 36 / 15 (34) | T2 line 390: "D6-C1 is accepted and closed." | README line 281 (completion note) | **ACC** |
| D6-C2 oracle | `controls/oracle-d6c.ts`, `controls/oracles-d6c/` | 14 / 10 (35) | T2 line 494: "D6-C2 has been accepted and closed." | README line 35 | **ACC** |
| `overflow.ts` | src + test + controls | 313 / 68; 202 / 64 (39) | T2 line 558: "The overflow-chain implementation is accepted and closed based on your report." | None | **ACC** |
| `ownership.ts` (D14) | src + test + controls | 335 / 73; 206 / 68 (42) | T2 line 940: "D14 page ownership is accepted and closed." | None | **ACC** |
| `record.ts` | src + test + controls | 358 / 77; 211 / 71 (45) | T2 line 1145: "Record decoding is accepted and closed." | None | **ACC** |
| `schema.ts` | src + test + controls | 390 / 86; 219 / 76 (48) | T2 line 1456: "Schema Lookup has been formally accepted." | None | **ACC** |
| `blob-location.ts` | src + test + controls | 407 / 90; 225 / 81 (51) | T2 line 1657: "Blob Location (§1.8) has been formally accepted." | None | **ACC** |
| Reference Search specification, Revision 3.4 | `docs/REFERENCE_SEARCH_SPEC_REVISION_3.4.md` | — | T3 line 777: "Revision 3.4 has been accepted as the planning specification." | File line 3: "Status: planning document" | **ACC** (as the planning specification) |
| RS-1: `reference-search.ts`, `node-crypto.d.ts`, unit tests | src + test | 61 / 13; 468 / 103 (54) | T3 line 1771: "RS-1 is accepted as an intermediate stage…" | README line 52 | **ACC** (intermediate stage) |
| RS-2: reference-search controls | `controls/reference-search.controls.test.ts` | 102 / 8; 327 / 89 (54) | T3 line 2844: "RS-1 and RS-2 have been accepted as intermediate stages." | README line 53 | **ACC** (intermediate stage) |
| RS-3: README documentation | `tools/pfi-core/README.md` | 102 / 8, one command (56) | T3 line 3255: "RS-3 has been accepted." | README line 56 still says "Awaiting the founder's review" | **ACC**; project record outdated — `GOV-02` |
| G7 readiness review | (conversation only) | — | T3 line 3391: "The G7 readiness review is accepted as a read-only review…" | None | **ACC** (as a review) |
| G7 specification, Revision 5 (draft) | `docs/G7_COMPOSITION_SPEC_DRAFT.md` | — | Superseded as historical input | File header "DRAFT — NOT APPROVED" | **DRF** (historical) |
| G7 specification, Revision 6 (G7-A) | `docs/G7_COMPOSITION_SPEC_REVISION_6.md` | — | Founder decisions D-G7-1 to D-G7-25 (D-G7-17 deferred), clarifications C-1 to C-6, and later corrections were incorporated at the founder's instruction (T3, summary) | File header: "planning/specification document only. Not implementation-authorised." | **PND** (formal approval) |
| P-FI Stage 6 (Android integration) readiness | (conversation only) | — | T1 line 8067: "The conclusion that Android integration is not ready is accepted." | None | Assessment **ACC**; integration **BLK** |

**P-FI founder decisions recorded in the README [F]:** D1, D5, D7, P-FI D14 (option (a)), D19 (option (a)), P-FI G1–G4, G6, G8, G9, R1–R3, the varint clarification, the page-count limit, and fixes F1–F6 (README lines 12, 25–49, 61, 175, 219). These approve design decisions; they are recorded separately from module acceptance.

### 4.3 GOV baseline (status of every governing document) [F unless marked]

| Document | Own status line |
|---|---|
| `TECHNICAL_ARCHITECTURE.md` (V1.0) | "PROPOSAL — awaiting founder approval" (line 8); "not approved… not ready for implementation of the register, recovery and deletion parts" (line 6177) |
| `TECHNICAL_ARCHITECTURE_AUDIT_V1.0.md` | "Advisory. This audit approves nothing" [R] |
| `TECHNICAL_ARCHITECTURE_V1.1_CORRECTION_PROPOSAL.md` | "PROPOSAL ONLY… Version 1.0 remains the current document until the founder authorises Version 1.1" [R] |
| `TECHNICAL_ARCHITECTURE_V1.1_FINAL_REVIEW.md` | "FURTHER CORRECTION REQUIRED" [R] |
| `FOUNDER_DECISIONS_STAGE_1.md` (Revision 5) | "Every decision below is OPEN" (line 7) |
| `FOUNDER_DECISION_REGISTER_STAGE_1.md` | "Every item is OPEN" (line 5) |
| `UQ-03_HUMAN_SECURITY_REVIEWER_DECISION.md` | "DRAFT — DECISION PREPARATION ONLY — NOT APPROVED" [R] |
| `MVP_BUILD_SPECIFICATION.md` | "DRAFT 1 — NOT APPROVED" (line 3) |
| `SECURITY_REVIEW_01` to `_06` | "INVESTIGATION ONLY — NOT APPROVED" (SR5 lines 3, 8 [F]; others [R]) |
| `PHASE_0_REPORT.md` | Accepted with limitations (FD-1b) |
| `RELOCATION_REPORT.md` | "Awaiting founder review" (line 9) |
| `FOUNDER_DECISIONS.md` | Record of founder decisions (line 5) — the only app-level decision record |
| `REFERENCE_SEARCH_SPEC_REVISION_3.4.md` | Planning document; accepted as the planning specification (T3 line 777) |
| `G7_COMPOSITION_SPEC_DRAFT.md` | DRAFT — NOT APPROVED (historical input) |
| `G7_COMPOSITION_SPEC_REVISION_6.md` | Planning; not implementation-authorised; formal approval pending |
| `tools/pfi-core/README.md` | Status record of P-FI; partly outdated (`GOV-02`, `GOV-03`) |

**Documents referenced but not in the project [F: absent from `docs/`]:**
- the Founder Decision Document (source of FD-3's exact scope; `FOUNDER_DECISIONS.md` line 9);
- SQLite Revision 6 (P-FI specification);
- the Technical Decision Proposal, Revisions 1–20 (T1);
- the Phase 1 preparation-only status report: it was never a file; it is the assistant's chat message at T1 line 862, which states "`docs/TASKS.md` and `docs/IMPLEMENTATION_STATUS.md` don't exist. I didn't create or update any status document." The code comments that cite "the Phase 1 preparation report" refer to that message;
- the Phase 1 implementation audit (chat message, T1 line 931);
- `docs/IMPLEMENTATION_STATUS.md` (named in the founder's Phase 1 authorisation prompts, T1 lines 486 and 580; not present);
- Reference Search Revision 3.3, A1–A17, and the evidence report (Revision 3.4 lines 13–21);
- the P-FI proposal and its revisions (T1 from line 5859), including its purpose statement (section 9).

---

## 5. Founder approval gates

Control: **DEC** = specification, decision or acceptance; **P-D** = file permission; **P-F** = command or test permission (section 1.4). No gate is open unless its status says so.

### 5.1 GOV gates

| Gate | Control | Existing ID | Question | Blocks | Status |
|---|---|---|---|---|---|
| GATE-GOV-01 | DEC | — | Approve the contents of this roadmap (with or without changes) | Use of this roadmap as a planning baseline | PND |
| GATE-GOV-02 | P-D | — | Permission to edit `tools/pfi-core/README.md` to record RS-3 acceptance and the G7 specification's existence | GOV-02, GOV-03 | Not granted |
| GATE-GOV-03 | DEC | — | Confirm the acceptance status of items marked "completed and verified", "provisional" or UNK in section 4.2 | GOV-04 | PND |
| GATE-GOV-04 | DEC + P-D | — | Whether to write a **reconstructed** Phase 1 preparation report, and permission to create it | GOV-06 | PND |
| GATE-GOV-05 | DEC + P-D | — | Whether to bring conversation-only documents into the project (TDP Revision 20, P-FI proposal, SQLite Revision 6, the Founder Decision Document) and in what form | GOV-07, GOV-08, GOV-09 | PND |
| GATE-GOV-06 | DEC | Git rule in `FOUNDER_DECISIONS.md` line 49 | Manual Git commits: whether and when to commit `tools/` and the untracked specification files | GOV-10 | PND |
| GATE-GOV-07 | DEC | — | Relocation report review; clean-up of the original folder, `checks/`, `C:\Users\soura\bn0x`; Phase 0 logs with user names in Git | GOV-11 | PND |
| GATE-GOV-08 | DEC | FD-3 | Which document's text defines PUB-1, S1–S5 and the S11 schema part for FD-3 | APP-P1-04 to APP-P1-10 (definition risk) | PND |
| GATE-GOV-09 | DEC | — | Approve, revise or keep as draft the MVP Build Specification (Draft 1) | Use of MVP phase definitions as requirements | PND |
| GATE-GOV-10 | DEC | V1.0 approval conditions 1–8 | Architecture path: approve V1.0, commission V1.1, or another route | Register, recovery and deletion design; public launch | PND |
| GATE-GOV-11 | DEC | — | How Phase 2 (and each later phase) is authorised | APP-P2 onward | **ACC 5 Dec 2026:** each phase starts after the founder approves its written scope in chat, recorded in `FOUNDER_DECISIONS.md` (§4.2 for Phase 2: "Authorise (Recommended)") |
| GATE-GOV-12 | DEC | UQ-03 | Human security reviewer | Register, epoch and deletion designs; Version 1.1 | PND |
| GATE-GOV-13 | DEC | D14, Q-L1–Q-L10 | Commission legal review | Public launch (MVP gate G1) | PND |
| GATE-GOV-14 | DEC | — | Adopt, change or reject the proposed completion framework (section 12.3) | Formal definition of project completion | PND |
| GATE-GOV-15 | DEC | — | Approve, change or reject the knowledge documents created on 2 December 2026 (GOV-21) | Their use as authoritative orientation documents | PND |

### 5.2 APP gates

| Gate | Control | Existing ID | Question | Blocks | Status |
|---|---|---|---|---|---|
| GATE-APP-01 | DEC | (four packages, T1) | Approve installation of the four packages approved in principle | APP-P1-03 | **ACC 2 Dec 2026** ("Approve (Recommended)", `FOUNDER_DECISIONS.md` §4); installed the same day |
| GATE-APP-02 | P-D | — | Permission to change `package.json` files and `package-lock.json` | APP-P1-03 | **Granted 2 Dec 2026; consumed** (installation done) |
| GATE-APP-03 | P-F | — | Permission to run the reviewed installation procedure | APP-P1-03 | **Granted 2 Dec 2026; consumed** (`docs/evidence/phase1/2026-12-02/06-*`) |
| GATE-APP-04 | DEC | FD-3 dependency rule | Any further package (for example a migration generator) [O] | APP-P1-11 | Not requested |
| GATE-APP-05 | P-D | FD-3 | File permission for each further Phase 1 preparation task (schema, functions, triggers, test code) | APP-P1-04 to APP-P1-11 | **Historical: authorised, then paused; no recorded resumption.** FD-3 is a recorded decision. The 25 November instruction (T1 line 580 [C]) authorised writing the schema, roles, functions, triggers and S5 suite (section 4.1). The founder then paused implementation (T1 lines 871 and 942 [C]). No resumption is recorded, so **no current P-D exists** for these tasks until the founder explicitly resumes or re-grants it |
| GATE-APP-06 | P-F | — | Permission to run `packages/shared` tests and type-check. **Covers only APP-P1-12; it does not cover APP-P1-10 or APP-P1-11** | APP-P1-12 | **Historical: authorised, then paused; no recorded resumption.** The 25 November instruction authorised "Run database-independent unit tests using synthetic test-only fixtures" and "Run linting and type-checking using already available dependencies" (T1 line 580 [C]); implementation was then paused (T1 lines 871, 942). No current P-F |
| GATE-APP-07 | DEC | FD-6 | Target PostgreSQL major version | APP-P1D | **ACC 2 Dec 2026:** PostgreSQL 18 |
| GATE-APP-08 | DEC | FD-7, FD-7b, FD-8 | Local database environment, its trial, and the Docker deviation record | APP-P1D | **ACC 2 Dec 2026:** option B (separate server, localhost, port 5433); trial by Claude after the commands are shown; Docker deviation noted (`FOUNDER_DECISIONS.md` §4) |
| GATE-APP-09 | DEC | — | `roles.sql` open points: database and schema names; NOLOGIN until a password is set; backup connection limit (assumption [A] of 2); `processor` role | APP-P1D-02 | PND |
| GATE-APP-10 | DEC | FD-9 = MVP-D2 | Categories (including CON-7, tenders) | APP-P1D-05, APP-GS-01 | **ACC 2 Dec 2026:** three launch categories — jobs and recruitment; schemes and benefits; scholarships and education; others after launch (`FOUNDER_DECISIONS.md` §3; `MVP_SCOPE.md` §3). Tenders are not among them |
| GATE-APP-11 | DEC | FD-10 = MVP-D3 | Language templates (CON-12) | APP-P1D-06, APP-P2, APP-P4 | **ACC 2 Dec 2026:** fixed phrases built into the app (resolves CON-12 for the MVP) |
| GATE-APP-12 | DEC | FD-11 = MVP-D5 | Correction rules (CON-9) | Correction parts of APP-P1-06, APP-P2 | **ACC 2 Dec 2026:** automatic "under correction" marker; re-check every language whose key facts changed (resolves CON-9 for the MVP) |
| GATE-APP-13 | DEC | — | Phase 1 preparation acceptance | APP-P1-13 | **ACC in part 2 Dec 2026:** the publishing core (roles, database, migrations `0001`–`0005`, Drizzle schema, role tests) with its nine design choices — "Accept the core". `packages/shared` (APP-P1-01) and APP-P1-10 not yet accepted |
| GATE-APP-14 | DEC | MVP-D4 | Second-pass timing (CON-10) | APP-P2 | **ACC 2 Dec 2026:** re-check the next day, before publishing (resolves CON-10 for the MVP) |
| GATE-APP-15 | DEC | MVP-D6 (D43, D47, V1.0 D13; unrelated to P-FI D13) | Store originals or not | APP-P2 document handling | **ACC 2 Dec 2026 (partly):** build both evidence options; which one is used is decided after legal advice (D43, D47 stay open) |
| GATE-APP-16 | DEC | MVP-D7 (D36) | Who verifies each language | APP-P2, MVP gate G2 | **ACC 2 Dec 2026:** the founder checks Bengali, Hindi and English. MVP gate G2's language trial is not yet run |
| GATE-APP-17 | DEC | MVP-D8 | Reminder content on a secure lock screen | APP-P4 | **ACC 2 Dec 2026:** details hidden by default |
| GATE-APP-18 | DEC | MVP-D1 | Takedown mechanism, documented with a runbook | APP-P5 takedown; APP-P6 with real notices; APP-P7 | **ACC 2 Dec 2026 for testing only:** a "taken down" switch plus cache clearing. **PND** for public launch: a stronger method must be chosen; the runbook is still required before Phase 6 |
| GATE-APP-19 | DEC | UQ-04, D5, D12 | Staging accounts and paid plans | APP-P6 | PND |
| GATE-APP-20 | DEC | D27, D52, D24, D18, D49, D50, D35 | Launch-related decisions | APP-P7 | PND |
| GATE-APP-21 | DEC | D21 | Release decision | Public launch | PND |
| GATE-APP-22 | DEC | MM-1 | PostgreSQL 18.6 → 18.7 (machine maintenance) | None in this roadmap | PND |
| GATE-APP-23 | P-F | — | Permission to run the S11 schema check (the forbidden-field check of `packages/shared/src/forbidden-fields.ts` applied to the schema's column and JSON field names). **Exact command, folder, inputs and run count: not defined and not approved** | APP-P1-10 | **Granted 2 Dec 2026** ("Yes, do APP-P1-10"): run as part of the role tests on the local test database |
| GATE-APP-24 | P-F | FD-3 line 37 (migration files only with no database connection) | Permission to run offline migration generation. **Exact command, tool, folder, output location and the method of showing that no database connection is made: not defined and not approved.** Depends on GATE-APP-04 if a further package is needed [O] (X-29) | APP-P1-11 | Not granted |
| GATE-APP-25 | DEC | FD-3; T1 lines 580, 871, 942 | Resume, re-grant in a changed form, or keep paused the 25 November 2026 Phase 1 preparation execution permission (section 7.2) | APP-P1-04 to APP-P1-12 (as an alternative to GATE-APP-05, -06, -23, -24) | **ACC 2 Dec 2026: re-granted** with a new scope (`FOUNDER_DECISIONS.md` §4.1) |

**Update, 2 December 2026:** GATE-APP-05, -06, -23 and -24 are covered by the Phase 1 re-grant (`FOUNDER_DECISIONS.md` §4.1). GATE-APP-04: no further package; migrations are hand-written SQL and Drizzle Kit stays unapproved (resolves X-29 for Phase 1). GATE-APP-09 (`roles.sql` open points) remains open and is decided with the founder during the work.

### 5.3 PFI gates (all parked; none to be opened automatically)

| Gate | Control | Existing ID | Question | Blocks | Status |
|---|---|---|---|---|---|
| GATE-PFI-01 | DEC | — | Formal approval of G7 spec Revision 6 (G7-A) | PFI-02 | PND |
| GATE-PFI-02 | P-D | — | File permission for G7-A (the files in G7 spec Revision 6 §14) | PFI-02 | Not granted |
| GATE-PFI-03 | P-F | — | Command permission for G7-A (the six command candidates in G7 spec Revision 6 §14) | PFI-03 | Not granted |
| GATE-PFI-04 | DEC | D-G7-17 | Source for G7-B: an approved SQLite Revision 6 §1.9–1.10, or a founder specification | PFI-05 | PND |
| GATE-PFI-05 | DEC | P-FI D2, D3, D8–D13, D17, D18, D23 | Open P-FI register decisions, exactly as listed in README line 27 [F]. P-FI D9, D11, D13 and D23 also appear in GATE-PFI-11 as external dependencies; they are the same decisions, decided once, under PFI-07 | PFI-07 | PND |
| GATE-PFI-06 | DEC | P-FI D4, D15, D16 | Confirmation to close | PFI-08 | PND |
| GATE-PFI-07 | DEC + P-D | D24–D26 | Recording D24–D26 in SQLite Revision 6 ("needs separate authorisation", README line 967) | PFI-09 | PND |
| GATE-PFI-08 | DEC | D-TD | Formal closure | PFI-10 | PND |
| GATE-PFI-09 | DEC | — | Approval of SQLite Revision 6 as a whole | PFI-11 | PND |
| GATE-PFI-10 | DEC | P-FI D22, SR-REF-1, B-AUTH | Items the sources tie to real data: SR-REF-1 "must be resolved before real data" (G7 spec line 722 [F]; README line 868 [F]); B-AUTH "required before real data" (D-G7-20, G7 spec lines 86 and 1501 [F]); P-FI D22 is "the real table, column and reference source" (README line 957 [F]; G7 spec line 1492 [F]), so it concerns real data by its definition | PFI-12, PFI-13, PFI-14 | PND |
| GATE-PFI-11 | DEC | P-FI D9, D20, D21, A-D9, D11, D13, D23 | **Decision-reconciliation gate.** Records the founder's decisions on these unresolved external dependencies (G7 spec §16 lines 1495–1499 [F]; Revision 3.4 §13.1 lines 691–694 [F]; README lines 958–963 [F]) and controls only the PFI tasks listed in the next column. **It does not itself impose any restriction on real-data use.** Real-data use remains barred, independently of this gate, by D7 ("No real database access.", T1 line 6434 [C]; README line 78 [F]), by G7 spec §15 ("Synthetic SQLite fixtures only.", line 1483 [F]) and by GATE-PFI-10. Whether any of these items must also be resolved before real-data use is not stated in the sources: unresolved [O] (X-31). P-FI D20 and D21 are unrelated to app-level D21 (release, GATE-APP-21) | PFI-07 (D9, D11, D13, D23); PFI-15 (D20, D21, A-D9); PFI-16 (Android integration status) | PND (classification unresolved) |

### 5.4 INT gate

| Gate | Control | Question | Status |
|---|---|---|---|
| GATE-INT-01 | DEC | Whether any integration requirement exists between APP and PFI, and what it is | **Inactive** by founder direction. Not to be raised as a task until the founder chooses to |

---

## 6. Task lists

### 6.0 Task record fields (apply to sections 6, 7 and 8)

This roadmap is the **single authoritative task list** for the project. No other file keeps a separate task list; other documents link here.

| Field | Meaning |
|---|---|
| ID | Unique task ID (section 3.1). Retired IDs are listed and never reused |
| Task | What is to be done, with its source |
| Priority | **P1** next steps on the APP critical path; **P2** supports P1 (decisions and record tasks needed soon); **P3** later APP phases and non-urgent records; **P4** launch-stage or conditional work; **Parked** (PFI); **Inactive** (INT). Priority is a proposal [P] |
| Status | Status code (section 1.1) |
| Depends on | Task IDs that must be complete first |
| Decision gate | The DEC gate(s) that must be approved (section 5) |
| P-D | The file-permission gate needed; "—" if the task changes no file |
| P-F | The command-permission gate needed; "—" if the task runs no command |
| Acceptance criteria and evidence | What must be true, and the evidence type (section 12.1) |
| Completion record | Where completion is recorded: the founder record or changelog entry. "—" until complete |

### 6.1 GOV task list

| ID | Task | Priority | Status | Depends on | Decision gate | P-D | P-F | Acceptance criteria and evidence | Completion record |
|---|---|---|---|---|---|---|---|---|---|
| GOV-01 | Founder review of this roadmap's contents (this file) | P1 | PND | — | GATE-GOV-01 | — | — | Founder record of approval, with changes listed | — |
| GOV-02 | Record RS-3 acceptance in `tools/pfi-core/README.md` (line 56 says "Awaiting the founder's review"; T3 line 3255 [C]: "RS-3 has been accepted.") | P2 | NS | — | — | GATE-GOV-02 | — | README diff reviewed by the founder | — |
| GOV-03 | Correct the README's G7 statements (lines 57, 965 [F]) to record that a G7-A specification exists and awaits approval | P2 | NS | — | — | GATE-GOV-02 | — | README diff reviewed | — |
| GOV-04 | Confirm acceptance for: initial modules and varint ("completed and verified"), `db-header` and `page-source` (provisional), `rowid-search` (ambiguous) (section 4.2) | P2 | PND | — | GATE-GOV-03 | — | — | Founder statement, recorded in the changelog or a decisions file | — |
| GOV-05 | Optional: one acceptance-record file listing every P-FI stage with the founder's wording [P] | P3 | NS | GOV-04 | GATE-GOV-03 | Required | — | File reviewed by the founder | — |
| GOV-06 | Optional: a **reconstructed** Phase 1 preparation report, labelled "RECONSTRUCTED — not the original report", using only file evidence and quoted transcript text (the original is a chat message, T1 line 862; the audit is T1 line 931); test results, task history and acceptance stay as quoted, never invented (`roles.sql` lines 28–29, `language-readiness.ts` lines 24–26 [F]) | P2 | PND | — | GATE-GOV-04 | GATE-GOV-04 | — | Founder review of the reconstruction | — |
| GOV-07 | Decide whether to bring the accepted TDP Revision 20 into the project (it governs Phase 1 technical design and exists only in T1; T1 line 1600 [C]) | P1 | PND | — | GATE-GOV-05 | GATE-GOV-05 | — | Founder decision; file if authorised | — |
| GOV-08 | Decide whether to bring SQLite Revision 6 and the P-FI proposal into the project, or record where they are kept. **The existing SQLite Revision 6 scratchpad is not to be modified** (README line 11 [F]) | P3 | PND | — | GATE-GOV-05 | GATE-GOV-05 | — | Founder decision | — |
| GOV-09 | Record the location (or absence) of the Founder Decision Document, `docs/IMPLEMENTATION_STATUS.md`, Revision 3.3, A1–A17 and the evidence report (section 4.3) | P3 | NS | — | GATE-GOV-05 | GATE-GOV-05 | — | Founder decision | — |
| GOV-10 | Version control: `tools/` and three specification files were **untracked** at the start of session T3 (session-start Git snapshot, not a Git command); the documents created on 2 December 2026 are also new. Commits are manual and made by the founder (`FOUNDER_DECISIONS.md` line 49 [F]) | P2 | PND | — | GATE-GOV-06 | — | — (founder performs Git) | Founder-made commit, or recorded decision not to | — |
| GOV-11 | Reconcile the relocation report status with the founder's completion statement; decide clean-up of the original folder, `checks/`, `bn0x`; decide whether Phase 0 logs with user names stay in Git (`RELOCATION_REPORT.md` §9 [F]; T1 line 3 [C]) | P3 | PND | — | GATE-GOV-07 | If a report update is wanted | — | Founder record | — |
| GOV-12 | Record which document's definitions of PUB-1, S1–S5 and S11 are binding for FD-3 (`FOUNDER_DECISIONS.md` line 36 [F]; MVP spec §9.1, draft [F]) | P1 | PND | — | GATE-GOV-08 | — | — | Founder record | — |
| GOV-13 | Decide the status of the MVP Build Specification (MVP spec line 3 [F]). The MVP **scope** was approved on 2 December 2026 as `docs/MVP_SCOPE.md`; the detailed specification itself remains a draft | P2 | PND | — | GATE-GOV-09 | — | — | Founder record | — |
| GOV-14 | Decide the architecture path (V1.0 approval conditions 1–8; V1.1 not written; TA lines 6164–6177 [F, partly R]) | P3 | PND | GOV-18 (if a reviewer is required) | GATE-GOV-10 | If V1.1 is to be written | — | Founder record | — |
| GOV-15 | Register upkeep: FD-4 and FD-5 are not in the Stage 1 register; D47, D48 and R-POL are in no authoritative register; label collisions (section 3.3) ([R]; `FOUNDER_DECISIONS.md` line 71 [F]) | P3 | NS | — | DEC | Required | — | Updated register, if authorised | — |
| GOV-16 | Define how Phase 2 and each later phase is authorised ([R]) | P2 | PND | — | GATE-GOV-11 | — | — | Founder record | — |
| GOV-17 | Update outdated "placeholder" wording in `packages/shared/README.md`, `packages/shared/package.json` and app READMEs ("No application code is written until… MVP-D0") [F] | P3 | NS | — | — | Required | — | Diffs reviewed | — |
| GOV-18 | UQ-03: decide the human security reviewer (UQ-03 doc [R]) | P4 | PND | — | GATE-GOV-12 | — | — | Founder record | — |
| GOV-19 | Commission legal review (D14; Q-L1–Q-L5 and Q-L10 at minimum; MVP gate G1 [F]; R5 [R]) | P4 | PND | — | GATE-GOV-13 | — | — | Legal advice on file | — |
| GOV-20 | Decide on the proposed completion framework (section 12.3 [P]) | P3 | PND | GOV-13 | GATE-GOV-14 | — | — | Founder record | — |
| GOV-21 | Founder review of the knowledge documents created on 2 December 2026 (`CLAUDE.md`, `docs/PROJECT_INDEX.md`, `docs/PROJECT_CONTEXT.md`, `docs/PROJECT_STATE.md`, `docs/ARCHITECTURE_STATUS.md`, `docs/DECISION_INDEX.md`, `docs/REQUIREMENTS_TRACEABILITY.md`, `docs/CLAUDE_EXECUTION_PLAYBOOK.md`) | P1 | PND | — | GATE-GOV-15 | — | — | Founder record of approval, with changes listed | — |

---

## 7. APP task list

All APP tasks below come from unapproved documents (MVP Build Specification Draft 1, Architecture V1.0, Revision 5, Security Reviews 1–6) unless a founder decision is cited. Their inclusion here does not make them requirements.

### 7.1 APP-P0 — Phase 0 carry-overs (`PHASE_0_REPORT.md` §9, §12.6 [F])

| ID | Task | Priority | Status | Depends on | Decision gate | P-D | P-F | Acceptance criteria and evidence | Completion record |
|---|---|---|---|---|---|---|---|---|---|
| APP-P0-01 | Decide whether "All apps start locally" carries over to Phases 1–4 | P2 | PND | — | Founder decision (no gate ID) | — | — | Founder record | — |
| APP-P0-02 | Re-verify the native Android build from the new short path | P3 | NS | APP-P4 | — | — | Required; device and Android tooling by explicit permission | Kept build log | — |
| APP-P0-03 | Firebase Messaging library code present in the test APK (decide under D26) | P3 | NS | APP-P4 | D26 | — | Required for build evidence | Founder record and build evidence | — |
| APP-P0-04 | Existing PostgreSQL 18 listens on all interfaces; remote exposure unverified (`pg_hba.conf` not read) | P2 | PND | — | Founder decision | — | Read-only check needs explicit permission | Recorded check | — |

### 7.2 APP-P1 — Phase 1 preparation, offline (FD-3)

**Authorised scope, exactly as recorded [F]** (`FOUNDER_DECISIONS.md`): "AUTHORISED for Phase 1 only, local, preparation-only mode" (line 32); scope "exactly the scope and exclusions specified under FD-3, 'Preparation-only scope (a)'" of the Founder Decision Document, which is not a project file (lines 35, 9); "category-independent entities, lifecycle, PUB-1, S1–S5 and the schema part of S11" (line 36); "Migration files may be generated only if the process makes no database connection" (line 37).

**Excluded, exactly as recorded [F]:** database connections "including PGlite" (line 44); SQL execution, migration execution, PostgreSQL integration tests (lines 38, 45); additional npm dependencies without approval "with the exact package name and reason" (line 41); software installation outside an approved list (line 46); FD-9, FD-10, FD-11 work (line 47); Phase 2 or later work (line 48); Git commits without explicit founder authorisation (line 49).

**This roadmap does not expand that permission.**

**Historical permission record — authorised, then paused, no recorded resumption [C]:**

| Step | Founder wording | Source |
|---|---|---|
| 1. Decision | FD-3: "AUTHORISED for Phase 1 only, local, preparation-only mode." The decision text says nothing about running tests | `FOUNDER_DECISIONS.md` line 32 [F] |
| 2. Execution permission (25 November 2026) | "You are authorised to begin Phase 1 in PREPARATION-ONLY mode, strictly within my approved MVP-D0 decision recorded in: `docs/FOUNDER_DECISIONS.md`". Authorised work: "Write category-independent schema files." "Generate migration files only if the process requires absolutely no database connection." "Write `roles.sql`, functions and triggers." "Write the S5 role test suite, but do not execute it." "Run database-independent unit tests using synthetic test-only fixtures." "Run linting and type-checking using already available dependencies." "Install npm dependencies only if explicitly listed in my MVP-D0 approval." Closing line: "Stop at Phase 1 completion and wait for my review. Do not begin Phase 2." | T1 line 580 (an earlier version at line 486) |
| 3. Pause | "Before any further implementation, I want a detailed review of the work already performed… Stop after this read-only audit. Do not continue Phase 1 implementation." | T1 line 871 |
| 4. Pause confirmed | "The Phase 1 implementation audit is reviewed. Do not continue implementation yet." | T1 line 942 |
| 5. Resumption | None found in T1 (keyword search; T2 and T3 cover P-FI and later work) | [U] — a search result, not proof |

**Current position:** the permission was granted historically and is paused. It is **not** current permission and this roadmap does not resume it. Each further file change needs `GATE-APP-05`; each command needs its own P-F gate (`GATE-APP-06` for the shared tests, lint and type-check, `GATE-APP-23` for the S11 check, `GATE-APP-24` for migration generation), unless the founder explicitly resumes the 25 November permission.

In the P-D and P-F columns below, "paused" means: covered by the 25 November permission, which is paused and not current (GATE-APP-25).

| ID | Task | Priority | Status | Depends on | Decision gate | P-D | P-F | Acceptance criteria and evidence | Completion record |
|---|---|---|---|---|---|---|---|---|---|
| APP-P1-01 | `packages/shared` domain rules and 18 tests (existing) | P1 | **IMP** | — | GATE-APP-13 (acceptance) | — (exists) | GATE-APP-06 (paused) to run the tests | A kept test run and founder acceptance. Test-run evidence: see `docs/PROJECT_STATE.md` §4 | — |
| APP-P1-02 | `apps/api/db/roles.sql` (existing; "WRITTEN, NOT EXECUTED") — run 2 Dec 2026; accepted with the publishing core | P1 | **ACC** (founder: "Accept the core", 2 Dec 2026) | — | GATE-APP-09, GATE-APP-13 | — (exists) | — | Founder decisions on the open points; acceptance | — |
| APP-P1-03 | Install the four packages (approved in principle) — installed 2 Dec 2026 (`06-*`, `08-lockfile-diff.txt`) | P1 | **ACC** (done 2 Dec 2026) | — | GATE-APP-01 | GATE-APP-02 | GATE-APP-03 | Lockfile diff; kept installation output | — |
| APP-P1-04 | Drizzle schema for the category-independent entities — written as `apps/api/src/db/schema.ts`, a typed mirror of the SQL, checked against the database by test | P1 | **ACC** (founder: "Accept the core", 2 Dec 2026) | APP-P1-03; GOV-12; GOV-07 | GATE-GOV-08 | GATE-APP-05 (paused) | — | Schema file; founder review | — |
| APP-P1-05 | Lifecycle transitions (excluding correction rules) as database functions — `0003_functions.sql` (group A transitions) | P1 | **ACC** (founder: "Accept the core", 2 Dec 2026) | APP-P1-04; GOV-12 | GATE-GOV-08; GATE-APP-12 for correction parts | GATE-APP-05 (paused) | — | Files; founder review | — |
| APP-P1-06 | Publish, correct and withdraw functions (MVP S2); correction-rule content excluded until FD-11 — publish function in `0003`; correct and withdraw-by-supersede held with V6/V7 | P1 | **ACC** (founder: "Accept the core", 2 Dec 2026) | APP-P1-04 | GATE-APP-12 for correction rules | GATE-APP-05 (paused) | — | Files; founder review | — |
| APP-P1-07 | PUB-1 insert guards (MVP S3) — `0002_guards.sql` | P1 | **ACC** (founder: "Accept the core", 2 Dec 2026) | APP-P1-04 | GATE-GOV-08 | GATE-APP-05 (paused) | — | Files; founder review | — |
| APP-P1-08 | Immutability triggers (MVP S4) — `0002_guards.sql` | P1 | **ACC** (founder: "Accept the core", 2 Dec 2026) | APP-P1-04 | GATE-GOV-08 | GATE-APP-05 (paused) | — | Files; founder review | — |
| APP-P1-09 | Role-test code (MVP S5), written only; **not executed** — written and executed: 37/37 (`50-db-tests-run5.txt`) | P1 | **ACC** (founder: "Accept the core", 2 Dec 2026) | APP-P1-02, -04 to -08 | GATE-GOV-08 | GATE-APP-05 (paused) | — (execution is APP-P1D-04) | Test files; founder review | — |
| APP-P1-10 | Apply the forbidden-field check (S11 schema part) to the schema — **done 2 Dec 2026** as four role tests: no forbidden name in the database or Drizzle schema (`57-db-tests-run6.txt`, 41/41). JSON field names inside `jsonb` columns are not yet defined and are checked when their shapes are (Phase 2) | P1 | **ACC** (founder: "Accept, then lists", 2 Dec 2026) | APP-P1-04 | — | GATE-APP-05 (paused), if a check script is written | **GATE-APP-23** (not covered by the paused permission's wording) | Kept check output | — |
| APP-P1-11 | Generate migration files with no database connection — superseded: migrations are hand-written SQL (founder decision, packages), `0001`–`0005` | P1 | **ACC** (founder: "Accept the core", 2 Dec 2026) | APP-P1-04; how migrations are generated is unresolved [O] (the four packages include no migration generator, X-29) | GATE-APP-04 (package, if needed) | GATE-APP-05 (paused) | **GATE-APP-24** | Migration files; kept output; evidence that no database connection was made | — |
| APP-P1-12 | Run `packages/shared` tests, lint and type-check — 19/19, lint 0, type-check 0 (`53-*` to `55-*`) | P1 | **ACC** (done 2 Dec 2026) | APP-P1-01 | — | — | GATE-APP-06 (paused) | Kept test output with exit codes | — |
| APP-P1-13 | Phase 1 preparation acceptance | P1 | PND | APP-P1-01 to -12 | GATE-APP-13 | — | — | Founder record | — |

### 7.3 APP-P1D — Phase 1 with a database (all blocked by FD-3's no-connection rule until the gates open)

| ID | Task | Priority | Status | Depends on | Decision gate | P-D | P-F | Acceptance criteria and evidence | Completion record |
|---|---|---|---|---|---|---|---|---|---|
| APP-P1D-01 | Local database environment set up — **done 2 Dec 2026: FD-7b trial passed** (`docs/evidence/phase1/2026-12-02/16-*` to `20-*`) | P2 | **ACC** (trial approved and run) | — | GATE-APP-07, GATE-APP-08 | As the environment requires | Required (installation and environment commands) | Environment record; FD-7b checks | — |
| APP-P1D-02 | Run `roles.sql` — **done 2 Dec 2026** with `setup-database.sql`, passwords and login (`docs/evidence/phase1/2026-12-02/21-*` to `29-*`) | P2 | **ACC** (founder: "Accept the core", 2 Dec 2026) | APP-P1D-01 | GATE-APP-09 | — | Required | Kept command output | — |
| APP-P1D-03 | Apply migrations — **done 2 Dec 2026** to the local `bharat_notice` database (`docs/evidence/phase1/2026-12-02/41-migrate-dev-db.txt`); `0005` launch categories applied the same day (`51-migrate-dev-db-0005.txt`) | P2 | **ACC** (founder: "Accept the core", 2 Dec 2026) | APP-P1-11; APP-P1D-02 | FD-3 restriction lifted by the founder | — | Required | Kept command output | — |
| APP-P1D-04 | Run the role tests (MVP S5), including every PUB-1 insert case — **done 2 Dec 2026: 30/30 pass** (`docs/evidence/phase1/2026-12-02/40-db-tests-run3.txt`); with launch-category and Drizzle tests **37/37** (`50-db-tests-run5.txt`) | P2 | **ACC** (founder: "Accept the core", 2 Dec 2026) | APP-P1D-03; APP-P1-09 | FD-3 restriction lifted by the founder | — | Required | Kept test output | — |
| APP-P1D-05 | Seed data: categories and field rules, districts, issuing bodies, official domains. The district and issuing-body lists are not given in the sources [F: MVP spec line 625] — **categories and field rules done** (`0005`, accepted with the core); districts, issuing bodies and official domains still open; **districts (23) and issuing bodies (31) done** (`0006`, founder-approved); official domains added one by one by the founder after terms review (decision "Add one by one") | P2 | **ACC** (founder: "Accept, then phrases", 2 Dec 2026) | — | GATE-APP-10 | Required | — | Seed files; founder review | — |
| APP-P1D-06 | Translations and templates — **written 2 Dec 2026** as fixed phrases built into the app (FD-10): `packages/shared/src/phrases.ts` ("phrases-v1", 61 phrases in bn/hi/en, own date and rupee formatting, international digits); 14 shared tests and a database cross-check (46/46). **Phrases are a draft until the founder verifies each language** | P2 | **IMP** (awaiting founder verification of the three languages) | — | GATE-APP-11 | Required | — | Founder review | — |
| APP-P1D-07 | Phase 1 completion: "A notice can be created as a draft, verified and published only through the function; all forbidden actions fail" (MVP spec line 474, draft) | P2 | NS | All of the above | Founder acceptance | — | — | Kept test output; founder acceptance | — |

### 7.4 APP-GS — Golden test set (MVP spec lines 477–488, draft)

| ID | Task | Priority | Status | Depends on | Decision gate | P-D | P-F | Acceptance criteria and evidence | Completion record |
|---|---|---|---|---|---|---|---|---|---|
| APP-GS-01 | Assemble 10–20 real official notices with expected facts, excluding documents that list private individuals; whether file copies may be kept follows D43 and Q-L2. Prepared by the founder (MVP spec line 482). **Founder decisions 2 Dec 2026:** Claude finds and the founder reviews; real public notices allowed (each PDF downloaded once, fingerprinted, not kept); kept in `docs/golden-set/`. **Drafted 2 Dec 2026:** 12 real notices (4 jobs, 3 schemes, 5 scholarships and education) in `docs/golden-set/`, each with fingerprint, expected facts and expected result; checked by test against the database and the publish function (51/51) | P2 | **DRF** (awaiting founder review) | — | GATE-APP-10 (MVP-D2); D43 and Q-L2 for copies | Required for any project file | — | "The set and its expected values are written down and reviewed by the founder" (MVP spec line 487, draft) | — |

### 7.5 APP-P2 to APP-P7 — later phases (MVP spec §10, draft; all NS and gated by GATE-GOV-11)

Every task in this table: Status **NS**; Decision gate includes **GATE-GOV-11** (phase authorisation) in addition to those listed; P-D and P-F **required** and not granted (each to be named when the phase is authorised); Completion record "—". Phase acceptance criteria quote the MVP specification (draft) and bind only if adopted.

| ID | Phase | Task (summary of the MVP spec) | Priority | Depends on | Further decision gates | Acceptance criteria (phase level, MVP spec, draft) |
|---|---|---|---|---|---|---|
| APP-P2-01 | 2 | Admin authentication (Access JWT; local mock), admin users and roles | P3 | APP-P1D-07, APP-GS-01 | — | Phase 2: "A real West Bengal notice (from the golden set) entered, verified in three languages and published, with a complete audit trail" (line 498) |
| APP-P2-02 | 2 | Document register and upload, both evidence forms (M2) | P3 | APP-P2-01 | GATE-APP-15 | As above |
| APP-P2-03 | 2 | Intake steps, notice editor, items and field statuses (M1, M3–M5) | P3 | APP-P2-01 | GATE-APP-10 | As above |
| APP-P2-04 | 2 | Side-by-side verification and language review with consistency check (M6) | P3 | APP-P2-03 | GATE-APP-14, GATE-APP-16 | As above |
| APP-P2-05 | 2 | Publish, correct, withdraw; under-correction marker; version history; audit log (M7–M9, M17) | P3 | APP-P2-04 | GATE-APP-12 | As above |
| APP-P2-06 | 2 | Phase 2 tests: API pre-checks match database checks; MVP S7, S8, S9, S12 | P3 | APP-P2-01 to -05 | — | Kept test output |
| APP-P3-01 | 3 | Public API: list, filters, search, detail, versions, taxonomy, config, sync cursor (M11) | P3 | APP-P2 | — | Phase 3: "The app's data needs are met from local services" (line 509) |
| APP-P3-02 | 3 | Phase 3 tests: published data only (MVP S6); withdrawn and taken-down states; Bengali and Hindi search on the golden set | P3 | APP-P3-01; APP-GS-01 | — | Kept test output |
| APP-P4-01 | 4 | Android app: onboarding, Home, Browse, detail, three languages with fallback (M12, M13) | P3 | APP-P3 | GATE-APP-11 | Phase 4: "The end-to-end demonstration works on a low-end Android phone" (line 520) |
| APP-P4-02 | 4 | Saved notices, local reminders, offline copy, Alerts inbox, report a problem (M14, M19) | P3 | APP-P4-01 | GATE-APP-17 | As above |
| APP-P4-03 | 4 | Device tests: reminder rescheduling and cancellation; offline behaviour; no user data sent. Device access only by explicit permission | P3 | APP-P4-02 | — | Kept test output |
| APP-P4-04 | 4 | Resolve Phase 0 carry-overs APP-P0-02 and APP-P0-03 | P3 | APP-P4-01 | D26 | Build log; founder record |
| APP-P5-01 | 5 | Recheck queue, stale and last-checked labels, daily housekeeping, limits as configuration (M16, M20) | P3 | APP-P2 to P4 | GATE-APP-20 (D27) | Phase 5 criteria (line 531) |
| APP-P5-02 | 5 | Takedown at the database level, pending MVP-D1 (M18) | P3 | APP-P5-01 | GATE-APP-18 | Phase 5 tests (line 532) |
| APP-P6-01 | 6 | Hosted staging (Cloudflare, Neon, Hyperdrive), secrets, Sentry decision (MVP S13–S18) | P4 | APP-P5 | GATE-APP-19 | Phase 6 criteria (line 542) |
| APP-P6-02 | 6 | Encrypted backups and one recorded restore (M21, MVP S15) | P4 | APP-P6-01 | GATE-APP-19 | "a restore has been performed and recorded" (line 542) |
| APP-P6-03 | 6 | Takedown runbook exercised on staging before real notices reach testers (MVP S19) | P4 | APP-P6-01 | GATE-APP-18 | Takedown effect on server, cache and a test phone recorded (line 542) |
| APP-P6-04 | 6 | Privacy notice page; Play internal or closed testing track (M22) | P4 | APP-P6-01 | — | Testers install from Play testing (line 542) |
| APP-P7-G1 to APP-P7-G11 | 7 | One task per MVP launch gate G1–G11 (MVP spec lines 411–425), each recorded as met or unmet with evidence | P4 | APP-P6 | GATE-GOV-13, GATE-APP-20, GATE-APP-21 and others | "Each gate recorded as met, with evidence; the founder decides release (D21, OPEN)" (line 553) |

### 7.6 APP-REG — Register, recovery and deletion machinery

| ID | Task | Status | Condition |
|---|---|---|---|
| APP-REG-01 | Takedown register with witness and epochs | NS | Only if MVP-D1 option (a) is chosen; needs architecture criteria A1–A6, UQ-03, provider tests V-1/V-2/V-3 and D54 [R] |
| APP-REG-02 | Permanent deletion | NS | Deferred by Revision 5 (D43, OPEN) [R] |

### 7.7 APP-S2 — Stage 2 features (out of MVP scope; not planned)

Push alerts (2a), automated source monitoring (2b), PDF and OCR (2c), AI assistance (2d, D7), change detection and source health (2e, 2f), optional accounts (D6) and other deferred items (MVP spec lines 143–156 [F]). No tasks are created for them.

---

## 8. PFI task list (parked — none to start automatically)

Priority for every PFI task: **Parked** (founder direction). Columns as defined in section 6.0.

| ID | Task | Status | Depends on | Decision gate | P-D | P-F | Acceptance criteria and evidence | Completion record |
|---|---|---|---|---|---|---|---|---|
| PFI-01 | Formal approval of G7 spec Revision 6 (G7-A) | PND | — | GATE-PFI-01 | — | — | Founder approval record | — |
| PFI-02 | Implement G7-A: `src/composition.ts`, `test/composition.test.ts`, `controls/composition.controls.test.ts`, the one-line `ALLOWED_SOURCES` addition, README update (G7 spec Revision 6 §14) | NS (parked) | PFI-01 | GATE-PFI-01 | GATE-PFI-02 | — | Files as specified in G7 spec Revision 6 §13–14; reviewed by the founder | — |
| PFI-03 | Verify G7-A with the six command candidates in G7 spec Revision 6 §14 | NS (parked) | PFI-02 | — | — | GATE-PFI-03 | Kept output of each command, with exit codes | — |
| PFI-04 | G7-A acceptance | NS | PFI-03 | DEC (founder acceptance) | — | — | Founder record | — |
| PFI-05 | Specify G7-B (final classification) | **BLK** | — | GATE-PFI-04 (D-G7-17) | When requested | — | Approved specification | — |
| PFI-06 | Implement G7-B | **BLK** | PFI-04, PFI-05 | DEC | Required | Required | As for G7-A | — |
| PFI-07 | Decide the open P-FI register items D2, D3, D8–D13, D17, D18, D23 (README line 27 [F]). The single decision task for these items, including the GATE-PFI-11 items P-FI D9, D11, D13 and D23 (D23: the WAL checksum rule, README lines 15 and 961 [F]; implemented as written in SQLite Revision 6 without approving D23, `src/wal-checksum.ts` lines 8–9 [F]) | PND | — | GATE-PFI-05; GATE-PFI-11 | — | — | Founder record for each decision | — |
| PFI-08 | Confirm closure of P-FI D4, D15, D16 | PND | — | GATE-PFI-06 | — | — | Founder records | — |
| PFI-09 | Record D24–D26 in SQLite Revision 6 | PND | — | GATE-PFI-07 | GATE-PFI-07 | — | Authorised edit, reviewed | — |
| PFI-10 | Formally close D-TD (its compiler condition is met, README line 55) | PND | — | GATE-PFI-08 | — | — | Founder record | — |
| PFI-11 | Approval of SQLite Revision 6 as a whole | PND | — | GATE-PFI-09 | — | — | Founder record | — |
| PFI-12 | SR-REF-1: protection of reference material ("Outstanding; not designed") | NS | — | GATE-PFI-10 | When requested | — | Design and founder approval | — |
| PFI-13 | B-AUTH: benchmarking (deferred) | **BLK** | — | GATE-PFI-10 | — | Required | Benchmark results with kept output | — |
| PFI-14 | P-FI D22: the real table, column and reference source | PND | — | GATE-PFI-10 | — | — | Founder record | — |
| PFI-15 | P-FI D20, D21 (file-set stability, scan time) and A-D9 (no deadline or cancellation) (README lines 959–960 [F]). P-FI D9, which also concerns file-set stability, is decided under PFI-07 | PND | — | GATE-PFI-11 | — | — | Founder records | — |
| PFI-16 | P-FI Stage 6 Android integration: assessed "not ready", and that conclusion accepted (T1 line 8067 [C]). The P-FI D11 decision itself is made under PFI-07 | **BLK** | PFI-07 (D11) | GATE-PFI-11 | — | — | Founder record | — |
| PFI-18 | At G7-A implementation time, confirm the assumptions G7 spec Revision 6 leaves open (for example `createPageSource` determinism by code review; a buffer-detach method for one cleanup test) | NS | PFI-02 | — | — | — | Recorded confirmation | — |

**Retired IDs (never reused):**
- **PFI-17** — retired in v0.3 as a duplicate. Its scope was P-FI D13 and P-FI D2, both already in PFI-07's list (README line 27 [F]); it added no further scope.
- **PFI-19** — removed in v0.3 on the founder's instruction of 2 December 2026, as a duplicate of PFI-07's coverage of P-FI D23.

**Overlaps examined and kept:** PFI-15 keeps P-FI D20, D21 and A-D9, which are not in PFI-07's list (they are reference-search items, README lines 959–960); PFI-16 keeps the Stage 6 integration status, which is not a register decision. Their duplicated decision numbers (D9, D11) now point to PFI-07.

---

## 9. INT — integration (inactive)

**Status: inactive and undefined, by founder direction. No tasks.**

Evidence recorded for completeness, without creating any requirement:
- **Original P-FI purpose, conversation only [C]:** the P-FI proposal text read in T1 line 5972 begins: "Purpose: for test I12, inspect the synthetic variant's inbox storage from outside the app." The assistant's revision in T1 line 5992, marked "Purpose (unchanged)", gives the full sentence: "for test I12, inspect the synthetic variant's inbox storage from outside the app. The inspection does two things: searches for remnants of a known invented item; establishes whether a reference row is stored locally or uses overflow pages." Who first wrote the proposal is not established from the transcript [U].
- "Test I12", the "synthetic variant" and the I-series of tests are not defined in any project file [F: grep of `docs/` found no I12].
- P-FI Stage 6 (Android integration) was assessed not ready, and that conclusion was accepted (T1 line 8067).
- The founder's 1 December 2026 direction treats PFI as an independent tool. Whether the original purpose still applies is the founder's decision (GATE-INT-01). This roadmap does not assume it.

---

## 10. Dependencies and blockers

### 10.1 Dependency map

```
GOV (cross-cutting; cheap records first)
  GOV-01 roadmap approval ─► baseline for all planning
  GOV-02/03 README fixes ◄─ GATE-GOV-02 (P-D)
  GOV-04 acceptance confirmations ◄─ GATE-GOV-03
  GOV-06 reconstructed Phase 1 report ◄─ GATE-GOV-04
  GOV-07/08/09 conversation-only documents ◄─ GATE-GOV-05
  GOV-10 version control ◄─ GATE-GOV-06 (manual commits)

APP (primary)
  GATE-APP-25 (resume the paused 25 Nov permission) ─► may stand in for GATE-APP-05/06 (and -23/-24 only if the founder says so)
  APP-P1-01/02 (IMP) ─► APP-P1-12 tests ◄─ GATE-APP-06 (P-F)
  GATE-APP-01/02/03 ─► APP-P1-03 packages ─► APP-P1-04 schema ─► APP-P1-05…10
  GOV-12 definitions ─► APP-P1-04…09
  APP-P1-04 + [migration generator, GATE-APP-04] ─► APP-P1-11 migrations
  APP-P1-01…12 ─► APP-P1-13 acceptance ◄─ GATE-APP-13
  GATE-APP-07/08 ─► APP-P1D-01 DB ─► P1D-02 roles ─► P1D-03 migrations ─► P1D-04 role tests
  GATE-APP-10 (FD-9) ─► APP-P1D-05 seed, APP-GS-01 golden set
  GATE-APP-11 (FD-10) ─► APP-P1D-06; GATE-APP-12 (FD-11) ─► correction parts
  APP-P1D-07 + APP-GS-01 + GATE-GOV-11 ─► APP-P2 ─► APP-P3 ─► APP-P4 ─► APP-P5
  APP-P2…P5 + GATE-APP-18/19 ─► APP-P6 ─► APP-P7 (MVP gates G1–G11) ─► GATE-APP-21 release
  APP-REG only if MVP-D1 option (a)

PFI (parked; independent)
  GATE-PFI-01 ─► GATE-PFI-02 ─► PFI-02 ─► GATE-PFI-03 ─► PFI-03 ─► PFI-04
  GATE-PFI-04 (D-G7-17) ─► PFI-05 ─► PFI-06
  GATE-PFI-10 (P-FI D22, SR-REF-1, B-AUTH) ─► any real-data use
  GATE-PFI-11 (P-FI D9, D20, D21, A-D9, D11, D13, D23) ─► PFI-07, PFI-15, PFI-16 only
      (decision reconciliation; not a real-data restriction; real-data relevance unresolved [O])

INT (inactive)
  GATE-INT-01 ─► (nothing defined)

No APP item depends on any PFI or INT item.
```

### 10.2 Blockers by type

| Type | Blockers |
|---|---|
| **Mandatory by recorded founder decision [F]** | FD-3 restrictions (no database connection, no SQL or migration execution, no extra packages, no FD-9/10/11 work, no Phase 2+); manual Git commits only with founder authorisation; P-FI work only under per-task P-D and P-F; each P-FI specification needs explicit approval before implementation; four-package installation "NOT APPROVED" [C] |
| **Founder decisions pending** | Every PND gate in section 5 |
| **Proposed gates in unapproved documents [R]** | MVP launch gates G1–G11; architecture criteria A1–A12 and approval conditions 1–8; Revision 5 launch-gate items; Security Review recommendations (for example SR5 NIP-16 "one publication specification before schema work starts", SR1 restore before public release, SR3 rotation drill, SR5 D36 language trial, SR6 candidate launch blockers). They bind only once adopted. Legal obligations apply whatever the documents' status |
| **Missing information [F]** | District and issuing-body lists; the founder's language ability (D36); privacy notice text and mailbox provider; API endpoint paths (proposed only); the "short named list" of sources (MVP spec lines 622–629) |

---

## 11. Implementation and testing stages

| Stage | Entry gate | Work | Exit evidence |
|---|---|---|---|
| APP-P1 (offline) | FD-3 (recorded decision). The 25 November execution permission is paused (section 7.2); resumption, or GATE-APP-01 to -06, -23 and -24 as needed | Tasks APP-P1-03 to -12 | Files reviewed; kept test output for anything run; GATE-APP-13 |
| APP-P1D | GATE-APP-07, -08, -09 | Database tasks | Kept output of roles, migrations and role tests |
| APP-GS | GATE-APP-10 | Golden set | Founder-reviewed set |
| APP-P2 to APP-P5 | GATE-GOV-11 for each phase | MVP spec §10 | Each phase's completion criteria (draft) with kept output |
| APP-P6 | GATE-APP-18, -19 | Hosted closed testing | Restore record, takedown exercise, device test |
| APP-P7 | GATE-GOV-13, GATE-APP-20 | Launch-gate work | Each MVP gate recorded met or unmet |
| PFI G7-A | GATE-PFI-01, -02, -03 | G7 spec Revision 6 §13–14 | Six command outputs; founder acceptance |
| PFI G7-B | GATE-PFI-04 | Not specified | — |

**Test tiers [P], drawn from unapproved documents:** T0 provider checks; T1 tests built with the code (including role tests with the PUB-1 cases); T2 launch-gate tests (size disputed: about 40, 51–56 or about 100 [R]); T3 after launch. P-FI: unit tests in `test/`, independent controls in `controls/`, under the RS-2 source-set rules.

**Rules for every test stage:**
- run only the commands named in a P-F grant, from the named folder, exactly as written;
- keep the output;
- on any failure, stop and report the command, exit code and complete output; no repair, retry or fallback without permission.

---

## 12. Acceptance criteria and evidence requirements

### 12.1 Evidence types

| Type | What counts |
|---|---|
| File evidence | The file exists with the stated content, cited by path and line |
| Test evidence | Kept output of an authorised command, with the command, folder, date and exit code |
| Founder record | The founder's own wording, in a project file or quoted from a transcript with its reference |

A statement in a report, summary or README that tests passed is **reported evidence [R]**, not test evidence, unless the output is kept.

### 12.2 Acceptance rules

- A task is ACC only with a founder record.
- "Provisional" acceptance stays provisional until the founder says otherwise.
- Acceptance of a stage does not approve its governing specification.
- A conversation-only acceptance is valid historical evidence [C]; the absence of a matching project record is noted, not treated as rejection.

### 12.3 Proposed completion framework — **PROPOSAL ONLY, NOT AN APPROVED REQUIREMENT** [P]

No project document defines when Bharat Notice is complete; the release decision D21 is open (MVP spec line 553 [F]). The criteria below draw on unapproved documents and bind only if the founder adopts them (GATE-GOV-14).

| Area | Proposed criterion | Draws on |
|---|---|---|
| Functionality | M1–M22 shown working end to end on the golden set | MVP spec §3.2, §10 |
| Security | MVP S1–S12 built and role-tested, including PUB-1 cases; takedown mechanism chosen (MVP-D1) and exercised; UQ-03 resolved where needed | MVP §9.1; SR5 NIP-06; UQ-03 |
| Privacy | One data inventory; privacy notice and Play Data safety form; user-rights and privacy-incident procedures; processor list; legal answers Q-L1–Q-L5, Q-L10 | MVP gates G1, G5–G7; SR6 |
| Reliability | Encrypted backup and a recorded, timed restore; uptime monitor and alarm route; rotation and takedown drills | MVP S15, gates G4, G11; SR1; SR3 |
| Testing | Golden set agreed; role, API and device tests passed with kept output; launch test set defined and passed | MVP §10; SR5 NIP-18 |
| Deployment | Staging authorised (UQ-04); secrets as MVP S17; backup, restore and takedown runbooks | MVP §9.2 |
| Launch readiness | Each MVP gate G1–G11 recorded with evidence; architecture approved (V1.0 or V1.1); D21 decided | MVP Phase 7; TA conditions |
| PFI (separate) | Purpose and status recorded; G7-A accepted; G7-B specified or declared out of scope; README current; register items closed or deferred by record; GATE-PFI-10 items resolved, and the D7 and G7 spec §15 restrictions lifted by the founder, before any real-data use | README; G7 spec Revision 6 |
| INT | Defined only if the founder opens GATE-INT-01 | — |

---

## 13. Priority and recommended execution sequence [P]

### 13.1 Priority (founder direction)

1. **APP** — the strategic product-development priority.
2. **GOV** — supports APP. It is not a product-development workstream and must not become the primary one.
3. **PFI** — parked; recorded; no task starts automatically.
4. **INT** — inactive.

**Priority versus sequence.** APP is the strategic priority. The proposed sequence below may nevertheless begin with a small number of GOV record-reconciliation tasks (steps 1–3), because they are short, need no implementation, and settle facts that APP work relies on (which records are accepted, and which design text is binding for Phase 1). Starting with them does not make GOV the primary workstream. GOV work beyond those record tasks proceeds alongside APP, not ahead of it, and no GOV task may hold back an APP task that its own gates already allow.

### 13.2 Recommended sequence (proposal; each step needs its own gate)

| Order | Step | Gate | Why |
|---|---|---|---|
| 1 | GOV-01 and GOV-21: founder review of this roadmap and the knowledge documents | GATE-GOV-01, GATE-GOV-15 | Establishes the baseline that every later session reads |
| 2 | GOV-04: confirm the uncertain acceptance items | GATE-GOV-03 | Settles section 4.2 |
| 3 | GOV-12 and GOV-07: binding definitions for FD-3 items; decide on TDP Revision 20 | GATE-GOV-08, GATE-GOV-05 | Phase 1 schema work depends on knowing which design is binding |
| 4 | GATE-APP-25: resume, re-grant or keep paused the 25 November permission | DEC | Decides whether steps 5–7 need new P-D and P-F gates |
| 5 | APP-P1-12: run the existing shared tests, lint and type-check | GATE-APP-06 or GATE-APP-25 | First kept test evidence for APP in the project |
| 6 | GATE-APP-01 to -03: package installation decision | DEC, P-D, P-F | Unblocks the schema |
| 7 | APP-P1-04 to -11: remaining Phase 1 preparation | GATE-APP-05 (files) or GATE-APP-25; GATE-APP-23 and GATE-APP-24 for the S11 check and migration generation (commands) | Completes the authorised scope |
| 8 | GATE-APP-07, -08, -09, -10: database and categories | DEC | Unblocks APP-P1D and the golden set |
| 9 | GOV-10, GOV-11: version control and clean-up | GATE-GOV-06, -07 | Protects existing work; can run alongside any step |
| — | PFI tasks | Only when the founder chooses | Parked by direction |

### 13.3 Readiness classification of the next work [P]

| Class | Work | What must happen first |
|---|---|---|
| **1. Ready for founder approval** (a decision is all that is needed) | GOV-01, GOV-21 (review documents); GOV-04 (acceptance confirmations); GOV-12 (binding definitions); GOV-07 (TDP Revision 20); GATE-APP-25 (resume or not); GATE-APP-01 to -03 (packages, already approved in principle); GATE-APP-06 (shared tests) | Founder review only |
| **2. Needs research before a decision** | How migration files are generated with no database connection (X-29; APP-P1-11); local database choice (FD-7): the Phase 0 report lists Docker Desktop (not installed), the existing native PostgreSQL 18 with a dedicated role, or PGlite (`PHASE_0_REPORT.md` §10 [F]) — PGlite is excluded under FD-3 ("including PGlite", `FOUNDER_DECISIONS.md` line 44 [F]); PostgreSQL remote-exposure check (APP-P0-04) | A read-only research task, authorised by the founder |
| **3. Blocked by decisions** | Phase 1 with a database (FD-6, FD-7); Phase 2 onward (GATE-GOV-11 phase authorisation); Phase 6 (UQ-04, D5, D12); public launch (legal, takedown method for launch, D21). FD-9, FD-10, FD-11, MVP-D4, MVP-D7 and MVP-D8 were decided on 2 December 2026, and MVP-D1 for testing only | The named founder decisions |
| **4. Blocked by permissions** | APP-P1-04 to -12 (paused 25 November permission, or GATE-APP-05, -06, -23, -24); APP-P1-03 (GATE-APP-02, -03); APP-P1D-01 to -04 (FD-3's no-connection rule) | The named permission grants |
| **5. Should not be started yet** | All PFI tasks (parked); INT (inactive); APP-REG (only if MVP-D1 option (a)); Stage 2 features (out of MVP scope); APP-P6 hosted work before Phases 1–5 exist locally | A founder decision to change direction |

**Solo-developer and cost notes, from the sources only [F/R]:**
- The architecture says the first end-to-end demonstration "needs no cloud account at all" (MVP spec line 94, quoting V1.0 L997), but the quick checks that need Neon or R2 contradict this (CON-2). Phases 0–5 are planned as local work (MVP spec line 443).
- Workers Free CPU limits are unmeasured; budgeting for paid plans is D12, open (MVP spec line 254).
- No time estimates exist; the specification warns that Phases 1–4 are the largest and that operations compete with development (MVP spec line 556).
- This roadmap gives no cost figures: none are recorded in an approved source.

---

## 14. Unresolved conflicts register (recorded, not resolved) [O]

| ID | Conflict | Sources |
|---|---|---|
| X-01 to X-15 | MVP contradictions CON-1 to CON-15 (provider count; "no cloud account"; second backup copy; staging; domain policy; witness location; tenders; operating limits; corrections; second pass; sync; templates; citizen data; permanent deletion; "last updated" banner) | MVP spec lines 604–620 [F] |
| X-16 | Conflicting recommendations on D39, D42, D43, D44, D46, D47 across V1.0, the correction proposal and the final review | [R] |
| X-17 | Operating limits: 2/day, 10/week, 80 open (V1.0); 1, 4, 30 (proposal); 3/week, 20 open (review and R5) | [R]; MVP spec lines 366–367 [F] |
| X-18 | Test-gate size: about 100, about 40, about 51–56 | [R] |
| X-19 | FD-3 authorises items (PUB-1, S1–S5, S11) defined in unapproved documents | `FOUNDER_DECISIONS.md` line 36 [F]; MVP spec §9.1 [F] |
| X-20 | Language statuses: five in the architecture, three in the MVP spec | `language-readiness.ts` lines 22–26 [F] |
| X-21 | `processor` role defined in V1.0 but omitted from MVP S1 | `roles.sql` lines 26–29 [F] |
| X-22 | NOLOGIN vs LOGIN without password vs FD-7b check 6 | `roles.sql` lines 95–99 [F] |
| X-23 | Relocation report "Awaiting founder review" vs the founder's completion statement | Section 4.1 |
| X-24 | README RS-3 "Awaiting the founder's review" vs "RS-3 has been accepted." | Section 4.2 |
| X-25 | README "G7… not implemented or specified" vs the existing G7 spec Revision 6 | README line 965 [F] |
| X-26 | Package and README text "No application code is written until… MVP-D0" vs FD-3 and the existing Phase 1 code | `packages/shared/README.md` [F] |
| X-27 | SR4 and SR5 assume different D43 options | [R] |
| X-28 | The label collisions of section 3.3 | Section 3.3 |
| X-29 | The four packages approved in principle include no migration generator, while FD-3 allows generated migration files. TDP Revision 20 (accepted as the current technical proposal) keeps Drizzle Kit separate: "Drizzle Kit is not approved", and whether it makes no database connection is an open question "only if it is ever approved" (T1 line 1590 [C]); TDP Revision 3 listed the alternatives: approve Drizzle Kit with its esbuild advisory accepted, wait for a stable release, or "write migration files by hand" (T1 line 1143 [C]). Not resolved | T1 lines 1143, 1590, 2497 [C]; `FOUNDER_DECISIONS.md` line 37 [F] |
| X-30 | The original P-FI purpose (test I12, inbox storage of a synthetic app variant) vs the founder's direction to treat PFI as independent | Section 9 |
| X-31 | Which P-FI items must be resolved before real-data use: the sources tie only SR-REF-1 and B-AUTH to real data, and P-FI D22 by definition; they list D9, D20, D21, A-D9, D11, D13 and D23 as unresolved external dependencies without saying whether each precedes real-data use. The audit report listed D23 among real-data prerequisites and version 0.1 of this roadmap listed D13 instead; neither listing came from a source. Not resolved | G7 spec §16 lines 1489–1505; Revision 3.4 §13.1 lines 690–697; README lines 955–969 [F] |

---

## 15. Progress tracker

Updated only when the founder authorises an update. "Permission status" values: **Granted (active)**, **Granted (consumed)**, **Paused** (granted historically, then paused by the founder; not current permission), **Not granted**, **Not recorded**.

| Stream / stage | Status | Last founder approval (reference) | Permission scope | Permission date | Permission status | Next action | Evidence |
|---|---|---|---|---|---|---|---|
| GOV — roadmap | PND | Creation only: "You may now create only `docs/MASTER_ROADMAP.md`" (T3) | Create this one file | 1 Dec 2026 | Granted (consumed) | GOV-01 review | This file |
| APP-P0 | ACC (closed, with limitations) | FD-1b, FD-2 | — | 25 Nov 2026 | — | APP-P0-01 decision | `FOUNDER_DECISIONS.md` lines 20–23 |
| APP-P1 (offline) | IMP (partly); remainder NS/BLK | FD-3: "AUTHORISED for Phase 1 only, local, preparation-only mode" | FD-3 scope (a), restrictions lines 38–49 | 25 Nov 2026 (decision and execution permission); paused 25 Nov 2026 (T1 lines 871 and 942; transcript timestamps 2026-11-25T06:22 and 06:36 UTC) | FD-3 remains a recorded founder decision. The 25 November execution permission: **Paused** (no recorded resumption). **This roadmap establishes no current P-D or P-F permission** | Founder decision to resume or re-grant; otherwise GATE-APP-05 (P-D); GATE-APP-06, -23, -24 (P-F) | `FOUNDER_DECISIONS.md` lines 32–49; T1 lines 580, 871, 942 |
| APP-P1 packages | ACC (installed 2 Dec 2026) | "I agree with the four-package approach in principle" (T1 line 1152); execution "NOT APPROVED" (T1 line 5822) | Four packages, exact versions | 25–28 Nov 2026 [C] | Not granted (execution) | GATE-APP-01 | T1 |
| APP-P1D | ACC (publishing core accepted 2 Dec 2026: "Accept the core"); seed data part open | Phase 1 re-grant; "Accept the core" | `FOUNDER_DECISIONS.md` §4.1 | 2 Dec 2026 | Granted (active) | APP-P1-10, APP-P1D-05 rest, APP-P1D-06 | `docs/evidence/phase1/2026-12-02/` |
| APP-GS | BLK | — | — | — | Not granted | GATE-APP-10 | — |
| APP-P2 to P7 | NS | — | — | — | Not granted | GATE-GOV-11 | — |
| PFI core modules | ACC (some provisional; rowid-search UNK) | Section 4.2 quotes | Per stage | 28–30 Nov 2026 | Granted (consumed) | GOV-04 | README; T1, T2 |
| PFI reference search RS-1 to RS-3 | ACC | "RS-3 has been accepted." (T3 line 3255) | README only (RS-3) | 1 Dec 2026 | Granted (consumed) | GOV-02 | README; T3 |
| PFI G7-A | PND (parked) | Specification corrections instructed by the founder (T3) | Specification file only | 1 Dec 2026 | Granted (consumed) for the specification; implementation Not granted | GATE-PFI-01 (only when the founder chooses) | `docs/G7_COMPOSITION_SPEC_REVISION_6.md` |
| PFI G7-B | BLK | — | — | — | Not granted | GATE-PFI-04 | — |
| INT | Inactive | Founder direction, 1 Dec 2026 | — | — | — | None | Section 9 |

---

## 16. Instructions for continuing across Claude sessions

### 16.1 At the start of every session

1. Read `CLAUDE.md` and `docs/PROJECT_STATE.md`, then this file, then only the sources needed for the task. The full procedure is `docs/CLAUDE_EXECUTION_PLAYBOOK.md`.
2. Check the gate status in section 5 and the tracker in section 15. **This roadmap grants nothing.** Act only on the founder's explicit instruction in the current conversation.
3. Confirm which of the three controls (DEC, P-D, P-F) the founder has granted, for which exact files or commands. Never infer one from another.
4. If the founder's instruction conflicts with this roadmap, follow the founder and record the difference for the changelog (only if authorised to edit this file).

### 16.2 While working

- APP is the priority. PFI is parked: never start G7-A or any PFI task without an explicit founder instruction. INT is inactive: never create an integration requirement.
- Preserve FD-3's restrictions exactly: no package installation, database connection, SQL or migration execution, or Phase 2+ work without the named gate.
- Do not modify existing specifications, the README or any file outside the granted P-D scope. Do not modify the SQLite Revision 6 scratchpad.
- Do not use Git unless the founder explicitly authorises a specific Git action.
- Use real data, real databases, Android devices or ADB only with explicit permission; synthetic fixtures only for P-FI.
- On any failure: stop and report the exact command, exit code and complete output. No repair, retry or workaround without permission.
- Record conflicts in section 14 rather than resolving them.

### 16.3 At the end of every session

- Report exactly which files were created or changed, which commands were run (with exit codes), and any deviation from the granted permissions.
- Propose (do not make) tracker and changelog updates, unless the founder authorised editing this file.

---

## 17. Changelog

| Version | Date | Change | Authority |
|---|---|---|---|
| 0.1 | 1 Dec 2026 | File created with sections 0–17 under the founder's creation permission. Contents not approved | Founder instruction of 1 December 2026 (creation only) |
| 0.2 | 2 Dec 2026 | Correction pass: (1) P-FI real-data prerequisites reconciled against README lines 27 and 955–969, G7 spec §16 and Revision 3.4 §13.1 — GATE-PFI-10 narrowed to the items the sources tie to real data; new GATE-PFI-11 for the other external dependencies, whose real-data relevance is unresolved (X-31); new task PFI-19 for P-FI D23; P-FI and V1.0 D13 distinguished; (2) separate P-F gates GATE-APP-23 (S11 check) and GATE-APP-24 (offline migration generation), commands not defined or approved; GATE-APP-06 limited to APP-P1-12; (3) FD-3 wording: a recorded decision; no further P-D or P-F established by this roadmap; (4) priority versus sequence clarified. No founder acceptance or approval status changed. Contents not approved | Founder instruction of 2 December 2026 (correction-only pass of this file) |
| 0.3 | 2 Dec 2026 | Reconciliation pass: (1) GATE-PFI-11 restated as a decision-reconciliation gate that controls only PFI-07, PFI-15 and PFI-16 and imposes no real-data restriction; existing real-data restrictions (D7, G7 spec §15, GATE-PFI-10) cited; dependency map and §12.3 aligned; (2) PFI-19 removed (duplicate of PFI-07 for P-FI D23); PFI-17 retired (P-FI D13 and D2 both already in PFI-07); PFI-15 and PFI-16 kept with their non-duplicate scope; (3) FD-3 historical permission recorded as authorised (T1 line 580) → paused (T1 lines 871, 942) → no recorded resumption; new gate GATE-APP-25; permission status value "Paused"; (4) task-record fields (§6.0) and full fields on GOV, APP-P0, APP-P1, APP-P1D and APP-GS tasks, a field note for APP-P2 to P7 and PFI; new task GOV-21 and gate GATE-GOV-15; (5) transcript evidence added: shared tests executed 25 Nov (T1 lines 841, 916), the status report is a chat message (T1 line 862), Drizzle Kit not approved (TDP, T1 lines 1143–1590; X-29); (6) §13.2 sequence updated and §13.3 readiness classification added. No founder acceptance or approval status changed. Contents not approved | Founder instruction of 2 December 2026 (project-understanding and documentation assignment) |
| 0.4 | 2 Dec 2026 | Step 2 decisions recorded: the founder approved the MVP scope (`docs/MVP_SCOPE.md`) and decisions FD-9, FD-10, FD-11, MVP-D4, MVP-D6 (partly), MVP-D7/D36, MVP-D8 and MVP-D1 (testing only) (`FOUNDER_DECISIONS.md` §3). Gate statuses GATE-APP-10, -11, -12, -14 to -18 and GOV-13 updated. No implementation permission granted; Phase 1 remains paused | Founder answers of 2 December 2026 |
| 0.5 | 2 Dec 2026 | Step 3: FD-6, FD-7, FD-7b, FD-8, packages, Phase 1 re-grant and three language statuses recorded (`FOUNDER_DECISIONS.md` §4); GATE-APP-01 to -03, -07, -08, -25 updated; packages installed (APP-P1-03 done); `tools/` excluded from lint; shared tests 19/19 with kept output (APP-P1-12 done) | Founder answers of 2 December 2026 |
| 0.6 | 2 Dec 2026 | Phase 1 database work: local server trial passed (APP-P1D-01); roles, database and lock-down done (APP-P1D-02; GATE-APP-09 decided); publishing core written as four SQL migrations with guards, functions and privilege matrix (APP-P1-05 to -09 in SQL; Drizzle TypeScript schema not yet written); 30/30 role tests (APP-P1D-04); migrations applied (APP-P1D-03). Stop-rule refinement recorded. All awaiting founder acceptance | Founder answers of 2 December 2026 |
| 0.7 | 2 Dec 2026 | Remaining Phase 1 items: launch-category field rules (migration `0005`, founder-approved mapping), Drizzle TypeScript schema (mirror, checked by test), database tests type-checked; 37/37 role tests; `0005` applied. Phase 1 publishing core awaiting founder acceptance | Founder answers of 2 December 2026 |
| 0.8 | 2 Dec 2026 | Founder accepted the Phase 1 publishing core with its nine design choices ("Accept the core"). Task rows APP-P1-02 to -09, -11, -12 and APP-P1D-02 to -04 marked ACC; APP-P1D-05 part done; stale APP-P1 tracker rows corrected | Founder answer of 2 December 2026 |
| 0.9 | 2 Dec 2026 | APP-P1-10 done (founder: "Yes, do APP-P1-10"; GATE-APP-23 granted for this check): forbidden-field check over every database and Drizzle schema name; 41/41 role tests. Accepted ("Accept, then lists") | Founder answers of 2 December 2026 |
| 0.10 | 2 Dec 2026 | APP-P1D-05: 23 districts and 31 issuing bodies researched from official sources and loaded by migration `0006` (founder-approved); official domains to be added one by one after terms review; 45/45 role tests. Accepted ("Accept, then phrases") |
| 0.11 | 2 Dec 2026 | APP-P1D-06: fixed phrases written (FD-10; international digits by founder decision); shared tests 33/33, role tests 46/46. Awaiting the founder's verification of Bengali, Hindi and English | Founder answers of 2 December 2026 |
| 0.12 | 2 Dec 2026 | Pre-existing critical `cross-spawn` warning fixed (founder: "yes"; "Yes, run npm ci"): lockfile-only change 7.0.6 → 7.1.2 (GHSA-ghv9-86vm-4v8m), reinstalled with `npm ci --ignore-scripts`; audit 0. Deviation recorded: one read-only Git command run by mistake | Founder answers of 2 December 2026 |
| 0.13 | 2 Dec 2026 | APP-GS-01 drafted: 12 real official notices with expected facts and results (`docs/golden-set/`); golden tests 51/51; five findings for the founder (second evidence documents, district issuing offices, extensions vs V6/V7, administrative circulars, self-contradicting notices) | Founder answers of 2 December 2026 |
| 0.14 | 5 Dec 2026 | Independent cross-check of the golden set and the phrases against other official and secondary sources; one record corrected, later notices noted, four phrase corrections; tests 33/33 and 51/51 | Founder instruction of 5 December 2026 |
| 0.15 | 5 Dec 2026 | Phrases verified and golden set checked by the founder ("Yes, accept both"). Corrections and later versions (V6/V7) built as migration `0007` with the approved design; 58/58 role tests; applied to the local database. Accepted ("Accept corrections") | Founder answers of 5 December 2026 |
| 0.16 | 5 Dec 2026 | Phase 2 authorised (GATE-GOV-11 closed; scope in `FOUNDER_DECISIONS.md` §4.2); packages approved in principle; district issuing offices and two departments added (migration `0008`); circulars out of scope; 58/58 | Founder answers of 5 December 2026 |
| 0.17 | 5 Dec 2026 | Phase 2 packages installed; admin API built (S7-S12, idempotency migration `0009`); 67/67 tests | Founder answers of 5 December 2026 |
| 0.18 | 5 Dec 2026 | Admin dashboard built (React + Vite); tried in the browser on a throw-away database; 67/67 tests | Founder answer of 5 December 2026 | Founder answers of 2 December 2026 |

*End of document. PROPOSED — contents not approved. No task, gate, command or file change listed here is authorised by this document.*
