# Bharat Notice — Requirements Traceability Map

| Field | Value |
|---|---|
| Status | **[PROPOSED] map. Contents not approved** (task GOV-21, gate GATE-GOV-15) |
| Date | 2 December 2026 |
| Purpose | Trace founder requirement → product requirement → specification → task → source code → test → acceptance evidence, and show the gaps |
| Rule | Gaps are **recorded, not resolved**. Proposed corrections are marked [P]; decisions they need are named |
| Approval basis | The only requirements with founder standing are **R1–R11**, "stated by the founder" in the project brief (`docs/TECHNICAL_ARCHITECTURE.md` lines 197–211), plus the recorded founder decisions (`docs/DECISION_INDEX.md`). Everything in the MVP specification and the architecture is **[PROPOSED]** |

Task IDs are from `docs/MASTER_ROADMAP.md`. "—" means nothing exists.

---

## 1. APP — founder requirements R1–R11

| Founder requirement | Product requirements (MVP spec, draft) | Specification | Tasks | Code | Tests | Acceptance evidence |
|---|---|---|---|---|---|---|
| R1 West Bengal launch | Geography; district reference data | MVP spec §2 line 72; §6.2 `district` | APP-P1D-05 | — | — | — |
| R2 All major categories | M4 category fields; eight matrix categories | V1.0 L2264; MVP spec line 76 | APP-P1D-05, APP-P2-03 | `field-rules.ts` (mechanism only, **no category rules**) | `field-rules.test.ts` (synthetic rules only) | — ; launch categories decided 2 Dec 2026 (FD-9; `MVP_SCOPE.md`); category field rules not yet written |
| R3 No login required | M11 public read API; M12 app without login | MVP spec §4.1, §6.4 | APP-P3-01, APP-P4-01 | — | — | — |
| R4 Android + web admin | M10, M12 | MVP spec §5 | APP-P2-01, APP-P4-01 | Placeholders `apps/*/src/index.ts` | — | — |
| R5 Bengali, Hindi, English | M6 language verification; M13 three languages, no machine translation | V1.0 §14.4; MVP spec §7 | APP-P2-04, APP-P4-01 | `languages.ts`; `language-readiness.ts` | `language-readiness.test.ts` (7 tests) | Tests executed 25 Nov 2026, 18/18 pass (T1 lines 841, 916) [C]; not accepted |
| R6 Accuracy over volume | M5 field statuses; M6; M20 limits | V1.0 §14.7, L2324–2422 | APP-P2-03, APP-P5-01 | `field-rules.ts` (statuses and R/D/O rule) | `field-rules.test.ts` (8 tests) | As R5 |
| R7 Human review of high-impact information | M7 publish only through the database function | V1.0 L2092; MVP S2 | APP-P1-06, APP-P2-05 | — | — | — |
| R8 Preserve versions and corrections | M8 immutable versions; M17 marker | MVP S4; V1.0 L1435 | APP-P1-08, APP-P2-05 | — | — | — |
| R9 Never silently overwrite | M8; PUB-1 insert guards | MVP S3, S4 | APP-P1-07, -08 | — | — | — |
| R10 No Aadhaar, bank, password, OTP | S11 | MVP S11 | APP-P1-10, APP-P2-03 (intake inspection) | `forbidden-fields.ts` (name guard) | `forbidden-fields.test.ts` (3 tests) | As R5; the guard "cannot prove absence" (file header) |
| R11 Manual Git commits | Restriction | `FOUNDER_DECISIONS.md` line 49 | All | — (process rule) | — | Founder performs Git |

---

## 2. APP — MVP capabilities M1–M22 (MVP spec §3.2, lines 101–126)

