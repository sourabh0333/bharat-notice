# Bharat Notice — Project Context

| Field | Value |
|---|---|
| Status | **[PROPOSED] orientation document. Contents not approved.** Created 2 December 2026 at the founder's instruction. Approves nothing (task GOV-21, gate GATE-GOV-15) |
| Purpose | Explain what Bharat Notice is, for whom, and why, so that a new session understands the product before reading the detailed documents |
| Authority | This file only summarises. The authoritative sources are cited on every line. Where this file and a source differ, the source wins |
| Important | Every product document cited here is itself **unapproved** (see section 8). Nothing below is an approved requirement unless it is marked **[APPROVED]** with a founder record |

---

## 0. The founder's original vision (recorded 2 December 2026)

This section has three kinds of content, kept apart:
- **0.1–0.2 — the founder's own words** (given in conversation on 2 December 2026, recorded here at the founder's instruction). This is the founder's vision, not approval of any MVP feature, category or milestone.
- **0.3 — what that vision does not establish.**
- **0.4 — working defaults written by Claude**, because the founder instructed: "first complete the step 1, for that do whatever is best don't need to take my decisions okay?" They are **Claude's proposals derived from 0.1–0.2, not the founder's words**. The founder can change any of them at any time.

### 0.1 Who Bharat Notice is for, and their problems — [FOUNDER'S VISION]

> "My original vision for Bharat Notice was primarily to help ordinary people in India, especially people in rural and semi-urban areas of West Bengal, who struggle to find, understand and act on government opportunities."

The problems the founder had in mind:
1. **Information is scattered:** "People depend on WhatsApp groups, Facebook posts, YouTube videos, local sources and different government websites. Important opportunities are difficult to discover in one place."
2. **Language barriers:** "Many official notices are written in complicated English. People who are more comfortable with Bengali or Hindi may struggle to understand eligibility conditions, documents, application procedures and deadlines."
3. **Missed opportunities:** "People sometimes discover government schemes, recruitment notifications, scholarships or other opportunities after the application deadline has passed."
4. **Difficulty understanding official information:** "Even when people find a notice, they may not understand whether they qualify, what documents they need, how to apply or which information is important."
5. **Trust and accuracy:** "Information shared through social media or unofficial sources may be incomplete, outdated or misleading. People need a reliable way to find the original official information."

Initial audience the founder "particularly" has in mind (examples, not a final list or priority order):
- government job seekers, including people interested in PSC and SSC recruitment;
- families and individuals looking for government schemes and benefits, including Ayushman-related opportunities;
- students and others looking for education-related opportunities.

> "However, I don't want you to assume that these are the only users or that I have finalised their priority order."

Broader intention:

> "The broader intention is to make government opportunities easier for ordinary citizens to discover, understand and act upon, without requiring them to understand complicated government websites or depend entirely on unofficial social-media information."

### 0.2 Geographic coverage — [FOUNDER'S VISION]

From the beginning, Bharat Notice covers both:
1. "**West Bengal opportunities:** State-government and district-level schemes, notices, recruitment, education opportunities and other relevant public opportunities."
2. "**Central-government opportunities:** National schemes, recruitment, scholarships and other central-government opportunities that are available to or relevant to residents of West Bengal."

> "The important point is that Bharat Notice should not exclude an opportunity simply because it comes from the central government rather than the West Bengal government."

Long term: "expanding beyond West Bengal to other Indian states and eventually making Bharat Notice useful across India. However, I have not decided the expansion sequence, timeline or state-by-state rollout plan."

This confirms, as the founder's vision, the architecture's proposed launch wording "West Bengal, plus central-government opportunities that West Bengal residents can use" (`TECHNICAL_ARCHITECTURE.md` line 177).

### 0.3 What the founder's vision does not establish

