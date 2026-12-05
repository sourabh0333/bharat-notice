# Bharat Notice — Architecture Status Map

| Field | Value |
|---|---|
| Status | **[PROPOSED] status map. Contents not approved** (task GOV-21, gate GATE-GOV-15) |
| Date | 2 December 2026 |
| Purpose | Show, for every technical area, what is proposed, what is approved, and what is implemented — kept strictly apart |
| What this file is not | **Not a new architecture and not an approval.** The proposed design is in `docs/TECHNICAL_ARCHITECTURE.md` (V1.0, "PROPOSAL — awaiting founder approval", line 8) and `docs/MVP_BUILD_SPECIFICATION.md` (Draft 1, "NOT APPROVED", line 3). The correction proposal V1.1 was never written into V1.0 (`docs/TECHNICAL_ARCHITECTURE_V1.1_FINAL_REVIEW.md` verdict: "further correction required") |

**Labels used:** [APPROVED] founder decision recorded; [PROPOSED] only in an unapproved document; [IMPLEMENTED] code exists; [OPEN] decision pending; [NOT STARTED]; [BLOCKED]; [UNKNOWN].

**Never infer approval from implementation, or implementation from a specification.**

---

## 1. Approved technical decisions (the complete list)

| ID | Decision (founder wording) | Source |
|---|---|---|
| FD-4 | "PostgreSQL confirmed as the database engine. The rest of D1 remains open." | `docs/FOUNDER_DECISIONS.md` line 26 |
| FD-5 (D2) | "Drizzle." | `docs/FOUNDER_DECISIONS.md` line 29 |
| FD-3 (MVP-D0) | "AUTHORISED for Phase 1 only, local, preparation-only mode." | `docs/FOUNDER_DECISIONS.md` line 32 |
| Four packages | "I agree with the four-package approach in principle" — approval **in principle** only; installation not approved | T1 lines 1152, 2497, 5844 (conversation) |
| TDP Revision 20 | "reviewed and accepted as the current technical proposal" — accepted **as a proposal**; it is not an approval of the designs it contains | T1 line 1600 (conversation; not a project file) |

Every other technical choice below is **[PROPOSED]**. The architecture states: "Every decision D1–D46 is Open" (V1.0 decision register, lines 4872 onwards [R]).

---

## 2. Area-by-area status

Source columns cite the MVP specification §5 table (lines 236–250) unless stated; "V1.0 L…" are architecture line numbers given by the MVP specification.

