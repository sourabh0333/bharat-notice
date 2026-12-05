# Bharat Notice — Project Index

| Field | Value |
|---|---|
| Status | **[PROPOSED] index. Contents not approved** (task GOV-21, gate GATE-GOV-15) |
| Date | 2 December 2026 |
| Purpose | List every project document, what it is for, its own status, and which one is authoritative for what |
| Rule | A document's existence does not make it approved. The "Own status" column quotes each document's status line |

---

## 1. Read first (in this order)

| # | File | Why |
|---|---|---|
| 1 | `CLAUDE.md` | Session entry point and rules |
| 2 | `docs/PROJECT_STATE.md` | Where the project stands now; current permissions |
| 3 | `docs/MASTER_ROADMAP.md` | The single task list, gates, conflicts and progress tracker |
| 4 | `docs/CLAUDE_EXECUTION_PLAYBOOK.md` | How to work, validate, record and hand over |
| 5 | `docs/PROJECT_CONTEXT.md` | What the product is and why |
| 6 | `docs/DECISION_INDEX.md` | Where every decision is recorded |

Then only the sources a task needs.

---

## 2. Which file is authoritative for what

| Topic | Authoritative record | Supporting index or summary |
|---|---|---|
| App founder decisions | `docs/FOUNDER_DECISIONS.md` | `docs/DECISION_INDEX.md` §1–2 |
| **Approved MVP scope** (2 Dec 2026) | `docs/MVP_SCOPE.md` | `docs/PROJECT_CONTEXT.md` §5 |
| Open Stage 1 decisions, UQs, legal questions | `docs/FOUNDER_DECISION_REGISTER_STAGE_1.md` | `docs/DECISION_INDEX.md` §3 |
| P-FI decisions and module status | `tools/pfi-core/README.md` | `docs/DECISION_INDEX.md` §4; `docs/MASTER_ROADMAP.md` §4.2 |
| Tasks, gates, dependencies, conflicts, progress | `docs/MASTER_ROADMAP.md` (the only task list) | `docs/PROJECT_STATE.md` |
| Proposed architecture | `docs/TECHNICAL_ARCHITECTURE.md` (V1.0) | `docs/ARCHITECTURE_STATUS.md` |
| Proposed MVP scope and phases | `docs/MVP_BUILD_SPECIFICATION.md` | `docs/PROJECT_CONTEXT.md`; `docs/REQUIREMENTS_TRACEABILITY.md` |
| How Claude works on this project | `docs/CLAUDE_EXECUTION_PLAYBOOK.md` | `CLAUDE.md` |

---

## 3. All documents

### 3.1 Knowledge and operating documents (created 2 December 2026)

| File | Purpose | Own status |
|---|---|---|
| `CLAUDE.md` | Entry point for every Claude session | [PROPOSED], not approved (GOV-21) |
| `docs/PROJECT_INDEX.md` | This index | [PROPOSED] |
| `docs/PROJECT_CONTEXT.md` | Product vision, users, MVP boundaries | [PROPOSED] |
| `docs/PROJECT_STATE.md` | Current-state snapshot with evidence | [PROPOSED] |
| `docs/ARCHITECTURE_STATUS.md` | Approved vs proposed vs implemented, by area | [PROPOSED] |
| `docs/DECISION_INDEX.md` | Index of decisions with exact wording | [PROPOSED] |
| `docs/REQUIREMENTS_TRACEABILITY.md` | Requirement → task → code → test map, with gaps | [PROPOSED] |
| `docs/CLAUDE_EXECUTION_PLAYBOOK.md` | Operating guide for Claude sessions | [PROPOSED] |
| `docs/MASTER_ROADMAP.md` | Tasks, gates, conflicts, tracker (version 0.3) | "PROPOSED — CONTENTS NOT APPROVED" |

### 3.2 Decision records

| File | Purpose | Own status |
|---|---|---|
| `docs/FOUNDER_DECISIONS.md` | Founder decisions of 25 November 2026, in the founder's wording | "Record of founder decisions" (line 5) — **authoritative** |
| `docs/MVP_SCOPE.md` | The first-version scope and eight decisions, approved by the founder on 2 December 2026 | **[APPROVED]** — authoritative for MVP scope |
| `docs/FOUNDER_DECISION_REGISTER_STAGE_1.md` | Working register of Stage 1 decisions, UQs, legal questions | "Every item is OPEN" (line 5) |
| `docs/FOUNDER_DECISIONS_STAGE_1.md` | Revision 5: Stage 1 decision proposals and simplifications | "Every decision below is OPEN" (line 7) |
| `docs/UQ-03_HUMAN_SECURITY_REVIEWER_DECISION.md` | Preparation of the human security reviewer decision | "DRAFT — DECISION PREPARATION ONLY — NOT APPROVED" (line 3) [R] |

### 3.3 Architecture and product specifications (all unapproved)