- The audience examples are **not** a final user list or a priority order. (The MVP category list was decided separately in Step 2: see `docs/MVP_SCOPE.md`.)
- "Whether they qualify" describes a problem; it does **not** approve personal eligibility matching or any other feature.
- The trust problem does **not** approve features such as monitoring or rebutting social-media posts.
- The rural and semi-urban emphasis does **not** by itself set design requirements.
- No expansion sequence, timeline or milestone is approved.

### 0.4 Working defaults for the rest of Step 1 — [PROPOSED by Claude under the founder's delegation]

Written on 2 December 2026 because the founder delegated these points ("do whatever is best don't need to take my decisions"). Each default is derived from the founder's problems in 0.1. **None of it is the founder's own wording, and none of it approves an MVP feature by itself**; MVP scope is decided separately (Step 2).

**A. Value beyond showing the notice** (answers founder problems 2, 3, 4, 5)

For every opportunity, the app should give the person:
1. a short **plain-language summary** in their chosen language (Bengali, Hindi or English), written from the verified facts;
2. the **key facts first**: who can apply (the official conditions, listed simply), documents needed, how to apply step by step, fees, and the important dates, with the closing date shown prominently;
3. the **official source link**, the issuing body and the "last checked against the official notice" date, with a clear statement that the official notice is the final authority;
4. **visible changes**: corrections, extensions, withdrawals and closures;
5. a way to **save it and be reminded** before the deadline.

Bharat Notice should **never**:
- present itself as a government service, or imply official endorsement;
- take applications, or ask for Aadhaar, bank details, passwords or OTPs (requirement R10);
- show text that has not been checked against the official notice, or machine-translated text;
- tell a person that they definitely qualify — it lists the official conditions; the decision stays with the person and the issuing body;
- sell or share user data (consistent with the proposed principle "Collect almost no personal data", architecture line 225).

