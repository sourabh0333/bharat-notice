# Bharat Notice — Founder Decisions

| Field | Value |
|---|---|
| Status | Record of founder decisions. Each decision below is quoted in the founder's exact wording |
| Date of decisions | 25 November 2026 |
| Decided by | The founder |
| Prepared by | The AI assistant (Claude), at the founder's instruction. The assistant did not draft, alter or interpret the wording of any decision |
| Source of the decision options | The Founder Decision Document (final version, including the revised FD-7b verification check 6), prepared in conversation on 24–25 November 2026. That document is not a project file |
| Relation to other documents | This file does not modify `docs/FOUNDER_DECISION_REGISTER_STAGE_1.md` or any other project document |

---

## 1. Decisions recorded on 25 November 2026

**FD-1a**
> Phase 0 work acknowledged as reported. This is neither acceptance of outputs nor acceptance of any action.

**FD-1b**
> Phase 0 outputs accepted with the limitations stated in the Founder Decision Document. This does not validate AI-generated conclusions or authorise Phase 1.

**FD-2**
> Phase 0 closed per the proposed closure record.

**FD-4**
> PostgreSQL confirmed as the database engine. The rest of D1 remains open.

**FD-5 (D2)**
> Drizzle.

**FD-3 (MVP-D0)**
> AUTHORISED for Phase 1 only, local, preparation-only mode.

**FD-3 scope clarification**
> The Phase 1 preparation-only authorisation includes exactly the scope and exclusions specified under FD-3, 'Preparation-only scope (a)', in the final Bharat Notice Founder Decision Document reviewed on 25 November 2026.
> This includes the specified category-independent entities, lifecycle, PUB-1, S1–S5 and the schema part of S11, subject to all the stated exclusions and execution restrictions.
> Migration files may be generated only if the process makes no database connection.
> This clarification does not authorise database connections, SQL execution, migration execution, additional npm dependencies, excluded FD-9/FD-10/FD-11 work, or Phase 2 and later work.

**npm dependencies (FD-3)**
> No additional npm dependencies are authorised at this stage. If a dependency is required, stop and request approval with the exact package name and reason.

**Restrictions (stated with these decisions)**
> - No database connections, including PGlite.
> - No migration execution, PostgreSQL integration tests or SQL execution.
> - No software installation outside an explicitly approved dependency list.
> - FD-9, FD-10 and FD-11 remain undecided.
> - No Phase 2 or later work.
> - All Git commits remain manual and require my explicit authorisation.

**Documentation decision**
> I approve creating `docs/FOUNDER_DECISIONS.md` to record these decisions, using my exact wording. Do not modify the existing decision register or any other project documents.

---

## 2. Decisions not yet recorded or approved as of 25 November 2026

| ID | Item | Status |
|---|---|---|
| FD-1c | Record of the historical procedural exception | No decision recorded |
| FD-1d | Post-hoc acceptance of individual actions | No decision recorded; optional |
| FD-6 | Target PostgreSQL major version | No decision recorded |
| FD-7 | Local database environment | No decision recorded |
| FD-7b | Environment trial | Not approved; dependent on FD-7 |
| FD-8 | Recording the Docker deviation | No decision recorded; conditional on FD-7 |
| FD-9 | MVP-D2: categories | Explicitly left undecided |
| FD-10 | MVP-D3: language templates | Explicitly left undecided |
| FD-11 | MVP-D5: correction rules | Explicitly left undecided |
| MM-1 | PostgreSQL 18.6 → 18.7 update | No decision recorded; separate machine maintenance |

The items in `docs/FOUNDER_DECISION_REGISTER_STAGE_1.md` keep the status recorded there.

---

## 3. Decisions recorded on 2 December 2026

Recorded at the founder's instruction to complete Step 2 ("Yes, Step 2"). The founder answered two questions in the conversation tool; the answers are quoted exactly. The approved wording of each decision is in `docs/MVP_SCOPE.md`, which is part of this record. Sections 1 and 2 above are unchanged; where this section decides an item listed as undecided in section 2, this section is the later record.

**Question:** "Step 2, the first-version (MVP) scope I proposed: 13 features (8 for citizens, 5 for your dashboard), plus a deferred list (automation, AI, push alerts, accounts, iOS, eligibility matching, other states) and my recommendations on decisions 1 and 3–8. Do you approve it?"
> Founder's answer: "Approve all (Recommended)"

**Question:** "Decision 2: every notice must be checked in Bengali, Hindi and English before it is published (your requirement R5). Which of these languages can you check yourself?"
> Founder's answer: "Bengali, Hindi, English"

