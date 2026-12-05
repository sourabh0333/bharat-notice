# Bharat Notice — Project State (snapshot)

| Field | Value |
|---|---|
| Status | **[PROPOSED] snapshot. Contents not approved** (task GOV-21, gate GATE-GOV-15) |
| Snapshot date | 2 December 2026 |
| Purpose | One page that says where the project stands today, with evidence for every claim |
| Authority | The task list, gates and conflict register live **only** in `docs/MASTER_ROADMAP.md`. Decisions live in `docs/FOUNDER_DECISIONS.md` (app) and `tools/pfi-core/README.md` (P-FI); `docs/DECISION_INDEX.md` indexes them. If this snapshot and those records differ, those records win and this file must be corrected |
| Evidence labels | [F] project file read; [C] conversation transcript (T1, T2, T3 as defined in `docs/MASTER_ROADMAP.md` §1.3); [R] reported by a document, not re-verified; [U] unknown |

---

## 1. One-paragraph summary

Bharat Notice (see `docs/PROJECT_CONTEXT.md`) has **no working application yet**. Phase 0 (groundwork) is closed with limitations. Phase 1 (database and publishing core) was authorised in **preparation-only** mode; a small part was written (shared domain rules with 18 unit tests, and a roles script that has never been run), and then the founder **paused** implementation on 25 November 2026. No resumption is recorded. The architecture, MVP specification, Stage 1 decisions and security reviews are all **unapproved**. Separately, the independent **P-FI** SQLite-inspection library has 15 implemented modules, most formally accepted by the founder; its next stage (G7-A) is specified but **parked**. No application code depends on P-FI.

---

## 2. Status by workstream

| Workstream | State | Evidence |
|---|---|---|
| **APP** | Phase 0 **[ACCEPTED]** with limitations and closed. Phase 1 preparation partly **[IMPLEMENTED]**, not accepted; implementation **[HISTORICAL] permission paused**. Phases 2–7 not started | `docs/FOUNDER_DECISIONS.md` lines 20–23, 32 [F]; T1 lines 580, 871, 942 [C] |
| **GOV** | Governance documents exist; none of the architecture, MVP or security documents is approved. Roadmap version 0.3 and this documentation set are **[PROPOSED]** | `docs/PROJECT_INDEX.md` |
| **PFI** | 15 modules **[IMPLEMENTED]**; most **[ACCEPTED]** (two **[PROVISIONAL]**, one ambiguous); G7-A specification awaiting formal approval; **parked** | `docs/MASTER_ROADMAP.md` §4.2 |
| **INT** | **Inactive**; no requirement defined | Founder direction, 1 December 2026 |

---

## 3. What exists in the repository (inspected 2 December 2026) [F]

### 3.1 APP