**B. Long-term ambition** (from 0.2 and the founder's broader intention)

- Grow from West Bengal to other states and eventually all of India, state by state, keeping the same verification standard. Sequence and timing: **[OPEN] founder decision**.
- Each new state will likely need its own language (an inference, not a decision).
- Automation (source monitoring, PDF and OCR, AI drafts) may be added after launch to cover more sources, but a person still checks every fact before publication (requirement R7; architecture principle 11).
- Bharat Notice stays independent and is not a government service.
- **How Bharat Notice sustains itself is not documented and is not decided.** Working assumption: free for citizens. Any income model is an **[OPEN] founder decision**.
- Other platforms (iOS, public website) stay deferred until after launch.

**C. User-experience expectations** (from the rural and semi-urban emphasis in 0.1)

1. **Language first:** the person chooses their language at first launch; Bengali is shown first in the language list for West Bengal.
2. **Simple words:** short sentences; official terms explained in plain language; no jargon without explanation.
3. **Easy to read:** large readable text that follows the phone's text-size setting, good contrast, and basic screen-reader support.
4. **Works on modest phones and weak connections:** a small app, low data use, and saved notices readable offline.
5. **Few steps:** find → understand → open the official site, in as few taps as possible.
6. **Calm, clear reminders:** name the opportunity and the date, say "confirm on the official site", and hide details on a locked screen by default.
7. **Trust is visible:** official source, last-checked date and the independence line on every notice.
8. **Not planned:** voice or audio reading. It may be worth considering after launch, but nothing in the project commits to it.



> "Bharat Notice is an independent Government Opportunity Intelligence Platform for India. It collects opportunities published by government bodies (recruitment, schemes, scholarships, admissions, tenders, benefits and similar notices), explains them in plain language in Bengali, Hindi and English, and helps citizens track deadlines and changes."
> — `docs/TECHNICAL_ARCHITECTURE.md` line 175 [PROPOSED document]

> "Bharat Notice is **not** a government service. Every notice it shows must identify the original government source and link to it. This is a product principle, and it is also a Google Play policy requirement for apps that present government information."
> — `docs/TECHNICAL_ARCHITECTURE.md` line 179

It is **not** a generic government-news application. Its distinguishing features are (architecture lines 181–189; requirements R1–R11, lines 199–211):
- **verified accuracy** — every published fact is checked by a human against the official source;
- **three languages** — Bengali, Hindi and English, each verified before publication;
- **traceability** — every notice names and links its official source; versions and corrections are preserved;
- **citizen tools** — saving notices, tracking deadlines, local reminders, offline reading;
- **no login and almost no personal data**.

---

## 2. The problem it solves and for whom

**Users** (`docs/MVP_BUILD_SPECIFICATION.md` lines 73–75, quoting architecture R4):
- **Citizens**, on an Android app, without logging in.
- **The operator** (initially the founder), on a web admin dashboard.

**The problem, as the sources describe it:** government opportunities (jobs, schemes, scholarships, admissions, examinations, farmer support, health and welfare, district announcements) are published by many bodies, in official notices that change, get corrected, extended or withdrawn. Citizens need to find them, understand them in their own language, and not miss deadlines or changes (architecture line 175; MVP spec line 71). The sources do not contain a separate written problem statement or user research [UNKNOWN beyond this].

**The eight categories in the verification matrix** (MVP spec line 76, quoting architecture L2264): Recruitment and jobs; Welfare schemes; Scholarships; Admissions; Competitive examinations; Agriculture and farmer support; Health and public welfare; District-level announcements. Tenders are named in the product description but have no matrix column (conflict CON-7). The MVP category list is founder decision **FD-9 / MVP-D2 — [OPEN]**, "Explicitly left undecided" (`docs/FOUNDER_DECISIONS.md` line 66).

---

## 3. Fixed product requirements R1–R11

These are "stated by the founder" in the project brief; the architecture "treats them as fixed constraints" (architecture line 197). The brief itself is not a project file [UNKNOWN location].

| # | Requirement (architecture lines 201–211) |
|---|---|
| R1 | Launch geography is West Bengal |
| R2 | All major categories of government opportunity |
| R3 | Login is optional; browsing works without registration |
| R4 | Launch platforms are Android and a web admin dashboard |
| R5 | Bengali, Hindi and English |
| R6 | Accuracy and source verification beat publishing volume |
| R7 | High-impact information requires human review |
| R8 | Preserve notice versions and correction history |
| R9 | Never silently overwrite important historical information |
| R10 | Never collect Aadhaar numbers, bank credentials, passwords or OTPs |
| R11 | Git commits stay under the developer's manual control |

**Launch focus:** "The first release covers West Bengal, plus central-government opportunities that West Bengal residents can use." (architecture line 177)

**Languages:** "A notice is published only when its Bengali, Hindi and English versions have each been verified" (architecture line 205). D36 was decided on 2 December 2026: the founder checks all three languages (`docs/MVP_SCOPE.md` §3). No machine translation is shown to users (MVP spec line 357).

---

## 4. The intended experience

### 4.1 Citizens (Android) — MVP spec §4.1, lines 162–181 [PROPOSED]
- Tabs: Home, Browse (categories and search), Saved, Alerts, More; a notice detail screen; deep link `bharatnotice://notice/<id>`.
- Browse without logging in; choose a language and optional interests at onboarding (kept on the device).
- Search and filter by category, district and closing date; offline search on the local copy.
- Notice detail shows the issuing body, official link, last-checked date, state and an independence line. "Not stated in the official notice" is shown where verified as not stated.
- Read in Bengali, Hindi or English (verified text only, with a labelled fallback if a language is withheld).
- Open the official source in the browser; save a notice; track closing dates; set a local reminder.
- Alerts tab: an in-app inbox filled at sync; "Report a problem" by email.

### 4.2 Operator (admin dashboard) — MVP spec §4.2, lines 183–198 [PROPOSED]
- Add a notice as a draft; attach the official source (file or reference-only record); record dates, eligibility, fees and the rest as structured facts with page references.
- Verify field by field, side by side with the original; review and verify each language.
- Publish only when every check passes (enforced by a database function); correct, withdraw or take down; work a recheck queue.

### 4.3 The publishing workflow (summary)
Draft → Awaiting review → In review → Awaiting languages → Published, with correction, withdrawal, closure and takedown paths (MVP spec §6.6, lines 330–348). Publication is a human-only action enforced by the backend (requirement R7; architecture principle 2, line 220).

---

## 5. MVP boundaries

**[APPROVED] 2 December 2026: the founder approved the MVP scope recorded in `docs/MVP_SCOPE.md`. That file is the authority for what the first version includes.** The rest of this section summarises the draft MVP specification, for background.

**The MVP is the architecture's Stage 1 publishing product, with Revision 5's simplifications:** built locally first, then hosted for closed testing, then public only after the launch gates (MVP spec lines 89–92). Smallest useful version (lines 96–99):
- the founder enters a notice from its official PDF, verifies it field by field and in three languages, and publishes it;
- a citizen finds it without logging in, reads it in their language, opens the official source, saves it and gets a local deadline reminder;
- corrections, withdrawals and takedowns are visible.

**Must-have capabilities:** M1–M22 (MVP spec §3.2, lines 101–126). See `docs/REQUIREMENTS_TRACEABILITY.md`.

**Explicitly outside the MVP** (MVP spec §3.4, lines 143–156; §6.5, lines 321–328):
- push alerts; automated source monitoring; PDF processing and OCR; AI-assisted extraction and translation; change detection; scheduled backups (all Stage 2);
- optional accounts; SMS, WhatsApp, iOS, a public website, two-person verification (deferred);
- permanent deletion machinery (D43, open); server-side versioned templates; background sync (D51, open);
- the takedown register with witness and epochs, unless MVP-D1 option (a) is chosen.

---

## 6. Long-term direction

The complete product (architecture lines 181–191) adds, in Stage 2:
- a pipeline that monitors official sources, collects pages and documents, extracts text (with OCR), and drafts structured data, summaries and translations with AI assistance — AI output always remains a draft (R7);
- change monitoring for published notices;
- push notifications.

Other states can be added later without redesign (R1's consequence, architecture line 201). Automation must stay optional: "Manual entry and manual upload are always a complete path" (architecture principle 11, line 229).

---

## 7. Two workstreams that are not the product

| Workstream | What it is | Relation to the product |
|---|---|---|
| **P-FI** (`tools/pfi-core`) | An independent, read-only SQLite and WAL inspection library (`tools/pfi-core/README.md` lines 3–5) | **Not a product feature. APP does not depend on it** (founder direction, 1 December 2026). Its original purpose, recorded only in a conversation transcript, was "for test I12, inspect the synthetic variant's inbox storage from outside the app" (see `docs/MASTER_ROADMAP.md` §9). Parked |
| **INT** | Any future integration between the app and P-FI | **Inactive and undefined** |

---

## 8. Status of the documents behind this context

| Document | Status |
|---|---|
| `docs/TECHNICAL_ARCHITECTURE.md` (V1.0) | "PROPOSAL — awaiting founder approval" (line 8) |
| `docs/MVP_BUILD_SPECIFICATION.md` | "DRAFT 1 — NOT APPROVED" (line 3) |
| `docs/FOUNDER_DECISIONS_STAGE_1.md` (Revision 5) | "Every decision below is OPEN" (line 7) |
| Requirements R1–R11 | "stated by the founder" (architecture line 197); the brief is not a project file |

Full document list and statuses: `docs/PROJECT_INDEX.md`.

---

## Version history

| Version | Date | Change |
|---|---|---|
| 0.1 | 2 Dec 2026 | Created at the founder's instruction. Contents not approved |
| 0.2 | 2 Dec 2026 | Added section 0: the founder's original vision (users, problems, geography) in the founder's words, what it does not establish, and Claude's labelled working defaults for the remaining Step 1 questions, written under the founder's delegation. Completes Step 1 |