| ID | Decision (as approved; full wording in `docs/MVP_SCOPE.md` §3) | Previous status |
|---|---|---|
| MVP scope | The first-version feature list and deferred list (`docs/MVP_SCOPE.md` §1–2) | Not decided |
| FD-9 (MVP-D2) | Launch categories: jobs and recruitment; schemes and benefits; scholarships and education. Others after launch | "Explicitly left undecided" |
| D36 (MVP-D7) | The founder checks Bengali, Hindi and English | Open |
| MVP-D4 | Re-check the next day, before publishing | Open |
| FD-11 (MVP-D5) | Automatic "under correction" marker; re-check every language whose key facts changed | "Explicitly left undecided" |
| FD-10 (MVP-D3) | Fixed phrases built into the app | "Explicitly left undecided" |
| MVP-D6 | Build both evidence options; decide which to use after legal advice (D43 stays open) | Open |
| MVP-D1 | For testing: a "taken down" switch plus cache clearing; a stronger method to be chosen before public launch | Open |
| MVP-D8 | Reminder details hidden on a locked phone by default | Open |

**What these decisions do not do:** they grant no implementation, file or command permission. Phase 1 implementation stays paused until the founder resumes or re-grants it. They do not approve `docs/MVP_BUILD_SPECIFICATION.md` or the architecture.

---

## 4. Decisions recorded on 2 December 2026 — Step 3 (database and publishing core)

The founder answered four questions; each answer was **"Approve (Recommended)"**, except the fourth, **"Approve 3 (Recommended)"**. The questions are summarised below with the approved option's text; the full question text is in the conversation of 2 December 2026.