| Path | What it is | Status |
|---|---|---|
| `package.json` | npm workspaces `apps/*`, `packages/*`; scripts `lint`, `typecheck`, `test`; devDependencies only ESLint and TypeScript tooling | Phase 0 skeleton; `test` script added in Phase 1 preparation (T1 line 862 [C]) |
| `apps/admin/src/index.ts`, `apps/api/src/index.ts`, `apps/mobile/src/index.ts` | `export {};` placeholders ("No application code yet (MVP-D0 is OPEN)") | Placeholders; comment text outdated since FD-3 |
| `apps/api/db/roles.sql` | Creates roles `migrator`, `api`, `backup`; header "WRITTEN, NOT EXECUTED" (line 5) | **[IMPLEMENTED]** (written only), not accepted; open points lines 89–102 |
| `packages/shared/src/languages.ts` | Languages `bn`, `hi`, `en`; all three required for publication until D36 | **[IMPLEMENTED]** |
| `packages/shared/src/field-rules.ts` | Five field statuses; R/D/O requirement levels; `evaluateFieldRules` (no category rules: FD-9) | **[IMPLEMENTED]** |
| `packages/shared/src/language-readiness.ts` | Five language statuses; `evaluateLanguageReadiness` (publish check 5 counterpart; hash compared, not computed) | **[IMPLEMENTED]**; status-list conflict open (X-20) |
| `packages/shared/src/forbidden-fields.ts` | Name-based S11 guard for Aadhaar, bank, password, OTP names; "cannot prove absence" (header) | **[IMPLEMENTED]** |
| `packages/shared/test/*.test.ts` | 18 tests: 8 field-rule, 3 forbidden-field, 7 language-readiness; synthetic fixture `test/fixtures/synthetic-field-rules.ts` | **[IMPLEMENTED]**; execution evidence in section 4 |
| `docker-compose.yml`, `.env.example` | Local PostgreSQL 17 on port 5433 via Docker | Prepared in Phase 0; **never run** (Docker not installed: `docs/PHASE_0_REPORT.md` §9) |
| Installed dependencies | Tooling, plus (2 Dec 2026) `drizzle-orm` 0.45.4, `pg` 8.23.1, `@types/pg` 8.23.1 in `apps/api`, and `@types/node` 22.20.5 at the root: 18 new lockfile entries, no other changes | Installed; `npm audit` reports 1 critical advisory in `cross-spawn` 7.0.6, a pre-existing ESLint dependency (not fixed; founder decision needed) |

**Not present:** any schema, migrations, database functions, triggers, role tests, API routes, dashboard pages or app screens; `docs/IMPLEMENTATION_STATUS.md`; `docs/TASKS.md`.

### 3.2 PFI (`tools/pfi-core`, not an npm workspace)

`src/`: `outcome`, `byte-reader`, `wal-checksum`, `varint`, `db-header`, `wal`, `page-source`, `btree`, `rowid-search`, `overflow`, `ownership`, `record`, `schema`, `blob-location`, `reference-search`, plus the type declarations `node-crypto.d.ts`. `test/`: one unit-test file per module (except `outcome`) and synthetic builders. `controls/`: real-SQLite fixtures (D6-A, D6-C1), oracles (D6-B, D6-C2) and control tests. Details: `tools/pfi-core/README.md` §"Modules".

### 3.3 Version control

A `.git` folder exists (directory listing, 2 December 2026). At the start of session T3, `tools/`, `docs/G7_COMPOSITION_SPEC_DRAFT.md`, `docs/G7_COMPOSITION_SPEC_REVISION_6.md` and `docs/REFERENCE_SEARCH_SPEC_REVISION_3.4.md` were **untracked** (session-start snapshot; no Git command was run). Documents created on 2 December 2026 are also uncommitted. Git is operated only by the founder.

---

## 4. Test and verification evidence

| What | Result | Evidence type | Source |
|---|---|---|---|
| APP: `npm run lint`, `npm run typecheck` (placeholders) | exit 0 | Reported in a project file | `docs/RELOCATION_REPORT.md` §7.2 [F] |
| APP: `packages/shared` unit tests, lint, type-check | "# tests 18 … # pass 18 # fail 0 … exit=0"; lint exit 0; type-check exit 0 in all four workspaces | **Command output in the transcript only**, not kept in the project | T1 lines 841, 853, 916 [C]; reported in T1 lines 862, 931 [C] |
| **APP: lint, type-check, tests — 2 December 2026, kept output** | Baseline: type-check exit 0, tests 18/18 exit 0, lint exit 1 (10 errors, all in `tools/pfi-core`). After excluding `tools/` (founder decision): lint exit 0. After the package installation: lint 0, type-check 0, tests 18/18. After the language-status change: lint 0, type-check 0, **tests 19/19** | **Kept command output in the project** | `docs/evidence/phase1/2026-12-02/` files 01–15 [F] |
| PFI: full suites after RS-2 | 468 tests / 103 suites, 327 controls / 89 suites, 0 failures; both type-checks exit 0 | Reported in a project file | `tools/pfi-core/README.md` lines 54, 941 [R] |
| PFI: RS-3 controls file | 102 tests / 8 suites, 0 failures | Reported in a project file | README line 56 [R] |

