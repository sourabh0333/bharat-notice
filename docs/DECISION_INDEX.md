# Bharat Notice — Decision Index

| Field | Value |
|---|---|
| Status | **[PROPOSED] index. Contents not approved** (task GOV-21, gate GATE-GOV-15) |
| Date | 2 December 2026 |
| Purpose | One place to find every founder decision and every open decision, with its exact wording and source |
| **This is an index, not a register** | It does not decide, change or replace anything. The authoritative records are: `docs/FOUNDER_DECISIONS.md` (app decisions); `docs/FOUNDER_DECISION_REGISTER_STAGE_1.md` (open Stage 1 items); `docs/TECHNICAL_ARCHITECTURE.md` §23 (D1–D46); `tools/pfi-core/README.md` (P-FI decisions); `docs/REFERENCE_SEARCH_SPEC_REVISION_3.4.md` and `docs/G7_COMPOSITION_SPEC_REVISION_6.md` (P-FI planning decisions). Where they differ from this index, they win |
| ID namespaces | **APP and P-FI numbers are unrelated** even when they look alike (for example "D14" or "D23"); see `docs/MASTER_ROADMAP.md` §3.3 |
| Transcripts | T1, T2, T3 = conversation transcripts defined in `docs/MASTER_ROADMAP.md` §1.3. They are evidence, not project files |

Columns: **Status** — [APPROVED] decided; [OPEN] undecided; [PROVISIONAL]; [HISTORICAL]. **Grants permission?** — whether the decision itself allows file changes (P-D) or commands (P-F). A decision never implies either unless it says so.

---

## 1. APP — founder decisions recorded in the project

Source for all rows: `docs/FOUNDER_DECISIONS.md` (decisions dated 25 November 2026; recorded "in the founder's exact wording", line 5). Also in T1 line 513.

| ID | Exact decision | Status | Formally accepted? | Grants permission? | Related tasks | Outstanding questions |
|---|---|---|---|---|---|---|
| FD-1a | "Phase 0 work acknowledged as reported. This is neither acceptance of outputs nor acceptance of any action." (line 17) | [APPROVED] | n/a | No | — | — |
| FD-1b | "Phase 0 outputs accepted with the limitations stated in the Founder Decision Document. This does not validate AI-generated conclusions or authorise Phase 1." (line 20) | [APPROVED] | Yes (with limitations) | No | APP-P0 | The Founder Decision Document is not a project file (line 9) |
| FD-2 | "Phase 0 closed per the proposed closure record." (line 23) | [APPROVED] | Yes | No | APP-P0 | — |
| FD-4 | "PostgreSQL confirmed as the database engine. The rest of D1 remains open." (line 26) | [APPROVED] | n/a | No | APP-P1, APP-P1D | Rest of V1.0 D1 open |
| FD-5 (D2) | "Drizzle." (line 29) | [APPROVED] | n/a | No (packages need separate approval) | APP-P1-03, -04 | Label "D2" collides with MVP-D2 |
| FD-3 (MVP-D0) | "AUTHORISED for Phase 1 only, local, preparation-only mode." (line 32), with the scope clarification (lines 35–38) | [APPROVED] | n/a | A decision only; the execution permission was a separate instruction (section 2) | APP-P1 | Exact scope text is in the Founder Decision Document, not a project file (GATE-GOV-08, GOV-12) |
| npm rule (FD-3) | "No additional npm dependencies are authorised at this stage. If a dependency is required, stop and request approval with the exact package name and reason." (line 41) | [APPROVED] | n/a | Restriction | APP-P1-03 | — |
| Restrictions | No database connections "including PGlite"; no migration execution, PostgreSQL integration tests or SQL execution; no software installation outside an approved list; FD-9, FD-10, FD-11 undecided; no Phase 2 or later work; "All Git commits remain manual and require my explicit authorisation." (lines 43–49) | [APPROVED] | n/a | Restrictions | All APP | — |