| ID | Capability | Tasks | Code | Tests |
|---|---|---|---|---|
| M1 | Manual notice creation and drafts | APP-P2-03 | — | — |
| M2 | Evidence record per version (stored copy or reference only) | APP-P2-02 | — | — |
| M3 | Manual intake steps 1–9 | APP-P2-03 | — | — |
| M4 | Structured facts; items in three languages; category fields | APP-P2-03 | — | — |
| M5 | Field statuses and per-category publish rules | APP-P2-03 | `field-rules.ts` (generic part) | `field-rules.test.ts` |
| M6 | Verification records; language verification | APP-P2-04 | `language-readiness.ts` (check only) | `language-readiness.test.ts` |
| M7 | Publish, correct, withdraw only through the database function, with PUB-1 guards | APP-P1-06, -07, APP-P2-05 | — | — |
| M8 | Immutable versions, history, change notes | APP-P1-08, APP-P2-05 | — | — |
| M9 | Audit log of every admin action | APP-P2-05 | — | — |
| M10 | Admin sign-in through Cloudflare Access | APP-P2-01 | — | — |
| M11 | Read-only public API | APP-P3-01 | — | — |
| M12 | Android app screens | APP-P4-01 | — | — |
| M13 | Three languages in the app; fallback | APP-P4-01 | `languages.ts` | — |
| M14 | Bookmarks, reminders, offline copy, "updated" markers | APP-P4-02 | — | — |
| M15 | Notice states shown to users | **No dedicated task** (spread over APP-P3-02 and APP-P4-01) [gap] | — | — |
| M16 | Recheck queue; "last checked" | APP-P5-01 | — | — |
| M17 | Under-correction marker | APP-P2-05 | — | — |
| M18 | Takedown (mechanism MVP-D1) | APP-P5-02 | — | — |
| M19 | "Report a problem" email link | APP-P4-02 | — | — |
| M20 | Operating limits and stop rules | APP-P5-01 | — | — |
| M21 | Encrypted backups and one tested restore | APP-P6-02 | `roles.sql` (`backup` role only) | — |
| M22 | Privacy notice; Play Data safety form | APP-P6-04 | — | — |

## 3. APP — security requirements S1–S19 (MVP spec §9, lines 384–409)

| ID | Requirement (short) | Tasks | Code | Tests |
|---|---|---|---|---|
| S1 | Roles only by the SQL roles script | APP-P1-02, APP-P1D-02 | `apps/api/db/roles.sql` | — (never executed) |
| S2 | Publish, correct, withdraw only through functions | APP-P1-06 | — | — |
| S3 | PUB-1 insert guards | APP-P1-07 | — | — |
| S4 | Immutability triggers | APP-P1-08 | — | — |
| S5 | Role tests as each role | APP-P1-09 (write), APP-P1D-04 (run) | — | — |
| S6 | Public API returns only published data | APP-P3-02 | — | — |
| S7 | Admin routes refused on the public hostname | APP-P2-06 | — | — |
| S8 | URL validation and allow-list | APP-P2-06 | — | — |
| S9 | File upload validation | APP-P2-06 | — | — |
| S10 | No tokens, bodies or query strings in logs | **No task** [gap] | — | — |
| S11 | No sensitive fields; intake inspection | APP-P1-10, APP-P2-03 | `forbidden-fields.ts` | `forbidden-fields.test.ts` |
| S12 | Idempotency keys | APP-P2-06 | — | — |
| S13–S18 | Hosted-staging safeguards | APP-P6-01, -02 | — | — |
| S19 | MVP-D1 decided and exercised before real notices reach testers | APP-P6-03 | — | — |

---

## 4. APP — gaps found (recorded, not resolved)