No test, build, lint or type-check was run on 2 December 2026.

---

## 5. Accepted and completed work

Full table with founder quotations: `docs/MASTER_ROADMAP.md` §4. In short:
- **APP:** Phase 0 accepted with limitations (FD-1b) and closed (FD-2); founder decisions FD-1a to FD-5 recorded; Technical Decision Proposal Revision 20 "accepted as the current technical proposal" (T1 line 1600 [C]; not a project file); Package Approval Readiness Check "has passed" (T1 line 2497 [C]).
- **PFI:** `wal`, `btree`, `overflow`, `ownership`, `record`, `schema`, `blob-location`, D6-A to D6-C2, RS-1, RS-2, RS-3 and Revision 3.4 accepted; `db-header` and `page-source` accepted provisionally; `outcome`, `byte-reader`, `wal-checksum`, `varint` "completed and verified"; `rowid-search` acceptance ambiguous (GOV-04).

---

## 6. Partially completed work

| Item | What exists | What is missing |
|---|---|---|
| Phase 1 preparation (APP-P1) | Shared rules, 18 tests, `roles.sql` | Schema, lifecycle functions, publish/correct/withdraw functions, PUB-1 guards, immutability triggers, role-test code, S11 schema check, migration files (APP-P1-04 to -11) |
| Package installation (APP-P1-03) | Approved in principle; readiness check passed | Installation "NOT APPROVED" (T1 line 5844 [C]); Drizzle Kit not approved (X-29) |
| P-FI G7 | Specification Revision 6 | Formal approval and implementation (parked) |

---

## 7. Known defects and stale records (recorded, not fixed)

| Item | Evidence | Task |
|---|---|---|
| P-FI README says RS-3 is "Awaiting the founder's review" although the founder wrote "RS-3 has been accepted." | README line 56 [F]; T3 line 3255 [C] | GOV-02 |
| P-FI README says G7 is "not implemented or specified" although a specification exists | README lines 57, 965 [F] | GOV-03 |
| App and package READMEs and placeholder comments say no application code exists until MVP-D0 | `packages/shared/README.md`, `apps/*/src/index.ts` [F] | GOV-17 |
| `packages/shared/test/node-test.d.ts` is an incomplete type shim, described in the Phase 1 audit as "the clearest departure" from the package rule | T1 line 931 [C] | Founder decision (audit §4.5) |
| `"type": "module"` was added to `packages/shared/package.json`; the audit says it was not needed | T1 line 931 [C] | Founder decision (audit §4.5) |
| `docs/RELOCATION_REPORT.md` still says "Awaiting founder review" | Line 9 [F] | GOV-11 |
| Phase 0 carry-overs: Android build from the new path not re-verified; Firebase library in the test APK; PostgreSQL 18 listening on all interfaces | `docs/PHASE_0_REPORT.md` §9, §12.6 [F] | APP-P0-02 to -04 |
| Whether `npm run lint` at the root also lints `tools/` (the ESLint ignore list does not exclude it) | `eslint.config.mjs` [F] | [U] not verified |

---

## 8. Blockers (top items; full list in `docs/MASTER_ROADMAP.md` §10)

1. **Paused Phase 1 permission** — no file or command work on APP-P1 until the founder resumes it or grants new gates (GATE-APP-25).
2. **Package installation not approved**, and no approved way to generate migrations (GATE-APP-01 to -04; X-29).
3. **No database environment** — FD-6, FD-7 and FD-7b/FD-8 undecided; FD-3 forbids database connections.
4. **Content decisions** — decided on 2 December 2026 (FD-9, FD-10, FD-11 and the other Step 2 decisions; `docs/MVP_SCOPE.md`). No longer a blocker; seed-data lists (districts, issuing bodies, official domains) are still to be prepared.
5. **No approved architecture or MVP specification**, and no defined way to authorise Phase 2 (GOV-13, GOV-14, GOV-16).
6. **Launch-level** — legal review, human security reviewer (UQ-03), takedown mechanism for public launch (MVP-D1 is decided for testing only), release decision (D21).