| Area | Proposed design (summary) | Approval | Implementation | Open decisions / notes |
|---|---|---|---|---|
| **Android app** | React Native + Expo + TypeScript; Expo Router; `expo-sqlite` for cache, bookmarks and inbox; `expo-file-system`; local notifications only; TanStack Query (line 238) | [PROPOSED] (D32 open) | [NOT STARTED] — `apps/mobile/src/index.ts` is a placeholder | MVP-D8 (lock-screen content); Firebase library found in the Phase 0 test APK (D26); the founder has a separate Android app outside this repository (T1 line 2796) [C] |
| **Admin dashboard** | React + Vite SPA served by the Worker on the admin hostname; React Router; Zod schemas from `packages/shared`; desktop only (line 239) | [PROPOSED] (D32) | [NOT STARTED] | — |
| **Backend and API** | One Cloudflare Worker with Hono and Zod; public and admin hostnames; REST under `/v1`; RFC 9457 errors; idempotency keys (line 240); endpoint paths proposed in MVP spec §6.4 | [PROPOSED] (D1 rest open) | [NOT STARTED] | API paths are not in V1.0 (MVP spec line 623) |
| **Database** | Neon PostgreSQL through Hyperdrive; Drizzle ORM; migrations applied by hand; roles by SQL script (line 241); local PostgreSQL | **PostgreSQL [APPROVED] (FD-4); Drizzle [APPROVED] (FD-5)**; hosting, Hyperdrive, local environment [OPEN] (FD-6, FD-7) | Roles script **[IMPLEMENTED]** (written, never run); schema [NOT STARTED] | Drizzle packages not installed; Drizzle Kit not approved (X-29); FD-3 forbids connections |
| **Publishing enforcement** | Column privileges; `SECURITY DEFINER` publish, correct and withdraw functions; immutability triggers; PUB-1 insert triggers; role tests (line 242; MVP S2–S5) | [PROPOSED]; FD-3 authorises this work in preparation mode | [NOT STARTED]; database-independent counterparts of publish checks 3 and 5 **[IMPLEMENTED]** in `packages/shared` | GOV-12 (which definitions bind); TDP Revision 20 Part 1 (supersede exception options A, B, C; held until V6 and FD-11) [C] |
| **Data model** | Server entities in MVP spec §6.2 (lines 268–289): `notice`, `notice_version`, `notice_item`, `notice_translation`, `field_status`, verification records, `document`, `audit_log` and others; device data §6.3 | [PROPOSED] | [NOT STARTED] | Language statuses: 3 (MVP spec) vs 5 (V1.0) — the code uses 5 (X-20); TDP L1/L2 open [C] |
| **Notice lifecycle** | Draft → Awaiting review → In review → Awaiting languages → Published, plus correction, withdrawal, closure and takedown paths (MVP spec §6.6) | [PROPOSED] | [NOT STARTED] | Spec §6.6 and V1.0 §14.1 differ (T1 line 862 [C]); M-11 reverse paths; correction rules FD-11 decided 2 Dec 2026 (`MVP_SCOPE.md`) |
| **Publishing, correction, withdrawal** | Only through database functions; versions immutable; change notes; under-correction marker (M7, M8, M17) | [PROPOSED] | [NOT STARTED] | FD-11 / MVP-D5 and MVP-D4 decided 2 Dec 2026 (`MVP_SCOPE.md` §3) |
| **Language handling** | Facts stored once and rendered; prose per language; each language verified; no machine translation; templates (MVP spec §7) | Three-language requirement R5 is "stated by the founder"; the design is [PROPOSED] | Language list and readiness rule **[IMPLEMENTED]** in `packages/shared` | D36 (the founder verifies all three) and FD-10 / MVP-D3 (phrases built into the app) decided 2 Dec 2026 |
| **Search and discovery** | PostgreSQL full-text plus `pg_trgm`; offline search on the device (line 248) | [PROPOSED] (D34) | [NOT STARTED] | Bengali tokenisation checked on a constructed sample only (`PHASE_0_REPORT.md` §5) |
| **Notifications** | Local reminders on the device; in-app inbox by comparison at sync; push in Stage 2 (line 245) | [PROPOSED] | [NOT STARTED]; one reminder tested in a throwaway Phase 0 app on an emulator | MVP-D8 |
| **Offline behaviour** | Local copy, bookmarks, "may be out of date" after 3 days; removal of taken-down content at next sync (MVP spec §4.3) | [PROPOSED] | [NOT STARTED] | D51 background sync [OPEN]; offline copies cannot be recalled |
| **Authentication and authorisation** | Admin: Cloudflare Access JWT on every request, mapped to `admin_users` and roles (Owner, Editor, Verifier, Viewer). Citizens: none (line 246) | [PROPOSED] (D33) | [NOT STARTED] | — |
| **File and document storage** | R2, content-addressed by SHA-256; admin-only route (line 243) | [PROPOSED] (D1, D29) | [NOT STARTED] | D43 / MVP-D6 (store originals or not); D47 |
| **Background processing** | One daily Cron Trigger; no queues in Stage 1 (line 244) | [PROPOSED] | [NOT STARTED] | Register worker depends on MVP-D1 |
| **Infrastructure and hosting** | Cloudflare (Workers, R2, Access), Neon; local first (Phases 0–5), hosted closed testing in Phase 6 | [PROPOSED] | [NOT STARTED]; `docker-compose.yml` prepared, never run | UQ-04 (staging), D5, D12 (paid plans); CON-1, CON-2, CON-4 |
| **Security and privacy** | MVP S1–S19 and launch gates G1–G11 (MVP spec §9); R10 no sensitive fields | [PROPOSED]; R10 "stated by the founder"; Security Reviews 1–6 "INVESTIGATION ONLY — NOT APPROVED" | S11 name guard **[IMPLEMENTED]**; roles script written | UQ-03 human reviewer; SR6 candidate launch blockers; legal Q-L1–Q-L10 |
| **Takedown** | MVP-D1 options (a) register with witness and epochs, (b) database-level status with cache purge and withhold list (closed testing only), (c) founder-defined (MVP spec line 567) | For testing: option (b)-style switch plus cache clearing [APPROVED] 2 Dec 2026; for public launch [OPEN] | [NOT STARTED] | Architecture says the register, recovery and deletion parts are not ready (V1.0 line 6177) |
| **Logging and monitoring** | Structured JSON logs; no tokens or bodies; Sentry and uptime monitor at public release (line 247) | [PROPOSED] (D35) | [NOT STARTED] | SR6 PRIV-03 |
| **Backup and recovery** | Neon point-in-time restore; encrypted manual `pg_dump` with the `backup` role (line 250); one tested restore before release | [PROPOSED] (D18, D24) | `backup` role written in `roles.sql`; nothing else | SR1: "no backup or restore has ever run" [R] |
| **Deployment and release** | Local → staging closed testing (Play internal track) → public after launch gates; release decision D21 (MVP spec §10) | [PROPOSED] | [NOT STARTED] | D21 [OPEN]; GOV-16 (how phases are authorised) |

---

## 3. Separate tool: P-FI

`tools/pfi-core` is an isolated, read-only SQLite and WAL inspection library; it is not part of the application architecture and no application package imports it (`tools/pfi-core/README.md` lines 3–5). Its design is governed by the P-FI specification "SQLite Revision 6" (**not approved; not a project file**, README line 11), `docs/REFERENCE_SEARCH_SPEC_REVISION_3.4.md` (accepted as the planning specification) and `docs/G7_COMPOSITION_SPEC_REVISION_6.md` (awaiting formal approval). Module status: `docs/MASTER_ROADMAP.md` §4.2.

---

## Version history

| Version | Date | Change |
|---|---|---|
| 0.1 | 2 Dec 2026 | Created at the founder's instruction. Contents not approved |
