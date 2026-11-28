# Bharat Notice — MVP Build Specification (Draft 1)

> **DRAFT 1 — NOT APPROVED. Requires founder review.**

| Field | Value |
|---|---|
| Document | MVP Build Specification, Draft 1 |
| Status | Draft for founder review. Not approved. Approves no architecture, decision or implementation |
| Prepared | 24 November 2026, by the AI assistant (Claude), for the founder |
| Purpose | Turn the existing architecture and Stage 1 plan into a buildable MVP for one developer |
| Builds on | `TECHNICAL_ARCHITECTURE.md` (Version 1.0), `FOUNDER_DECISIONS_STAGE_1.md` (Revision 5), `FOUNDER_DECISION_REGISTER_STAGE_1.md`, the audit, correction proposal and final review, and Security Reviews 1–6 (frozen) |

---

## 0. How to read this document

**What it is.** A practical build plan:
- what the MVP is;
- what users and the admin do;
- which components are built, with what minimum data;
- which safeguards are needed at which point;
- a phased roadmap.

**What it is not:**
- **Not a new architecture.** The stack and design of Version 1.0 are kept. Revision 5's Stage 1 simplifications are used where Revision 5 proposes them, and they remain proposals.
- **Not a security review.** Security Reviews 1–6 are frozen. Their findings are used only to decide what must be in place, and when.
- **Not a resolution of open decisions.** Every founder decision, legal question and source conflict stays **OPEN**. Where the build needs an answer, this document says so and does not choose one.
- **Not evidence.** No control described here has been built or tested. "Required" means required by this specification, if the founder accepts it.

**Abbreviations:**
- **V1.0:** `TECHNICAL_ARCHITECTURE.md`; line numbers are given as L.
- **R5:** `FOUNDER_DECISIONS_STAGE_1.md`.
- **FDR:** `FOUNDER_DECISION_REGISTER_STAGE_1.md`.
- **AUD:** the audit.
- **PROP:** the correction proposal.
- **REV:** the final review.
- **SR1 to SR6:** Security Reviews 1 to 6.

**Labels:**
- **MVP-D:** a build decision this specification needs from the founder (section 11).
- **CON-:** a contradiction between source documents (section 13).

---

## 1. Source documents inspected

