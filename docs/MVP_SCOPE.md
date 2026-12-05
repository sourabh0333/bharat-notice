# Bharat Notice — Approved MVP Scope (first version)

| Field | Value |
|---|---|
| Status | **[APPROVED] by the founder on 2 December 2026** (Step 2) |
| Founder record | Answer to the question "Step 2, the first-version (MVP) scope I proposed … Do you approve it?": **"Approve all (Recommended)"**; answer to "Which of these languages can you check yourself?": **"Bengali, Hindi, English"**. Decisions recorded in `docs/FOUNDER_DECISIONS.md` §3 |
| What this approves | The feature list, the deferred list and the eight decisions below, exactly as worded here |
| What this does not approve | It does **not** approve `docs/MVP_BUILD_SPECIFICATION.md` (still "DRAFT 1 — NOT APPROVED"), the architecture, any technology beyond FD-4 and FD-5, or any implementation, file change or command. Phase 1 implementation permission remains **paused** (`docs/PROJECT_STATE.md` §9) |
| Source of the wording | Proposed by Claude in conversation on 2 December 2026, drawn from the MVP specification (M1–M22) and the founder's vision (`docs/PROJECT_CONTEXT.md` §0); approved by the founder without changes |

---

## 1. In the first version

**For citizens (Android app, no login):**
1. Browse and search opportunities by category, district and closing date.
2. Read each notice in Bengali, Hindi or English, every version checked against the official notice.
3. See the key facts clearly: who can apply, documents needed, how to apply, important dates, fees, and the official link.
4. Open the official website to apply. Applying always happens there, never inside the app.
5. Save notices, see closing dates, and get a reminder on the phone before a deadline.
6. See when a notice is corrected, extended, withdrawn or closed.
7. Read saved notices without internet.
8. Report a problem by email.

**For the founder (web dashboard):**

9. Enter a notice from its official PDF or webpage, with the source recorded.
10. Check each fact against the original, then check each language.
11. Publish only when every check is done. The system itself blocks anything unchecked.
12. Correct, withdraw or take down a notice, with history kept.
13. A recheck list, so notices don't go stale.

**Behind the scenes:** backups with one tested restore, a privacy notice, and no collection of Aadhaar, bank details, passwords or OTPs.

## 2. Deferred until after launch

- Automatic monitoring of government websites.
- PDF and OCR processing.
- AI-drafted summaries or translations.
- Push notifications.
- User accounts.
- iOS app and public website.
- Personal eligibility matching (checking a person's details against the conditions).
- States beyond West Bengal.

## 3. The eight decisions

| # | Decision | Approved answer | Existing ID |
|---|---|---|---|
| 1 | Categories at launch | Start with three: **jobs and recruitment** (PSC, SSC and others), **schemes and benefits** (including health schemes such as Ayushman), **scholarships and education**. Add the others after launch | FD-9 / MVP-D2 |
| 2 | Who checks each language | **The founder checks Bengali, Hindi and English** | D36 / MVP-D7 |
| 3 | Second check before publishing | Yes: re-check the next day, before publishing | MVP-D4 |
| 4 | Corrections | Mark the notice "under correction" automatically, and re-check every language whose key facts changed | FD-11 / MVP-D5 |
| 5 | Fixed phrases such as labels and date formats | Build them into the app | FD-10 / MVP-D3 |
| 6 | Keep copies of official PDFs, or only links and fingerprints | Build both options; decide which to use after legal advice | MVP-D6 (D43 stays open) |
| 7 | Removing a notice quickly | For testing, a simple "taken down" switch plus clearing cached copies. Choose a stronger method before public launch | MVP-D1 (decided for testing only; the method for public launch stays open) |
| 8 | Reminder text on a locked phone | Hide the details by default | MVP-D8 |

---

## 4. How this relates to other documents

- **Detailed design** for these features is in the draft MVP specification and the architecture. Those remain proposals; where they conflict with this file, this file states the approved scope.
- **Not yet decided:** the local database (FD-6, FD-7), package installation, the Phase 1 design points (`docs/MASTER_ROADMAP.md` GOV-12, GOV-07), legal questions, and the takedown method for public launch.

---

## Version history

| Version | Date | Change |
|---|---|---|
| 1.0 | 2 Dec 2026 | Approved by the founder (Step 2) and recorded |