| ID | Approved decision (wording of the approved option) |
|---|---|
| FD-6 | "FD-6 = PostgreSQL 18." (matches Neon's default for new projects and the installed 18.6 programs) |
| FD-7 | "FD-7 = option B (separate project-only server, localhost, port 5433)." It uses the installed PostgreSQL 18 programs and its own data folder. The existing PostgreSQL service is left untouched |
| FD-7b | "FD-7b = trial run by Claude, and I'll show you the exact commands before running them." |
| FD-8 | "FD-8 = Docker deviation recorded in a note; docker-compose.yml kept unused." **The note:** the MVP specification proposes local PostgreSQL in Docker (`MVP_BUILD_SPECIFICATION.md` line 241). Docker is not installed (`PHASE_0_REPORT.md` §9), and the founder chose option B instead. `docker-compose.yml` (PostgreSQL 17, port 5433) is kept unchanged and unused. Option B also uses port 5433, so the two must not be run at the same time |
| Packages | "Install the four packages once, with install scripts disabled; I report the exact lockfile changes. Migrations are hand-written SQL. Drizzle Kit stays unapproved." Packages: `drizzle-orm` 0.45.4 and `pg` 8.23.1 (apps/api dependencies), `@types/pg` 8.23.1 (apps/api devDependencies), `@types/node` 22.20.5 (root devDependencies) |
| Phase 1 re-grant | "Re-grant Phase 1 with this scope, including local-database connections for the Bharat Notice database only. FD-3's no-connection rule is lifted for that local database only. I'll record the exact scope in the project before starting." Scope as proposed: "I may write the schema, publishing functions, triggers, hand-written migration files and the role tests; run the shared tests, lint and type-check; and connect ONLY to the new local Bharat Notice database to run roles.sql, apply migrations and run the role tests. Still forbidden: Git, other databases, real data, cloud accounts, Phase 2. I stop and report on any failure." |
| Language statuses (TDP L1) | "Store draft, verified and withheld, as the accepted Technical Decision Proposal recommended." "Missing" means no text yet; "awaiting review" is shown in the dashboard as a submitted draft. The shared code is updated to match |

### 4.1 Exact Phase 1 scope (in force from 2 December 2026)

This replaces the paused 25 November permission. FD-3's other restrictions (`FOUNDER_DECISIONS.md` lines 43–49) stay in force except where this section lifts them.

**File permission (P-D) — may create or change:**
- `apps/api/db/` — schema, roles script, hand-written SQL migrations, database functions and triggers, seed files for category-independent reference data;
- `apps/api/src/` and `apps/api/test/` — Drizzle schema definitions and the role-test suite;
- `packages/shared/` — the domain rules and their tests, including the language-status change above;
- `apps/api/package.json`, the root `package.json` and `package-lock.json` — only through the approved package installation;
- `docs/evidence/phase1/` — kept command output (evidence);
- project status records (`docs/MASTER_ROADMAP.md`, `docs/PROJECT_STATE.md`, `docs/DECISION_INDEX.md`, this file's history) to record progress.

**Command permission (P-F) — may run:**
- `npm run lint`, `npm run typecheck`, `npm test` (root), and the same within `packages/shared` and `apps/api`;
- the approved package installation (once, with `--ignore-scripts` and exact versions);
- the FD-7b trial commands, **only after the founder has seen them**, then the local server's start and stop commands;
- `psql` and test commands against the local Bharat Notice server only (localhost, port 5433): running `roles.sql`, applying migrations, running the role tests.

**Addition, 2 December 2026:** after the baseline lint failed only on `tools/pfi-core` files, the founder approved: "Yes, exclude tools/". P-D for one change: `"tools/**"` added to the ignore list in `eslint.config.mjs`.

**Roles and names, 2 December 2026** (GATE-APP-09; both answers "Approve (Recommended)"):
- "Roles start with login off; random passwords stored only in the secrets folder outside the repo; login enabled after each password is set; no processor role; backup limited to 2 connections." (Technical Decision Proposal items R1, R2)
- "Database bharat_notice; schema app; public schema locked down; owned by migrator; steps kept in apps/api/db/setup-database.sql."

**Maintenance databases, 2 December 2026:** after verification showed that the `api` role could connect to the `postgres` maintenance database (PostgreSQL's default PUBLIC privileges), the founder approved: "Yes, close the gap". All PUBLIC privileges are removed from the `postgres` and `template1` databases on the local server, and the step is added to `setup-database.sql`.

**Stop-rule refinement, 2 December 2026** (founder: "Yes to both"): when a failure is clearly Claude's own command mistake and nothing was changed (wrong path, typo), Claude may correct it and retry **once**, and reports it. Failures of the code being tested, of the database, or anything that changed state still stop the work.

**Launch-category field rules and test type-checking, 2 December 2026** (founder: "Continue remaining items"; both answers as quoted):
- Field rules — "Approve (Recommended)": "Seed the three categories with those matrix columns as a new migration (0005). They can be changed later by another reviewed migration." Jobs and recruitment takes the architecture §14.7 column "Recruitment and jobs"; schemes and benefits takes "Welfare schemes"; scholarships and education takes "Scholarships". P-D for one file: `apps/api/db/migrations/0005_launch_categories.sql`.
- Type-checking the database tests — "Yes (Recommended)": "Add 'test' to the include list and allowImportingTsExtensions plus erasableSyntaxOnly to apps/api/tsconfig.json, then run the type-check." P-D for one change: `apps/api/tsconfig.json`.

**Acceptance of the publishing core, 2 December 2026.** After all 37 role tests passed, the founder was asked: "Do you accept the Phase 1 publishing core with these nine design choices?" (the nine choices in `apps/api/db/README.md`).
> Founder's answer: "Accept the core"

This accepts `roles.sql`, `setup-database.sql`, migrations `0001`–`0005`, the Drizzle schema `apps/api/src/db/schema.ts` and the role tests with their kept evidence. It does not decide the held items (V6/V7 supersede and later versions, takedown and marker write paths, withholding), does not accept `packages/shared` (APP-P1-01), and grants no new permission.

**Forbidden-field check on the schema (APP-P1-10, GATE-APP-23), 2 December 2026.** Asked "Shall I do the privacy check on the database next (APP-P1-10)?", the founder answered:
> "Yes, do APP-P1-10"

Scope used: the check of `packages/shared/src/forbidden-fields.ts` is run as part of the role tests (`node --test "apps/api/test/*.test.mts"`, local test database only), over every table, column, type, enum value, function and argument name in the `app` and `public` schemas, the category rule field names and the Drizzle schema names.

Asked "Do you accept APP-P1-10?", the founder answered:
> "Accept, then lists"

APP-P1-10 is accepted; the next task is the reference lists (rest of APP-P1D-05), researched and brought to the founder for review before anything is loaded.

**Reference lists (APP-P1D-05), 2 December 2026.** After research from official sources (`apps/api/db/REFERENCE_LISTS_PROPOSAL.md`), the founder answered three questions:
- Districts — "Approve 23 (Recommended)": "Load the 23 districts in force, in new migration 0006. Proposed districts are added later only after an official notification."
- Issuing bodies — "Approve 31 (Recommended)": "Load the 31 bodies in migration 0006, with the full list kept in apps/api/db/REFERENCE_LISTS_PROPOSAL.md."
- Official domains — "Add one by one (Recommended)": "Keep the researched list as candidates; nothing is loaded now. Each domain is added by you with its terms read and reuse level set."

P-D for one file: `apps/api/db/migrations/0006_reference_lists.sql`.

Asked "Do you accept the reference lists (APP-P1D-05)?", the founder answered:
> "Accept, then phrases"

The reference lists are accepted; the next task is the fixed phrases (APP-P1D-06).

**Fixed phrases (APP-P1D-06), 2 December 2026.** Asked which digits the app should show, the founder answered "International digits everywhere": "0–9 in all three languages, including Bengali (৩১ → 31). Simpler, but less natural for Bengali readers." Amounts use Indian grouping (1,00,000). The phrase set `packages/shared/src/phrases.ts` (version "phrases-v1") is a draft by Claude until the founder verifies each language. After two wrong test expectations (no state changed), the founder approved: "Yes, fix and re-run".

**`cross-spawn` security fix, 2 December 2026.** Asked whether to fix the pre-existing critical `cross-spawn` warning (GHSA-ghv9-86vm-4v8m; run `npm audit fix` once, install scripts off), the founder answered: "yes". Outcome so far: the lockfile changed only `cross-spawn` 7.0.6 → 7.1.2 (integrity matching the registry), but the installed files stayed 7.0.6: the real `npm audit fix` (12:41) rewrote both `package-lock.json` and npm's own record (`node_modules/.package-lock.json`) to 7.1.2 while reporting "up to date" and replacing no files. The cause is not known. The preceding dry run (12:40) changed nothing (evidence `76-*` to `79-*`). The founder then approved: "Yes, run npm ci". `npm ci --ignore-scripts` reinstalled every package from the unchanged lockfile; the installed `cross-spawn` is now 7.1.2 (same files and dependencies, no install scripts run, inspected before use); `npm audit` reports 0 vulnerabilities; lint, type-check, shared tests 33/33 and role tests 46/46 pass (evidence `80-*` to `88-*`). **Resolved.**

**Deviation, 2 December 2026:** while comparing the lockfile, Claude ran `git --no-pager diff --no-index --stat` by mistake: a Git command, which is forbidden. It was read-only, printed nothing and changed nothing. Reported to the founder at once.

**Golden test set (APP-GS-01), 2 December 2026.** The founder answered three questions:
- Who finds the notices — "Claude finds, I review (Recommended)": "I search official sites (psc.wb.gov.in, wbhrb, wcdsw, svmcm, upsc.gov.in and others on the approved list), propose candidates with links and expected facts, and you confirm or replace each one."
- Real public notices — "Allow, no copies kept (Recommended)": "Real public notices allowed for the golden set only. Each PDF downloaded once to a temporary folder outside the project, fingerprinted, then deleted. No personal data; any notice naming individuals is rejected." This lifts the "no real data" restriction for public government notices in the golden set only.
- Location — "docs/golden-set/ (Recommended)": "One readable record per notice (JSON, so tests can use it) plus a README explaining the rules and who checked each entry." P-D for the new folder `docs/golden-set/`.

**Bengali label for "Reference number", 5 December 2026.** After the cross-check showed West Bengal notices print "Memo No." (স্মারক নং), the founder answered: "Yes, use স্মারক". `label.reference_number` in Bengali is now "স্মারক নম্বর" (was "সূত্র নম্বর").

**Acceptance and corrections, 5 December 2026.** After "all good, now go for the next step", the founder answered four questions:
- "When you said 'all good', did you mean you accept the 61 phrases as verified in Bengali, Hindi and English, and the 12 golden notices as checked?" - "Yes, accept both". The phrase set "phrases-v1" is verified by the founder in Bengali, Hindi and English, and the golden set (APP-GS-01) is checked by the founder.
- Corrections (V6/V7) - "Approve (Recommended)": starting a correction automatically shows the "under correction" banner; a new draft is created as a copy of the published facts and texts; it goes through the full verification again; publishing it replaces the old version, which stays in history marked "superseded", records the reason and whether the government changed something or Bharat Notice made an error, and removes the banner. P-D for `apps/api/db/migrations/0007_corrections.sql`.
- Languages on a correction - "All three on key fact (Recommended)": "Any key-fact change: re-check Bengali, Hindi and English. A wording-only change: re-check just that language."
- Next-day re-check for corrections - "Keep next day (Recommended)": "Corrections follow the same next-day rule as new notices. Safer; the banner covers the delay."

Asked "Do you accept the corrections feature (migration 0007)?", the founder answered:
> "Accept corrections"

**Still forbidden:** Git; any other database or the existing PostgreSQL service; real data; cloud accounts; Android or devices; Drizzle Kit and any other package; Phase 2 or later; P-FI work. On any failure: stop and report the exact command, exit code and output.

**Still undecided, and decided during the work only with the founder:** which document's PUB-1 and S1–S5 definitions bind (GOV-12; the work follows the draft MVP specification §9.1 and the accepted Technical Decision Proposal unless the founder says otherwise); the open points in `roles.sql`.

**Issuing offices and circulars, 5 December 2026** (golden-set findings):
- "District offices as entries (Recommended)": "Citizens see the exact issuing office (e.g. 'CMOH, Bankura'); the database knows its district and department. Needs a small schema change." The two missing departments (Information & Cultural Affairs; Health & Family Welfare) are added now. P-D for `apps/api/db/migrations/0008_issuing_offices.sql`.
- "Out of scope (Recommended)": administrative circulars are "Not published at launch; the golden record stays as an example of a refused notice."

### 4.2 Phase 2 scope (in force from 5 December 2026)

The founder answered "Authorise (Recommended)" to this question: "Authorise Phase 2 (admin API and dashboard)? Proposed scope, recorded like the Phase 1 scope in FOUNDER_DECISIONS: build the admin API (documents, notices, verification, languages, publish/correct/withdraw, audit view) and the admin dashboard, running only on this computer against the local database; a development login stand-in instead of Cloudflare Access; uploaded evidence files kept in a local folder outside the repository. Still forbidden: cloud accounts, deployment, Android, real user data, Git. Every later phase is authorised the same way: you approve its written scope in chat first."

**How phases are authorised (closes GATE-GOV-11):** each later phase starts only after the founder approves its written scope in chat; the scope is recorded here before work starts.

**File permission (P-D):** everything in §4.1, plus `apps/api/src/`, `apps/api/test/`, `apps/admin/` (source, tests, configuration), `packages/shared/` (including Zod schemas), and the package files only through an approved installation.

**Command permission (P-F):** everything in §4.1, plus running the local admin API and dashboard development servers on this computer, and their tests.

**Packages:** "Approve in principle (Recommended)": "I research exact versions and show the list; nothing is installed until you approve that list." Every exact version must be at least two weeks old; the installation runs once with install scripts off, and the lockfile change is reported.

**Package list approved, 5 December 2026** (founder: "Approve and install"): hono 4.13.19, @hono/node-server 2.1.11, zod 4.6.7 (apps/api; zod also in packages/shared); react 19.3.1, react-dom 19.3.1, react-router 8.5.2, @tanstack/react-query 5.108.2 (apps/admin); vite 8.3.8, @vitejs/plugin-react 6.3.0, @types/react 19.3.0, @types/react-dom 19.3.0 (apps/admin, dev). Installed once with exact versions, `--ignore-scripts` and `--before=2026-11-21`.

**Data:** the local Bharat Notice database only; evidence files in a local folder outside the repository (`C:\Projects\bharat-notice-local-db\evidence-files\`, created when first needed); golden-set notices and synthetic data only.

**Still forbidden:** cloud accounts and deployment (Cloudflare, Neon, R2), Android or devices, real user data, Git, Drizzle Kit, any package not on an approved list, Phase 3 or later, P-FI work. On any failure: stop and report, with the stop-rule refinement of §4.1.

---

## 5. History

| # | Date | Change | Recorded by |
|---|---|---|---|
| 1 | 25 Nov 2026 | File created with the decisions in section 1 | Prepared by the AI assistant at the founder's instruction; wording by the founder |
| 2 | 2 Dec 2026 | Section 3 added: MVP scope and eight decisions (Step 2); former section 3 (History) renumbered 4. Sections 1 and 2 unchanged | Recorded by the AI assistant at the founder's instruction; answers quoted exactly |
| 3 | 2 Dec 2026 | Section 4 added: Step 3 decisions (FD-6, FD-7, FD-7b, FD-8, packages, Phase 1 re-grant, language statuses) and the exact Phase 1 scope; History renumbered 5 | Recorded by the AI assistant at the founder's instruction |
| 4 | 2 Dec 2026 | §4.1 additions: launch-category field rules, test type-checking, acceptance of the publishing core, and the APP-P1-10 check |
| 5 | 5 Dec 2026 | §4.1 additions (cross-check, phrases and golden set accepted, corrections, issuing offices, circulars); §4.2 Phase 2 scope added | Recorded by the AI assistant at the founder's instruction; answers quoted exactly | Recorded by the AI assistant at the founder's instruction; answers quoted exactly |