---

## 9. Current permissions (as of 2 December 2026)

| Permission | Status |
|---|---|
| FD-3 (Phase 1, local, preparation-only) | Recorded founder **decision** [APPROVED]; it is not by itself file or command permission |
| 25 November 2026 Phase 1 execution permission | **[HISTORICAL]** Paused (T1 lines 580 → 871, 942); **replaced** on 2 December 2026 by the re-grant below |
| **Phase 1 re-grant (2 December 2026)** | **Active**, exact scope in `docs/FOUNDER_DECISIONS.md` §4.1 (files, commands, local database only) |
| Package installation | **Done** 2 December 2026: the four approved packages, once, scripts disabled (`docs/evidence/phase1/2026-12-02/06-*`, `08-lockfile-diff.txt`). Any other package: **[NOT AUTHORISED]** (Drizzle Kit stays unapproved) |
| Database connection, SQL, migrations | Only the local Bharat Notice server (PostgreSQL 18, localhost, port 5433), after the FD-7b trial commands have been shown to the founder. Any other database: **[NOT AUTHORISED]** |
| P-FI stage permissions (P-D / P-F) | Each **consumed** at the end of its stage; none active; G7-A not granted |
| 2 December 2026 documentation assignment | Documentation files only; consumed when the assignment ends |
| Git | Founder only, manually |
| Real data, Android devices, ADB | **[NOT AUTHORISED]** |

**Only the Phase 1 re-grant of 2 December 2026 is active** (scope: `docs/FOUNDER_DECISIONS.md` §4.1).

---

## 10. Last verified progress