| Document | Used for |
|---|---|
| `TECHNICAL_ARCHITECTURE.md` (V1.0; the founder's `TECHNICAL_ARCHITECTURE(9).md`) | Product context and requirements R1–R11 (L173–211); principles (L215–229); stack (L776–814); stages (L921–1044); Android app (L1045–1319); admin dashboard (L1322–1379); backend (L1380–1592); data model (L1593–1655); verification and publishing (L1983–2427); notifications (L2428–2616); security and privacy (L2617–2737); backups (L3336–3672); performance targets (L4497–4513); solo-developer order of work (L4580–4647); decision register (L4752–4942); readiness (L6164–6181) |
| `FOUNDER_DECISIONS_STAGE_1.md` (R5, Revision 5) | Recommended defaults (L132–171); simplified Stage 1 (L354–394); personal data and legal gates (L790–923); operating model (L924–1087); Stage 1 scope (L1088–1119); manual intake (L1120–1176); provider verification (L1177–1237); prerequisites (L1263–1286) |
| `FOUNDER_DECISION_REGISTER_STAGE_1.md` | Status of every Stage 1 decision, UQ and legal question (all OPEN, L512) |
| `TECHNICAL_ARCHITECTURE_AUDIT_V1.0.md` | Findings on publishing, language, rechecks, offline; build-readiness (§G) |
| `TECHNICAL_ARCHITECTURE_V1.1_CORRECTION_PROPOSAL.md` | PUB-1 to PUB-7 (publishing corrections), DAT-7, OPR items |
| `TECHNICAL_ARCHITECTURE_V1.1_FINAL_REVIEW.md` | Verdict (further correction required); what is ready (§10) |
| Security Reviews 1–6 | Findings used in section 9 |
| `UQ-03_HUMAN_SECURITY_REVIEWER_DECISION.md` | Human reviewer question (OPEN) |

**Not a source.** `graphify-out/` is a generated knowledge-graph output, not a project document. It was not used.

**What the sources say about readiness:**
- V1.0 is "**not approved**" and "not ready for implementation of the register, recovery and deletion parts" [V1.0 L6177].
- The audit: schema work "for the publishing core (notices, versions, verification records, language versions, audit) does not depend on those decisions and could begin if the founder authorises it, with the correction for R-08 included" [AUD §G.4].
- The final review: "Schema design for the publishing core remains possible once PUB-1 and D36 are settled. It does not depend on the register and deletion decisions, and it remains the founder's call" [REV §10].

**This specification follows that split.** It builds the publishing core and the citizen app first, and keeps the register, recovery and deletion machinery behind founder decisions (section 11).

---

## 2. Product summary (from the sources)

- **What it is.** "an independent Government Opportunity Intelligence Platform for India". It collects government opportunities, "explains them in plain language in Bengali, Hindi and English, and helps citizens track deadlines and changes" [V1.0 L175].
- **Geography.** "The first release covers West Bengal, plus central-government opportunities that West Bengal residents can use" [V1.0 L177] (R1).
- **Users:**
  - citizens, on an Android app;
  - the operator (initially the founder), on a web admin dashboard [V1.0 L183–184] (R4).
- **Categories.** "All major categories" (R2). The verification matrix defines eight: Recruitment and jobs; Welfare schemes; Scholarships; Admissions; Competitive examinations; Agriculture and farmer support; Health and public welfare; District-level announcements [V1.0 L2264]. Tenders: see CON-7.
- **Languages.** Bengali, Hindi and English. A notice is published only when all three versions are verified (R5) [V1.0 L205].
- **Accuracy over volume** (R6). **Human review of high-impact information** (R7). **Versions preserved** (R8, R9).
- **Never collect** Aadhaar numbers, bank credentials, passwords or OTPs (R10).
- **No login required** (R3).
- **Independence.** The product is not a government service, and "Every notice it shows must identify the original government source and link to it" [V1.0 L179].

---

## 3. The MVP

### 3.1 Definition

**The MVP is V1.0's Stage 1 publishing product, with R5's simplifications, built in this order:**
1. working locally;
2. then hosted for closed testing;
3. then public only after the launch gates in section 9.3.

V1.0 itself says: "The product is usable by citizens at the end of Stage 1" [V1.0 L4631]. It also says the first end-to-end demonstration ("create a notice in the dashboard, verify it, publish it, see it in the app") "needs **no cloud account at all**" [V1.0 L997] (but see CON-2).

**Smallest useful version.**
- **The founder** can enter a government notice from its official PDF, verify it field by field and in three languages, and publish it.
- **A citizen** can find it in the Android app without logging in, read it in their language, open the official source, save it and get a local deadline reminder.
- **Corrections, withdrawals and takedowns** are visible.

### 3.2 Must have for MVP

| # | Capability | Stage | Source |
|---|---|---|---|
| M1 | Manual notice creation and editing (drafts) | 1 | V1.0 L927; R5 L1094 |
| M2 | Evidence record for every version: stored copy or reference-only record (both forms, so that D43 can be decided later) | 1 | V1.0 L2289; R5 L1129 |
| M3 | Manual intake steps 1–9 recorded in the dashboard (retrieve, identify, personal-data inspection, preserve or not, extract facts, OCR flag, second pass, per-language check, publish) | 1 | R5 L1120–1136 |
| M4 | Structured facts entered once; lists (eligibility, documents, steps) item by item in three languages; category fields per the matrix | 1 | V1.0 L2177–2179, L2264–2283 |
| M5 | Field statuses (verified, not stated, not applicable, unverified, missing) and per-category publish rules | 1 | V1.0 L2242–2260 |
| M6 | Verification records per field group, and language verification per language | 1 | V1.0 L2036–2051, L2193 |
| M7 | Publish, correct and withdraw only through the database publish function, with the insert-path guards of PROP PUB-1 | 1 | V1.0 L2092; PROP L480–484; R5 L1094 |
| M8 | Immutable published versions, version history, public change notes | 1 | V1.0 L1435, L1646 |
| M9 | Audit log of every admin action | 1 | V1.0 L2730–2736 |
| M10 | Admin sign-in through Cloudflare Access with an admin and role table | 1 | V1.0 L1334–1344 |
| M11 | Read-only public API: list, filter, search, detail, delta sync, configuration endpoint | 1 | V1.0 L1400–1403, L1079 |
| M12 | Android app: Home, Browse, Saved, Alerts, More; detail screen with source, last-checked date, state and independence line | 1 | V1.0 L1067–1071 |
| M13 | Three languages in the app, with no machine translation; fallback display for a withheld language | 1 | V1.0 L2214–2218 |
| M14 | Local bookmarks, local deadline reminders, offline copy, "updated" markers at sync | 1 | V1.0 L1449, L2461–2467 |
| M15 | Notice states shown to users: current, stale, closed ("Closed — later dates may change"), withdrawn, updated, corrected, taken down | 1 | V1.0 L2384–2392; R5 L1097 |
| M16 | Recheck queue with recorded evidence; "last checked" label | 1 | V1.0 L2369–2378; PROP L505–506; R5 L1095 |
| M17 | Under-correction marker (automatic or manual: CON-9) | 1 | V1.0 L2224; R5 L1096 |
| M18 | Takedown: a notice or document can be withdrawn from public access, and caches purged (mechanism: MVP-D1) | 1 | V1.0 L2805–2808; R5 L1096 |
| M19 | "Report a problem" as an email link in the app | 1 | R5 L1096; PROP L531 |
| M20 | Operating limits and stop rules (values: CON-8) | 1 | V1.0 L2324–2422; R5 L150 |
| M21 | Encrypted manual database backups and one tested restore before public release | 1 | V1.0 L3345, L3412, L3614 |
| M22 | Privacy notice page and Play Data safety form before store submission | 1 | V1.0 L1237, L3285 |

### 3.3 Should have after MVP

These are Stage 1 items in V1.0 or R5 that the MVP can do without in its first working form. They are needed before or soon after public launch, depending on founder decisions.

| Item | Why deferred within Stage 1 | Source |
|---|---|---|
| The independent takedown register with witness, epochs, register worker and checks | Not ready: "the design is not converging" [R5 L134]; human review required (UQ-03); V-3 provider checks not run; see MVP-D1 | R5 L1096, §4–§5; V1.0 L6177 |
| Emergency withhold list, in its documented role | Its enforcement is designed to work "without the register and without the database" and "depends on neither the database nor any storage bucket" [V1.0 L3174, L3182; [A] at L3180]. But its documented role is register-linked: it is for "the case in which a takedown is urgent and the register cannot be written. It is not a second register", and an entry is removed only after the register event is complete [V1.0 L3183]. Status **LIMITED**: how quickly an update takes effect is not documented or measured; PV-7, RD-11 and EW-1 to EW-3 not run [R5 §5.7]. Whether it can also serve without the register, under MVP-D1 option (b), is **OPEN** (section 11). **Timing depends on MVP-D1, which is not chosen here:** **(1)** if option (b) is chosen, the list is no longer deferred: it becomes a required implementation and testing dependency before Phase 6 testing with real notices; **(2)** if (b) is not chosen, the list may stay deferred in its documented role. This does not establish that the list works as a complete takedown mechanism without the register. Its lifecycle, retirement of entries, propagation time and the unrun tests remain **OPEN**, and nothing about it is tested or approved | V1.0 L3174, L3180–3186; R5 §5.7 |
| Caretaker closure, automatic 24-hour closure | Depend on the register design; tests CT and OC not run | R5 §5.5–5.6 |
| Rollback hint, status bucket, lock check, configuration check | Register machinery | R5 SIM-5, SIM-6 |
| Two encrypted drives, off-site swap; manifest and seal process | Backup design depends on D18, D24 (OPEN) | R5 L1099; V1.0 L3405–3515 |
| Notice relations (corrigendum links) as a separate entity | Can be a simple field first | V1.0 L1608 |
| "Published today" second-pass list (if second pass is after publication: CON-10) | Depends on CON-10 | V1.0 L2232; R5 L1132 |
| Uptime monitor and second alarm contact | Needed at public release | V1.0 L802, L994; D27 |

### 3.4 Later features (Stage 2 or deferred)

| Feature | Stage | Source |
|---|---|---|
| Push alerts (category topics; tracked-notice alerts with anonymous installations) | 2a | V1.0 L1003 |
| Automated source monitoring | 2b | V1.0 L1004 |
| PDF processing and OCR | 2c | V1.0 L1005 |
| AI-assisted extraction and translation | 2d (optional, D7) | V1.0 L1006 |
| Change detection; source health; scheduled backups | 2e, 2f | V1.0 L1007–1008 |
| Optional accounts (Google sign-in) for cross-device sync | Deferred (D6) | V1.0 L1012, L1098 |
| SMS, WhatsApp, iOS, public website, two-person verification | Deferred | V1.0 L1012 |
| Permanent deletion machinery | Deferred by R5 (D43, OPEN) | R5 L138, §6.5 |
| Server-side versioned templates | Deferred by R5 (SIM-7) | R5 L1170 |
| Background sync in the app | D51 (OPEN) | R5 L1171 |

---

## 4. User experience

### 4.1 Citizen journeys (Android)

**Navigation** [V1.0 L1067–1069]:
- **Tabs:** Home, Browse (categories and search), Saved, Alerts, More.
- **Stacked screens:** notice detail, document viewer, settings.
- **Deep link:** `bharatnotice://notice/<id>`.

| Journey | Steps | Rules that apply |
|---|---|---|
| **Browse without logging in** | Open the app; choose a language at onboarding; optionally choose interests (categories, district); see the independence statement | No login, ever (R3). Interests stay on the device [V1.0 L1056, L1642] |
| **Discover notices** | Home shows recent and closing-soon notices for the chosen interests | Default feed excludes closed and withdrawn notices [V1.0 L2387–2388] |
| **Search and filter** | Browse: by category, district, closing date; text search | Online search through the API; offline search on the local database [V1.0 L1125]. Bengali search quality depends on the D34 check |
| **Open notice details** | Tap a notice | Shown "without scrolling far": issuing body, official link, last-checked date, state, independence line [V1.0 L1070]. A blank is never shown as "not applicable"; "Not stated in the official notice" is shown where verified as not stated [V1.0 L1071] |
| **Read in Bengali, Hindi or English** | Content follows the interface language | Only verified text. If a language version is withheld: facts with labels in the user's language and prose in another named language, under a visible note [V1.0 L2215] |
| **Access the official source** | "Official source" opens the source page in the browser; the original file if allowed | Links open in the user's browser; government portals are never embedded [V1.0 L1107]. Whether originals are offered for download is D13 (OPEN) |
| **Save a notice** | Bookmark icon | Stored only on the device [V1.0 L1449] |
| **Track deadlines** | Saved tab shows saved notices by closing date | Device only; shows "may be out of date" after 3 days without sync [R5 L1097] |
| **Receive reminders** | Turn on a reminder for a saved notice | Local scheduled notification; permission requested when the first reminder is set [V1.0 L2471]. Text names the notice, gives the date as last verified, and says "confirm on the official site" [V1.0 L2394]. Lock-screen visibility: MVP-D8 |
| **See updates** | Alerts tab | In-app inbox filled by comparing saved notices with the server at each sync [V1.0 L2459] |
| **Report a problem** | "Report a problem" on each notice | Opens the email app with the notice ID and version prefilled [PROP L531] |

### 4.2 Admin journeys (dashboard)

The dashboard is a desktop web app behind Cloudflare Access [V1.0 L1328–1336]. In the MVP the founder holds every role.

| Journey | Steps | Rules that apply |
|---|---|---|
| **Add a notice** | Create a draft; choose category; enter issuing body, reference number, publication date | Saving edits a draft; it never changes a published version [V1.0 L1353] |
| **Attach the official source** | Record source page URL and file URL; upload the file, or record a reference only (hash, size, page count, time) | https only, against the official-domain allow-list; any override is audit-logged [V1.0 L2662]. Duplicate check by hash and reference number [R5 L1127]. Personal-data inspection before storing [R5 L1128]. Store or not depends on D43 (OPEN) |
| **Record dates and eligibility** | Enter dates (opening, closing, examination, payment); eligibility, qualification, fees, vacancies or benefits, how to apply, where it applies; each with as-printed text and page reference | Facts entered once as structured values; never typed into language text [V1.0 L2177]. Field status for each; R fields must be verified to publish [V1.0 L2314]. Ambiguities flagged, not guessed [R5 L1130] |
| **Verify notice details** | Side-by-side view of the original and the fields; tick each field group; next-day second pass | Verification stored per field group against the version and document hashes [V1.0 L2049]. The second pass is a same-person check in Stage 1 [R5 L1132]. Timing: CON-10 |
| **Review translations and summaries** | Write or check title, summary and list items in each language; run the consistency check; mark each language verified | Consistency check flags digits, dates, amounts and links in prose [V1.0 L2180]. Each language is verified against the original's facts [R5 L1133]. Who may verify: D36 (OPEN) |
| **Publish** | Publish button, enabled only when all checks pass | Done by the database function; failures return a useful message from the API pre-check [V1.0 L2108] |
| **Update or correct** | Start a correction (new version) with a reason and public change note; the under-correction marker shows meanwhile | Re-verification of language prose for decision-critical fields (R5 L1096; CON-9) |
| **Withdraw** | Withdraw with a reason | Nothing is deleted; the notice stays reachable as "withdrawn" [V1.0 L1436] |
| **Take down** | Take down a notice or file from public access | Mechanism: MVP-D1. Same-day target for personal data (D49, OPEN) |
| **Recheck** | Work the recheck queue: open the source, record the hash or a snapshot, confirm or start a correction | PROP L506 |

### 4.3 What a takedown, withdrawal or correction reaches

A takedown acts in five separate places. Each has different reach, and none of them reaches everything.

| Layer | What happens | Limit | Source |
|---|---|---|---|
| **1. Server-side public access** | From the moment the public-access status is set (by the mechanism chosen under MVP-D1), the API refuses the file and returns the notice in its "taken down" state, or not at all | Takes effect only when the status is actually set | V1.0 L2806 |
| **2. Server-side cache** | Edge-cached responses for the affected addresses are purged. Workers Cache is not enabled on public routes (S14) | "The dependable upper bound is therefore the cache lifetime itself", proposed as one hour for files and five minutes for notice details [A]. Purge speed is to be tested [T] | V1.0 L2807 |
| **3. Client synchronisation** | The app learns of the takedown at its next sync, through the server-issued cursor | In Stage 1 the app syncs only when it is opened. No background sync (D51, OPEN) | PROP L522; R5 L1097 |
| **4. Local reminder cancellation** | Reminders are cancelled when the notice is "closed, withdrawn or taken down in the local copy" | That happens only at sync. Before then a scheduled reminder can still fire, and "Local reminders cannot be recalled or reworded from the server once scheduled" | V1.0 L2465, L2394; AUD R-19 |
| **5. Previously downloaded offline copies** | Removed by the app at its next sync | "A phone that stays offline, or from which the app has been removed, keeps what it downloaded. That cannot be recalled." Screenshots and shared copies are also beyond reach | V1.0 L2808, L2886 |

**An offline device cannot receive an immediate remote takedown.** Nothing in the MVP can reach a phone that is offline, or one that is never opened again. The MVP does not promise, in the app or in any statement to a requester, that existing offline copies are erased remotely.

**Expected behaviour when the app next synchronises** (V1.0 where cited; otherwise this specification's proposal):
- **Taken down:**
  - The app shows "This notice is no longer available here", with the official link where appropriate [V1.0 L2391], and the taken-down state [V1.0 L2808].
  - It removes its local copy of the notice content and any downloaded file [V1.0 L2808], keeping only the notice identifier and the taken-down state, so that a bookmark shows the message instead of the old content (proposal).
  - Scheduled reminders for it are cancelled [V1.0 L2465].
  - Removing a file from app storage is an ordinary deletion, not guaranteed erasure of the bytes (proposal; compare SR4).
- **Withdrawn:**
  - The notice stays visible with "Withdrawn by (authority) on (date)", the reason and a link to the cancellation [V1.0 L2388, L1436].
  - Reminders are cancelled [V1.0 L2465].
  - An inbox entry is added for those who saved it [V1.0 L2388].
- **Corrected or updated:**
  - "The local copy is replaced, not merged, when a newer version arrives" [V1.0 L1127].
  - The "updated" or "correction" marker and the change note are shown [V1.0 L2389–2390].
  - Reminders are rescheduled to the new dates [V1.0 L2465].
- **Not yet synced for 3 days:** stored notices are marked "may be out of date" [R5 L1097].

---

## 5. Technical implementation

The stack is V1.0's, unchanged [V1.0 L776–812; R5 L356]. Nothing here is approved. Each row keeps its V1.0 decision ID, and all of them are **Open** in V1.0 §23.3.

| Component | MVP implementation | Decision | Notes |
|---|---|---|---|
| **Android app** | React Native + Expo + TypeScript (strict), Expo Router; `expo-sqlite` for cache, bookmarks and inbox; `expo-file-system` for downloaded files; `expo-notifications` for local reminders only (no Firebase in Stage 1); TanStack Query; typed fetch client from `packages/shared` | D32 | Versions named in V1.0 (RN 0.88, Expo SDK 58) [V1.0 L782] are confirmed at build time. Templates bundled with the app if SIM-7 is adopted (R5 L149) |
| **Admin dashboard** | React + Vite SPA served as Worker static assets on the admin hostname; React Router, TanStack Query, Zod schemas from `packages/shared` | D32 | Desktop only [V1.0 L1374] |
| **Backend and API** | One Cloudflare Worker with Hono and Zod; two hostnames (public, admin); REST under `/v1`; JSON errors in RFC 9457 shape; idempotency keys on mutations | D1 | Endpoint paths are not specified in V1.0 (section 13, missing information); this document proposes them in section 6.4 |
| **Database** | Neon PostgreSQL through Hyperdrive; Drizzle ORM; migrations applied by hand with the migration role; roles created by SQL script | D1, D2, D5, D12 | Local development: PostgreSQL in Docker [V1.0 L986]. Hyperdrive query caching must not serve admin, gate or publish paths (R5 V-7) |
| **Publishing enforcement** | Column privileges, publish/correct/withdraw functions (`SECURITY DEFINER`), immutability triggers, PUB-1 insert triggers | D1 | This is the heart of the MVP. Role tests are required (section 9.1) |
| **File/document storage** | R2, content-addressed by SHA-256; served to admins through an authenticated route | D1, D29 | Whether originals are stored at all is D43 (5 or 6). Bucket lock D47. Build both evidence forms (M2) |
| **Background processing** | One Cron Trigger for daily housekeeping: close past-deadline notices, mark stale, recompute stop rules, expire idempotency keys | D1 | No queues and no processor in Stage 1 [V1.0 L946]. Register worker: MVP-D1 |
| **Notifications** | Local reminders on the device only; in-app inbox by comparison at sync | D32 | Push is Stage 2 |
| **Authentication and permissions** | Admin: Cloudflare Access JWT verified on every request, allow-listed email mapped to an `admin_users` row and role (Owner, Editor, Verifier, Viewer). Citizens: none | D33 | Admin routes refused on the public hostname [PROP L541] |
| **Logging and error handling** | Structured JSON logs (request ID, route, status, duration, acting admin); never tokens or request bodies; Sentry at public release | D35 | Before launch, decide whether query strings and IPs are excluded from Sentry (SR6 PRIV-03) |
| **Search** | PostgreSQL full-text plus `pg_trgm` | D34 | Subject to the Bengali tokenisation check first [V1.0 L4620] |
| **Caching** | Edge cache headers on public GETs (proposed 60 s lists, 5 min detail). Workers Cache not enabled on public routes | D1 | REV H-4; R5 V-6 |
| **Backups** | Neon point-in-time restore; encrypted `pg_dump` with the `backup` role, run by hand | D18, D24 | Full manifest process: section 3.3 |

**Is any existing architecture decision unsuitable?** None is judged unsuitable for the MVP. Two points need the founder's attention, and neither changes a technology:
- **The register, witness and epoch subsystem** is the part V1.0, the audit and the final review all say is not ready. This specification does not replace it. It asks the founder how the MVP handles takedowns until it is ready (MVP-D1).
- **Workers Free CPU limits** for public routes and the scheduled check are unmeasured (R5 V-15). Budgeting for Workers Paid at public release is D12 (OPEN).

---

## 6. Minimum data model

### 6.1 Principles kept from V1.0

- **Facts language-neutral; prose per language.** Facts are stored once per version; prose is per language with its own verification status [V1.0 L1648].
- **Common fields as columns; category fields as validated JSON.** "Category-specific fields… are stored in a validated JSON document per version, with the validation schema held in code" [V1.0 L1650].
- **Immutability.** Published versions, verification records, documents and audit rows are never updated or deleted by the running service [V1.0 L1646].
- **One current version.** "A notice points to exactly one current published version, enforced by a partial unique index" [V1.0 L1647].
- **No sensitive columns.** No columns for Aadhaar, bank details, passwords or OTPs [V1.0 L1652].

### 6.2 Server entities (MVP)

| Entity | Responsibility | Notes |
|---|---|---|
| `admin_user` | Admin identity (email from Access) and role | Owner, Editor, Verifier, Viewer |
| `category` | The eight categories and their field rules (R/D/O per field) | Rules held in code and seed data; changed by migration [V1.0 L2295] |
| `issuing_body` | Government bodies that issue notices | Reference data |
| `district` | West Bengal districts (and "state-wide", "central") | Reference data for "where it applies" |
| `official_domain` | Allow-list of official source domains, with who added each, when, and its reuse level | Combines V1.0's allow-list [L2662] and the Stage 1 part of domain policy records [L1359] (see CON-5). SR5 NIP-07 asks for criteria |
| `document` | Evidence record: SHA-256, size, page count, source page and file URLs, retrieval time; R2 key if stored, otherwise reference-only | Two forms in the MVP; tombstone form only if deletion is ever built [V1.0 L2289] |
| `notice` | Stable identity of a notice; pointer to the current published version; public-access status | Public-access status is how a takedown is expressed (MVP-D1) |
| `notice_version` | One version of the facts: dates, category, districts, reference number, fees, vacancies or benefits, application link, category JSON; status (draft, published, superseded); change note; reason | "Important dates" and "eligibility" live here and in `notice_item`. Draft-only insert (PUB-1) |
| `notice_item` | Ordered list items (eligibility conditions, documents, steps, benefits), each with text in three languages | "Each item exists once and carries its text in three languages" [V1.0 L2178] |
| `notice_translation` | Per-language title, summary, details and search keywords for a version; status (draft, verified, withheld) | "Language content". Withholding is a separate status record [V1.0 L2104] |
| `field_status` | Status of each field of a version: verified, not stated, not applicable, unverified, missing | [V1.0 L2242–2246] |
| `verification_record` | Who verified which field group of which version, when, against which document hashes; kind of check (first reading, same-person second pass) | [V1.0 L2049; R5 L1150–1156] |
| `language_verification_record` | Who verified which language of which version, when, against which reference, with a hash of the exact text and the template version | [V1.0 L2193; R5 L1133] |
| `notice_document` | Link between a version and its evidence documents | Many-to-many |
| `recheck_record` | Rechecks: when, by whom, the source address visited, the hash or snapshot, the outcome | [PROP L506] |
| `notice_marker` | Under-correction marker and its history | Separate status record [V1.0 L2224] |
| `audit_log` | Every admin action: who, when, what, before and after, request ID | Insert-only [V1.0 L2732] |
| `takedown_request` | Minimal record of a takedown: reason category, request reference, time, status | Placeholder until MVP-D1. Requester personal data is not stored here: CON-13 and SR6 PRIV-01 |

### 6.3 Device-side data (not on the server)

| Data | Store | Notes |
|---|---|---|
| Saved notice (bookmark) | `expo-sqlite` | "The server is not told which notices a user has saved" [V1.0 L1449] |
| Reminder | `expo-sqlite` and `expo-notifications` | Rescheduled when dates change, cancelled when the notice closes, is withdrawn or is taken down "in the local copy" [V1.0 L2465] |
| Cached notices, inbox, sync cursor | `expo-sqlite` | Sync cursor issued by the server (R5 L1097; CON-11) |
| Language and interests | Local key-value | Never sent to the server |

### 6.4 Minimum public and admin endpoints (proposed; V1.0 names modules, not paths)

| Surface | Proposed endpoints |
|---|---|
| Public (`api.` hostname) | `GET /v1/notices` (list, filters, cursor); `GET /v1/notices/search?q=`; `GET /v1/notices/{id}` (current version, three languages, state, history summary); `GET /v1/notices/{id}/versions/{n}`; `GET /v1/sync?cursor=`; `GET /v1/taxonomy`; `GET /v1/config` (minimum app version, banners); `GET /v1/files/{hash}` (only if D13 and D43 allow) |
| Admin (`admin.` hostname) | Documents (register, upload, inspect); notices and versions (create, edit draft, field statuses, items, translations); verification (record field-group and language checks); publish, correct, withdraw (call database functions); markers; takedown; recheck queue; audit log; admin users (Owner only); operations status |

**Historical versions: access rules** (proposal, built on V1.0 where cited).

**The core rule.** Every public request for an older version, through `GET /v1/notices/{id}/versions/{n}` or through sync, is checked first against the **current** public-access status and state of the notice. An older version never bypasses a withdrawal or a takedown. The same gate applies to cached responses: version addresses are purged with the notice on a takedown (purge by prefix is documented [V1.0 L2807]).

| Notice state | Current version | Older versions (public) | Source |
|---|---|---|---|
| **Published, with history** | Served | Served on request, each labelled as superseded with its date and change note; never presented as current | V1.0 L2225, L2389 |
| **Corrected by Bharat Notice** | Served, with "Correction by Bharat Notice on (date)" and what was wrong | Served on request, labelled as superseded and as containing the error that was corrected | V1.0 L2390, L2225 |
| **Withdrawn** | Served with the withdrawn label, reason and cancellation link | Served on request, each carrying the same withdrawn label, so that no version appears current | V1.0 L1436, L2388 |
| **Taken down** | Not served: the taken-down state, or not at all | **Not served.** Every version request returns the same taken-down response as the notice itself; files are refused. The record is "Kept, restricted to admins" | V1.0 L2806, L2777 |
| **A language version withheld** | That language not served; fallback display | That language's text in older versions is not served publicly either, unless the founder decides otherwise | V1.0 L2205, L2215 (extension proposed here) |

**Kept OPEN.** How long the admin-restricted copies of taken-down content are kept, and whether any are ever deleted, depends on D43, D47 and the legal questions (Q-L3, Q-L4; D14). Nothing here decides it.

### 6.5 Excluded from the MVP data model

These are excluded because no MVP feature needs them, or because a decision is pending:
- register head and check rows, witness and epoch tables, operation lease and journal (MVP-D1, D24);
- tombstones (D43);
- installations, push tokens, tracked notices, outbox (Stage 2);
- users and sessions (deferred);
- sources, jobs, discovered items, AI runs (Stage 2).

### 6.6 Notice lifecycle (MVP subset)

**Normal path:**
Draft → Awaiting review → In review → Awaiting languages → Published.

**From In review or Awaiting languages:**
- → Awaiting information
- → Expired unverified
- → Rejected

**From Published:**
- → Update pending → Published (new version)
- → Withdrawn
- → Closed
- → Taken down

The source is V1.0 §14.1 [L1987–2023]. The additional transitions PROP PUB-3 adds (closed → withdrawn; to taken down from several states) [PROP L509], and the reverse paths REV M-11 asks for [REV L307], are **included**, because they are needed for correct behaviour. Each is made by a database function.

"Archived" is a display filter (closed notices older than a retention period), not a separate MVP state [V1.0 L2028].

---

## 7. Content and language handling

- **Facts rendered, not typed.** Dates, amounts, ages, fees, links and identifiers are structured values rendered in the user's language. "A translator never types a date, an amount, an age, a fee or a link into a language version" [V1.0 L2177].
- **Templates and labels.** Phrases are verified once per language. Under R5 SIM-7 they are bundled with the app, with a server flag to withdraw a template version (OPEN; CON-12).
- **Prose.** Title, summary and details per language. The consistency check flags digits, dates, amounts and links in prose; "It will not notice a wrong word such as 'maximum' for 'minimum'" [V1.0 L2180].
- **No machine translation shown.** "No text is machine-translated to fill a gap, on the phone or on the server" [V1.0 L2217].
- **"Verified" in user-facing text.** It should read "last checked against the official notice on (date)", not "verified" alone (SR5 NIP-17; suggestion only).

---

## 8. Operating limits (provisional)

| Limit | V1.0 [L2343–2346] | R5 [L150] | Status |
|---|---|---|---|
| New notices | 2 per working day, 10 per week | At most 3 per week, on three fixed days | **CON-8** |
| Open notices | 80 | 20 | **CON-8** |
| Drafts waiting | 10 | (not restated) | — |
| Too late to publish | Closing date under 48 hours away [L2363] | — | V1.0 |

R5's figures are provisional until a timed operational exercise [R5 L150; §7.5]. The MVP should make limits **configuration values**, not code, so that the founder's choice (D27) can be applied without a release.

---

## 9. Security and privacy requirements, by when they are needed

**Read this first.** These are the safeguards this specification considers necessary, drawn from V1.0, R5 and Security Reviews 1–6.
- None is tested or approved.
- Requirements are tied to the feature that needs them; they are not separate infrastructure projects.
- Unresolved decisions stay OPEN.

### 9.1 Necessary for initial development (Phases 1–5)

| # | Requirement | Why | Source |
|---|---|---|---|
| S1 | Database roles created only by the SQL roles script (never through the Neon console); migration, `api`, `backup` roles as specified | Roles created in the console inherit admin rights | V1.0 L2061 |
| S2 | Publish, correct, withdraw and marker changes only through database functions; column privileges exclude publication state from `api` | Core publishing guarantee | V1.0 L2064–2102 |
| S3 | PUB-1: draft-only insert privileges, insert trigger that raises on non-draft, child-table insert triggers | Closes the insert path | AUD R-08; PROP L480–484; SR5 NIP-06 |
| S4 | Immutability triggers on published versions, translations, evidence links, verification records, audit rows, documents | Versions cannot be rewritten | V1.0 L2104 |
| S5 | Role tests: every forbidden action fails as each role, including the PUB-1 insert cases | Without them the guarantee is only a claim | V1.0 L2132; PROP L903; SR5 NIP-18 |
| S6 | Public API returns only published data; unpublished IDs return "not found"; no write endpoint | Prevents leaks of drafts | V1.0 L2644 |
| S7 | Admin routes refused on the public hostname (negative test) | Separation of surfaces | PROP L541 |
| S8 | URL validation: https and official-domain allow-list for source links; override audit-logged. The same rule, or a recorded reason, for application links | Fake sources and scam links | V1.0 L2662; SR5 NIP-07, NIP-08 |
| S9 | File upload validation: type, size, hash; originals served with safe headers; no PDF parsing in Stage 1 | Malicious documents | V1.0 L2665–2673; PROP L542 |
| S10 | No tokens, request bodies or (by default) query strings in logs | Privacy of searches | V1.0 L1477; SR6 PRIV-03 |
| S11 | No Aadhaar, bank, password or OTP fields anywhere; personal-data inspection step at intake | R10; exclusion policy | V1.0 L1652; R5 L1128 |
| S12 | Idempotency keys on every mutation | No double publish | V1.0 L1376 |

### 9.2 Necessary before closed testing on hosted infrastructure (Phase 6)

| # | Requirement | Source |
|---|---|---|
| S13 | Cloudflare Access with multi-factor sign-in at the identity provider for the admin hostname | V1.0 L2638 |
| S14 | Workers Cache not enabled on public routes; Hyperdrive caching kept off the admin and publishing paths | R5 V-6, V-7; SR5 NIP-10 |
| S15 | Encrypted manual backups (`pg_dump` as `backup` role, encrypted before upload) and one restore performed and recorded | V1.0 L3345, L3412, L3614; SR1 CPB-05 |
| S16 | A separate staging environment, under founder authorisation (UQ-04, OPEN) | R5 L1272; FDR L390; CON-4 |
| S17 | Secrets only in Worker secrets; password manager with two-factor sign-in on every provider account | V1.0 L3310 |
| S18 | Before using Sentry: decide which data it receives (SR6 PRIV-03); record its retention | SR6 |
| S19 | Before real notices are published to testers: MVP-D1 decided, the takedown mechanism documented in a runbook and exercised on staging | MVP-D1; section 4.3 |

### 9.3 Necessary before public launch (launch gates; none can be overridden by this document)

| # | Gate | Source |
|---|---|---|
| G1 | Legal requirements identified and satisfied, at minimum Q-L1 to Q-L5 and Q-L10. "No founder override exists" | R5 L820, L854; FDR L410–419 |
| G2 | Founder's stated language ability and the three-language trial (D36) | R5 L312; SR5 NIP-02 |
| G3 | A decided takedown mechanism (MVP-D1) and, if the R5 register is used, its build prerequisites (V-1, V-2, V-3, V-6, V-7, V-13, V-19), human review (UQ-03) and drills | R5 L1220–1234; V1.0 L6177 |
| G4 | Backup acceptance and a timed restore; launch-gate provider items V-10, V-11, V-18 | R5 L1222–1223 |
| G5 | Privacy notice and Play Data safety form; processor table; mailbox provider and retention (Q-L6) | V1.0 L1237; SR6 PRIV-01, PRIV-02, PRIV-11, PRIV-12 |
| G6 | One data inventory reconciling V1.0 and R5 (requester data) | SR6 PRIV-01 |
| G7 | Short written procedures: wrong-fact incident (SR5 NIP-15); privacy incident (SR6 PRIV-08); user data requests (SR6 PRIV-07) | SR5, SR6 |
| G8 | Accepted per-category undetected-change window (D52) | SR5 NIP-05 |
| G9 | Publishing limits chosen (D27), with the timed operational exercise | R5 §7.5 |
| G10 | Device test: withdrawal and date change without opening the app; reminder behaviour; lock-screen visibility | AUD R-19; SR5 NIP-09; SR6 PRIV-04 |
| G11 | Uptime monitor and alarm route at public release | V1.0 L802 |

### 9.4 Can be addressed later (by phase)

| Item | When | Source |
|---|---|---|
| Out-of-band alert for every publication | Before a second admin exists, or at launch if the founder chooses | SR5 NIP-04 |
| Restore reconciliation of corrections and withdrawals | Before the first production restore; design needed | SR5 NIP-03 |
| Correction reconciliation, application-link recheck, "source gone" label | First months after launch | SR5 NIP-08, NIP-14 |
| Access logging for backup and migration credentials | Before a second person has access | SR6 PRIV-10 |
| Installation privacy, token handling, FCM retention | Stage 2a | SR6 PRIV-05, PRIV-06, PRIV-13 |
| Permanent deletion design | Only if D43 requires it | SR4 |
| Compromise runbook beyond the basics | Before public launch at the latest, sized to the chosen register design | SR3 |

---

## 10. Development roadmap

**Shape of the roadmap.** Phases 0–5 are local and need no production accounts. Phase 6 is hosted closed testing. Phase 7 is the public-launch gate work. Each phase ends with something runnable.

**Proposed repository layout** (from V1.0 L910–917; nothing exists yet):

```
apps/mobile      Expo app
apps/admin       React + Vite dashboard
apps/api         Hono Worker, schema, migrations, roles script
packages/shared  TypeScript types and Zod schemas
docs             Documentation (this folder)
```

### Phase 0 — Groundwork and quick checks

| Item | Content |
|---|---|
| Objective | **Preparation, not application development.** A local working environment and answers to the cheapest technical unknowns |
| Features | Repository skeleton with empty app folders and tooling (lint, type-check); local PostgreSQL in Docker; Bengali tokenisation check on sample text (V1.0 §5.16 step 1); empty Expo build with one local reminder and no Firebase, measured for size and cold start. **No schema, publishing logic, API routes or app screens are written in this phase.** Check artefacts are throwaway and are not carried into Phase 1 as application code |
| Main modules | `package.json` workspaces; empty `apps/*` and `packages/shared` folders; a short `docs` note of check results |
| Dependencies | This specification proposes that Phase 0 may proceed **before MVP-D0**, because it is preparation and builds no part of the publishing core. The founder may decide otherwise. **Application development (Phase 1 onwards) requires MVP-D0** (AUD §G.4; REV §10). No cloud account is needed. V1.0's other quick checks need Neon or R2 (CON-2) and move to Phase 6 unless the founder authorises earlier |
| Completion criteria | All apps start locally; check results written down |
| Tests | Lint and type-check run; the Bengali tokenisation result recorded |

### Phase 1 — Database and publishing core

| Item | Content |
|---|---|
| Objective | The data model and the publishing guarantee, proven locally |
| Features | Schema for the section 6.2 entities; roles script; publish, correct, withdraw and marker functions; PUB-1 guards; immutability triggers; seed data (categories, field rules, districts, official domains) |
| Main modules | `apps/api/db/schema.ts`; `apps/api/db/migrations/`; `apps/api/db/roles.sql`; `apps/api/db/functions/` |
| Dependencies | Phase 0. Category list (CON-7) and the template decision (CON-12) are needed for seed data and translations |
| Completion criteria | A notice can be created as a draft, verified and published only through the function; all forbidden actions fail |
| Tests | Role test suite connecting as each role (S5), including every PUB-1 insert case; immutability; one-current-version index; publish refused with any missing R field, verification record, evidence link or language verification |

### Task before Phase 2 — Golden test set

| Item | Content |
|---|---|
| Objective | A small, reviewed set of real official notices with known correct answers, used to test the dashboard, the API, search and the language checks. **It does not exist yet** (V1.0 L4637 recommends one) |
| Content | Real notices retrieved from official West Bengal (and central-government) sources by the founder. Proposed size: at least one notice per MVP category (MVP-D2), about 10 to 20 in total [A] |
| Coverage | Variety the MVP must handle: text-layer and scanned PDFs; Bengali-, Hindi- and English-language originals; a corrigendum or extension linked to an earlier notice; a notice with no closing date; fields "not stated" in the source; a notice with an application link |
| What is recorded per notice | Official source page URL and file URL; retrieval date; SHA-256, size and page count; issuing body and reference number; category; **expected facts** with as-printed text and page reference (dates, eligibility, fees, vacancies or benefits, how to apply, where it applies); expected field status for each R/D field; expected language-check notes per language (terms to render, items that must appear in each language) |
| Rules | **Exclude documents that list private individuals** (R5 exclusion policy, L810). Record who prepared and checked each entry. Whether copies of the files may be kept as test fixtures, or only their URL, hash and expected facts, follows D43 and Q-L2 (OPEN). Until decided, keep the reference record and expected facts, and keep any working copies under the R5 §8.1 working-copy rules |
| Dependencies | Phase 0; MVP-D2 (categories) |
| Completion criteria | The set and its expected values are written down and reviewed by the founder |
| Used by | Phase 2 completion test; Phase 3 search tests; the three-language trial (G2) |

### Phase 2 — Admin API and dashboard

| Item | Content |
|---|---|
| Objective | The founder can enter, verify and publish a notice end to end |
| Features | Access JWT check (local mock in development); admin user and roles; document register and upload (both evidence forms); intake steps of R5 §8.1; notice editor with items and field statuses; side-by-side verification; language review with consistency check; publish, correct, withdraw; under-correction marker; version history; audit log view |
| Main modules | `apps/api/src/admin/*` (documents, notices, verification, publishing, audit, users); `apps/admin/src/pages/*` |
| Dependencies | Phase 1; the golden test set |
| Completion criteria | A real West Bengal notice (from the golden set) entered, verified in three languages and published, with a complete audit trail |
| Tests | API pre-checks match database checks; URL validation (S8); upload validation (S9); idempotent publish (S12); admin routes refused on public hostname (S7) |

### Phase 3 — Public API

| Item | Content |
|---|---|
| Objective | Published notices are readable, searchable and syncable |
| Features | List, filters, search, detail, versions, taxonomy, config, sync cursor; cache headers; error format |
| Main modules | `apps/api/src/public/*` |
| Dependencies | Phase 1; Phase 2 for content |
| Completion criteria | The app's data needs are met from local services |
| Tests | Only published data returned (S6); unpublished ID returns "not found"; withdrawn and taken-down states rendered correctly; cursor sync returns changes and takedowns; Bengali and Hindi search finds the expected notice in the golden set |

### Phase 4 — Android app

| Item | Content |
|---|---|
| Objective | A citizen can find, read, save and be reminded about a notice, without logging in |
| Features | Onboarding (language, interests, independence statement); Home; Browse with filters and search; detail screen with source link, last-checked date and state; three languages with fallback; Saved with closing dates; local reminders; offline copy with "may be out of date"; Alerts inbox at sync; Report a problem; settings and privacy page link |
| Main modules | `apps/mobile/app/*` (routes); `apps/mobile/src/notices`, `saved`, `alerts`, `settings`, `core` |
| Dependencies | Phase 3 |
| Completion criteria | The end-to-end demonstration works on a low-end Android phone: publish in the dashboard, see it in the app, save it, get a reminder, see a correction at next sync |
| Tests | Reminder rescheduling and cancellation on date change, withdrawal and takedown in the local copy; offline behaviour; fallback display; no user data sent to the server (inspect requests) |

### Phase 5 — Operating features

| Item | Content |
|---|---|
| Objective | The founder can keep published notices fresh and correct within limits |
| Features | Recheck queue with recorded evidence; stale and "last checked" labels; daily housekeeping cron; operating limits and stop rules as configuration; takedown at the database level (public-access status plus cache purge), pending MVP-D1; operations status screen; measured-time recording |
| Main modules | `apps/api/src/scheduled/*`; `apps/api/src/admin/operations`; dashboard pages |
| Dependencies | Phases 2–4 |
| Completion criteria | A notice's closing date passes and it becomes "Closed — later dates may change"; a recheck can start a correction; a stop rule blocks new publishing and is visible |
| Tests | Housekeeping transitions; stop-rule computation; a takedown removes the notice from public responses and from the app at next sync |

### Phase 6 — Hosted staging and closed testing

| Item | Content |
|---|---|
| Objective | The MVP runs on real infrastructure for a small group of testers, not the public |
| Features | Cloudflare (Worker, R2, Access) and Neon staging environment; Hyperdrive; production-like secrets; encrypted backups and one restore; Sentry configured (S18); privacy notice page; Play internal or closed testing track |
| Main modules | `apps/api/wrangler` configuration; `docs/runbooks/` (backup, restore, takedown) |
| Dependencies | Founder authorisation of accounts (UQ-04, OPEN); D5, D12 (OPEN). **Before any real notice is published to testers:** MVP-D1 decided, and the chosen takedown mechanism documented in a runbook and exercised on staging |
| Completion criteria | Testers install from Play testing; notices published on staging are visible; a restore has been performed and recorded; a takedown has been performed on staging with the chosen mechanism and its effect on server, cache and a test phone recorded (section 4.3) |
| Tests | S13–S18; cache behaviour checks (R5 V-6, V-7); backup and restore; the device test of G10 |

### Phase 7 — Public-launch gate work

| Item | Content |
|---|---|
| Objective | Satisfy, or record as unmet, each gate in section 9.3 |
| Features | Depend on founder decisions: the takedown mechanism chosen under MVP-D1 (possibly the R5 register with its tests); procedures G7; the language trial; the operational exercise; legal answers |
| Main modules | Depends on MVP-D1 |
| Dependencies | G1–G11 |
| Completion criteria | Each gate recorded as met, with evidence; the founder decides release (D21, OPEN) |
| Tests | Those required by the chosen design; for the R5 register, those listed in R5 §9 and §11 |

**Realism note.** No time estimates are given; none would be measured. Phases 1–4 are the largest. V1.0 warns that "The verification screen is real work" and that operations compete with development [V1.0 L4602–4612].

---

## 11. Decisions this specification needs (all OPEN)

### 11.1 Decisions that block parts of the build

| ID | Question | Blocks | Related |
|---|---|---|---|
| **MVP-D0** | Does the founder authorise implementation of the publishing core now (AUD §G.4; REV §10)? | **Application development: Phase 1 onwards.** Phase 0 preparation is proposed not to depend on it (section 10, Phase 0); the founder may decide otherwise | — |
| **MVP-D1** | How is a takedown made effective in the MVP? Options from the sources: **(a)** R5's register with witness and epochs, built after V-3 and human review (UQ-03); **(b)** database-level public-access status, cache purge and the emergency withhold list, suitable for closed testing only. In (b) the list would be used outside its documented role, which is an urgent supplement while the register cannot be written, with entries removed after the register event completes [V1.0 L3183]. The sources establish that its enforcement does not depend on the register or the database [V1.0 L3174, L3182]. They do not establish that it works as part of a takedown mechanism without a register, how entries would be retired without the register lifecycle, or how quickly an update takes effect (R5 §5.7, LIMITED; tests not run). Those questions are **OPEN** if (b) is chosen. Before public launch, (b) must be replaced by (a) or by another reviewed design; **(c)** a founder-defined simpler design, which would need its own review. **The register is required only if (a) is chosen. Choosing (a) does not approve the register design.** This specification does not choose. Whichever option is chosen, it must be **decided and documented (with a takedown runbook) before Phase 6 testing with real notices** | Phase 5 takedown; **Phase 6 closed testing with real notices**; Phase 7 | R5 L1096, §4–§5; D42, D46, D54, R-POL, D39, D55; UQ-03 |
| **MVP-D2** | Category list for the MVP: the eight matrix categories, and whether tenders are in scope (CON-7) | Phase 1 seed | R2; D28 |
| **MVP-D3** | Language templates bundled with the app (R5 SIM-7) or served (PROP PUB-2) (CON-12) | Phases 1, 2, 4 | SIM-7 |
| **MVP-D4** | Second-pass timing: before publication (R5) or after (V1.0) (CON-10) | Phase 2 | SR5 NIP-16 |
| **MVP-D5** | Correction rules: carry-forward of language verification or re-verification for decision-critical fields; marker automatic or optional (CON-9) | Phase 2 | SR5 NIP-11 |
| **MVP-D6** | Store originals (D43 option 5) or not (option 6) | Phase 2 document handling (both forms are built; this decides which is used) | D43, D47, D13 |
| **MVP-D7** | Who verifies each language (D36) | Phase 2 verification records (second reader recorded by the Owner [R5 L118]) | D36 |
| **MVP-D8** | Reminder content hidden on a secure lock screen by default? | Phase 4 | SR6 PRIV-04 |

### 11.2 Decisions that block public launch, not the build

D14 with Q-L1 to Q-L10; D27; D24 and D18; D49; D52; D50; R-POL, D42, D46, D44, D39, D48, D54, D55 (register-related, if (a) is chosen under MVP-D1); D21 (release); D12 (paid plans); D35 (monitoring); UQ-01, UQ-03, UQ-04, UQ-05, UQ-07.

The FDR states that all 20 numbered decisions, the UQs and the legal questions are OPEN [FDR L512]. The V1.0 decisions named in this document (D1, D2, D5, D6, D7, D12, D13, D19, D21, D28, D32 to D35) are Open in V1.0 §23.3.

---

## 12. Risks that can be deferred

| Risk | Why it can wait | Until |
|---|---|---|
| Push, installation and token privacy (SR6 PRIV-05, PRIV-06, PRIV-13) | No push in Stage 1 | Stage 2a |
| AI provider handling of documents (SR6 PRIV-11) | No AI in Stage 1 | Stage 2d (D7) |
| Automated collection and OCR quality | Manual in Stage 1 | Stage 2b, 2c |
| Permanent deletion completeness (SR4) | Deferred by R5, subject to legal answers | D43 and Q-L4 |
| Second witness and separate witness account (SR1, SR2) | Depend on MVP-D1 (a) and D42/D46 | If (a) is chosen |
| Account takeover of citizen accounts | No accounts | D6 |
| Out-of-band publication alerts (SR5 NIP-04) | One admin; small volume | Before a second admin, or at launch by founder choice |

**What cannot be deferred past public launch** is listed in section 9.3.

---

## 13. Contradictions and missing information

**Contradictions** (recorded, not resolved):

| ID | Contradiction | Sources |
|---|---|---|
| CON-1 | **Provider count.** "Stage 1 has one main deployable and needs two providers" versus Cloudflare, Neon, Google Play Console, a registrar, and one or two monitoring services | V1.0 L222 vs L814 |
| CON-2 | **"No cloud account" for the first demonstration** versus quick checks before Stage 1 that need Neon and an R2 test bucket | V1.0 L997 vs L4620, L3619 |
| CON-3 | **Second backup copy.** "kept on the founder's computer" versus "The founder's computer and a removable drive"; R5 adds two encrypted drives | V1.0 L993 vs L3425; R5 L1099 |
| CON-4 | **Staging.** Three build variants, each with its own backend, versus no staging backend in the Stage 1 infrastructure table | V1.0 L1063 vs L981–995 |
| CON-5 | **Domain policy.** Domain policy records in Stage 1 versus collection policy records at Stage 2b | V1.0 L1359, L1604 vs L1004, L4625 |
| CON-6 | **Register witness location.** Separate account (V1.0 D46 c) versus main account (R5 D46 a) | V1.0 L799; R5 L152 |
| CON-7 | **Tenders.** Listed in the product description, but with no column in the verification matrix | V1.0 L175 vs L2264 |
| CON-8 | **Operating limits.** 2 a day, 10 a week, 80 open versus at most 3 a week, 20 open | V1.0 L2343–2345 vs R5 L150 |
| CON-9 | **Corrections.** Optional marker and carry-forward of language verification versus automatic marker and re-verification of prose | V1.0 L2223–2224 vs R5 L1096; SR5 NIP-11, NIP-16 |
| CON-10 | **Second pass.** After publication (high-impact only) versus before publication (every new notice) | V1.0 L2232 vs R5 L1132–1134; SR5 NIP-16 |
| CON-11 | **Sync.** "changed since timestamp T" versus a server-issued cursor | V1.0 L1445 vs R5 L1097 |
| CON-12 | **Templates.** Server-side versioned templates versus templates bundled with the app | PROP L494 vs R5 L149 |
| CON-13 | **Citizen data and the request log.** "no data about any citizen", request log "outside the system", versus requester emails in "database request records" | V1.0 L2701, L2997 vs R5 L799; SR6 PRIV-01 |
| CON-14 | **Permanent deletion.** In Stage 1 versus deferred | V1.0 L927–944 vs R5 L138; SR4 |
| CON-15 | **"Last updated" banner.** After 3 days versus after 24–36 hours | V1.0 L2400 vs R5 L1026 |

**Missing information:**
- API endpoint paths (V1.0 names modules only); section 6.4 proposes them.
- The "short named list" of sources to watch at launch is not named.
- The list of issuing bodies and the exact district taxonomy are not given.
- The founder's language ability (D36) is not stated.
- The privacy notice text and the mailbox provider are not specified (SR6).
- The release decision and timing (D21) are not made.
- No golden set of real notices is assembled yet (V1.0 L4637 recommends one). A task to prepare it is planned before Phase 2 (section 10).

---

## 14. Summary for the founder

**The MVP:**
1. **Admin.** A dashboard where the founder enters, verifies in three languages, and publishes West Bengal government notices through a database-enforced publish function.
2. **Citizens.** An Android app where anyone, without logging in, can find those notices, read them in Bengali, Hindi or English, open the official source, save them and get local deadline reminders.
3. **Corrections and status.** Corrections, withdrawals, staleness and takedowns are visible.

**Build order.** Build it locally first (Phases 0–5), then hosted for closed testing (Phase 6). Treat public launch as a separate gate (Phase 7).

**Blocking decisions:**
- **To start building:** MVP-D0 (authorisation) blocks application development (Phase 1 onwards). Phase 0 preparation is proposed to proceed without it, unless the founder decides otherwise.
- **Before closed testing with real notices:** MVP-D1 must be decided and documented.
- **During the build:** MVP-D2 to MVP-D8 are needed as each phase reaches them.
- **The largest open question is MVP-D1:** how takedowns work before, or instead of, the not-yet-ready register design.

Nothing in this document is approved.

---

## 15. Source references

| Ref | Location | Used for |
|---|---|---|
| V1.0 L173–211 | §2–3 | Product, geography, requirements R1–R11 |
| V1.0 L215–229 | §4 | Principles |
| V1.0 L776–814 | §6 | Stack and vendors |
| V1.0 L906–1044 | §7.4–7.6 | Repository layout; stages; increments; demo without cloud |
| V1.0 L1045–1147 | §8 | App structure, navigation, API use, identity, storage, offline |
| V1.0 L1322–1379 | §9 | Dashboard functional areas and constraints |
| V1.0 L1380–1481 | §10 | API modules, auth, notice management, caching, logging |
| V1.0 L1593–1655 | §11 | Entities and structural rules |
| V1.0 L1983–2427 | §14 | Lifecycle; verification; enforcement; languages; corrections; category matrix; limits; rechecks; stop rules |
| V1.0 L2428–2616 | §15 | Reminders, inbox, consent |
| V1.0 L2617–2737 | §16 | Roles, API security, validation, files, privacy, audit |
| V1.0 L2757–2946 | §16.12 | Takedown, correction |
| V1.0 L3336–3672 | §17.8 | Backups |
| V1.0 L4497–4513 | §19.4 | Performance targets |
| V1.0 L4580–4647 | §21 | Solo-developer considerations; order of work |
| V1.0 L4752–4942 | §23 | Decisions and status |
| V1.0 L6164–6181 | §27.8–27.9 | Approval conditions; readiness |
| R5 L132–171 | §2 | Recommended defaults |
| R5 L354–394 | §4 | Simplifications SIM-1 to SIM-8 |
| R5 L790–923 | §6 | Personal data; legal gates |
| R5 L924–1087 | §7 | Operating model |
| R5 L1088–1176 | §8 | Stage 1 scope; manual intake |
| R5 L1177–1286 | §9–11 | Provider verification; prerequisites |
| FDR L67–85, L387–419, L512 | Register | Decision status (all OPEN) |
| AUD §G (L520–545); R-08, R-09, R-10, R-19 | Audit | Build readiness; publishing findings |
| PROP L480–542 | PUB-1 to PUB-7 | Publishing corrections |
| REV §10 (L401–417); H-4; M-11 | Final review | Readiness; cache; lifecycle |
| SR1–SR6 | Frozen reviews | Section 9 |

---

*DRAFT 1 — NOT APPROVED. This specification is AI-assisted and requires founder review. It does not approve any architecture, decision or implementation, does not resolve any open decision or legal question, and does not claim that any control has been built or tested.*