| File | Purpose | Own status |
|---|---|---|
| `docs/TECHNICAL_ARCHITECTURE.md` | Architecture V1.0 (6,181 lines) | "PROPOSAL — awaiting founder approval" (line 8) |
| `docs/TECHNICAL_ARCHITECTURE_AUDIT_V1.0.md` | Internal audit of V1.0 | "Advisory. This audit approves nothing" [R] |
| `docs/TECHNICAL_ARCHITECTURE_V1.1_CORRECTION_PROPOSAL.md` | Proposed corrections (PUB-1 to PUB-7 and others) | "PROPOSAL ONLY" [R] |
| `docs/TECHNICAL_ARCHITECTURE_V1.1_FINAL_REVIEW.md` | Review of the correction proposal | "FURTHER CORRECTION REQUIRED" [R] |
| `docs/MVP_BUILD_SPECIFICATION.md` | MVP scope, data model, phases 0–7, gates | "DRAFT 1 — NOT APPROVED" (line 3) |

### 3.4 Security reviews (all "INVESTIGATION ONLY — NOT APPROVED"; no human reviewer)

`docs/SECURITY_REVIEW_01_COPY_PATH_BACKUP.md`, `_02_REGISTER_INTEGRITY_EPOCH_COMPROMISE.md`, `_03_COMPROMISE_DETECTION_RESPONSE.md`, `_04_DELETION_DATA_DESTRUCTION.md`, `_05_NOTICE_INTEGRITY_PUBLICATION.md`, `_06_USER_PRIVACY_DATA_PROTECTION.md` (SR5 lines 3, 8 [F]; others [R]).

### 3.5 Reports

| File | Purpose | Own status |
|---|---|---|
| `docs/PHASE_0_REPORT.md` | Phase 0 groundwork and checks | Accepted with limitations (FD-1b) |
| `docs/RELOCATION_REPORT.md` | Copy to `C:\Projects\bharat-notice` | "Awaiting founder review" (line 9); founder stated it complete (T1 line 3) |
| `docs/evidence/phase0/` | Phase 0 evidence files (13, hash-verified) | Evidence; logs contain local user names |

### 3.6 P-FI documents

| File | Purpose | Own status |
|---|---|---|
| `tools/pfi-core/README.md` | P-FI status, modules, decisions, verification history | Status record; partly outdated (GOV-02, GOV-03) |
| `docs/REFERENCE_SEARCH_SPEC_REVISION_3.4.md` | Reference-search specification | "planning document"; accepted as the planning specification (T3 line 777) |
| `docs/G7_COMPOSITION_SPEC_DRAFT.md` | G7 specification Revision 5 | "DRAFT — NOT APPROVED" (historical input) |
| `docs/G7_COMPOSITION_SPEC_REVISION_6.md` | G7-A composition specification | Planning; not implementation-authorised; approval pending |

### 3.7 Code and configuration

| Path | What it is |
|---|---|
| `package.json`, `package-lock.json`, `tsconfig.base.json`, `eslint.config.mjs`, `.editorconfig`, `.nvmrc`, `.gitignore` | Monorepo tooling (Phase 0) |
| `docker-compose.yml`, `.env.example` | Local PostgreSQL in Docker (prepared, never run) |
| `apps/admin`, `apps/api`, `apps/mobile` | Placeholders; `apps/api/db/roles.sql` written, never run |
| `packages/shared` | Database-independent rules and tests (Phase 1 preparation) |
| `tools/pfi-core` | P-FI library: `src/`, `test/`, `controls/` (not an npm workspace) |

---

## 4. Referenced but missing (not in the project)

| Referenced item | Where referenced | Known location |
|---|---|---|
| Founder Decision Document (FD-3 scope text) | `docs/FOUNDER_DECISIONS.md` line 9 | Conversation only [U] |
| Project brief (R1–R11) | `docs/TECHNICAL_ARCHITECTURE.md` line 197 | [U] |
| Technical Decision Proposal, Revisions 1–20 | — (conversation) | Transcript T1, lines 1027–1590 |
| Phase 1 preparation report | `apps/api/db/roles.sql` line 28; `packages/shared/src/language-readiness.ts` line 26 | Never a file: chat message, T1 line 862 |
| `docs/IMPLEMENTATION_STATUS.md`, `docs/TASKS.md` | Founder prompts, T1 lines 486, 580 | Do not exist (T1 line 862) |
| P-FI specification "SQLite Revision 6" | `tools/pfi-core/README.md` line 11 | Outside the project (a session scratchpad, per the founder) — **not to be modified** |
| Reference Search Revision 3.3, A1–A17, evidence report | Revision 3.4 lines 13–21 | Conversation only |
| P-FI proposal | — | Transcript T1 from line 5859 |
| `graphify-out/` | MVP spec line 58 | Not copied (relocation report §3) |

---

## Version history

| Version | Date | Change |
|---|---|---|
| 0.1 | 2 Dec 2026 | Created at the founder's instruction. Contents not approved |