| Date | Event | Source |
|---|---|---|
| 25 Nov 2026 | Founder decisions FD-1a to FD-5 recorded; Phase 1 preparation executed and paused | `docs/FOUNDER_DECISIONS.md`; T1 lines 580–942 |
| 26–28 Nov 2026 | TDP Revision 20 accepted as the current technical proposal; package readiness check passed; installation plan reviewed, not approved | T1 lines 1600, 2497, 5844 |
| 28 Nov – 1 Dec 2026 | P-FI modules, controls, reference search RS-1 to RS-3 | `tools/pfi-core/README.md`; T1, T2, T3 |
| 1 Dec 2026 | G7 specification Revision 6; audit; reconciliation report; roadmap created | `docs/G7_COMPOSITION_SPEC_REVISION_6.md`; `docs/MASTER_ROADMAP.md` |
| 2 Dec 2026 | Roadmap 0.3 and this documentation set | This file |
| 2 Dec 2026 | Step 1 complete: the founder's original vision (users, problems, geography) recorded in the founder's words, with Claude's labelled working defaults for value, long-term ambition and user experience written under the founder's delegation | `docs/PROJECT_CONTEXT.md` §0 |
| 2 Dec 2026 | Step 2 complete: the founder approved the MVP scope and its eight decisions ("Approve all"; the founder checks all three languages) | `docs/MVP_SCOPE.md`; `docs/FOUNDER_DECISIONS.md` §3 |
| 2 Dec 2026 | Step 3 decisions (FD-6 = 18, FD-7 = B, FD-7b, FD-8, packages, Phase 1 re-grant, three language statuses); baseline checks; `tools/` excluded from lint; packages installed; language statuses changed to three; 19/19 tests | `docs/FOUNDER_DECISIONS.md` §4; `docs/evidence/phase1/2026-12-02/` |
| 2 Dec 2026 | **FD-7b trial passed** (founder: "Yes, run the trial"): PostgreSQL 18.6 server created in `C:\Projects\bharat-notice-local-db\data` (outside the repository); listens only on 127.0.0.1 and ::1, port 5433; `password_encryption` scram-sha-256; access rules local-only with scram-sha-256; the only login role (`postgres`) has a SCRAM verifier; UTF8 with the builtin C.UTF-8 locale; started and stopped cleanly; existing service on port 5432 untouched. Superuser password only in `C:\Projects\bharat-notice-local-db\secrets\postgres-superuser.txt` | `docs/evidence/phase1/2026-12-02/16-*` to `20-*` |
| 2 Dec 2026 | Roles and database created on the local server (founder decisions on GATE-APP-09 and names): `migrator`, `api`, `backup` created NOLOGIN, then given SCRAM passwords (stored only in `C:\Projects\bharat-notice-local-db\secrets\`) and LOGIN; database `bharat_notice` owned by `migrator`; schema `app`; `public` locked down. First password attempt failed on a command error (exit 3, nothing applied); re-run succeeded with founder approval. All three roles sign in; none can create in `public`; only `migrator` can create in `app`; `backup` sessions are read-only. **Finding:** the `api` role can still connect to the `postgres` maintenance database (PostgreSQL's default PUBLIC CONNECT), not changed | `apps/api/db/roles.sql`, `apps/api/db/setup-database.sql`; `docs/evidence/phase1/2026-12-02/21-*` to `29-*` |
| 2 Dec 2026 | Maintenance-database gap closed (founder: "Yes, close the gap"): PUBLIC privileges removed from `postgres` and `template1`; all three service roles are now refused there and still connect to `bharat_notice`. Step added to `setup-database.sql` | `docs/evidence/phase1/2026-12-02/30-*` to `32-*` |
| 2 Dec 2026 | **Phase 1 publishing core written and tested.** Four hand-written SQL migrations (`apps/api/db/migrations/0001`–`0004`: 19 tables, guards, functions, privilege matrix) and 30 role tests (`apps/api/test/publishing-core.test.mts`). Test runs: run 1 failed on a command error (no test ran); run 2: 29/30 (one wrong test expectation, protection held); run 3 after the founder-approved fix: **30/30 pass**. Migrations then applied to the local `bharat_notice` database. Lint 0, type-check 0, shared tests 19/19 afterwards. Not yet accepted | `apps/api/db/README.md`; `docs/evidence/phase1/2026-12-02/33-*` to `45-*` |
| 2 Dec 2026 | **Remaining Phase 1 items done** (founder: "Continue remaining items"; field rules and tsconfig approved). Migration `0005_launch_categories.sql`: three categories, 51 field rules (jobs 9 R / 8 D; schemes 8 R / 8 D / 1 O; scholarships 10 R / 7 D). Drizzle TypeScript schema `apps/api/src/db/schema.ts` (mirror of the SQL). `apps/api/tsconfig.json` now type-checks the database tests. Seven new tests (categories, rules, a closing date marked "not applicable" blocks jobs and scholarships but not schemes, Drizzle-to-database conformance). Run 4: 35/37 (two wrong test expectations of Claude's; data correct); run 5 after the founder-approved fix: **37/37 pass**. `0005` applied to `bharat_notice`. Lint 0, type-check 0, shared tests 19/19. Not yet accepted | `docs/evidence/phase1/2026-12-02/46-*` to `55-*` |
| 2 Dec 2026 | **Founder accepted the Phase 1 publishing core** with its nine design choices ("Accept the core") | `docs/FOUNDER_DECISIONS.md` §4.1 |
| 2 Dec 2026 | **APP-P1-10 done** (founder: "Yes, do APP-P1-10"): the shared forbidden-field check now runs over every table, column, type, enum value, function and argument name in the database, the category rule field names and the Drizzle schema; none found; `public` holds no objects. Role tests **41/41**; lint 0, type-check 0, shared 19/19. JSON keys inside `jsonb` columns are checked once their shapes are defined (Phase 2). **Accepted** ("Accept, then lists") | `docs/evidence/phase1/2026-12-02/56-*` to `61-*` |
| 2 Dec 2026 | **Reference lists loaded** (APP-P1D-05; founder approved all three answers): 23 districts in force (the five proposed in the State Budget 2026-27 are not notified and are not loaded), 31 issuing bodies (23 West Bengal, 8 central), no official domains (added one by one after terms review). Migration `0006` applied; role tests **45/45**; lint 0, type-check 0, shared 19/19. **Accepted** ("Accept, then phrases") | `apps/api/db/REFERENCE_LISTS_PROPOSAL.md`; `docs/evidence/phase1/2026-12-02/62-*` to `68-*` |
| 2 Dec 2026 | **Fixed phrases written** (APP-P1D-06; FD-10; founder: "International digits everywhere"): `packages/shared/src/phrases.ts`, version "phrases-v1", 61 phrases in Bengali, Hindi and English (fact labels, field statuses, notice states, independence statement, categories, 23 districts), with dates and amounts formatted in code. Shared tests 33/33 (run 1: 31/33, two wrong test expectations; fixed with founder approval); role tests 46/46 including a phrase-to-database cross-check; lint 0, type-check 0. **Draft until the founder verifies each language** | `docs/evidence/phase1/2026-12-02/69-*` to `75-*` |
| 2 Dec 2026 | **`cross-spawn` warning fixed** (founder: "yes", then "Yes, run npm ci"): `npm audit fix --ignore-scripts` changed only `cross-spawn` 7.0.6 → 7.1.2 in the lockfile but left the old files installed (npm reported "up to date"); `npm ci --ignore-scripts` reinstalled from the lockfile. New files inspected before use. `npm audit` 0; lint 0; type-check 0; shared 33/33; role tests 46/46. **Deviation:** one read-only Git command (`git diff --no-index --stat`) run by mistake; nothing changed | `docs/evidence/phase1/2026-12-02/76-*` to `88-*`; `docs/FOUNDER_DECISIONS.md` §4.1 |
| 2 Dec 2026 | **Golden test set drafted** (APP-GS-01; founder: "Claude finds, I review", "Allow, no copies kept", "docs/golden-set/"): 12 real official notices (4 jobs, 3 schemes, 5 scholarships and education) from psc.wb.gov.in, bankura.gov.in, wcdsw.wb.gov.in, wb.gov.in, icad.wb.gov.in, banglaruchchashiksha.wb.gov.in, nta.ac.in and wbchse.wb.gov.in; 16 PDFs downloaded and fingerprinted, 13 read in full, all deleted. Two expected to publish, ten refused for stated reasons. New golden tests check every record and run the drafts through the publish function: role tests **51/51**; lint 0; type-check 0; shared 33/33. **Awaiting founder review** | `docs/golden-set/README.md`; `docs/evidence/phase1/2026-12-02/89-*` to `94-*` |
| 5 Dec 2026 | **Independent cross-check** (founder: "check whatever is best, but i need correct responses, if need then instead of one check others website to confirm this as well"). Golden set: every checkable fact agrees with at least one source other than the PDF; one record corrected (gs-jobs-03 age rule); later notices noted (UGC-NET exam dates changed 19 Nov; further NTA notices; journalists' pension notice of 5 Oct; Annapurna portal); one source conflict resolved from the official PDF. Phrases: Bengali checked against district websites, Hindi against Government of India (PIB) releases; four corrections (Malda and Nadia in Bengali, Nadia and February in Hindi, Bengali "withdrawn" sentence). Shared tests 33/33; role tests 51/51; lint 0; type-check 0. Both review pages republished. Founder then chose the Bengali "Reference number" label: "Yes, use স্মারক" (now স্মারক নম্বর); shared tests 33/33 | `docs/golden-set/README.md`; `docs/evidence/phase1/2026-12-05/` |
| 5 Dec 2026 | **Founder accepted the phrases (verified in all three languages) and the golden set (checked): "Yes, accept both". Corrections built** (V6/V7, migration `0007_corrections.sql`, approved: "Approve (Recommended)", "All three on key fact (Recommended)", "Keep next day (Recommended)"): `start_correction`, `abandon_correction`, supersede in the publish function, language carry-forward. Seven new tests plus the real extension gs-jobs-02 published as version 2 of gs-jobs-01. Run 1: 56/58 (two wrong test comparisons, text vs number); run 2 after the founder-approved fix: **58/58**. `0007` applied to `bharat_notice`. Lint 0, type-check 0, shared 33/33. **Accepted** ("Accept corrections") | `apps/api/db/README.md`; `docs/evidence/phase1/2026-12-05/10-*` to `19-*` |
| 5 Dec 2026 | Corrections accepted ("Accept corrections"). **Phase 2 authorised** ("Authorise (Recommended)"; scope in `FOUNDER_DECISIONS.md` §4.2; GATE-GOV-11 closed). Packages approved in principle. District offices added as issuers and two departments added (migration `0008_issuing_offices.sql`, "District offices as entries"); circulars out of scope ("Out of scope"). Golden set: gs-jobs-03 now publishable; role tests **58/58** (three golden notices publish); `0008` applied; lint 0, type-check 0, shared 33/33 | `docs/evidence/phase1/2026-12-05/20-*` to `26-*` |
| 5 Dec 2026 | **Phase 2 packages installed** (founder: "Approve and install"): the 11 approved packages, exact versions, `--ignore-scripts`, `--before=2026-11-21`. Lockfile: 59 entries added (27 installed on this computer, 32 for other platforms), none removed or changed; no install script ran; native files only in the Windows builds of rolldown and lightningcss. Lint 0, type-check 0, shared 33/33, role tests 58/58. **New audit finding (pre-existing, not from the install):** low-severity GHSA-3924-r96c-gp9w in minimatch 11.0.9, used only by ESLint; the fix (11.0.10) was published 30 Nov 2026, so it is younger than the two-week rule allows until 14 Dec 2026 | `docs/evidence/phase1/2026-12-05/27-*` to `40-*` |
| 5 Dec 2026 | **Phase 2 started: admin API built** (founder: "Start Phase 2"). Hono app under `/v1/admin` (`apps/api/src/admin/`), shared Zod request schemas (`packages/shared/src/admin-api.ts`), migration `0009_idempotency.sql`, local server `apps/api/src/server.ts`. Security rules S7-S12 built and tested; development sign-in stand-in. Tests: **67/67** (58 database + 9 API, including gs-schemes-01 entered, verified and published through the API with an idempotent publish and full audit trail). `0009` applied; local server smoke test (401, 403 via the database, 404 on the wrong host). Lint 0, type-check 0, shared 33/33. Not yet accepted | `apps/api/README.md`; `docs/evidence/phase2/2026-12-05/` |
| 5 Dec 2026 | **Admin dashboard built** (founder: "Build the dashboard"): `apps/admin` (sign-in stand-in, notices list, notice editor with the seven intake steps, documents, audit log, Owner settings); the API gained a document list; the local server accepts a `BN_DATABASE` setting limited to `bharat_notice` or `bharat_notice_test_*`. Tried in the browser against the throw-away `bharat_notice_test_ui` database with synthetic admins: sign-in, notices list, draft created, editor shows all seven sections, 17 field rules and three language boxes; no console errors besides the expected 401 before sign-in. Lint 0, type-check 0, shared 33/33, database and API tests **67/67**. Not yet accepted | `apps/admin/README.md`; `docs/evidence/phase2/2026-12-05/09-*` to `19-*` |
| Next | The founder's Owner account in the development database; the Phase 2 completion test through the dashboard (a golden notice entered, verified in three languages and published); minimatch fix after 14 Dec 2026 | `FOUNDER_DECISIONS.md` §4.2 |
| Next (superseded) | Founder review of the golden set and its five findings; founder verification of the phrases (review page); then decide V6/V7 (supersede and later versions) before Phase 2 | `docs/MASTER_ROADMAP.md` §7.2–7.3 |

---

## Version history

| Version | Date | Change |
|---|---|---|
| 0.1 | 2 Dec 2026 | Created at the founder's instruction. Contents not approved |