| # | Gap | Type | Proposed correction [P] | Needs |
|---|---|---|---|---|
| G-01 | No approved specification at all: every M- and S- item is in a draft document | Requirements without approved specification | Founder decides the MVP specification's status | GOV-13 |
| G-02 | R2 category content: **resolved for the MVP on 2 Dec 2026** — three launch categories (FD-9; `MVP_SCOPE.md`). Their per-category field rules (R/D/O) are still to be specified | Requirement without full specification | Specify field rules for the three categories (from the architecture's verification matrix) | Founder review of the field rules |
| G-03 | M15 (notice states shown to users) has no dedicated task | Specification without task | Add an APP-P3/P4 task for state rendering when Phase 3 is authorised | GATE-GOV-11 |
| G-04 | S10 (logging privacy) has no task | Specification without task | Add an APP-P2 task for logging rules | GATE-GOV-11 |
| G-05 | Phases 2–7 tasks have only phase-level acceptance criteria | Tasks without task-level acceptance criteria | Write task-level criteria when each phase is authorised | GATE-GOV-11 |
| G-06 | `packages/shared` code implements proposed rules (V1.0 §14.4, §14.7) under FD-3, not an approved specification; the language-status list follows V1.0 (5) rather than the MVP spec (3) | Implementation without approved requirement; conflict X-20 | Founder decides the language-status model (TDP items L1, L2) | GOV-12; TDP L1/L2 |
| G-07 | `roles.sql` has no test; S5 role tests are not written | Missing coverage | Covered by APP-P1-09 and APP-P1D-04 | GATE-APP-25 or GATE-APP-05; database gates |
| G-08 | Shared test results exist only in a transcript, not as kept output in the project | Evidence gap | A kept run when permitted | GATE-APP-06 or GATE-APP-25 |
| G-09 | Lifecycle: MVP spec §6.6 and V1.0 §14.1 differ; M-11 reverse paths | Conflicting requirements | — | Founder (TDP "before Phase 1 completion") |
| G-10 | Migration generation has no approved tool (Drizzle Kit not approved) | Unresolved dependency | Options recorded in TDP Revision 3 | GATE-APP-04, X-29 |
| G-11 | MVP contradictions CON-1 to CON-15 | Conflicting requirements | — | Founder (`docs/MASTER_ROADMAP.md` §14) |

---

## 5. P-FI — specification to module to evidence (separate from APP)

P-FI requirements come from the P-FI specification "SQLite Revision 6" (**not approved; not a project file**), the Reference Search specification Revision 3.4 (accepted as the planning specification) and the G7 specification Revision 6 (awaiting approval). Module-to-section mapping: `tools/pfi-core/README.md` §"Modules", lines 85–104.

| Specification section | Module | Unit tests | Controls | Acceptance (see `docs/MASTER_ROADMAP.md` §4.2) |
|---|---|---|---|---|
| §1.10 | `outcome.ts` | (all) | (all) | "completed and verified" |
| §1.7a | `byte-reader.ts` | `byte-reader.test.ts` | — | "completed and verified" |
| §1.4 | `wal-checksum.ts` | `wal-checksum.test.ts` | D6-A (WAL checksums) | "completed and verified"; P-FI D23 open |
| §1.7.7 | `varint.ts` | `varint.test.ts` | — | "completed and verified" |
| §1.3, §1.5.2, §1.6b | `db-header.ts` | `db-header.test.ts` | D6-A | Accepted provisionally |
| §1.2–§1.5.1 | `wal.ts` | `wal.test.ts` | D6-A | Accepted |
| §1.5.2–§1.6b | `page-source.ts` | `page-source.test.ts` | D6-A | Accepted provisionally |
| §1.6b, §1.7.2–§1.7.6 | `btree.ts` | `btree.test.ts` | `btree.controls.test.ts` (D6-B) | Accepted |
| §1.7.6 | `rowid-search.ts` | `rowid-search.test.ts` | `rowid-search.controls.test.ts` | Ambiguous (GOV-04) |
| §1.8 | `overflow.ts` | `overflow.test.ts` | `overflow.controls.test.ts` | Accepted |
| D14 | `ownership.ts` | `ownership.test.ts` | `ownership.controls.test.ts` | Accepted |
| §1.7a, §1.8 | `record.ts` | `record.test.ts` | `record.controls.test.ts` | Accepted |
| §1.7.1–1.7.2 | `schema.ts` | `schema.test.ts` | `schema.controls.test.ts` | Accepted |
| §1.8 | `blob-location.ts` | `blob-location.test.ts` | `blob-location.controls.test.ts` | Accepted |
| §1.9; Revision 3.4 | `reference-search.ts` | `reference-search.test.ts` | `reference-search.controls.test.ts` | RS-1, RS-2, RS-3 accepted |
| Revision 3.4 §13.1 (G7); G7 spec Revision 6 | — (`composition.ts` planned) | — | — | Specification awaiting approval; parked |

**P-FI gaps:** no approved governing specification (SQLite Revision 6); G7-A and G7-B not implemented; open register items (PFI-07 onward); test results are reported in the README, with kept TAP output only for some RS-2 runs in a session scratchpad (README "Recorded deviation") [R].

---

## Version history

| Version | Date | Change |
|---|---|---|
| 0.1 | 2 Dec 2026 | Created at the founder's instruction. Contents not approved |