**Not decided (line 56 onwards):**

| ID | Item | Status |
|---|---|---|
| FD-1c | Record of the historical procedural exception | [OPEN] "No decision recorded" |
| FD-1d | Post-hoc acceptance of individual actions | [OPEN] optional |
| FD-6 | Target PostgreSQL major version | [OPEN] → GATE-APP-07 |
| FD-7 | Local database environment | [OPEN] → GATE-APP-08 |
| FD-7b | Environment trial | [OPEN] "Not approved; dependent on FD-7" |
| FD-8 | Recording the Docker deviation | [OPEN] conditional on FD-7 |
| FD-9 | MVP-D2: categories | **[APPROVED] 2 Dec 2026** — see §1A |
| FD-10 | MVP-D3: language templates | **[APPROVED] 2 Dec 2026** — see §1A |
| FD-11 | MVP-D5: correction rules | **[APPROVED] 2 Dec 2026** — see §1A |

### 1A. Decisions of 2 December 2026 (Step 2)

Source: `docs/FOUNDER_DECISIONS.md` §3 (founder's answers quoted exactly); approved wording in `docs/MVP_SCOPE.md` §3. None grants implementation, file or command permission.

| ID | Decision | Status |
|---|---|---|
| MVP scope | First-version feature list and deferred list (`MVP_SCOPE.md` §1–2) | [APPROVED] |
| FD-9 / MVP-D2 | Launch categories: jobs and recruitment; schemes and benefits; scholarships and education; others after launch | [APPROVED] |
| D36 / MVP-D7 | The founder checks Bengali, Hindi and English | [APPROVED] |
| MVP-D4 | Re-check the next day, before publishing | [APPROVED] |
| FD-11 / MVP-D5 | Automatic "under correction" marker; re-check every language whose key facts changed | [APPROVED] |
| FD-10 / MVP-D3 | Fixed phrases built into the app | [APPROVED] |
| MVP-D6 | Build both evidence options; choose after legal advice (D43 stays [OPEN]) | [APPROVED] in part |
| MVP-D1 | Testing only: "taken down" switch plus cache clearing; method for public launch [OPEN] | [APPROVED] for testing only |
| MVP-D8 | Reminder details hidden on a locked phone by default | [APPROVED] |
| MM-1 | PostgreSQL 18.6 → 18.7 update | [OPEN] machine maintenance → GATE-APP-22 |

---

## 2. APP — founder decisions and permissions recorded only in conversation transcripts

| ID / item | Exact founder wording | Source | Status | Grants permission? | Related tasks |
|---|---|---|---|---|---|
| 25 Nov 2026 Phase 1 execution permission | "You are authorised to begin Phase 1 in PREPARATION-ONLY mode, strictly within my approved MVP-D0 decision recorded in: `docs/FOUNDER_DECISIONS.md`" — authorised work quoted in `docs/MASTER_ROADMAP.md` §7.2; "Stop at Phase 1 completion and wait for my review. Do not begin Phase 2." | T1 line 580 | **[HISTORICAL] Paused** | It did (P-D and P-F for the listed work); **paused, not current** | APP-P1-04 to -12; GATE-APP-25 |
| Pause | "Before any further implementation, I want a detailed review of the work already performed… Stop after this read-only audit. Do not continue Phase 1 implementation." | T1 line 871 | [APPROVED] (in force) | Restriction | APP-P1 |
| Pause confirmed | "The Phase 1 implementation audit is reviewed. Do not continue implementation yet." | T1 line 942 | [APPROVED] (in force) | Restriction | APP-P1 |
| Technical Decision Proposal Revision 20 | "Revision 20 of the Technical Decision Proposal has been reviewed and accepted as the current technical proposal." | T1 line 1600 | Accepted as a **proposal** | No | GOV-07; APP-P1-03 to -11 |
| Four packages | "I agree with the four-package approach in principle" (T1 line 1152); "I am considering approving installation of exactly these four packages" — `drizzle-orm` 0.45.4, `pg` 8.23.1, `@types/pg` 8.23.1, `@types/node` 22.20.5 (T1 line 2497) | T1 | Approved **in principle** only | **No** — "Harness execution and package installation remain NOT APPROVED" (T1 line 5844) | APP-P1-03; GATE-APP-01 to -03 |
| Drizzle Kit | TDP text, accepted as part of the proposal: "Drizzle Kit is not approved." | T1 lines 1156, 1590 | [OPEN] | No | APP-P1-11; X-29 |
| Package readiness check | "The Package Approval Readiness Check has passed." | T1 line 2497 | Completed | No | APP-P1-03 |
| E1 preparation check | "E1 preparation check has been reviewed and accepted." | T1 line 3384 | Accepted | No | APP-P1-03 |
| Relocation | "We have relocated the Bharat Notice project to this permanent location… The relocation and verification are complete." | T1 line 3 | Completed (founder statement) | No | GOV-11 |
| Android environment (fact) | "Android Studio is already installed on my laptop, and I have already created an Android application… stored in a separate folder, outside `C:\Projects\bharat-notice`." | T1 line 2796 | Fact recorded | No | APP-P4 |
| Workstreams (1 Dec 2026) | "Treat PFI as an independent tool. Do not make G7 a dependency of application development. Do not invent an integration requirement." "The APP track is the primary product-development priority." "Do not automatically start G7-A or any other PFI task." | T3 (founder message accepting the reconciliation report) | [APPROVED] direction | No | All |

---

## 3. APP — open decisions in other records (pointers only)

| Group | IDs | Authoritative record | Status |
|---|---|---|---|
| MVP build decisions | MVP-D1 to MVP-D8 (MVP-D0 = FD-3; MVP-D2 = FD-9; MVP-D3 = FD-10; MVP-D5 = FD-11) | `docs/MVP_BUILD_SPECIFICATION.md` §11, lines 560–580 | MVP-D0 (FD-3) and, on 2 Dec 2026, MVP-D2 to MVP-D8 decided (MVP-D1 for testing only; MVP-D6 in part) — §1A |
| Architecture decisions | D1–D46 (D1 partly decided by FD-4; D2 by FD-5) | `docs/TECHNICAL_ARCHITECTURE.md` §23 | [OPEN] [R] |
| Additions | D47, D48 (correction proposal); R-POL (final review) | V1.1 documents | [OPEN]; in no authoritative register (GOV-15) |
| Stage 1 register | D14, D18, D24, D27, D36, D39, D42–D44, D46, D47, D49–D55, R-POL | `docs/FOUNDER_DECISION_REGISTER_STAGE_1.md` lines 67–86 | "Every item is OPEN" (line 5) |
| Unresolved questions | UQ-01 to UQ-09 (UQ-03 human security reviewer; UQ-04 staging) | Register lines 387–400 [R]; `docs/UQ-03_HUMAN_SECURITY_REVIEWER_DECISION.md` | [OPEN] |
| Legal questions | Q-L1 to Q-L10 | Register lines 410–419 [R] | [OPEN]; "No founder override exists" for the launch gate (Revision 5 line 820 [R]) |

---

## 4. P-FI — founder decisions

Source: `tools/pfi-core/README.md` unless stated. P-FI decisions approve **design choices**; they are not module acceptance (see `docs/MASTER_ROADMAP.md` §4.2 for acceptance).

| ID | Decision (as recorded) | Source | Status | Grants permission? |
|---|---|---|---|---|
| D7 | "Approved: TypeScript on Node.js 22, in `tools/pfi-core/`, as an isolated external inspection tool" (README line 12). Founder wording: "D7 approved: … * No SQLite dependency. * No additional npm dependencies. * No Android integration or device access. * No real database access. * No changes to unrelated application packages. * Git commits remain manual and unauthorized." | README line 12; T1 line 6434 | [APPROVED] | Restrictions only |
| D1 | "65,536-byte pages with a WAL stay unsupported initially" | README lines 26, 119–123 | [APPROVED] 28 Nov 2026 | No |
| D5 | "a failed checksum with matching salts ends the valid prefix" | README lines 26, 124–126 | [APPROVED] | No |
| Page-number 0, zero-byte WAL, 1–31-byte rule | "Also approved" | README line 26 | [APPROVED] | No |
| Varint clarification | "Approved by the founder for Revision 6 section 1.7.7, steps 2 and 6" (TypeScript only) | README lines 25, 61 | [APPROVED] | No |
| Page-count limit | "the founder approved adding it on 2026-11-28 (fail closed)" | README line 975 | [APPROVED] | No |
| F1–F4, F5, F6 | Founder-approved integrity fixes and corrections | README lines 175, 219 | [APPROVED] | No |
| D19 | "option (a). An interior table page with 0 cells, met during a search, is Not established" | README line 31 | [APPROVED] 30 Nov 2026 | No |
| G1 | "at most N - 1 overflow pages" | README line 37 | [APPROVED] | No |
| D14 (P-FI) | "option (a), 'pages touched'… The five conflict rules and the two reasons approved" | README line 40 | [APPROVED] 30 Nov 2026 | No |
| G6, R1, R2 | Signed big-endian integers; integer values returned as bigint only; malformed-header rules | README line 43 | [APPROVED] | No |
| G3, G4, R3, G8 | Exact UTF-8 name match; one schema walk; private text comparison; schema columns may lie in overflow | README line 46 | [APPROVED] | No |
| G2, G9 | Blob column as a 0-based stored-record position with a required expected length; `overflowPageCount` and `blobPageCount` | README line 49 | [APPROVED] | No |
| D6 | "granted as named permissions for D6-A and D6-B only" (and later D6-C1, D6-C2) | README lines 27, 34–35 | Permissions, each consumed | Consumed |
| Reference search C1, C2 | "Approved" (D-SEQ-A1; allocator contract) | `REFERENCE_SEARCH_SPEC_REVISION_3.4.md` lines 26–27 | [APPROVED] (planning) | "C1–C3 … grant no P-D, no P-F" (line 30) |
| C3 | "Not approved" (getter counter) | Revision 3.4 line 28 | Rejected | — |
| D-R5F, D-R6, D-R7, D-RS, D-LK and others | Approved planning decisions | Revision 3.4 §1.1, lines 53–60 onwards | [APPROVED] (planning) | No |
| Revision 3.4 | "Revision 3.4 has been accepted as the planning specification." | T3 line 777 | Accepted | No |
| D-G7-1 to D-G7-25 (D-G7-17 deferred); C-1 to C-6 | G7-A founder decisions and clarifications | `G7_COMPOSITION_SPEC_REVISION_6.md` §2, §17 | Incorporated in a specification awaiting approval | No |
| Seam extension | "I approve Option (a): extend the G7-A test seam." | T3 (founder message of 1 Dec 2026) | [APPROVED] (specification content) | No |

**P-FI open decisions:** D2, D3, D8–D13, D17, D18, D23 open; D4, D15, D16 "await the founder's confirmation to close" (README line 27); D20, D21, D22, A-D9, SR-REF-1 open; D24–D26 recording pending; D-TD provisional; B-AUTH deferred (README lines 955–969); D-G7-17 open. Gates: `docs/MASTER_ROADMAP.md` §5.3.

---

## 5. How to use this index

1. Find the decision here, then **read the authoritative record** cited before relying on it.
2. A decision is not permission. Check `docs/PROJECT_STATE.md` §9 and the gate in `docs/MASTER_ROADMAP.md` §5.
3. Record new decisions in the authoritative record (with the founder's permission to edit it), then update this index.

---

## Version history

| Version | Date | Change |
|---|---|---|
| 0.1 | 2 Dec 2026 | Created at the founder's instruction. Contents not approved |
