# Bharat Notice — Founder Decisions and Stage 1 Simplification Plan

## 1. Purpose and document status

| Field | Value |
|---|---|
| Status | **PLANNING AND DECISION DOCUMENT. Every decision below is OPEN.** Nothing here is approved, and nothing here changes the architecture |
| Date | 22 November 2026 |
| Revision | Revision 5, 22 November 2026: three targeted consistency corrections after the review of revision 4. Section 1.1 gives the revision history; sections 1.2, 1.3 and 1.4 list what revisions 3, 4 and 5 change. Planning only. Not approved, not independently audited or verified, not tested, not production-ready, and not an approval of Architecture Version 1.1 |
| Purpose | To help the founder settle the decisions that block Version 1.1, and to set out a simpler Stage 1 that one person can operate |
| Sources | `docs/TECHNICAL_ARCHITECTURE.md` (Version 1.0); `docs/TECHNICAL_ARCHITECTURE_AUDIT_V1.0.md` (the audit, findings R-01 to R-45); `docs/TECHNICAL_ARCHITECTURE_V1.1_CORRECTION_PROPOSAL.md` (the proposal, corrections REG, DEL, PUB, OPR, DAT, DOC); `docs/TECHNICAL_ARCHITECTURE_V1.1_FINAL_REVIEW.md` (the review, findings C-1 to L-6). None of them is changed |
| What this is not | Not Version 1.1. Not a tested design. **Not an independent external security audit**: every source document and this plan were written by the same AI assistant, and the reviews behind them were internal reviews by instances of the same model |

**How this plan was checked.** Two internal reviewers cross-checked the first draft:
- one against the review, the proposal and the audit, for traceability;
- one against Version 1.0, for factual accuracy.

Their corrections were applied in revision 1. Revisions 2 to 5 apply the founder's reviews. None of them has been cross-checked again by a second reviewer.

### 1.1 Revision history

| Revision | Date | Content |
|---|---|---|
| 1 | 22 November 2026 | First version, with the corrections of two internal cross-checks |
| 2 | 22 November 2026 | Targeted correction pass after founder review (changes in the table below) |
| 3 | 22 November 2026 | Final targeted correction pass after a further founder review (section 1.2) |
| 4 | 22 November 2026 | Targeted corrections A to E after the review of revision 3 (section 1.3) |
| 5 | 22 November 2026 | Three consistency corrections after the review of revision 4 (section 1.4) |

**Changes made in revision 2:**

| Area | Change | Section |
|---|---|---|
| A. Writer safety | The single-writer rule is restated as **coordination, not fencing**. The copy sequence is written out step by step, with what a paused or disconnected Worker can and cannot do. A Stage 1 operating restriction is added: a new epoch after any database restore, rollback or re-recording | 4.1 |
| B. Recovery guarantees | The absolute promise that a takedown never silently reappears is withdrawn. It is replaced by a scenario table separating designed guarantees, detected cases, best-effort recovery and cases that cannot be detected. Reopening conditions are listed | 5 |
| C. Personal data and legal gating | A data inventory and a strict Stage 1 exclusion policy are added. Legal review now runs in parallel with **building**, not with **launch**; a minimum set of legal questions gates launch | 3 (D14, D43, D47), 6 |
| D. Caretaker during a witness outage | The caretaker's powers during a witness outage are stated, with the limitation that results. A new caretaker option is offered: closing the whole public service | 3 (D27), 5.3, 7.4 |
| E. Workload | The estimate is split by activity. Every figure is marked as an unmeasured assumption. Incident weeks, publishing pauses and the 72-hour claim are assessed. Limits are provisional until an operational exercise | 7 |
| Consistency | D39 serving policy made explicit; D42 and D46 trade-off stated; epoch recovery sequences written in full; template withdrawal effects; a manual PDF intake process; the V-3 prerequisite and a new OPEN decision D54 | 3, 4.2, 4.3, 5.3, 8.1, 9 |

### 1.2 What revision 3 changes

| Area | Change | Section |
|---|---|---|
| A. Legal launch gate | The founder-override exception is removed. Launch stays blocked until the applicable legal requirements for each launched data class and function are identified and satisfied; uncertain answers keep the affected class or function blocked. Q-L10 added; D43 option (6), no stored originals, added as a fallback | 3 (D14, D43), 6.3, 6.4 |
| B. Caretaker closure | Specified as a separate, close-only database flag, distinct from the Owner's public-access switch, with answers on storage, failures, authentication, reopening, records, compromise and joint absence. Marked **BLOCKED as a safeguard** until tests CT-1 to CT-6 pass. New OPEN decision D55 (fail closed when the gate cannot be read) | 1, 3 (D27, D55), 5.5 |
| C. Exclusion failure | An eight-step incident procedure, separating what can be done at once from what needs deletion or legal advice, with a launch restriction | 6.6 |
| D. Inventory after witness loss | The withheld inventory is the union of all surviving sources, resolved by inclusion; where every record of an item is lost, the inventory cannot be complete | 4.2 (c), D44 |
| E. RB-4 | A timeline showing why a matching rollback above the last recorded head is undetectable, and what is detectable instead | 5.2 |
| F. Serving policy | One authoritative table, SV-1 to SV-12. D39, D27, sections 7.4 and 8 now refer to it | 5.3 |
| G. `superseded_by` | Explained and removed under SIM-3; a writer fault is handled by the epoch procedure | 4.1, 5.1 |
| H. Authenticity | What each kind of evidence can and cannot establish after a compromise; the keep-tightening, reject-loosening rule | 4.2 (b) |
| I. Emergency records | Database, email, monitor, offline and Cloudflare records separated, with what survives a rollback and what is independent | 5.3 |
| J. Legal versus technical | Legal permission, legal requirement, technical readiness and founder acceptance distinguished, with a combination rule | 6.3 |
| K. Review passes | Same-person passes distinguished from independent checks | 8.1 |

The workload analysis of section 7 is unchanged, except references to the serving table.

### 1.3 What revision 4 changes

| Area | Change | Section |
|---|---|---|
| A. Caretaker closure failure (CT-6) | Four outcomes distinguished: attempted, successful, unsuccessful and confirmed whole-service closure. Pass and fail conditions for CT-1 to CT-6. When writes fail, the caretaker cannot close the service, and no fallback exists; the operational response is stated. The safeguard stays BLOCKED as a complete safeguard; partial reliance is a founder decision | 5.5, D27 |
| B. 24-hour automatic closure | A proposed mechanism based on a durable "last successful check" time, evaluated with the database clock at every gate read, so that a failed trigger causes closure rather than preventing it. Staging tests OC-1 to OC-6. **BLOCKED** until they pass; the stale-check alarm path is OPEN | 5.6, SV-2, V-13 |
| C. Emergency withhold list | Location, update path, propagation, caching, confirmation, failure handling and tests. An update is documented to be a new Worker deployment; propagation time is not stated. Submitted, effective and independently confirmed are distinguished. Marked **LIMITED** | 5.7, SV-3 |
| D. Backup manifest and exclusions | A proposed backup-exclusion record that lets verification tell an intentional exclusion from an omission, with restore and inconsistency handling. Tests BX-1 to BX-3. Integrity not proven | 6.6, 6.7 |
| E. Limits of D43 option (6) | Option (6) removes originals only. It is not legal clearance; every other data class keeps its own legal gate | D43, 6.1, 6.3 |
| Found during the consistency review | Version 1.0's gate rule (read once a minute; last value kept up to 20 minutes) was checked and recorded. D55 (a) departs from it; the gate-read interval affects caretaker and automatic closure | D55, 5.1, SV-7 |

### 1.4 What revision 5 changes

| Area | Change | Section |
|---|---|---|
| A. OC-6 gate | One rule everywhere: the automatic closure stays BLOCKED until the stale-check alarm path is decided and OC-1 to OC-6 pass. `last_successful_check_at` is explained as the last consistent check, not the start of an outage, so closure can come earlier than 24 hours after an outage began | 5.6, 9, D39, SV-2 |
| B. Intake and D43 option (6) | Intake step 4 is conditional on the D43 option. Under (6) no original is kept, even after it passes inspection. Handling of working copies, intermediates and provider-side copies is stated, with the limits of deletion | 8.1, 4, 6.1, 6.6 |
| C. Restoration | Recovering an original depends on the D43 option, actual retention, a verified surviving copy and legal permission. Otherwise only facts, metadata and the source reference are recovered. An exclusion record is not proof that an original exists | 6.7 |

The D43 recommendation is unchanged: option (5), with (6) as the fallback.

**Labels.**

| Label | Meaning |
|---|---|
| **Documented** | A provider page says so, as read on 21–22 November 2026 (pages listed in section 9) |
| **Not stated** | Looked for in the provider documentation and not found |
| [A] | An assumption or estimate of this plan, not measured |
| [P] | Has to be observed on the real service before it is relied on |
| **Designed** | Behaviour this plan intends the build to have. It is not demonstrated |
| **Recommendation** | The author's advice. It decides nothing |
| **OPEN** | A founder decision not yet taken |
| **BLOCKED** | Cannot be settled from the available evidence; the evidence needed is named |

**Traceability.** Each recommendation names the issue it answers, in brackets:
- `[V1.0 §14.8]` is a section of Version 1.0;
- `[Audit R-11]` is an audit finding;
- `[Prop DEL-2]` is a correction in the proposal;
- `[Rev H-9]` is a finding in the final review;
- `[Brief]` is a requirement of the founder's brief for this document, for example the 900-minute weekly cap or the deferred scope;
- `[Brief 2]` is a requirement of the founder's correction brief for revision 2;
- `[Brief 3]` is a requirement of the founder's correction brief for revision 3;
- `[Brief 4]` is a requirement of the founder's correction brief for revision 4;
- `[Brief 5]` is a requirement of the founder's correction brief for revision 5.

Where a recommendation is this plan's own operational proposal, it says so.

**Identifiers used here.**
- Simplifications are numbered SIM-1 to SIM-8. They are kept distinct from Version 1.0's stop rules S1 to S9, which this plan also refers to.
- Rollback scenarios are numbered RB-1 to RB-9 (section 5).
- Serving cases are numbered SV-1 to SV-12 (section 5.3). Tests added by this plan: caretaker closure CT-1 to CT-6 (section 5.5); automatic closure OC-1 to OC-6 (section 5.6); emergency list EW-1 to EW-3 (section 5.7); backup exclusions BX-1 to BX-3 (section 6.7).
- New decision identifiers D49 to D55 do not collide with any existing one: Version 1.0 defines D1 to D46, and the proposal added D47 and D48.
- The prefixes SV, CT, OC, EW, BX and Q-L were checked against the four source documents and do not occur there.

**Terminology.** These terms are used with one meaning throughout.

| Term | Meaning in this plan |
|---|---|
| Owner | The founder's role. Holds the Cloudflare account credentials and the Worker secrets, including the public-access switch and the emergency withhold list [V1.0 §16.1, §16.13] |
| Verifier | The role that verifies and publishes notices [V1.0 §16.1]; held by the founder. A paid second reader (D36) is not a system user; the Owner records their check |
| Caretaker | A person the Owner nominates to cover absences, with a narrow dashboard role (D27). Holds no Cloudflare account credential and no Worker secret. Version 1.0's caretaker can only set the pause banner [V1.0 §14.8] |
| Witness | The write-once R2 bucket holding a copy of every register event [V1.0 §16.13] |
| Epoch | A prefix inside the witness (`epoch-e/`). One epoch is active; earlier epochs are sealed and kept (SIM-3) |
| Rollback | The database, or the witness, returning to an earlier state, by a restore, a provider fault or an error |
| Takedown | Withdrawal of a notice, a language version or a file from public serving. Recorded as a register event. Not deletion |
| Deletion | Permanent removal of stored bytes. Deferred in Stage 1 (D43) |
| Register gate | The database row that closes public serving when the register is not trustworthy [V1.0 §16.13] |
| Public-access switch | The Owner-only Worker secret that closes all public serving [V1.0 §16.13]. Only the Owner can set or clear it |
| Caretaker closure | A proposed, separate, close-only flag in the database that also closes all public serving. The caretaker can set it; only the Owner can clear it (section 5.5). Not implemented and not tested |
| Emergency withhold list | The Owner-only Worker secret listing items to withhold regardless of the database [V1.0 §16.13] |

---

## 2. Executive recommendation

The final review found that the register rules have gone through three rounds in which review uncovered new ways to lose a takedown or to close the service for good, and that "the design is not converging" [Rev §1]. It also found that the operating model exceeds what one person can sustain [Rev H-9]. This plan responds by **removing** things from Stage 1, not by adding safeguards. Revision 2 also removes claims this plan cannot support.

**Recommended defaults, all OPEN:**

1. **Do not store personal data of private individuals in Stage 1, and defer permanent deletion.**
   - Documents that are likely to contain such data are excluded from storage (section 6).
   - Legal review runs **in parallel with building**, and a minimum set of legal questions must be answered **before launch** (D14).
   - Takedown stays available; withheld content stays private.
   - Deferral departs from Version 1.0's commitment to delete personal data found after publication [V1.0 §16.8, §16.12]. The exclusion policy makes that case rare; it does not remove it. The founder must accept the departure explicitly or choose D43 (5p).
   - The age-lock deletion design is kept on file and is **not ready** [Rev §2.3].
2. **Keep the indefinite lock on originals** while deletion is deferred (D47 option a), subject to the legal question on indefinite retention [Rev §7].
3. **Founder-led register recovery, with no automatic import in Stage 1** (R-POL). Public serving closes whenever the witness holds a verifying event the database lacks. Non-verifying objects raise an alarm only. This changes revision 1's default, for the reasons in R-POL [Rev C-1, §2.2; Brief].
4. **Coordinate copying through one serialised order, without claiming fencing.** A PostgreSQL lock cannot stop an R2 request already sent. Safety rests instead on create-only slots, event bytes fixed at recording, read-back before effect, and a conditional mark in a fresh transaction. It is completed by a Stage 1 restriction: after any database restore or rollback, the founder starts a new epoch before copying resumes (section 4.1) [Rev C-2, §2.1; Brief 2 A].
5. **A new witness prefix (an "epoch") instead of renumbering slots in place.** This is a candidate design and needs a human security review [Rev §9].
6. **Treat the last-proven-head object as a rollback hint only.** Drop the configuration-check records as evidence [Rev H-1].
7. **Bundle language templates with the app,** with a server flag to withdraw a template version. Withdrawal cannot reach copies already on phones (section 4.3) [Rev §9; Prop PUB-2].
8. **Provisional launch limits: at most 3 new notices a week and 20 open,** with caps on notices without a closing date and on flagged closed notices, published on three fixed days. The estimated normal week is **about 760 minutes including weekends** [A]. **No figure has been measured.** An incident week exceeds 900 minutes. The limits stay provisional until a timed operational exercise (section 7) [Rev H-9; Brief 2 E].
9. **After an unrecoverable register loss, restart with newly collected content only** (D44 b1), the form Version 1.0 and the audit describe. This reverses the proposal's recommendation [Prop REG-6].
10. **One witness, kept in the main account** (D42 A, D46 a), *if* the founder accepts D44 (b1), deferral of deletion and the shared-compromise risk stated in D42 and D46. **This reverses Version 1.0's recommendation of a separate witness account** (D46 c), and it is not equivalent to an isolated witness.
11. **Let the caretaker close the whole public service** when a personal-data takedown cannot otherwise be made effective the same day (D27 option e2). The mechanism is proposed in section 5.5 and is **untested**; nothing relies on it until tests CT-1 to CT-6 pass. Until then, a witness outage while the Owner is unreachable leaves the notice public (section 5.3, SV-4).
12. **Fail closed when the register gate cannot be read** (D55 option a), accepting that a database outage becomes a public outage.

**What this plan does not settle:**
- the legal questions (D14);
- the founder's language ability (D36);
- whether the epoch design is sound;
- whether R2 provides the create-only guarantee on the path the writer will use (D54);
- whether caretaker closure works as proposed (section 5.5, CT-1 to CT-6), and that it cannot work when database writes fail;
- whether the automatic 24-hour closure works (section 5.6, BLOCKED) and how a stopped check is alarmed (OPEN);
- how quickly an emergency-list update takes effect (section 5.7, LIMITED);
- whether backup sets with exclusions can be verified (section 6.7);
- every provider behaviour marked [P];
- whether the workload estimate is realistic.

Version 1.1 should not be written until the prerequisites of section 11 are met.

---

## 3. Founder decision register

Every decision below is **OPEN**. Recommendations are defaults for the founder to accept, change or reject. Where this plan's option letters differ from Version 1.0's for the same decision, the entry says so. Where revision 2 changes a recommended default, the entry says so.

### D14 — Legal requirements, personal data and launch gating

| | Content |
|---|---|
| Question | Which legal and privacy questions must a qualified lawyer answer, and which of them must be answered before launch? The questions are listed in section 6.4 (Q-L1 to Q-L9) |
| Options | (a) Legal review completed before building starts. (b) **Legal review in parallel with building. Public launch stays blocked until the lawyer has identified the legal requirements that apply to each data class and function being launched (at minimum Q-L1 to Q-L5 and Q-L10), and each requirement is satisfied. A data class or function whose answer is unresolved or uncertain stays excluded or blocked; launch may proceed only without it.** (c) Launch with deletion deferred and the assumption recorded, with the review continuing after launch (revision 1's default). **Listed for completeness; it does not meet the launch gate.** (d) Launch without a review. **Does not meet the launch gate** |
| What cannot override the gate | A founder's recorded disagreement with the lawyer, a founder's acceptance of an architectural limitation, and a recommendation in this plan **cannot override an applicable legal obligation**. Revision 2 allowed launch if the founder recorded "an explicit decision against the lawyer's stated position"; **revision 3 removes that exception** [Brief 3 A]. The founder's choices operate only within what the law permits |
| Consequences | (a) Delays building. (b) Building and provider tests proceed; launch waits for answers, and may launch with fewer data classes or functions if some answers stay uncertain. (c) Personal data could be held, and the indefinite lock could make it irremovable, before anyone knows whether that is lawful. (d) Unknown exposure |
| Risks | (b): launch slips if answers are slow; uncertain advice can keep a data class (for example stored originals) out of Stage 1. (c): retention that later proves unlawful, in a locked bucket. (d): unknown |
| Operational burden | Low for the founder; a cost for the lawyer |
| Dependencies | D43, D47, the exclusion policy (section 6.2), DAT-7 retention, the wording used with requesters [V1.0 §16.12] |
| Recommended default | **(b).** **Changed from revision 1, which recommended (c); the override exception of revision 2 is removed in revision 3.** Revision 1 allowed the review to continue in parallel with launch, while also deferring deletion "until the legal review answers". That would let storage start before the questions that govern it were answered [Brief 2 C]. The audit wants the review done before the deletion design is finalised [Audit D14]. The founder still decides whether to commission the review now, what to launch within the legal answers, and how to respond where advice leaves a choice |
| Status | **OPEN** |

### D43 — Permanent deletion strategy for Stage 1

| | Content |
|---|---|
| Question | How, if at all, is a stored file permanently deleted in Stage 1? |
| Options | (0) Version 1.0's manual procedure: an account-wide session credential, the lock lifted. (1) No lock on originals; overwrite with a credential limited to one bucket [Audit C.3 option 1]. (3) The proposal's age-locked originals, overwritten after N days [Prop DEL-2]. (5) **Deferral:** takedown only, with content withheld privately and permanent deletion not built in Stage 1, **combined with the exclusion policy of section 6.2**. (5p) Deferral, except that the corrected deletion design is built before launch **for personal-data documents only**. (6) **Store no originals in Stage 1:** keep only the verified facts, the official source address, and the file's hash and size (this plan's proposal, extending Audit C.3 option 5 to every document; added in revision 3 as the fallback if containment of an exclusion failure cannot be made lawful and safe, section 6.6) |
| Consequences | (0) The audit's largest hazard [Audit R-02, R-04]. (1) No provider protection for originals at any age. (3) Three high defects to fix first [Rev H-5, H-6, H-12], and its central provider behaviours are inferred [Rev §2.3]. (5) No irreversible step in Stage 1. A document whose personal data the exclusion check missed stays held, in a locked bucket and in backups, which departs from §16.8. (5p) Meets §16.8 for personal data; brings the deletion tool, its tests and its provider checks into Stage 1. (6) No original to delete from R2. But no preserved copy exists if the source changes or disappears; rechecks compare against the recorded hash only; verification evidence is weaker; requester data and database backups still need retention answers |
| Limits of option (6) | **Option (6) removes stored originals only. It is not legal clearance, not permission to launch, and not proof that the platform no longer processes personal data** [Brief 4 E]. Other data classes remain, and each launched class and processing function still needs its own legal assessment under section 6.3: data about app users and their profiles, if any; reports, feedback and takedown requests from users; admin audit records; notice text and verified facts, which can name officials or other people; logs, error reports (Sentry), monitoring and notification records; backups of all of these; and any data that later functions introduce. Uncertain classes or functions stay blocked until their requirements are understood and satisfied |
| Risks | (5) A legal deadline that deferral fails; exclusion failures; the §16.8 departure. (3) and (5p) An age lock ending earlier or later than assumed, and markers left unprotected [Rev §2.3]. (0) A lock left lifted; the whole account exposed. (1) A faulty or compromised API overwriting originals |
| Operational burden | (5) the exclusion check at intake (section 8.1). (5p) and (3) a tool, a procedure, about 6 tests and rehearsals. (0) the most |
| Dependencies | D14 (Q-L4 decides whether deferral is lawful at all); D47; PV-A, PV-B, PV-D (for 3 and 5p) |
| Recommended default | **(5) with the exclusion policy, only if the legal answers (Q-L3, Q-L4, Q-L10) permit deferral and the containment procedure of section 6.6, and the founder accepts the §16.8 departure.** **Deferral is not permission to retain personal data indefinitely.** If the lawyer requires erasure within a period, either (5p) is built and technically ready before launch, or (6) is adopted, or the affected document classes stay excluded. The founder's acceptance of the §16.8 departure does not replace legal permission (section 6.3) |
| Status | **OPEN** |

### D47 — Locking strategy for original documents

| | Content |
|---|---|
| Question | How is the originals bucket locked? |
| Options | (a) Indefinite lock (Version 1.0). (b) Lock for N days from upload [Prop D47; an identifier new in the proposal]. (c) No lock |
| Consequences | (a) A faulty or compromised API cannot overwrite or delete originals through S3 (**documented** for S3; **not stated** for the Workers binding [Rev §2.3]). Nothing can be removed without lifting the lock, **including a document later found to contain personal data**. (b) Protection ends after N days, for originals and for deletion markers. (c) Detection only |
| Risks | (a) Indefinite retention of whatever the exclusion check missed; whether that is acceptable is legal question Q-L3. (b) The semantics of an age lock are not documented [Rev M-1] |
| Operational burden | (a) None |
| Dependencies | D43; D14 (Q-L3). Moving to (b) later is a one-time rule change in the dashboard; adding and removing rules in the dashboard is **documented** |
| Recommended default | **(a) while deletion is deferred**, only if the answer to Q-L3 accepts indefinite retention of the stored classes [Rev §7]. If not, (5p) under D43 with (b) |
| Status | **OPEN** |

### R-POL — Automatic register recovery or founder-led recovery

| | Content |
|---|---|
| Question | When the witness holds events the database lacks, does the system act on them automatically, and does public serving stay open? |
| Options | (i-c) **Founder-led, closed.** Whenever the witness holds a **verifying** event the database lacks, public serving closes, and the founder runs the planned recovery or the compromise procedure (section 5). Non-verifying objects raise an alarm and are never used. (i-o) **Founder-led, open** (revision 1's default). Public serving closes only if there is separate rollback evidence: the rollback hint, a Worker instance's memory, or the head the founder's tool recorded at the last backup run. Without it, unexplained events are held with no effect and the service stays open. (ii) The review's **Mode R**: automatic import only when the database demonstrably went backwards, every event is at or below the rollback hint and its chain reaches the hint's hash, the import is small, and no incident flag is set. Anything else falls under **Mode C**: held with no effect, alarm, founder [Rev §2.2]. (iii) The proposal's REG-4 as written, which the review rejected [Rev C-1] |
| Why "verifying" matters | In normal operation an event is recorded in the database before it is copied. The witness therefore never holds a verifying event the database lacks, except after a database rollback or a forgery by a holder of the witness key [design]. The key is a Worker secret, so a forger can already serve or close anything |
| Consequences | (i-c) A rollback whose other evidence is missing still closes the service. A key holder can force a closure, which they could already do. (i-o) A rollback whose rollback hint is unavailable (for example during a full R2 outage) leaves rolled-back takedowns publicly served until the founder acts: detected, not prevented. (ii) Higher availability; a new automated path whose signals are partly written by the API |
| Risks | (i-c) More closures; each needs the founder. (i-o) Serving content whose takedown was rolled back. (ii) A compromised Worker can forge the signals, though at most to cause unwanted withholding [Rev §2.2]; more edge cases in a design that has not converged |
| Operational burden | (i-c) and (i-o) 1–3 hours per recovery, the review's estimate for a restore by the planned procedure [Rev §2.4]. (ii) Building and validating two modes |
| Dependencies | D39; D27 (caretaker); the 72-hour statement; the rollback hint (section 5) |
| Recommended default | **(i-c) for Stage 1.** **Changed from revision 1, which recommended (i-o).** Revision 1's cross-check worried that one forged event could close the service. On re-examination, forging a verifying event needs the witness key, whose holder can already close the service. Keeping the service open, on the other hand, contradicts the design goal in section 5 [Brief 2 B]. A valid hash chain is not authority [Rev C-1]; the brief defers recovery automation that cannot be safely validated. **The review advised (ii)** "if the founder accepts its added mechanism" [Rev §7] |
| Status | **OPEN** |

### D44 — Restart after an unrecoverable register loss

| | Content |
|---|---|
| Question | If the register can never be proven complete, may a public service resume? |
| Options | (a) Never (Version 1.0's recommendation). (b1) Restart with **newly collected content only**: everything that existed before the loss stays withheld for good, identified by notice identifier and content hash (the wording of Version 1.0 and the audit). (b2) Restart with earlier content re-verified one item at a time, after searching every surviving source for a takedown that names it (the proposal's REG-6, which the proposal recommended) |
| Consequences | (a) One lost account or one unresolved fault ends the product. (b1) Old notices are lost to the public; most will have expired by then [A]. (b2) Old content can return, after slow work |
| Risks | (b1) **Low, not nil**: a byte-identical document is recognised by its hash, but a re-scanned or re-issued file, or one under a new notice identifier, is not. The withheld inventory covers only items found in some surviving source; an item with no surviving record cannot be recognised at all (section 4.2 c). (b2) A document taken down before the loss could reappear if no surviving copy records the takedown |
| Operational burden | (b1) Rebuilding from new collection at the normal publishing rate. (b2) 1–2 weeks of operations capacity [Rev §2.4] |
| Dependencies | D42 and D46: a defined restart lowers what is at stake in a single witness |
| Recommended default | **(b1)**: safest, simplest, least work [Audit D44; V1.0 §23]. The review asked for both forms to be offered [Rev M-15]. **This reverses the proposal's recommendation (b2)** |
| Status | **OPEN** |

### D42 and D46 — Witness count and account separation

| | Content |
|---|---|
| Question | How many witnesses, and in which Cloudflare account? |
| Options | D42: A one witness; B1 two copies in two Cloudflare accounts; B2 two copies with two providers; C one witness with a non-blocking mirror. D46: (a) main account; (b) second account, same sign-in; (c) second account, separate sign-in (**Version 1.0's recommendation** [V1.0 §16.13, §23]); (d) second provider |
| Trade-off of A with (a) | **Simpler administration:** no new account, sign-in or credentials to keep alive. **Shared compromise:** whoever holds a main-account administrator credential, or an API token with enough account or R2 permission, can lift the witness lock and alter or delete the witness, and can also alter the database, the Worker and its secrets. Witness and operational data fall together. **Loss of separation:** the witness stops being evidence independent of the system it checks; it still detects faults and rollbacks inside the database, but not tampering by an account administrator. **It is not equivalent to an isolated witness account** |
| Consequences | A with (a): the witness is lost with the main account, leading to D44. A with (c): expected to survive loss of the main account [P: PV-15, PV-16]; a rarely used sign-in to keep alive. B1: not independent of the provider or the Worker [Audit R-16]. B2: the most work |
| Risks | (a): tampering by a main-account administrator, and loss with the account. (c): isolation unproven; a suspended witness account stops takedowns |
| Operational burden | (a) none. (c) four more credentials and a quarterly check [Prop D46] |
| Dependencies | D43 (no account-wide credential in routine use while deletion is deferred); D44; PV-15 and PV-16 |
| Recommended default | **Record both outcomes now** [Rev H-7]. If the founder accepts D44 (b1), D43 (5) and the shared-compromise risk: **A with (a)**, simplest, with B2 or (c) as a Stage 2 hardening step. **This reverses Version 1.0's (c).** If the founder wants the witness to survive the loss or compromise of the main account: A with (c), after PV-15 and PV-16 pass |
| Status | **OPEN** |

### D39 and D48 — Witness outage behaviour and check frequency

| | Content |
|---|---|
| Question | D39: does public serving continue while the witness cannot be read or written? D48: how often does the register check run? |
| Options | D39: (a) close after 20 minutes (Version 1.0); (b) keep serving while the rollback hint can be read, and close when it shows a rollback; (c) keep serving up to H hours, then close. D48: every 5, 15 or 60 minutes |
| Letters | Version 1.0 has only (a) close and (b) keep serving. The proposal redefined (b) and added (c). This plan's recommendation combines the proposal's (b) and (c) |
| Scope | D39 covers **ordinary witness unavailability** only. Suspected compromise, unrecoverable inconsistency and a known takedown that cannot be recorded each have their own rule in the serving table of section 5.3 |
| Consequences | Takedowns already in force stay enforced in the database during a witness outage. **New takedowns cannot take effect through the register** until the witness returns; what happens instead is set by section 5.3 (SV-3 to SV-6). The exposure is a database rollback during the outage (RB-2). D48 sets how long a rollback goes unnoticed, and part of the cost |
| Risks | D39 (a): a total outage until the founder acts. (b): the hint is lost in a full R2 outage [Rev §2.4]. (c): bounded. D48: a shorter interval keeps the database awake longer |
| Operational burden | Low for all |
| Dependencies | R-POL; D27; monitoring requests must not read the database [Rev M-10] |
| Recommended default | **Keep serving while the witness cannot be read, closing at once if the rollback hint or a Worker instance's memory shows a rollback, and closing in any case no later than H = 24 hours [A] after the last successful register check, which can be earlier than 24 hours after the outage began.** The closure mechanism is proposed in section 5.6 and is **BLOCKED** until the stale-check alarm path is decided and OC-1 to OC-6 pass. D48: **15 minutes** [A]; the check also refreshes the "last successful check" time that the 24-hour closure counts from. Neon is about US$11–15 a month at this cadence only if monitoring does not read the database; otherwise about US$19 [Prop §9; Rev M-10] |
| Status | **OPEN** |

### D27 — Publishing limits, caretaker permissions and workload

| | Content |
|---|---|
| Question | How many notices, who covers absences, and what may that person do, including during a witness outage? |
| Limit options | (a) Version 1.0's 2 a day, 10 a week, 80 open; (b) the proposal's 1 a day, 4 a week, 30 open; (c) **at most 3 a week, 20 open, of which at most 5 without a closing date, and at most 5 closed notices flagged for later-stage rechecks at any time; published on three fixed days** (this plan's proposal) |
| Caretaker options | (e0) No caretaker. (e1) Pause banner, takedown and correction marker; takedowns take effect only while the witness can be written (revision 1's recommendation). (e2) As (e1), **plus caretaker closure** of the whole public service: a close-only database flag, separate from the Owner's public-access switch (section 5.5). Reopening is Owner-only. **Proposed and untested; not relied on until CT-1 to CT-6 pass.** (e3) As (e1), plus a per-notice hold that takes effect without the witness and is copied when the witness returns |
| Second alarm contact | Yes or no |
| Consequences | Limits (a) and (b) exceed 900 minutes a week once every duty is counted (section 7). (c) fits, on unmeasured estimates. Caretaker (e1): during a witness outage with the Owner unreachable, **a new takedown cannot be made effective; the notice stays public** until the Owner acts or the witness returns. (e2): the caretaker can stop server-side serving of everything at once. Phones keep copies already stored. (e3): per-notice, but it relaxes copy-before-effect: a hold lost in a database rollback would reappear unless reconciled from the Owner's mailbox |
| Risks | Fewer notices at launch. (e2) and (e3): a second person holds a narrow power; a stolen caretaker sign-in can close the service, which raises an alarm. (e3): more mechanism, and a new rollback case |
| Operational burden | (c) about 760 minutes a week [A]. (e2) adds one dashboard control and a drill |
| Dependencies | D36 (time per notice); D39; the serving table (section 5.3). Requirement R2 (all major categories) is kept. **The review proposed "high-impact only" [Rev H-9]; this plan keeps all categories and limits counts instead, because high-impact only would depart from R2** |
| Recommended default | **Limits (c), provisional until the operational exercise of section 7.5. Caretaker (e2), with a second alarm contact** [Rev H-8, H-9, M-5; Brief 2 D]. Serving behaviour is set by section 5.3. **Until caretaker closure is established (section 5.5), (e2) behaves as (e1)** for planning purposes. Under (e0), (e1), or (e2) before it is established, the founder must accept explicitly that the S2 same-day target cannot be met during a witness outage while the Owner is unreachable (SV-4, SV-5). **Even when established, (e2) cannot close the service when database writes fail (section 5.5, CT-6).** Whether to rely on it as a partial safeguard is part of this decision |
| Status | **OPEN** |

### D24 — Backup recovery point

| | Content |
|---|---|
| Question | How much data entry may be lost after the Neon project or account is lost? |
| Options | (a) Weekly backup set only: up to 7 days [Prop OPR-3]. (b) **A scripted backup after each publishing day:** up to about 3 days (this plan's proposal). (c) Version 1.0's backup on every day with changes |
| Consequences | Neon's point-in-time restore (up to 7 days on the Launch plan, if configured [V1.0 §17.8]) covers mistakes inside Neon, not loss of the Neon project, because it lives inside it [Rev §2.4]. Every restore is a rollback for the register (section 5) |
| Risks | (a) up to a week of re-entry. (b) up to about 3 days of re-entry; a missed run is noticed only through stop rule S7. (c) the highest daily burden and the easiest to skip [Audit R-11] |
| Operational burden | (a) about 15 minutes a week. (b) about 30 minutes a week [A]. (c) the most |
| Dependencies | D27 (publishing days); the weekly register proof; S7's threshold, recommended at 4 days for (b) [A] |
| Recommended default | **(b)**. The review asked the founder to "accept explicitly, or keep more frequent backups" [Rev §7]; (b) is the more frequent option and fits the budget |
| Status | **OPEN** |

### D36 and D18 — Language verification and backup isolation

| | Content |
|---|---|
| Question | D36: who verifies Bengali, Hindi and English? D18: where are backups kept away from the main account? |
| Options | D36: (a) the founder verifies all three; (b) the founder plus a paid second reader for any language the founder cannot verify; (c) Version 1.0's exception to requirement R5. D18: (a) the founder's computer and one drive; (b) two encrypted drives, one kept away from home, swapped monthly; (c) or (d) an encrypted copy in a second account or at a second provider |
| Letters | D36: this plan's (c) is Version 1.0's D36 (b); (a) and (b) are new. D18: this plan's (b) is not Version 1.0's D18 (b), which was a second provider from Stage 2 |
| Consequences | D36 (a) depends on ability the founder has not yet stated [Audit R-09]. (b) costs per notice and adds turnaround time. (c) departs from R5. D18 (b) survives the loss of home and computer without a new account |
| Risks | D36: mistranslated facts. D18 (b): the off-site copy can be up to a month old |
| Operational burden | D36: 45–70 minutes per notice in total [V1.0 §14.8], 60 assumed here, of which 30 for the three languages [A, not validated]. D18 (b): a monthly swap |
| Dependencies | D27; bundled templates (SIM-7); the operational exercise (section 7.5) |
| Recommended default | **D36: the founder states ability per language and runs a timed trial on real notices with an independent reader; then (a) if the trial supports it, otherwise (b).** **D18: (b)** [Audit R-30; Prop D18] |
| Status | **OPEN** |

### D54 — Witness storage path if the required guarantee cannot be established on R2

| | Content |
|---|---|
| Question | If the provider checks do not establish the guarantee the witness needs (section 9, V-3), how is the witness written? |
| Required guarantee | On the exact path the writer uses: (1) a create-only write to an existing key is refused, atomically under concurrent attempts, and leaves the stored bytes unchanged; (2) the retention lock refuses overwrite and delete; (3) a write is visible to an immediate read-back |
| Options | (a) Use the S3 interface from the Worker, signing requests in the Worker, if the S3 path passes and the binding does not. (b) A different storage service for the witness, **only if it passes the same three tests**; no other provider is assumed to provide this. (c) No external witness in Stage 1: the register lives in the database and backups only, and the design goal of section 5 is not met; launch would then depend on D44 and on backups. (d) Keep D42's mirror idea (C) as detection only |
| Consequences | (a) More CPU per write [V-15]. (b) A second provider, account and credentials. (c) Simplest; a database rollback could silently undo takedowns made after the last backup run. (d) Detection without prevention |
| Recommended default | **None yet. BLOCKED on PV-1, PV-2 and PV-16.** Decide after the tests [Brief 2 §4 V-3] |
| Status | **OPEN** |

### D55 — Public serving when the register gate cannot be read

New in revision 3. The identifier was checked against Version 1.0 (D1–D46), the proposal (D47, D48) and this plan (D49–D54).

| | Content |
|---|---|
| Question | When the Worker cannot read the register gate or the caretaker-closure flag (database unavailable, or the read fails), does public serving stop? |
| Version 1.0's rule (checked in revision 4) | Each Worker instance reads the gate row at most once a minute. If the database cannot be reached, an instance keeps using the value it last read until that value is 20 minutes old, then treats the gate as closed [V1.0 §16.13, "The order of checks in the Worker"]. Revision 3 described this as still to be checked |
| Options | (a) **Fail closed at once:** refuse public serving as soon as a gate read fails. (b) **Version 1.0's rule:** keep the last value read for up to M = 20 minutes, then refuse. (c) Keep serving without limit. **Separately, gate-read interval:** at most once a minute per instance (Version 1.0), or on every request |
| Consequences of the interval | Once a minute: a caretaker closure, or the automatic closure of section 5.6, reaches each instance within about a minute [A]. Every request: faster, at the cost of more database queries and compute [A] |
| Consequences | (a) Every database outage is a full public outage. It is designed so that a database failure does not bypass a takedown or closure [untested: CT-3, CT-4]. Caretaker closure is coherent: if the caretaker cannot write the flag because the database is down, the service is already closed (except the partial-failure case, CT-6). (b) Better availability. For up to 20 minutes, a closure set just before the outage may not reach an instance that last read the gate before it was set. (c) Takedowns and closures can be bypassed for as long as the database is down |
| Risks | (a) Outages from Neon or Hyperdrive faults; exhausting the database plan's compute allowance would close the service [A]. (b) and (c) Serving content that should be withheld |
| Operational burden | Low for all; (a) may cause more alarms |
| Dependencies | SV-7, SV-8; section 5.5; V-7; CT-3, CT-4 |
| Recommended default | **(a), with the once-a-minute interval of Version 1.0** [Brief 3 B, F; Brief 2 D]. **(a) departs from Version 1.0's 20-minute rule**, which revision 3 had not recorded |
| Status | **OPEN** |

**Further decisions given an identifier here, all OPEN** [Rev M-12, §7, H-10]:

- **D49 — S1 and S2 targets.** Restate them as: S1 within 24 hours; S2 the same day for personal data and within 2 working days for other takedowns; each applies while the Owner or a caretaker is available. During a witness outage the same-day target applies only if the Owner is reachable (SV-3), or once caretaker closure is established (section 5.5; SV-4).
- **D50 — Whole-disk encryption** on the founder's computer and both drives [Prop DEL-4].
- **D51 — Background sync in the app** [Prop PUB-5].
- **D52 — The longest accepted window** in which a changed notice can go unnoticed, per category [Prop PUB-3].
- **D53 — Where the backup private key is kept** [Prop DAT-6].
- The proposal's **REG-3 human gate** (an Owner authorisation on evidence written by the Worker) is **removed** by SIM-6, so it needs no identifier.

---

## 4. Simplified Stage 1 architecture

**The technology stack is unchanged** [V1.0 §6]. **The Stage 1 scope of Version 1.0 §7.5 and §7.6 changes:**
- permanent deletion is deferred, and documents likely to contain personal data are not stored;
- the witness may move into the main account (D46);
- automatic recovery paths are not built.

Each simplification is a **proposal, not a proven solution**.

| # | Simplification | What it removes | What remains | Risk it reduces | New risk or limitation | Provider test or human review needed |
|---|---|---|---|---|---|---|
| SIM-1 | **Defer permanent deletion** and exclude personal-data documents from storage (section 6) | The deletion tool, the start event, the after-restore rule, break-glass, PV-A, PV-B and PV-D in the first checks, about 19 MD tests, every irreversible step in Stage 1 | Takedown; private withholding; backups; the deletion design on file, not ready | Irreversible mistakes; exposure during a deletion; review findings H-5, H-6, H-11, H-12 | A legal deadline may be missed. A document the exclusion check missed stays held indefinitely, in R2, in the local folder and in every new backup set, contrary to §16.8 unless the founder accepts it (D43) | Legal review (D14), before launch. No provider test while deferred |
| SIM-2 | **One serialised copy order** (section 4.1). The writer copies the lowest uncopied event, create-only, with the bytes stored at recording time, and marks it copied in a fresh transaction only if event n−1 is copied and nothing has changed | Several independent copy paths; the proposal's "copy lease" with a fencing token [Rev §2.1 a1, b1, d1] | Copy before effect; create-only writes; read-back | Relying on a database lease to fence R2 [Rev C-2]; writers sending different bytes | **It is coordination, not fencing.** A stale writer's request can still land after it has lost its place. Safety then depends on V-1 to V-3 and on the epoch restriction. A stuck writer stops all copying (`UNAVAILABLE`, with an alarm) | Concurrency test on staging (V-1, V-3); review of section 4.1 |
| SIM-3 | **A new witness prefix (epoch) instead of renumbering** (section 4.2). Event numbers never change; a new epoch's first object (its "genesis") seals the previous epoch at its last valid event | Renumbering in place; superseded-number records; voiding of single slots; the rollback-across-renumbering failure [Rev C-2]; junk at future slots [Rev M-8] | The hash chain, continued across epochs; the bucket lock over the whole witness | A stale write into a renumbered slot; permanent `BROKEN` after a restore to before a renumbering | A new design. A restore to before an epoch change must be recognised by listing the witness, not by trusting the database. One more concept for the founder | **Human security review required before adoption**; a staging test of a restore across an epoch change |
| SIM-4 | **No automatic register import in Stage 1** (R-POL option i-c) | The `api` import function, automatic reopening, the head-hash cache key, Mode R and Mode C logic | The gate; warm-instance memory; the planned recovery procedure (section 5) | Automatic withholding by forged events [Rev C-1]; the privilege change for `api` [Prop REG-4] | An outage after any detected rollback, until the founder acts | A drill of the planned recovery in the launch gate |
| SIM-5 | **The last-proven-head object as a rollback hint only.** Renamed; advanced after the copy is confirmed and before the enforcing transaction commits [Rev H-1, §2.2]; never called independent evidence; never used to clear `BROKEN` | Claims of independence and of "never lowered"; its use as evidence [Rev H-1] | A cheap signal that closes the gate early on a rollback | Overclaiming; decisions taken on API-written evidence | Lost in a full R2 outage; worthless against a compromised Worker | Staging: compare-and-swap under concurrency (V-12) |
| SIM-6 | **Configuration-check records are not used as evidence.** The configuration check stays as an alarm | The records in the status bucket; the proposal's evidence-based exit and its human gate | The configuration check and alarm. The exit from `BROKEN` uses the provider's audit log, if it records R2 lock changes [P], and heads recorded by the founder's tool at backup runs [Rev H-1]; otherwise D44 | Evidence that the Worker it checks can fabricate or delete [Rev H-1] | Fewer exits from `BROKEN` | Check whether audit logs record an R2 lock change (V-9) |
| SIM-7 | **Bundle language templates with the app**, with a server flag to withdraw a template version (section 4.3) | A template entity in the database, with privileges, immutability and a fetch path [Rev §9] | Verified templates; per-notice language verification; withdrawal by flag for apps that check it | Building and securing a new server-side entity | A corrected template needs an app release. Withdrawal reaches only apps that are online and new enough; it never erases what phones already hold | None (the app's own code) |
| SIM-8 | **Lower launch limits, with operational changes** (section 7) | Unsustainable daily load [Rev H-9] | All categories (R2); three verified languages (R5); rechecks; the daily inbox | Burnout; rubber-stamped rechecks [Audit R-11] | Fewer notices at launch. The estimate is unmeasured | A timed operational exercise (section 7.5) |

**Stage 1 components, if every simplification were adopted:**
- the Worker (public API and admin API), with its own response cache behind the gate, as in Version 1.0 §10.5 and §16.13;
- one scheduled trigger; Neon through Hyperdrive; R2;
- under D43 (5), the originals bucket, indefinitely locked, holding only documents that pass the exclusion check; under D43 (6), no originals bucket contents;
- one register witness bucket, with one copy order and epochs;
- the status bucket (rollback hint);
- the backup bucket, with age locks by prefix (V-17);
- Cloudflare Access;
- the Android app, with bundled templates;
- the founder's tool;
- two encrypted drives;
- the uptime monitor and Sentry.

**Removed against the proposal:**
- the deletion machinery and break-glass;
- automatic import;
- the copy lease;
- superseded-number records;
- configuration records used as evidence;
- server-side templates.

### 4.1 Copy path: what the single-writer rule does and does not provide

**The problem** [Brief 2 A; Rev C-2]. Revision 1 described one writer holding the PostgreSQL head-row lock while it wrote to R2. The R2 request is outside the database transaction. A Worker can send the request and then pause, be evicted, or lose its database connection. Its transaction then ends and its lock is released, but **the request it already sent can still reach R2 later**. R2 does not check any database lock or token. **A PostgreSQL lock therefore cannot fence R2.**

**Revised design.** Safety is placed where it can be checked, and the lock is used only to avoid duplicate work.

| Step | What the writer does | If the Worker pauses, is evicted or loses its connection at this step |
|---|---|---|
| C1. Claim | In a short transaction: read the active epoch `e`, the copy-enabled flag and the lowest uncopied event `n`, with its stored canonical bytes and hash. Stop if copying is disabled. Commit. No lock is held after this | Nothing has happened. Another writer may claim the same `n` |
| C2. Write | Send `PutObject` for `epoch-e/seq-n` with `If-None-Match: *`, carrying exactly the stored bytes, through the path that passed V-1 to V-3 | The request may still arrive at any later time [V-20: no bound is documented]. It carries the bytes the database held for `n` at C1 |
| C3. Read back | `GET epoch-e/seq-n` and compare with the stored bytes. A success, or a 412 whose read-back equals the stored bytes, counts as written. A 412 or read-back with **different** bytes stops copying and raises an alarm (spoiled slot or compromise signal) | Nothing is marked. The next writer repeats C1 to C3 for the same `n`, harmlessly if the bytes match |
| C4. Mark | In a new transaction, lock the head row and check that: the active epoch is still `e`; copying is enabled; event `n`'s stored hash is unchanged; event `n−1` is marked copied. Only then mark `n` copied. Otherwise mark nothing and report | The transaction aborts and nothing is marked. A later writer repeats the step |
| C5. Effect | The takedown or other change takes effect only after `n` is marked copied (copy before effect) [V1.0 §16.13] | No effect until a writer completes C4 |

**What a stale writer can and cannot do,** if V-1 to V-3 hold on the path used:
- **It cannot overwrite a slot** that already holds an object. The create-only condition and the bucket lock refuse it.
- **It cannot mark an event copied** in an epoch that has changed, or for an event whose stored bytes have changed. C4 rechecks both in a fresh transaction.
- **It can fill an empty slot `n` in the epoch it read at C1, with the bytes the database held for `n` at that moment.** Those bytes are correct unless the database's bytes for `n` changed after C1. That happens only after a database restore or a rollback. This plan allows no repair that changes a stored event's bytes (section 5.1, wrong-bytes row and note).
- If that happens and the stale bytes land first, the next correct writer gets a 412 with different bytes and stops copying. **The case is detected, not prevented.** The new event does not take effect, so this is not a silent loss. It does stop new takedowns, which then need the emergency list or a caretaker closure (section 5.3).

**Stage 1 operating restriction** (this plan's proposal) [Brief 2 A]:
- After any database restore and any detected rollback, copying stays disabled until the Owner has started a new epoch (section 4.2).
- Stale requests from before the change carry the old epoch in their key. If they land, they land in a sealed epoch, where they are listed for the founder's review and never used automatically.
- Inside the active epoch, a stale writer can then only write bytes that still match the database.

**What the restriction does not remove:**
- A rollback that is **not detected** (RB-4) is not followed by a new epoch. Collisions are then still detected by C3, at a cost in availability.
- A compromised Worker holds the witness key and can write anything into any empty slot.
- The restriction depends on the founder following the procedure.
- If V-1 to V-3 fail on every path, none of this holds (D54).

**Verdict.** The design provides **best-effort single-writer coordination**, plus create-only slots and conditional marking. It does **not** provide strict fencing: a stale writer can still affect the active epoch by filling an empty slot, and the design detects rather than prevents the harmful case. The claim that "a stale writer cannot affect the active epoch" is made only under the restriction above, and only if V-1 to V-3 hold. It is **unproven** until the human review and the staging tests of section 9.

### 4.2 Epoch recovery sequences (SIM-3)

Event numbers come from the database and never change. Slot keys are `epoch-e/seq-n`. Each epoch after the first begins with a genesis object (`epoch-(e+1)/genesis`) recording:
- the sealed epoch `e`;
- its last valid contiguous event `L` and that event's hash;
- the numbers and hashes of database events not yet copied;
- the reason for the change;
- the hash of the repudiated-events list.

The chain of events continues across epochs through `L`'s hash. **Every step marked "unproven" depends on the human review.**

**(a) Spoiled slot** (a 412 or read-back with different bytes, and no sign of compromise):
1. Copying stops automatically (`UNAVAILABLE`), with an alarm. Takedowns already in force stay enforced. New takedowns follow the serving table (section 5.3).
2. The Owner inspects the slot.
   - If it holds a verifying event the database lacks, this is a rollback (RB-1); follow the planned recovery in section 5.2.
   - If it holds an unknown verifying event, follow (b).
   - If it holds a non-verifying object, continue here.
3. The Owner disables copying and starts epoch `e+1`. The Worker writes the genesis object, create-only, and reads it back.
4. In one transaction, conditioned on the head the Owner saw, the database records the active epoch `e+1`. The rollback hint is updated to `e+1`.
5. Copying is re-enabled. Events after `L` are copied into `epoch-(e+1)/` under their own numbers.
6. The old epoch stays locked and untouched (old epoch preservation, below).

**(b) Suspected compromise** (an unknown verifying event, a deletion-kind event while deletion is deferred, or other signs) [Rev H-13]:
1. Public serving closes (R-POL i-c). The Owner sets the incident flag. Copying is disabled.
2. Redeploy the Worker from clean source. Rotate every Worker secret, the deployment credential and every R2 credential. Issue a new witness key.
3. Review each event after the last event the Owner can confirm as genuine. Check it against the evidence in the authenticity table below. **A valid hash chain is not proof of authenticity** [Rev C-1]: it shows only that someone holding the key wrote the events in that order.
4. Start epoch `e+1`, sealed at the last confirmed event. The genesis object is written under the new key and names the repudiated events.
5. Import into the database, through the founder's tool, the events it lacks that the founder confirms or that the rule below keeps. Repudiated events are never applied. If a forged event had taken effect (for example, a forged takedown withheld a genuine notice), the Owner reverses it with a new recorded event.
6. Record the repudiated events in the repudiated-events list (number and hash), kept in the database, in backup sets and in the offline mirror, and honoured by recovery and proofs. The list is unsigned in Stage 1 (section 5.2).
7. Reopen only under the conditions of section 5.4.

**What evidence can and cannot establish after a suspected compromise** [Brief 3 H]:

| Evidence | Shows the event existed? | Shows an authorised person requested it? | Shows it was genuine (intended by an authorised person)? | Shows it was not forged with a compromised credential? |
|---|---|---|---|---|
| Witness object with a valid chain and witness-key check | Yes, in the witness | No | No | No: a key holder could have written it |
| Database event and audit row | Yes, in the database | It names the role the Worker recorded | No | No: a compromised Worker writes these too |
| Cloudflare Access sign-in records, if available on the plan [P] | No: they record sign-ins, not actions | They show that an identity signed in at a time | No | Partly: an action at a time with no matching sign-in is suspicious. A stolen session would still match |
| A takedown or problem report in the mailbox | It shows a request was made | Public requests are not authorised persons; the Verifier's decision is the authorisation | No | No |
| The founder's own memory and notes | Only for the founder's own actions | Yes, for the founder's own actions | Yes, for the founder's own actions | Yes, for the founder's own actions |
| The caretaker's emails to the Owner | They show the caretaker reported an action | Yes, as reported by the caretaker | As far as the caretaker's report is trusted | Only if the caretaker's mail account was not also compromised |
| Backup sets and tool-recorded heads from before the suspected window | Yes, for events before the window | No | They predate the compromise, if its start is known | Only if the window's start is known; **it often is not** |

**Consequence: Stage 1 cannot establish the authenticity of events recorded during the suspected window, other than the founder's own.** The rule for recovery is to keep tightening and reject loosening:
- an unconfirmed **tightening** event (a takedown or withholding) stays in force, because wrongly withholding a genuine notice is reversible;
- an unconfirmed **loosening** event (a reversal of a takedown) is repudiated;
- any deletion-kind event is repudiated while deletion is deferred.

Notices published or changed during the window are re-verified against their originals before reopening (section 5.4 condition 9). The founder records which events were kept or repudiated by this rule rather than confirmed. **Reopening is therefore possible without proving authenticity. The cost is that some genuine notices may stay withheld until the founder reviews them.**

**(c) Lost or unavailable witness:**
- *Temporarily unavailable:* no epoch change. Serving follows D39 and section 5.3. When the witness returns, the check runs. If it is consistent, the state returns to `COMPLETE`. If not, follow (a) or section 5.2.
- *Permanently lost* (the bucket or the account is gone): `BROKEN`, closed. Completeness cannot be proven. The evidence path is the provider's audit log, if it records the change [V-9], with the heads the founder's tool recorded. Otherwise D44.
  - Under D44 (b1), the Owner creates a new witness bucket with its lock (a provider action). Epoch 1 of the new witness records the **withheld inventory**: the identifiers and content hashes of everything withheld for good, built as described below.
  - **Unproven:** whether the audit log can establish anything (V-9).

**Where the withheld inventory comes from** [Brief 3 D]. D44 (b1) withholds **everything that existed before the loss**, not only what was taken down. The inventory therefore has to list what existed; it does not need to know which items were taken down.

| Source | What it can contribute | Limits |
|---|---|---|
| The locked originals bucket (listing) | Every original ever stored, by key and hash. Objects cannot be deleted while the indefinite lock holds (D47 a), so this is the most complete source for stored files | Lost with the main account under D46 (a). Holds nothing for excluded classes or under D43 (6) |
| The current database | Every notice, version and file it still holds | May itself have rolled back (RB-4) |
| Backup sets (R2 backup bucket, both drives) | The database at each backup run | Nothing after the last readable set |
| Tool-recorded heads | Event numbers and hashes at each backup run | Not content: they show that events existed, not which notices they named |
| Emergency list | Items the Owner withheld outside the database | Only those items |
| Mailbox and request logs | Notices named in takedown, correction and problem reports | Only items someone wrote about |
| Offline mirror and any other surviving register evidence | Whatever it holds | As held |

**Rules:**
1. **No single source is authoritative.** The inventory is the **union** of every readable source.
2. **Incomplete or conflicting sources are resolved by inclusion:** anything any source lists is withheld. Each entry records which sources list it. The founder never drops an entry because another source omits it.
3. **A complete historical inventory can be reconstructed only for items that appear in at least one surviving source.** It is close to complete for stored originals while the originals bucket survives. **When every surviving record of an item or event has been lost, a complete historical inventory cannot be reconstructed**, and this plan does not claim one.
4. **If the database and the witness had both rolled back to the same earlier state (RB-4) before the loss,** items added after that state are known only from the originals bucket listing, the mailbox, request logs or the offline mirror, where present.
5. **Can D44 (b1) still be applied safely?** It can be applied. Its protection reaches only items in the inventory. An item that was taken down before the loss and has left no trace in any source could be collected again and published as new. That is the residual risk of (b1), stated in D44.

**(d) New epoch creation:** always started by the Owner, never automatically. The genesis object is create-only and read back. The database switch to the new epoch is conditional on the head the Owner saw.

**(e) Old epoch preservation:**
- The bucket lock rule covers the whole witness prefix, so sealed epochs stay locked. Lock rules by prefix are **documented**; whether they apply on the binding path is not (V-3).
- Objects that appear in a sealed epoch after `L` are listed at every check and kept for review. They are **never used automatically and never silently ignored.**

**(f) Database reconciliation,** before reopening:
- every event the database marks copied exists, with identical bytes, in the epoch the genesis objects assign;
- every verifying event the witness holds and the database lacks has been imported by the founder after checking it, or repudiated;
- the emergency list has been compared;
- the mailbox and request log since the restore point have been checked.

**(g) Reopening:** the conditions of section 5.4.

**Unproven parts of SIM-3:**
- **A restore to before an epoch change:** the database then names an old epoch. The check must find the newest epoch by listing the witness, not by reading the database, and treat the difference as a rollback (`BEHIND`). Stale writes made before the check runs land in the sealed epoch and are reviewed.
- The genesis object is written by the Worker. A compromised key can forge it, which is why (b) rotates the key first.
- No staging test has been run.

### 4.3 Template withdrawal effects (SIM-7)

Bundled templates are fixed phrases in each language, filled with a notice's verified facts in the app. The server flag lists withdrawn template versions. An app that knows a version is withdrawn stops using it and shows the fallback: "Explanation withdrawn; please read the official notice", with the official link.

| Who | Effect of a withdrawal |
|---|---|
| Online users on a current app version | Applied at the next sync, when the app next opens. Not instantaneous |
| Users on older app versions | Applied only if that version already contains the flag check. Versions without it keep showing the withdrawn wording. A minimum supported version can be announced; a forced update is not assumed [A] |
| Offline users | No effect until they connect. Stored notices show "may be out of date" after 3 days without a sync (section 8) |
| Previously saved notices | Re-rendered with the fallback at the next sync on a current app version |
| Anything already shown | Screenshots, shared text and notifications already delivered cannot be recalled |

**Server-side withdrawal cannot erase content already downloaded or stored on a phone.** For a serious error in one notice, the server can also withhold that notice's language version [V1.0 §14.4], with the same reach and the same limits.

---

## 5. Register and recovery policy

**Design goal** [V1.0 §16.13]: a known takedown must not silently reappear after a database restore. While deletion is deferred, Stage 1 has no deletion events.

**This plan does not meet that goal unconditionally.** It meets it in the scenarios below marked detected and recoverable. It **cannot** meet it in RB-3, RB-4 and RB-8. Nothing in this document should be read as protection against a scenario that it says may be undetectable [Brief 2 B].

### 5.1 Rules

| Element | Proposed Stage 1 rule | Source |
|---|---|---|
| Recording | An event is recorded in PostgreSQL with its sequence number, chain hash **and canonical bytes**, all fixed at recording | Rev C-2 |
| Copying | Steps C1 to C5 of section 4.1 | Rev C-2, §2.1 a1 |
| Effect | Only after the event is marked copied (copy before effect) | V1.0 §16.13 |
| Bad write (spoiled slot) | Copying stops; state `UNAVAILABLE`; alarm; serving per section 5.3; epoch procedure 4.2 (a) | Rev §9 |
| A faulty writer puts wrong bytes in witness slot `n` but the event is marked copied (a writer bug), and it is enforced | The database holds the correct bytes, so the check finds a copied event the witness lacks: `BROKEN`, closed. If the founder's investigation establishes a writer fault rather than a truncation or a compromise, the slot is treated as spoiled: epoch procedure 4.2 (a), sealed at `n−1`, with event `n` and later copied into the new epoch under their own numbers. **No `superseded_by` marker is used** (see the note after this table). The finding that the cause was a writer fault rests on the founder's investigation [unproven] | Rev H-2, adapted to SIM-3 |
| The witness holds a verifying event the database lacks | State `BEHIND`. Public serving closes (R-POL i-c). The founder determines whether it is a rollback (planned recovery, 5.2) or a compromise (4.2 b) | R-POL; Rev C-1 |
| A non-verifying object appears in the active epoch | Alarm. Never used. Service unaffected. A non-verifying object in the next slot also blocks copying, which is handled as a spoiled slot | Rev §2.2 |
| The database shows as copied an event that the witness lacks | `BROKEN`, closed. Never filled from the database. Exit through the audit log, if it records R2 lock changes [P], or through heads recorded by the founder's tool [Rev H-1], otherwise D44 | Prop REG-3; Rev H-1 |
| Read order in the check | Rollback hint, then database, then a listing of the whole witness (to find the newest epoch). The slot is re-read before `BROKEN` is declared, and race-prone causes are recomputed at each check | Rev H-3 |
| State row | Written conditionally on the head it saw | Rev M-7 |
| States | `COMPLETE` (including ordinary copying in progress: no alarm, no stop rule, backups allowed); `BEHIND` (closed until recovery); `UNAVAILABLE` (the witness cannot be read or written; serving per D39 and section 5.3); `BROKEN` (closed; investigation or D44) | Rev H-4 |
| Gate unreadable | If the Worker cannot read the register gate (or the caretaker-closure flag), public serving is refused (fails closed). This is D55 option (a), OPEN. Version 1.0 instead keeps the last value for up to 20 minutes [V1.0 §16.13] | This plan's proposal; D55 |
| Cache | The Worker's own response cache, behind the switch, the emergency list and the gate, stays as in Version 1.0. Cloudflare's opt-in **Workers Cache**, which "checks the cache before running your Worker" (**documented**), is **not** enabled on public routes. A separate Hyperdrive configuration with caching disabled serves the gate and register-dependent reads; Hyperdrive caching is on by default for 60 seconds and can be disabled per configuration (**documented**) | Rev H-4 |
| Unrecoverable loss | D44 (recommended b1) | Rev M-15 |

**Note on `superseded_by` (revision 3)** [Brief 3 G]. Revision 2 kept a `superseded_by` marker while SIM-3 removed superseded-number records. They were different mechanisms:
- the **superseded-number records** belonged to the proposal's renumbering design, recording that a slot *number* was voided and reused;
- the **`superseded_by` marker** came from the review's fix for H-2 in that same design. It marked a faulty *event* as replaced so that its slot could then be voided [Rev H-2].

Under SIM-3 no slot is voided or reused. A slot holding wrong bytes is left in a sealed epoch, and the correct event is copied into the next epoch under its unchanged number. The marker therefore has no remaining purpose and is **removed**. It is not an event, not database metadata and not a witness record, and nothing affects event numbering or epoch sequencing.

A content error in an event whose database and witness bytes **agree** is not a writer fault. It is corrected by recording a new event in the ordinary way.

If the human review (section 9) finds a case that still needs a marker, it is an **unresolved** item for the correction pass, not something to reintroduce silently.

### 5.2 Rollback scenarios: what is detected, recoverable or unknowable

"Designed" means intended and untested. The detection times assume the 15-minute check of D48.

| # | Scenario | Detected? | Recoverable from surviving evidence? | Public service | Classification |
|---|---|---|---|---|---|
| RB-1 | The database is restored or rolled back; the witness is intact and readable | Yes, at the next check, the next recording (slot collision) or by a warm Worker instance's memory [designed] | Yes: the missing events are in the witness; the founder imports them (planned recovery) | Closed from detection until recovery. **Between the rollback and detection (up to one check interval), rolled-back takedowns can be served** | Detected; best-effort recovery with full evidence |
| RB-2 | The database rolls back while the witness is unavailable | Only if the rollback hint is readable (usually it is not, since it is in R2 too), a warm instance remembers a later head, or the next backup run compares heads. Otherwise not until the witness returns, which then becomes RB-1 | Yes, if the witness returns intact | Serving continues for up to H hours under D39. **Rolled-back takedowns can be served during that time** | Detection delayed; a known limitation |
| RB-3 | A takedown was recorded but not yet copied when the database rolled back | No automatic signal. It never took effect, and it is in neither the database nor the witness | Only if the request is in the mailbox or in a request log that survived. A takedown the founder started without an email leaves no trace | Not affected | **Cannot be detected automatically**; best-effort by reconciling the mailbox after every restore |
| RB-4 | The witness and the database are both rolled back or truncated to a matching earlier point, at or after the last head the founder's tool recorded, with every other signal lost (timeline below the table) | **No** | Only from the mailbox, request logs or the offline mirror, where present | Not affected; the system sees nothing wrong | **Cannot be detected; no guarantee** |
| RB-5 | The witness is truncated below the database head, below the tool-recorded head, or below the rollback hint | Yes, as an inconsistency [designed] | The database may still hold the events, but completeness cannot be proven | Closed (`BROKEN`) | Detected; recovery via the audit log path or D44 |
| RB-6 | The witness is lost entirely (bucket or account) | Yes | Not as a proof; D44 | Closed (`BROKEN`) | Detected; D44 |
| RB-7 | The last tool-recorded head is unavailable (computer lost, drives and backup sets unreadable) or disagrees with the witness | Disagreement: yes, as `BROKEN`. Unavailability is known to the founder | If unavailable: the founder tries both drives and the backup bucket. If none can be read, the condition cannot be checked and truncation after the latest available head cannot be excluded. If inconsistent: not as a proof | Recommended: stays closed (`BROKEN`), leading to D44 unless a head is recovered. Whether the founder may reopen on weaker evidence is founder question 15 | Detected; cannot be established without a head |
| RB-8 | A compromised Worker, deployment credential or account administrator | Possibly not | No guarantee | Anything can be served or closed | **No guarantee** |
| RB-9 | A verifying event the database lacks appears, with no other rollback evidence | Yes | Either RB-1 (recover) or a forgery (compromise procedure); the founder decides | Closed under R-POL (i-c); open under (i-o) | Detected; classification needs the founder's judgment |

**RB-4 as a timeline** [Brief 3 E]. The numbers are illustrative.

| Time | What happens | State afterwards |
|---|---|---|
| T1 (Monday, backup run) | The founder's tool records the witness head: event 100, with its hash | Tool record: 100. Witness: 100. Database: 100 |
| T2 (Tuesday) | Events 101 to 104 are recorded, copied and take effect. Event 103 is a personal-data takedown | Witness: 104. Database: 104. Rollback hint: 104. Tool record still says 100 |
| T3 (Wednesday) | The database is restored to its Monday state (head 100). The witness is also cut back to 100: deleting locked objects needs the lock lifted, so this means an account administrator, a compromised credential or a provider fault. The rollback hint is reset or lost by the same cause, and no Worker instance still remembers 104 | Witness: 100. Database: 100. Hint: absent or 100 |
| T4 (the next check) | The database and the witness agree on head 100. The chain verifies. The tool record (100) is not above either | **Nothing is detected.** The notice taken down by event 103 is served again |

**Why this is undetectable.** Every surviving source agrees with every other: the database, the witness, the hint and the T1 record all say 100. The T1 record was made before events 101 to 104 existed, so it cannot contain them. Nothing that survived records that those events ever happened. Only an outside record, such as the takedown request in the mailbox, can reveal it, and only if the founder looks.

**What is detectable instead.** If the database and the witness had returned to a point **below** the last independently recorded head (say to event 95, under T1's 100), the check would find the tool record above both. That fails condition 7 of the recovery proof and leads to `BROKEN` (RB-5 and RB-7). Likewise, if the rollback hint survives at 104, or a warm Worker instance remembers 104, the matching rollback becomes detectable (RB-5). RB-4 is the case where the rollback stops **at or above** the last recorded head **and** every such signal is lost. A database restore alone, with the witness intact, is RB-1 and is detected.

**Designed guarantees.** These hold only if V-1 to V-3 pass and the build is correct:
- **G1:** no takedown takes effect before its exact bytes have been read back from the witness and marked copied;
- **G2:** a witness slot, once written, cannot be overwritten or deleted through the tested path while the lock rule is in place;
- **G3:** after a detected rollback, public serving does not reopen until the conditions of section 5.4 are met.

**Best-effort:**
- the planned recovery;
- reconciliation from the mailbox and request log;
- the compromise procedure.

**Known limitations:**
- the detection window in RB-1;
- the serving window in RB-2;
- dependence on the founder.

**Cannot be established:** RB-3 without an email, RB-4, RB-8.

**The planned recovery,** founder-led. Version 1.0's procedure [V1.0 §16.13 "The recovery procedure"] is kept, **with these changes:**
- **Kept:** the public-access switch closed first; the recovery lease of §17.10; the fencing counter advanced (it fences database work, not R2); the emergency list compared; the cache purged and the one-hour wait; a sample checked.
- **Changed:** the completeness proof drops condition 1 (stored times) and the checkpoint chain. Condition 7 compares instead against the heads the founder's tool recorded from the witness at backup runs, and against the rollback hint [Prop REG-1].
- **Kept:** the import of missing events (step 3), carried out by the founder through the tool.
- **Added:** before a loosening event is applied, the founder checks it against the mailbox and the request log. After every restore, the founder reconciles the mailbox since the restore point (RB-3), and copying resumes only in a new epoch (section 4.1).

**Repudiated-events list.** Signing the list with an offline Owner key, as the review suggests [Rev H-11, H-13], is **deferred to Stage 2**, because it adds key management. Until then the list is only as trustworthy as the founder's tool and the migration role. A timed rotation drill is part of the launch gate [Rev H-13, M-16].

**Without checkpoints**, a truncation of the witness after the last backup run, together with a matching rollback, is not detected (RB-4). That is a consequence of this plan's design, which goes further than Version 1.0's limit 3. The witness proves only "written by a key holder" [V1.0 §16.13].

### 5.3 Serving policy: the authoritative table (D39, D27, D55, R-POL)

**This is the single statement of the serving and emergency-takedown policy.** D39, D27, section 7.4 and section 8 refer to it and do not restate it [Brief 3 F]. Every row is proposed behaviour; none has been tested.

| # | Case | Public serving | Can a new takedown take effect? | Who can act | Evidence recorded | Before reopening |
|---|---|---|---|---|---|---|
| SV-1 | Normal (`COMPLETE`) | Open | Yes, through the register | Owner, Verifier; caretaker under D27 (e1) to (e3) | Register event in the database and the witness; database audit row | Not applicable |
| SV-2 | Ordinary witness outage, no known takedown pending (R2 errors; no rollback evidence) | Open for up to H = 24 hours [A], counted from the last successful check, then closes automatically by the mechanism of section 5.6 (**BLOCKED** until the alarm path is decided and OC-1 to OC-6 pass). Closes at once if the rollback hint or a Worker instance's memory shows a rollback (D39) | None is pending. Any that arrives moves the case to SV-3 to SV-6 | Owner monitors | Database state row; external monitor alarm history | Automatic once the check finds witness and database consistent [designed]. If inconsistent: SV-9, SV-10 or SV-12 |
| SV-3 | Known **personal-data** takedown during an outage; **Owner available** | Open; the notice is withheld at once by the Owner's emergency list [V1.0 §16.13]. **Not subject to the 24-hour rule** | Yes, through the emergency list, once the update is effective; the delay is not documented or measured (section 5.7, **LIMITED**) | Owner only | Request in the mailbox; the Owner's incident note; a Cloudflare audit log entry for the secret change, if the log records it (**not stated**) | The takedown is recorded through the register when the witness returns, then removed from the emergency list |
| SV-4 | Known **personal-data** takedown during an outage; **Owner unavailable, caretaker available** | **Only if D27 (e2) is chosen and caretaker closure is established (section 5.5): the whole service closes.** Otherwise the service stays open **and the notice stays public** | Only by closing the whole service, under that condition | Caretaker (close only) | Database audit row; the caretaker's own email to the Owner; the external monitor's record of the closure (records table below) | Owner only: the takedown is recorded through the register or the emergency list, then the caretaker closure is cleared (section 5.5) |
| SV-5 | Known **personal-data** takedown during an outage; **Owner and caretaker both unavailable** | As SV-2: open up to 24 hours, then closes automatically | **No.** The notice stays public until someone returns or the automatic closure happens | Nobody | The request in the mailbox only | The Owner returns and records the takedown first |
| SV-6 | Known **non-personal-data** takedown during an outage | Open | When the witness returns, or earlier through the Owner's emergency list. The S2 target of 2 working days applies (D49) | Owner; a caretaker can log the request | Mailbox; then the register event | Not applicable |
| SV-7 | Database unavailable | **Closed:** the Worker cannot read the register gate and refuses public serving at once under D55 (a), or after 20 minutes under Version 1.0's rule (D55 b) | None can be recorded; none needs serving while closed | Nobody needs to act to close; the Owner investigates | External monitor alarm history | The database is available and the check is consistent. If it came back from a restore: RB-1 and section 5.4 |
| SV-8 | Register gate unavailable (the database answers but the gate read fails) | Closed, as SV-7 (D55) | As SV-7 | The Owner investigates | External monitor; Worker logs, where kept | The gate can be read and the check is consistent |
| SV-9 | Suspected compromise (a verifying event the database lacks, a deletion-kind event, or other signs) | Closed (R-POL i-c) | Not applicable while closed | Owner only | Alarm; locked witness objects; a database snapshot taken before repair; the Cloudflare audit log within its scope | Compromise procedure 4.2 (b), including its authenticity limits; section 5.4 |
| SV-10 | Spoiled slot (copying stopped; `UNAVAILABLE`) | As SV-2 | As SV-2 to SV-6 | Owner (epoch procedure) | Alarm; the spoiled object stays locked | Epoch procedure 4.2 (a); copying resumes in the new epoch |
| SV-11 | Non-verifying objects only | Open, with an alarm | Yes, unless the object blocks the next slot (then SV-10) | Owner | Alarm; the objects stay locked | Not applicable |
| SV-12 | Unrecoverable inconsistency (`BROKEN`) | Closed | Not applicable while closed | Owner | Alarm; state row; preserved witness and backups | Section 5.4, or D44 |

**Rules that apply across the table:**
- The 24-hour allowance applies **only** to an ordinary outage with no known takedown (SV-2). It also governs SV-5, because nobody is available to act.
- A known personal-data takedown gets the immediate response of SV-3 or SV-4. It never waits for the 24-hour closure while someone who can act is available.
- **Until caretaker closure is established (section 5.5), SV-4 is "the notice stays public".** The same-day target during an outage then depends on the Owner alone (D49), through the emergency list, whose timing is not yet measured (section 5.7).
- **Until the automatic closure is established (section 5.6), "closes after 24 hours" in SV-2, SV-5 and SV-10 is intended behaviour, not a demonstrated safeguard.**

**Limits of this table:**
- Closing the service stops **server-side** serving only. Phones keep copies already stored, as for any takedown [V1.0 §16.12 "What cannot be promised"].
- **Under caretaker options (e0) or (e1), or before caretaker closure is established, a personal-data takedown during a witness outage with the Owner unreachable cannot be made effective, and the notice stays public.** This is a limitation, not a guarantee.

**Emergency action records.** Each record is listed separately, with what survives a database rollback. A record is called independent only if it is independent of both the database and the Cloudflare account [Brief 3 I].

| Record | Where it lives | Survives a database rollback? | Independent of the database? | Independent of the Cloudflare account? | What it can show | What it cannot show |
|---|---|---|---|---|---|---|
| Database audit row | Neon | No, unless a backup set made after it survives | No | Neon is a separate provider, but the row is written by the Worker | What the Worker recorded: action, role, time | That the action was genuine, if the Worker or an administrator credential was compromised |
| The caretaker's own email to the Owner (a procedure step, section 5.5) | The caretaker's and the Owner's mail providers | Yes | Yes | Yes | What the caretaker reported, and when it was sent | That the closure actually took effect |
| An automatic email from the Worker | **Not designed.** No email-sending path is established in this plan or checked in Version 1.0 for this purpose | — | — | — | — | — |
| External monitor alarm | The uptime monitor service | Yes | Yes | Yes | The public endpoint's observed status at each check (a 5-minute interval on the free plan, as recorded in the earlier documents) | Who acted, or why. Alert-history retention on the free plan is not stated |
| Founder-held offline evidence | Tool-recorded heads and backup sets on the drives; the founder's own notes | Yes | Partly: they are copies of the database taken at backup runs | Yes, for the drives | The state at the last backup run; the founder's own actions | Anything after the last backup run |
| Cloudflare audit log | Cloudflare | Yes | Yes | **No** | Account-level changes it records, kept 18 months (**documented**) | Changes it does not record; whether it records secret changes or R2 lock changes is **not stated** (V-9) |

**Reconciliation.** When the witness returns, the Owner records each pending takedown through the register, compares the emergency list, and clears any caretaker closure. If the database rolled back meanwhile, the evidence is the mailbox, the caretaker's email and the monitor history (RB-3). None of these proves that an action was genuine (section 4.2 b).

### 5.4 Conditions for restoring normal service

All of these must hold. If any cannot be met, the service stays closed, and D44 applies if it can never be met.

1. The witness can be read, and the newest epoch has been found by listing it.
2. The chain verifies from the first genesis to the head, across epochs, or the breaks are explained by genesis objects.
3. The database head is at or above the witness head, the latest tool-recorded head and the rollback hint. Every imported event was checked by the founder; every repudiated event is listed.
4. Every event the database marks copied exists in the witness with identical bytes.
5. The mailbox and request log since the restore point have been reconciled (RB-3).
6. The emergency list has been compared with the database.
7. Copying has resumed in a new epoch, if the cause was a restore, a rollback or a writer fault (sections 4.1, 5.1).
8. The cache has been purged, the one-hour wait has passed, and a sample has been checked [V1.0 §16.13].
9. After a compromise, every credential and key has been rotated (section 4.2 b). Events whose authenticity cannot be established were handled by the rule in section 4.2 (b), and notices published or changed during the suspected window have been re-verified against their originals.
10. A caretaker closure, if one is in force, is cleared by the Owner only, after every takedown that caused it has taken effect through the register or the emergency list (section 5.5).

### 5.5 Caretaker closure: proposed mechanism and limits

**Status: proposed, not implemented, not tested.** It is **BLOCKED as a safeguard**: nothing in this plan relies on it to meet a same-day takedown target until tests CT-1 to CT-6 pass on staging and D55 is decided [Brief 3 B]. Even after they pass, it covers only outages in which database writes work (revision 4, below). No existing Cloudflare capability is assumed beyond what Version 1.0 already uses (Cloudflare Access, the Worker, the database).

| Question | Proposed answer | Limit or open point |
|---|---|---|
| 1. Separate from the public-access switch? | **Yes.** The public-access switch is an Owner-only Worker secret, changed through the Cloudflare account. Caretaker closure is a separate, close-only flag in the database, set through the admin dashboard. Public serving is open only if the switch, the caretaker-closure flag and the register gate all allow it. The caretaker cannot read or change the switch or the emergency list | Two closure mechanisms to test and document. They do not contradict: either one closes |
| 2. Where is the state stored? | A database row read together with the register gate, through the Hyperdrive configuration with caching disabled (V-7). Not a Worker secret, because the caretaker holds no Cloudflare account credential | Version 1.0 has each Worker instance read the gate row at most once a minute [V1.0 §16.13], so a closure would reach each instance within about a minute [A]. Reading it on every request would be faster but costs database queries: **OPEN** (D55). Depends on V-7 |
| 3. Database unavailable? | The caretaker cannot set the flag. Under D55 (a) the service is already closed (SV-7); under Version 1.0's rule (D55 b) it closes after 20 minutes | **A partial failure, where reads work but writes fail** (for example a provider limit), leaves the service open and the caretaker unable to close it. **No fallback exists in the documented infrastructure.** The notice stays public, as SV-5. See "Closure outcomes and CT-6" below |
| 4. Register gate unavailable? | A failed gate read closes the service under D55 (a) (SV-8). The caretaker's write may also fail | As question 3 |
| 5. Authentication and permissions | Sign-in to the admin dashboard through Cloudflare Access with the caretaker's own identity [V1.0 §16.1]. The Worker checks the caretaker role and accepts only the close action and the (e1) actions | Whether a second factor is enforced depends on the identity provider configured for Access. **OPEN**, and to be decided with D27 |
| 6. Can the caretaker reopen? | **No.** Only the Owner clears the flag, under section 5.4 condition 10 | The service stays closed until the Owner returns |
| 7. How is the action recorded and preserved? | The records table in section 5.3. Procedure step: the caretaker emails the Owner from the caretaker's own mail account at the time of closure. The external monitor observes the closure | Only the caretaker's email and the monitor are independent of both the database and the Cloudflare account. Neither proves who pressed the control |
| 8. Caretaker account compromised? | An attacker can close the whole service (denial of service) and misuse the (e1) powers: apply takedowns that withhold genuine notices, or set correction markers. The attacker cannot reopen, loosen, or touch secrets or the switch. The Owner revokes the identity in Access, reverses false takedowns with recorded events, and reopens | The harm lasts until the Owner acts. Detection relies on the monitor and the audit row |
| 9. Owner and caretaker both unavailable? | No one can close. SV-5 applies: the notice stays public until the 24-hour automatic closure or someone's return | A known limitation |

**Closure outcomes, kept distinct** [Brief 4 A]:

| Outcome | Meaning | How it is known |
|---|---|---|
| Attempted closure | The caretaker submitted the close action | The dashboard request was sent; nothing more is known yet |
| **Successful caretaker closure** | The flag write committed in the database and was read back | The dashboard shows "closure recorded" only after the commit and a read-back of the flag |
| **Unsuccessful closure** | The write failed or was not confirmed, or the service still serves after the allowed delay | The dashboard shows "closure NOT in effect", in words the caretaker cannot mistake for success |
| **Confirmed whole-service closure** | Public requests are refused | Observed from outside the admin path: a public request from an ordinary phone or browser is refused, and the external monitor records the change. Confirmation at one location does not prove every location |

**Tests required before it is relied on** (staging; none has been run). Each has a pass condition; anything else is a fail:
- **CT-1:** after a successful caretaker closure, public requests, including those the Worker would answer from its cache (its cache sits behind the gate), are refused at every tested location within the gate-read interval plus 2 minutes [A], in 10 trials of 10.
- **CT-2:** the caretaker role cannot reopen, cannot change the switch or the emergency list, and cannot loosen anything, by any admin endpoint. Every attempt is refused and logged.
- **CT-3:** with the database unreachable, public serving is refused, within the time D55 sets.
- **CT-4:** with the gate read failing on the uncached configuration, public serving is refused, within the time D55 sets.
- **CT-5:** a revoked caretaker identity is refused by Access and by the Worker's role check.
- **CT-6 (database reads work, writes fail):**
  - **PASS** if every close attempt ends in an explicit "closure NOT in effect" result within 1 minute [A]. It must never report success. The public service's observed state must match what the dashboard reports (still serving). The attempt must be visible to the Owner through at least one record that does not depend on a database write, which in Stage 1 is the caretaker's own email.
  - **FAIL** if the dashboard reports success, or reports nothing conclusive, while the service still serves; if the flag is half-applied, so that some instances close and others do not, without being reported; or if the attempt leaves no record outside the database.
  - **A CT-6 PASS does not mean the caretaker can close the service when writes fail.** It means only that the failure is reported honestly.

**Can the safeguard meet its same-day objective when database writes are unavailable?** **No.** The documented infrastructure gives the caretaker no other way to close the service. This plan does not invent one.

**Operational response when the caretaker cannot close the service:**
1. Read the "closure NOT in effect" result. Do not assume the service is closed.
2. Telephone the Owner, then the second alarm contact.
3. Email the Owner, recording the time, the notice and the failed attempt.
4. Retry the closure every 15 minutes [A] while reads work.
5. Record that the notice stayed public, and for how long.

The notice stays public until the Owner acts, writes return, or the automatic closure of section 5.6 happens.

**Status of the safeguard.** It remains **BLOCKED as a complete safeguard**, because it cannot cover the write-failure case and no separately validated fallback exists. If CT-1 to CT-6 all pass, it could count as a **partial safeguard** that covers outages in which the database is writable. Whether to rely on such a partial safeguard for the same-day target in those cases is a founder decision (D27, **OPEN**). Even then, the target is not claimed when writes fail.

### 5.6 Automatic closure after H = 24 hours: proposed mechanism

**Status: proposed, not implemented, not tested. BLOCKED as a safeguard** until the stale-check alarm path is decided and tests OC-1 to OC-6 pass on staging [Brief 4 B; Brief 5 A]. The 24-hour policy itself (D39) is unchanged. Until the mechanism is established, this plan does not claim that serving closes automatically after 24 hours.

**Proposed mechanism.** This is the plan's adaptation of Version 1.0's own rule, under which serving continues for 20 minutes after the last successful register check and then stops [V1.0 §16.13, case 6; D39]. Only the limit changes, from 20 minutes to H.

| Question | Proposed answer | Limit or open point |
|---|---|---|
| 1. Where is the outage start durably recorded? | **It is not recorded.** What is recorded is the time of the **last successful check**: a timestamp in the database state row, `last_successful_check_at`. Only a register check that read the witness and found it consistent with the database writes it. The write is conditional, so the value can only move forward. The 24 hours are counted from that time, not from the start of the outage | The database is the only durable store; if it is unavailable, D55 applies (SV-7) |
| 2. Which component checks the elapsed period? | **The public request path, not the scheduled check.** The gate read includes `last_successful_check_at`; the database computes the elapsed time with its own clock in the same query, so Worker clocks do not matter. If the elapsed time is H or more, the gate is treated as closed | Proposed. Version 1.0's gate read does not include this field |
| 3. How often is it checked? | At every gate read: at most once a minute per Worker instance (D55 interval), so closure reaches each instance within about a minute of H passing [A] | Measured by OC-1 |
| 4. What if the scheduled trigger fails? | The timestamp stops advancing, so serving closes H after the last successful check. **A failed trigger causes closure; it does not keep the service open.** Cloudflare documents **no guarantee** that Cron Triggers run, and states that changes to triggers "may take several minutes (up to 15 minutes) to propagate", and that "scheduled invocations can be missed until propagation completes" (read 22 November 2026). The design therefore does not rely on the trigger to close | A dead trigger also stops rollback detection and witness checks. An alarm for a stale check is needed; how it reaches the Owner without the monitor reading Neon [Rev M-10] is **OPEN** |
| 5. After a database restore or rollback | A restored database carries the timestamp it had at the restore point, which is never later than the real one. The elapsed time computed after a restore is therefore never shorter than the truth [designed]. Planned restores also close the public-access switch first (section 5.2) | A restore to a point minutes old leaves a near-current timestamp; rollback detection (RB-1) then applies |
| 6. Worker restarts or loss of memory | Nothing is held in memory. A restarted instance reads the same database value. **No in-memory timer is used** | — |
| 7. Evidence that closure occurred | The gate read returning "closed" (Worker logs, where kept); the database state row; the external monitor recording the change in the public response; a public request from outside refused | The monitor shows only what it observed at its check times |

**What `last_successful_check_at` does and does not show** (revision 5):
- It records the last register check that read the witness and found it consistent with the database.
- It does **not** record when an outage began. An outage can begin at any moment after that check, up to the next scheduled check (15 minutes under D48), or later if checks were already failing for another reason.
- The service therefore closes H after the last successful check. That can be **earlier** than 24 hours after the outage actually began, never later [designed, untested].
- This is deliberately conservative. **It is not a measurement of how long the outage lasted.** The plan does not promise an exact 24-hour window between the start of an outage and closure.

**Staging acceptance tests** (none has been run). For testing, H is shortened, for example to 30 minutes:
- **OC-1:** with the witness made unreadable and the trigger running, public serving continues until H, then is refused at every tested location within H plus 2 minutes [A], in 5 trials of 5.
- **OC-2:** with the trigger removed and the witness healthy, serving is refused within H plus 2 minutes of the last successful check.
- **OC-3:** redeploying or restarting the Worker during the outage does not move the closure time.
- **OC-4:** restoring the database to an earlier point during the outage does not delay the closure beyond the original deadline.
- **OC-5:** when the witness returns and the check is consistent, serving reopens; when it is inconsistent, serving stays closed (SV-9, SV-10, SV-12).
- **OC-6:** a stale-check alarm reaches the Owner within 45 minutes [A] of the last successful check. **BLOCKED** until the alarm path is decided (question 4 above).

**OC-6 is part of the gate (revision 5).** The automatic closure stays BLOCKED until the alarm path is decided and **OC-1 to OC-6** have all passed on staging; section 9 uses the same rule. OC-6 is kept in the gate, rather than treated as a separate monitoring item, for two reasons:
- a stopped check also stops rollback detection and witness checks;
- without the alarm, the Owner would learn of a dead trigger only when the service closed, up to 24 hours later.

Revision 4's section 9 listed only OC-1 to OC-5; that inconsistency is corrected.

### 5.7 Emergency withhold list: operation and limits

**Status: LIMITED.** The update path is documented; how quickly an update takes effect is **not** documented and has not been measured. No takedown time is claimed for it until PV-7 and RD-11 [V1.0 §17.12, §17.11] and EW-1 to EW-3 pass [Brief 4 C].

| Question | Answer | Status |
|---|---|---|
| 1. Where is the authoritative list? | A Worker secret holding a short list of target identifiers [V1.0 §16.13]. The authoritative value is the one in the Worker version currently deployed. Each entry is also written in the offline note kept with the backup key [V1.0 §16.13] | Version 1.0 design |
| 2. How does the Owner update it? | Signed in to the Cloudflare account, or with the deployment credential from the founder's computer. Not from the admin dashboard: the switch and the list "are changed by the Owner in the Cloudflare account, not in the dashboard" [V1.0 §9.3] | Version 1.0 design |
| 3. Redeployment, configuration or secret update? | A secret update. Cloudflare documents that `wrangler secret put` "creates a new version of the Worker and deploys it immediately". In the dashboard, a secret change takes effect only after selecting **Deploy**. With gradual deployments, `wrangler versions secret put` only creates a version, which must then be deployed (read 22 November 2026). **An update is therefore a deployment of a new Worker version.** Version 1.0's rule applies: no gradual deployment or rollback while the list has entries, unless both secrets are set again in the same step [V1.0 §16.13] | **Documented** |
| 4. How do changes reach serving Workers? | Through the new deployment. **How quickly a new version reaches every running instance is not stated** on the pages read | **Not stated**; PV-7 measures it (target in Version 1.0: in effect everywhere within 60 seconds, in 10 trials of 10 [A]) |
| 5. Can caching delay enforcement? | The Worker checks the list before its own response cache [V1.0 §16.13], so that cache does not delay it [designed]. Cloudflare's opt-in Workers Cache, which runs before the Worker, must not be enabled (V-6). Responses already delivered stay on clients: browsers and the app may reuse a response for up to its `Cache-Control` lifetime (proposed in Version 1.0: 60 seconds for lists, 5 minutes for detail [A]), and stored app copies remain | Designed; client reuse depends on client behaviour [A] |
| 6. How does the Owner confirm? | Three distinct states: **submitted** (the deploy command succeeded and the new version is shown as active); **effective** (a public request for the target is refused at the location tested); **independently confirmed** (refused from outside the Owner's own connection, for example a phone on mobile data, and on a second check a few minutes later). Confirmation at one location does not prove every location | Procedure; not tested |
| 7. If propagation or confirmation fails | If the target is still served 5 minutes [A] after submission: check the active version and redeploy the secret. If it is still served, close the whole service. **But the public-access switch is also a secret, with the same propagation path**, so it may fail the same way. The other route is the caretaker-closure flag in the database, which the Owner can also set, if established (section 5.5) and if the database is writable. If neither works, the notice stays public, and the Owner records it | **Limited:** no route is established as reliable |
| 8. Staging tests | PV-7 (propagation and rollback of secrets) and RD-11 (takedown through the list while the witness cannot be written), both defined in Version 1.0 and **NOT RUN**. Plus EW-1: time from submission to independent confirmation, measured end to end from at least three locations, in 10 trials. EW-2: a failed or interrupted deployment is detected by the confirmation step, not mistaken for success. EW-3: a deployment made for an unrelated reason while the list has entries keeps every entry | Not run |

**Consequence for the serving table.** In SV-3, "takes effect through the emergency list" means: once the update is effective, at a time not yet measured. The same-day target relies on this path and is therefore **not demonstrated** until the tests pass.

---

## 6. Personal data, legal review and permanent deletion

### 6.1 What data the system holds

| Data | May contain personal data? | Where it is held |
|---|---|---|
| Original documents (PDFs from official sources) | Some classes routinely do: names, roll numbers, addresses or phone numbers of applicants, candidates or beneficiaries. Most notices name officials and offices [A] | Under D43 (5): originals bucket (locked); the founder's local folder; backup sets on R2 and both drives; Neon only by reference. Under D43 (6): only transient working copies on the founder's computer (section 8.1) |
| Text extracted from originals | As the original | Database (if stored); local working files |
| Verified facts and the three language explanations | Should not; the templates carry facts only [A] | Database; app copies on phones; backup sets |
| Takedown, correction and problem reports | Yes: the requester's email address and what they say | Mailbox; database request records; backup sets |
| Register events | Notice identifiers, content hashes, and possibly a redacted short-number hash [Audit R-21] | Witness (locked); database; backup sets |
| Admin audit logs | Identities of the Owner, Verifier and caretaker | Database; backup sets |
| Data about app users, if any | As Version 1.0 defines it; not changed here | As Version 1.0 defines it |
| Logs, error reports, monitoring and notification records | Possibly: addresses, identifiers or request content captured by Worker logs, Sentry or the uptime monitor [A] | Each provider's service; retention as each provider sets it [not checked here] |
| Data introduced by later functionality | Unknown until designed | To be assessed when introduced |

### 6.2 Proposed Stage 1 exclusion policy

This is this plan's proposal [Audit C.3 option 5; Brief 2 C]. It goes further than Version 1.0, which says such a document "is not stored for public access" [V1.0 §16.12].

1. **Excluded document classes are not stored at all.** These are documents whose purpose is to list private individuals, for example merit lists, result lists, selection or waiting lists, beneficiary or allotment lists, and individual orders. For such a notice, only the verified facts and the official link are kept. The original is not stored, and nor are its extracted text or local copies.
2. **Every other document is inspected at intake** (section 8.1, step 3). If it contains personal data of a private individual, it is treated as excluded.
3. **Officials' names and office contact details** printed in a notice are not excluded by this policy. Whether they may be stored and kept indefinitely is legal question Q-L1.
4. **Local working copies** of an excluded document are deleted from the founder's computer after inspection, and the working folder is excluded from computer backups. This is an ordinary file deletion; it does not guarantee the bytes are unrecoverable from the disk (D50).
5. **If personal data is found after storage or publication** (an exclusion failure), the incident procedure of section 6.6 applies. The policy cannot guarantee that every such document is identified before storage. Whether the resulting private retention is acceptable, and for how long, is Q-L3 and Q-L4.

### 6.3 What is blocked until legal review

| Item | Blocked until |
|---|---|
| **Launch** (public serving) | The lawyer has identified the legal requirements that apply to each data class and function being launched (at minimum Q-L1 to Q-L5 and Q-L10), and each is satisfied. **No founder override exists** (D14). Where advice is uncertain, the affected data class or function stays blocked, and launch may proceed only without it |
| Storing originals at all | Q-L1, Q-L3 and Q-L10 are answered, and the containment procedure of section 6.6 is acceptable under them. Otherwise D43 (6): no originals in Stage 1. Choosing (6) does not lift the gate for any other data class (D43, "Limits of option (6)") |
| Storing any document class that the exclusion policy excludes | Q-L1 and Q-L4 are answered, every resulting requirement is satisfied, and, if deletion within a period is required, deletion is technically ready (D43 5p) |
| Final wording of requester and takedown statements | Q-L5 |
| A retention period for requester data | Q-L6 |
| Building permanent deletion | Not blocked. Building it may be required by the answer to Q-L4 |
| Building, provider tests and the operational exercise | Not blocked. These may proceed in parallel with the review |

**Four different things that must not be confused** [Brief 3 J]:

| Concept | Who settles it | What follows |
|---|---|---|
| Legal permission to defer deletion | The lawyer (Q-L3, Q-L4) | Only if given may D43 (5) apply to a data class |
| A legal requirement to delete within a specified period | The lawyer (Q-L4) | Deletion must be possible within that period for that data class |
| Technical readiness to delete safely | Provider tests (PV-A, PV-B, PV-D) and the review's fixes, demonstrated on staging | Until shown, deletion cannot be relied on |
| Founder acceptance of a documented architectural limitation (for example the §16.8 departure) | The founder | Applies only within what the law permits. **It does not override a legal obligation** |

**Combination rule.** If legal advice requires deletion within a period and deletion is not technically ready, the affected data class stays excluded (or D43 (6) is adopted for originals). If the class cannot be excluded, launch stays blocked.

### 6.4 Questions for qualified legal review

These are questions, not conclusions. The lawyer should confirm which laws apply, for example India's Digital Personal Data Protection Act, 2023, any rules in force under it, and the terms of each source.

- **Q-L1.** May the service store and republish government notices that name officials and offices, and keep the originals indefinitely?
- **Q-L2.** Do the collection terms of each source permit downloading, storing and republishing its documents [Audit D14]?
- **Q-L3.** If a stored original is later found to contain personal data of a private individual, is it acceptable to keep it in private storage (locked, and in backups) indefinitely, or for how long?
- **Q-L4.** Is there a legal duty, with a deadline, to erase such data permanently? If so, the deferral of D43 is not available for that case.
- **Q-L5.** What must a person who asks for a takedown or deletion be told, at each status [V1.0 §16.12]?
- **Q-L6.** How long may requesters' and reporters' data be kept [Prop DAT-7]?
- **Q-L7.** Is a hash of a redacted short number acceptable in the register [Audit R-21]?
- **Q-L8.** Must anything be done about copies on users' phones, in Neon history or in the founder's computer backups?
- **Q-L9.** If deletion is later built with an age lock, is waiting for the lock age acceptable?
- **Q-L10.** After an exclusion failure (section 6.6), must anyone be notified (an authority, the affected person or others), within what time, and what incident evidence must or may be kept, given that the evidence itself may contain personal data?

**Minimum set for launch:** Q-L1 to Q-L5 and Q-L10 (D14). The others gate the functions they concern.

### 6.5 Permanent deletion under deferral

1. **Takedown takes effect through the register** [V1.0 §16.12 procedure T], subject to the serving table in section 5.3.
2. **Permanent deletion is not performed in Stage 1** (D43 option 5, OPEN). This **departs from Version 1.0 §16.8 and §16.12**. It is available only if the legal answers permit deferral (section 6.3), and then only if the founder also accepts the departure. Otherwise (5p) or (6).
3. **What a requester is told:** the content has been withdrawn from public access; the stored copy is held privately; permanent deletion will follow when the service supports it, within a period the legal review will set. Exact wording waits for Q-L5.
4. **When deletion is built.** If Q-L4 sets a deadline, a verified legal demand arrives, or the founder chooses (5p):
   - D47 moves to option (b);
   - PV-A, PV-B and PV-D, extended as the review specifies, run first;
   - the credential is a temporary credential limited to the target keys and to `PutObject`. Temporary credentials can be "bound to exactly one bucket" and restricted to "specific prefixes or objects" (**documented**); using only `PutObject` requires local signing;
   - the review's fixes H-5, H-6, H-11, M-1 to M-3 and M-17 are applied;
   - break-glass is not used.

**Where a withheld document remains under deferral:**
- the indefinitely locked originals bucket;
- the founder's local copy folder;
- every new encrypted backup set, on R2 and on both drives, for as long as the document is held;
- Neon's history and any branches, for their windows;
- backups of the founder's own computer, unless the folder is excluded;
- phones that downloaded it before the takedown [V1.0 §16.12 "What cannot be promised"].

This is **not** the same as after a deletion, where only expiring residual copies would remain. **Deferral is a temporary state awaiting the legal answers. It is not a retention policy.**

### 6.6 Exclusion failure: incident procedure

This applies when personal data of a private individual is found in a document that was stored, whether or not it was published [Brief 3 C]. **Under D43 (6)** no original is stored. The steps then apply to wherever the personal data does appear: the facts, notice text, working copies or records. Steps that refer to the originals bucket or to backup copies of originals apply only under D43 (5). **The procedure contains; it does not undo.** A takedown does not remove copies already on phones, in backups, in Neon history or in the founder's computer backups.

| Step | Action | Can be done at once? | Needs a deletion mechanism or legal advice? |
|---|---|---|---|
| 1. Take down | Withdraw the notice and its original from public serving (procedure T), following the serving table (section 5.3, SV-1 to SV-6) | Yes, if the witness can be written or the Owner can use the emergency list | No |
| 2. Stop further distribution | Purge the cache (procedure T). Current apps hide the notice at their next sync, where the app supports withdrawal [V1.0 §16.12]. Pause any rechecks or exports that would copy the original again. Where the founder's tool supports it, leave the original out of new backup sets, recorded as described in section 6.7. Older backup sets are not changed | Partly. Cache purge and app hiding: yes. Excluding it from new backup sets needs tool support and the treatment of section 6.7, which is untested | No, but tool support for backup exclusion is a build item |
| 3. List every known stored copy | Under D43 (5), originals bucket key and hash; every backup set made since the document was stored (R2 and both drives, by set identifier and drive label); Neon history and branches within their windows; the founder's local folder; the founder's computer backups; any extracted text or working file | Yes | No |
| 4. Identify affected backups, database history and local files | From step 3, record dates and identifiers. Delete local working files that are not locked or in backups (an ordinary file deletion; recovery from the disk is not excluded, D50) | Yes for the list; local deletion yes | Deleting from locked storage or backups: yes, both |
| 5. Preserve evidence | An incident record: when and how the data was found, by whom, which copies exist, and every action taken with times. Record locations and hashes, **not the personal data itself** | Yes | Q-L10 decides what must or may be kept |
| 6. Notify | The founder notifies the qualified adviser at once. Whether anyone else must be notified, and when, is Q-L10 | The adviser: yes. Others: only on advice | Yes |
| 7. Decide on deletion or other required action | If advice requires deletion: from the locked originals bucket this needs D43 (5p) or Version 1.0's lock-lifting procedure, which the audit found hazardous [Audit R-02, R-04]; from backup sets it needs the same, or the sets' expiry | No | **Yes, both** |
| 8. Keep the class excluded | Add the document's class to the exclusion list. Review why intake step 3 missed it. Do not store that class again until the issue is resolved | Yes | Resolution may need advice |

**Launch restriction.** Launch with stored originals is allowed only if the legal answers (Q-L3, Q-L4, Q-L10) accept that steps 1 to 6 plus private holding are lawful until deletion is available, **or** deletion is technically ready (D43 5p). If neither holds, Stage 1 launches without stored originals (D43 option 6), or does not launch. Option (6) settles only the originals; every other data class keeps its own legal gate (D43, section 6.3).

### 6.7 Backup manifest treatment of intentionally excluded content

**Status: proposed, not implemented, not tested** [Brief 4 D]. Version 1.0's manifest is "taken from the dump itself": the files a backup set must contain are read from the dump archive [V1.0 §17.8]. A document row present in the dump therefore makes its file required, and a file left out on purpose would look exactly like an accidental omission or a failed copy. The treatment below closes that gap on paper only. **Backup integrity for sets containing exclusions must not be considered proven until staging validation succeeds.**

| Question | Proposed treatment |
|---|---|
| 1. How is an excluded document represented? | By a **backup-exclusion record** in the database, attached to the document row. It is written by the Owner through the founder's tool before the next backup run. Because the manifest is derived from the dump, the record is part of the dump, and the manifest lists the file as "intentionally excluded" instead of "required" |
| 2. Intentional exclusion versus accidental omission or failure | A file is accepted as absent **only** if a valid exclusion record for it is in the same dump. A missing file with no record is a backup failure, as today. A file that is present despite a record is reported as an exclusion that was not honoured |
| 3. Reason, timestamp and actor | Yes: a reason code (for example "exclusion failure, incident reference"), the time, the Owner as actor, and the file's hash and size, so that the record identifies exactly what was left out |
| 4. Backup verification | An excluded item counts as "expected absent" when its record is valid and the hash in the record matches the document row. Verification reports the number of excluded items for each set, so that exclusions are never silent |
| 5. Restoration | The database row is restored with its exclusion record. The notice stays taken down. The restored system shows "original not in this backup set". **Whether any original can be recovered depends on four things:** (1) which D43 option applied; (2) whether an original was actually retained at the relevant time; (3) whether a verified surviving copy exists, in the locked originals bucket or in an older backup set; (4) whether that copy may lawfully be restored and kept. Under D43 (6), or if any of these fails, **no original is recovered**: restoration recovers only the surviving permitted facts, metadata and official source reference. No other recovery source is assumed. A recovered original, where permitted, must not be served again |
| 6. Record missing or inconsistent | If a record refers to a file the dump does not know, or its hash does not match, or a required file is missing with no record, that item's verification **fails**. The item is treated as withheld until the Owner reviews it, and the backup set is marked "integrity not established". The run does not report success |

**Which option this applies to.** Under D43 (6) no originals are stored, so no document row requires a file and the manifest lists none. Exclusion records then arise only for other file types, if any are later stored. This section matters mainly under D43 (5).

**An exclusion record is not proof that an original exists.** It records that a file was left out of a set on purpose. Whether the file exists anywhere is established only by finding and verifying a copy.

**Limits:**
- Excluding a file from **new** backup sets does not remove it from **older** sets, from the locked originals bucket, or from either drive, wherever those hold it.
- A database rollback to before the exclusion record was written removes the record. The next backup would then include the file again, unless the incident record of section 6.6 is checked first.
- Version 1.0's twelve backup acceptance cases do not cover exclusions [V1.0 §17.8]. Three cases are added for the correction pass:
  - **BX-1:** a set with one valid exclusion verifies, and reports the exclusion.
  - **BX-2:** a set with a missing file and no record fails.
  - **BX-3:** a set with an inconsistent record fails, and restore keeps the item withheld.

  None has been run.

---

## 7. Revised operating model and workload

**Cap:** at most 900 minutes a week, including weekends [Brief]. Version 1.0 budgets operations "alongside development" [V1.0 §14.8]. Development time is therefore outside this cap [A].

**Measured figures: none.** Every time in this section is an assumption [A]. The sources are:
- Version 1.0's estimates: 45–70 minutes per notice and 3–6 per recheck [V1.0 §14.8];
- the review's monthly and emergency figures [Rev §2.4];
- the proposal's correction reserve [Prop §9];
- this plan's own estimates.

None has been timed by the founder. **The figures are not proven capacity** [Brief 2 E].

**The review's baseline** [Rev §2.4]:

| Case | Minutes a week | Per working day |
|---|---|---|
| The proposal's own items | 865 | 173 |
| All duties | 915 | 183 |
| Realistic | about 1,085 | 217 |

### 7.1 Operational changes behind the reduction

| Change | What it does | Source |
|---|---|---|
| Permanent deletion deferred (SIM-1) | Removes deletion sessions, rehearsals and follow-ups: about 15 minutes a week | Rev §2.4 |
| Three fixed publishing days | Batches preparation; fewer days with a new notice | This plan's proposal |
| At most 20 open notices, at most 5 without a closing date, all categories allowed | Rechecks fall from 42–52 a week to about 29 | Rev §2.4 |
| At most 5 closed notices flagged for later-stage rechecks at any time | Bounds the rechecks the review found unbounded (about 10 a week) | Rev §2.4 |
| A one-click recheck in the dashboard that records the source address visited and the hash of the file downloaded again | Evidence without extra minutes: 5 minutes a recheck instead of 6 [A] | Rev H-9 |
| A fixed, short source list, with policy records done before launch; at most one new domain a month | Policy work becomes about 11 minutes a week (4 for the yearly re-review, 7 for new domains) | V1.0 §13.6, §14.8 |
| Expo and Play upgrades counted as development time | About 9 minutes a week off operations | Rev H-9 |
| Scripted backups after each publishing day; the full register proof weekly from the founder's tool | One command, attended briefly | D24 (b), this plan's proposal; Prop OPR-3 |
| "Incident mode": while the founder declares an incident, publishing pauses automatically and rechecks show "not rechecked since" labels | Daily duties do not pile up during an emergency | Rev H-9 |
| A caretaker (D27) | Weekend and absence cover for the inbox, takedowns and, under (e2), closure | Rev H-8 |

### 7.2 Normal operating week, by activity

Limits of D27 option (c). Every figure is an assumption [A].

| Activity | Detail | Minutes a week |
|---|---|---|
| **New notice intake and verification** | PDF intake and identity (section 8.1, steps 1–3): 15 per notice; facts and deadlines checked against the original: 15 per notice; × 3 notices = 90. Next-day re-read: 10 × 3 = 30 | 120 |
| **Three-language review** | 30 per notice (about 10 per language), × 3. **Not validated:** it assumes the founder reads all three at notice grade (D36) and that templates keep prose short | 90 |
| **Corrections and takedowns** | Inbox, 7 days × 10 = 70. Reserve for corrections and takedowns: the proposal's 100 at 4 notices, scaled to 3 = 75 | 145 |
| **Source monitoring** | Watching the named list, 5 weekdays × 15 = 75. Rechecks of open notices, 29 × 5 = 145. Rechecks of flagged closed notices, at most 5 × 5 = 25 | 245 |
| **Backup, recovery and housekeeping** | Scripted run after each publishing day, 3 × 10 = 30, plus the weekly proof and sample hash review, 15. Monthly (drive swap, decrypt-and-list, full content hash, billing, credential review): 120 a month, about 28 a week. Quarterly (timed level-3 restore 300, account checks 30, limits review 30 = 360): about 28 a week | 101 |
| **Other** | Dashboard and alarm review, 5 × 5 = 25. Yearly items (domain 15, unpublished originals 60, policy re-review 200, secrets rotation 30, backup credential 40 = 345): about 7 a week. New source domain record, at most 1 a month × 30: about 7 a week | 39 |
| **Emergency allowance** | 2 incidents a year × 8 hours, averaged | 18 |
| **Estimated normal week** | | **about 758** |

**About the recheck figure.** The 29 rechecks are made up of 20 weekly rechecks plus 3 event-driven rechecks (3 days before, on the day, once after) for each of about 3 closings a week. 29 is the steady-state **average upper bound**: it assumes every open notice is in a high-impact category with a closing date, cadenced weekly with event rechecks [V1.0 §14.8]. A week in which closings cluster exceeds it: 6 closings give about 38 rechecks, or 45 minutes more that week.

**Is the language-review estimate realistic?** **Unknown.** About 10 minutes per language allows a fluent reader to check short templated prose against the verified facts. It does not allow for translating, for unfamiliar terms, or for a language read slowly. If it takes 15 minutes per language, the week rises by 45 minutes. Under D36 (b) the founder's time falls, but each notice waits for the second reader. The founder's language trial (D36) and the operational exercise (section 7.5) must measure it.

**Sensitivity.** These variations show how the estimate moves:

| Variation [A] | Weekly total |
|---|---|
| Rechecks take 6 minutes, not 5 (34 rechecks) | about 792 |
| Plus 75 minutes per notice, not 60 | about 837 |
| Plus 4 incidents a year, not 2 | about 855 |
| A week with 6 closings, otherwise as planned | about 803 |
| The proposal's limits instead (4 a week, 30 open; reserve 100): notices +60, re-reads +10, rechecks +65, reserve +25 | **about 918, over the cap before any variation** |

The margin of about 140 minutes is consumed by two or three of these variations together.

### 7.3 Incident weeks and publishing pauses

**Emergency tasks** [Rev §2.4]. Each is handled in incident mode:

| Emergency | Realistic time [A] |
|---|---|
| Planned recovery after a rollback (founder-led) | 1–3 hours |
| Starting a new witness epoch after a spoiled slot | 2–4 hours; about a day the first time |
| `BROKEN` investigation | 4 hours to days |
| Neon restore from a backup set, plus re-entry | 1–2 days |
| Witness key rotation; the full compromise procedure | 30–60 minutes; about half a day |
| Founder's computer lost | 1–2 days |
| D44 restart under (b1) | Rebuilding from new collection at the normal publishing rate |

**An incident week** (an illustrative case in which an incident takes 2 to 3 working days):

| Activity in incident mode | Minutes |
|---|---|
| Incident work (2–3 days at 8 hours) | 960–1,440 |
| Inbox, 7 × 10 | 70 |
| Corrections and takedowns from the reserve | 75 |
| Dashboard and alarms | 25 |
| Event-driven closing-date rechecks only (about 9 × 5) | 45 |
| Backups after recovery | 45 |
| New notices, re-reads, routine rechecks, source watching | 0 (paused) |
| **Incident week** | **about 1,220–1,700** |

**An incident week exceeds the 900-minute cap.** The emergency allowance of 18 minutes a week averages incidents over a year; it does not make an incident week fit. When an incident takes several days, the plan is:
- pause publishing (incident mode);
- keep the inbox, takedowns and closing-date rechecks;
- accept that the founder works beyond the cap that week, or close the public service with the public-access switch to shed obligations;
- recover over the following week or two by keeping publishing at or below the normal limit.

**Notice freshness during a publishing pause:**
- Routine rechecks lapse. Each notice's "last checked" label ages, and "not rechecked since" appears.
- Changes by issuing authorities (a deadline extension or a corrigendum) are missed until rechecks resume. The app shows the label but not the change.
- The "last updated" banner appears after 24–36 hours [A], "Updates paused" after 7 days and "not currently maintained" after 30 days [V1.0 §14.8].
- Closing dates pass on schedule, and the "Closed — later dates may change" label applies automatically [Prop PUB-3].
- **Users may act on a stale deadline. The labels warn them; they do not correct the data.**

### 7.4 Founder absence and caretaker coverage

| Duty | Founder present | Founder absent, caretaker (e2) present | Founder and caretaker absent |
|---|---|---|---|
| New notices | Yes | No (caretaker cannot verify) | No |
| Rechecks | Yes | No | No |
| Inbox, takedowns (witness writable) | Yes | Yes | No |
| Takedown during a witness outage | Section 5.3, SV-3 and SV-6 | Section 5.3, SV-4 (only once caretaker closure is established) | Section 5.3, SV-5 |
| Correction marker | Yes | Yes | No |
| Recovery, epochs, compromise procedure | Yes | No | No |
| Reopening after a closure | Yes | No | No |

**The 72-hour statement.** The review's restatement [Rev H-8], adapted to founder-led recovery by adding `BEHIND`:

"For up to 72 hours without the founder, the service keeps serving the last verified content, unless the register is `BEHIND` or `BROKEN`, a provider is down for long, or billing fails, in which case it closes. Changes by issuing authorities, corrections and takedowns that arise during the absence are not applied, and the same-day and 24-hour targets are not met. A caretaker can apply takedowns only while the witness can be written, or, under (e2) once it is established, close the whole service (section 5.3)."

**Is it supported? Not yet.**
- It describes designed behaviour; the 72-hour unattended rehearsal [Rev H-8] has not been run.
- Its closures depend on the automatic closure (section 5.6, BLOCKED), on caretaker closure (section 5.5, BLOCKED) and on the emergency list (section 5.7, LIMITED).
- During 72 hours about 12 rechecks are missed.
- The "last updated" banner appears after 24–36 hours [A].
- Any closure stays in force until the founder returns.

The statement should be published only after the rehearsal passes, and then as a description, not a guarantee.

### 7.5 Validating the limits

The limits of D27 (c) are **provisional**. Before launch, the founder runs a **timed operational exercise** (this plan's proposal) [Rev H-9; Brief 2 E]:
- at least two consecutive weeks on staging, preparing real notices at the proposed rate without publishing them;
- timing intake, verification, each language, rechecks, the inbox and backups;
- including one simulated incident and one weekend.

**The outcome sets the limits:**
- If the measured normal week exceeds about 800 minutes, the limits are lowered before launch.
- Measurement continues for the first four weeks after launch.

### 7.6 What can be reduced, postponed or automated safely

| Activity | Safe change | Why it is safe |
|---|---|---|
| Recheck evidence | Captured automatically by the dashboard | Evidence becomes cheaper; none is dropped |
| Backups | Scripted after each publishing day, with a reminder if a run is missed and S7 at 4 days [A] | Recovery point decided by the founder (D24) |
| Expo and Play upgrades | Moved to development time | Not an operational duty |
| Policy records | Done before launch for the fixed list | They precede collection; they are not a daily task |
| Deletion work | Postponed (SIM-1), with personal-data documents excluded | Nothing is stored that would need deleting, except exclusion failures |
| Template maintenance | Bundled; changed at app releases | Withdrawal by flag remains (section 4.3) |
| Weekend inbox and takedowns | Delegated to a caretaker | The caretaker can apply takedowns while the witness can be written; outage cases follow section 5.3 |

**Not reduced:**
- verification against the original;
- three verified languages (R5);
- the daily inbox;
- rechecks of open notices;
- the quarterly timed restore;
- backups, which become more frequent than the proposal's weekly run.

---

## 8. Stage 1 versus deferred scope

**Required for Stage 1.**

| Area | What it includes | Source |
|---|---|---|
| Essential public notice publishing and verification | Manual PDF intake (section 8.1); verification against the original; the publish function; version history; the publishing guard including insert and child-table triggers and roles changed only through a function | V1.0 §14.3; Prop PUB-1; Rev §9 |
| Basic source monitoring | A short named list watched by hand on weekdays; rechecks with recorded evidence; the "last checked" label; one recheck after closing for every notice | V1.0 §13, §14.8; Prop PUB-3 |
| Takedown and correction handling | Takedown through the register (procedure T, with the cache purge); the emergency list (Owner); the caretaker closure, if D27 (e2) is chosen and established (section 5.5); the serving rules of section 5.3; withholding of a language version, with the fallback display; an automatic "under correction" marker for decision-critical fields; re-verification of prose on such corrections; "report a problem" as an email link in the app | V1.0 §14.4, §16.12; Prop PUB-4, PUB-6 |
| Notice states and freshness | The "Closed — later dates may change" label; the lifecycle transitions the review requires; stored notices marked "may be out of date" after 3 days without a sync; reminders that warn the user to check the notice; a server-issued sync cursor | Prop PUB-3, PUB-5; Rev M-11 |
| Personal data | The exclusion policy (section 6.2); the intake inspection; the exclusion-failure procedure (section 6.6); launch gated on the legal requirements of section 6.3 (at minimum Q-L1 to Q-L5 and Q-L10) | Audit C.3; Brief 2 C; Brief 3 A, C |
| Backups and tested recovery | Neon point-in-time restore; scripted backups after each publishing day; two encrypted drives, one off-site; the manifest prototype; the backup acceptance cases; a timed level-3 restore; a drill of the planned register recovery; a timed key-rotation drill; a 72-hour unattended rehearsal; timed takedown drills, including one during a simulated witness outage; the backup-exclusion cases BX-1 to BX-3 (section 6.7); the automatic-closure tests OC-1 to OC-6 (section 5.6); the emergency-list tests PV-7, RD-11 and EW-1 to EW-3 (section 5.7) | V1.0 §17.8; Rev H-8, H-10, H-13, §8; Brief 4 |
| Essential security and access controls | Cloudflare Access for the dashboard; admin routes refused on the public hostname; the `owner_tool` role; the migration role kept offline; the public-access switch; the register of section 5; the configuration check as an alarm; whole-disk encryption **if adopted** (D50); the epoch design **if adopted after review** (SIM-3) | Prop PUB-7, DAT-4; V1.0 §16.13; Rev §9 |
| Basic regional-language verification | Bengali, Hindi and English verified before publication (R5); bundled templates verified once; the founder's language trial | V1.0 §14.4; Prop PUB-2; SIM-7 |
| Operating safeguards | Stop rules, with one table of their behaviour; the absence banners (last updated, updates paused after 7 days, "not currently maintained" after 30); incident mode; the caretaker and second alarm contact, if chosen; the operational exercise | V1.0 §14.8; Prop DOC-3; Rev H-9 |
| Transparency | The non-affiliation statement on every notice | V1.0 §16.9 |

**User-facing safety protections preserved:**
- nothing unverified is published;
- takedowns take effect through the register: the same day for personal data and within 2 working days for other takedowns, while the Owner or a caretaker is available and the witness can be written. During an outage, and in every other case, section 5.3 is the rule (D49);
- withdrawn and taken-down content is not served from the server;
- staleness is labelled;
- corrections are marked;
- reminders warn the user to check the notice;
- offline copies are marked "may be out of date";
- every notice states that Bharat Notice is independent;
- after a database restore with the witness intact, a takedown that had taken effect is detected as missing and public serving closes until it is restored (RB-1, within one check interval). **This is not a guarantee in RB-3, RB-4 or RB-8.**

**Changed protections:**
- permanent deletion of personal data found after publication (D43);
- documents listing private individuals are no longer stored at all (section 6.2).

### 8.1 Stage 1 manual PDF intake and verification

No automated extraction or OCR is trusted to publish without a human check [Brief 2 §4]. OCR is a Stage 2 item [V1.0 §7.5].

| Step | What is done | Evidence recorded | Limits |
|---|---|---|---|
| 1. Retrieve | Download the document from the official source page | Source page address and file address; retrieval date and time; SHA-256 of the file; size; page count | A document changed at source later has a different hash; rechecks compare it |
| 2. Identify | Record the issuing authority, reference or memo number and date of issue as printed. Check for duplicates by hash and by reference number. Note if it is a corrigendum and link it to the notice it amends | Identity fields; duplicate result | Different files for the same notice (re-scans) are not caught by the hash alone |
| 3. Inspect for personal data | Read every page for personal data of private individuals and decide whether the document falls under the exclusion policy (section 6.2) | Decision, reason, inspector, time | Human judgment; a missed item is an exclusion failure |
| 4. Preserve or not | **Depends on the D43 option chosen (OPEN).** Under D43 (5): if not excluded, and only if the legal launch requirements permit retaining originals of that class (section 6.3), store the original in the locked originals bucket, under the inspection, exclusion, access-control and backup rules of this plan's sections 6.2 and 6.7 and Version 1.0 §17.8. Under D43 (6): **store no original, even if it passes step 3**; keep only the permitted verified facts, the official source address, and the file's hash and size. In either case, if excluded, keep only the facts and the official link | Under (5): storage key and hash, or "excluded, not stored". Under (6): "not retained (D43 option 6)", with the hash and size | Under (5), preservation is permanent while D47 (a) applies. Under (6), nothing is preserved; working copies follow the handling below |
| 5. Extract facts | Read the decision-critical fields from the rendered page: dates of publication, opening and closing, fees, eligibility, number of posts, how to apply. Record each with the text exactly as printed and the page reference. Any copied or extracted text is compared with the rendered page | Each field with the as-printed text and page reference | Ambiguities (no year, conflicting dates) are flagged and not guessed |
| 6. OCR uncertainty | For a scanned document, any OCR aid is used only as a typing aid. Every field is checked against the image. Illegible fields are not published; the notice says to read the official document for them | Scan flag; illegible fields listed | OCR quality for Bengali script is unknown [A] |
| 7. Second pass on facts | A second review pass, the next day for new notices, compares every field with the original | Who did it, time, checklist result, hash of the original verified, **and whether the checker was the same person as in step 5** | When the same person does both, this is **two review passes, not independent verification**. In Stage 1, with the founder alone, it is always same-person |
| 8. Verify each language | Each language explanation is compared with the original's facts, not only with the English version. Decision-critical fields are checked in each language | Reader per language (founder or named second reader), time, result, template version | Depends on D36 |
| 9. Publish | Only through the publish function, after steps 5 to 8 pass for all three languages (R5) | Publish record with the notice version, and the kind of each check (table below) | Nothing is published from unchecked extraction |

**Working copies and intermediates** (revision 5) [Brief 5 B]. These rules cover the intentional working copies under both options. Under D43 (6), no original is retained; temporary system traces may still exist as described below.

| Copy | Handling | Limit |
|---|---|---|
| The downloaded file | Saved only in one designated working folder on the founder's computer, kept out of cloud sync and computer backups. Under (6), deleted once step 7 has passed | The deletion is an ordinary file deletion. Recovery from the disk is not excluded (D50) |
| The next-day second pass under (6) | Downloads the document again from the official source and checks it against the hash recorded at step 1. A different hash is flagged as a changed document | If the source has changed or disappeared, there is no retained copy to compare with |
| Extraction intermediates (copied text, any typing-aid OCR output, notes) | Kept in the same working folder and deleted with the file. Only the verified fact fields are entered in the dashboard; under (6) no full extracted text is stored in the database | Text pasted elsewhere (clipboard history, other applications) is outside this control |
| Browser cache, download history and operating-system temporary files | Cleared as far as practical after intake | Not guaranteed to remove every trace |
| Provider-side copies | Under (6) nothing is uploaded to R2. No online OCR or extraction service is used, under either option, unless that service and data class have their own legal assessment (section 6.3) | — |

**What deleting a record does not do.** Deleting or not creating a database record does **not** delete local, temporary or provider-side copies. The intake record notes "working copy deleted" with a time. That is the founder's declaration, **not proof of deletion**. This plan does not claim deletion is complete for any location whose deletion evidence has not been established.

**Kinds of check, kept distinct** [Brief 3 K]:

| Check | What it establishes | Independent? |
|---|---|---|
| Original-source verification (steps 1, 2, 5) | That the facts were read from the official document, as printed | Not by itself; it is the first reading |
| Same-person second pass (step 7) | That the same reader, on a fresh look, found no discrepancy | **No.** It catches slips, not the reader's own misreadings |
| Independent second reader | That a different person, reading the original, reached the same facts | Yes, if that person did not prepare the notice. Only under D36 (b) or with a volunteer reader; not assumed in Stage 1 |
| Language verification (step 8) | That each language explanation states the original's facts correctly | Only if the language reader did not write that explanation. A founder checking their own templated text is a same-person check |

**R5's "verified" means checked by a competent reader against the original.** It does not mean independently verified, and the publish record must not say so unless a different person did the check.

**Deferred until later.**

| Item | Why deferred | Condition to take it up |
|---|---|---|
| Permanent deletion: the age-lock design, the deletion tool and its tests | Legal duty unknown; provider behaviour inferred; high defects | Q-L4 answer; PV-A, PV-B, PV-D; the review's fixes; or D43 (5p) |
| Storing document classes that list private individuals | Legal questions unanswered | Q-L1, Q-L3, Q-L4 |
| Break-glass | Reintroduces account-wide power [Rev H-12] | Not planned |
| Automatic register import (Mode R and Mode C) | Cannot be validated now; a valid chain is not authority | Stage 2, after its tests [Rev C-1] |
| Signing deletion-kind events and the repudiated list with an offline Owner key | Adds key management | Stage 2, or when deletion is built [Rev H-11, H-13] |
| A per-notice caretaker hold without the witness (D27 e3) | Relaxes copy-before-effect; adds a rollback case | If (e2) proves too coarse in practice |
| A second witness, or a separate witness account | Adds accounts and edge cases | D42 and D46, after PV-15 and PV-16 |
| Server-side versioned templates | Bundled templates suffice | If corrections need faster template changes than app releases allow |
| Background sync in the app | Play rules unverified | D51; an Expo prototype |
| Checkpoints and the stored-time proof condition | They rest on undocumented behaviour | If needed after the minimum register is built |
| Everything already in Version 1.0's Stage 2 (processor, OCR, AI, push, automated collection) | Already Stage 2 | Unchanged |

---

## 9. Provider verification and human review requirements

Provider pages read on 21–22 November 2026, cited as "documented" below:
- R2 bucket locks; R2 API tokens; R2 temporary credentials; R2 object lifecycles;
- R2 S3 API compatibility; R2 Workers API reference and usage; R2 get-bucket method;
- how the cache works with Workers; Workers Cache; Workers Cache API;
- Hyperdrive query caching;
- Cloudflare audit logs (v1 and v2);
- added in revision 4 (read 22 November 2026): Workers secrets; Wrangler commands for Workers (the `secret` sections); Cron Triggers; Workers limits.

**No provider behaviour below has been observed in this project. None is verified.**

| # | Exact claim | Status | Test or review needed | Decision that depends on it | Can Stage 1 proceed without it? |
|---|---|---|---|---|---|
| V-1 | An R2 `PutObject` with `If-None-Match: *` is refused when the object exists. With `If-Match` it is "evaluated atomically against the committed bucket state" | **Documented** for the S3 interface (create-only also recorded in Version 1.0; the atomic wording from the S3 compatibility page) | PV-1 through the path the writer uses; concurrent writers with identical and with different bytes | Copy path (section 4.1); D54 | **No** |
| V-2 | A bucket lock refuses overwrite and delete through S3 | **Documented** (status 409) | PV-16 (S3 path) | D47; the witness | **No** |
| V-3 | The guarantee the witness needs holds on the path the writer will use (see below) | Binding: lock enforcement **not stated**; the binding offers `onlyIf` with ETag conditions (**documented**), but whether it gives an atomic create-only write is **not stated** | PV-2 on the binding; PV-1 and PV-16 on the S3 path; see below | Copy path; D47; D54 | **No. BLOCKED** until tested |
| V-4 | An age-based lock ends after its duration; age counts from upload; an overwritten object's age restarts | **Not stated** (the duration option and the "Age" condition are documented) | PV-A as the review specifies [Rev M-1] | D43 (3, 5p), D47 (b) | **Yes**, if deletion is deferred |
| V-5 | A temporary credential can be limited to one bucket and to named objects, with `PutObject` alone | **Documented**: one bucket; prefixes or objects; actions including `PutObject` (local signing only). Maximum lifetime **not stated** | PV-B extended [Rev M-2] | Deletion design | **Yes**, if deletion is deferred |
| V-6 | Workers Cache is off unless enabled, and when enabled serves cached responses without running the Worker | **Documented** | Confirm it is not enabled on public routes; observe that every public request invokes the Worker | Section 5 cache rule | **No** |
| V-7 | Hyperdrive query caching is on by default (60 seconds) and can be disabled per configuration, not per query | **Documented** (per query: **not stated**) | Measure on a staging rollback with a separate uncached configuration | Section 5 cache rule; D39 | **No** |
| V-8 | A token or session of the main account cannot act on a separate witness account | **Not stated** | PV-15 and PV-16 | D46 (c) | **Yes**, under D46 (a) |
| V-9 | Cloudflare audit logs record R2 bucket-lock changes | **Not stated**. Retention of 18 months is documented; R2 is not named | Change a lock on staging; read the log | Exit from `BROKEN` | Yes, with D44 and the tool's heads as the other exits |
| V-10 | `pg_dump` and `pg_restore` with a dedicated `backup` role work on Neon as specified, and the manifest procedure holds | **Assumed**; never executed [V1.0 §17.8] | The manifest prototype; backup acceptance cases; a timed level-3 restore | D24; launch | **No** (a launch-gate item) |
| V-11 | Neon point-in-time restore covers up to 7 days on the Launch plan, if configured | Stated in Version 1.0's references [V1.0 §17.8]; not observed | A restore drill on staging | D24 | **No** (a launch-gate item) |
| V-12 | The rollback hint can be updated by compare-and-swap under concurrency | Conditional writes **documented**; this use [P] | Two staging isolates enforcing concurrently | Section 5 | Yes, as a hint only |
| V-13 | The scheduled trigger runs reliably | **No guarantee documented.** The Cron Triggers page states that trigger changes "may take several minutes (up to 15 minutes) to propagate" and that "scheduled invocations can be missed until propagation completes"; it keeps the 100 most recent invocations in its event history (read 22 November 2026) | PV-12; OC-2 and OC-6 (section 5.6) | D48; the automatic closure (section 5.6) | **No.** The automatic closure is designed to close, not stay open, if the trigger fails |
| V-14 | Bucket identity (name, creation date) can be read | **Documented** fields of the get-bucket method; use [P] | PV-13 | Register checks | Yes |
| V-15 | Workers Free CPU limits suffice for the routes and the scheduled check | Limits **documented**; fit [P] | CPU-1 (an identifier introduced by the proposal) | D12 (paid plan); D54 (a) | Yes, budgeting for Workers Paid |
| V-16 | The uptime monitor alerts a second contact on the free plan | **Not stated** in the pages read | Configure and test on staging | D27 (second contact) | Yes |
| V-17 | Lifecycle rules can be limited to a prefix, and lock rules take precedence over lifecycle rules | **Documented** (object lifecycles page; bucket locks page) | PV-C, PV-D | D24 (backup expiry by prefix) | Yes, with the tool removing expired sets |
| V-18 | A cache purge by address reaches responses the Worker cached | Not every purge method reaches Cache API entries (**documented** in Version 1.0's references); [P] | PV-11 | Procedure T; recovery | **No** (a launch-gate item) |
| V-19 | R2 reads and listings are consistent immediately after a write, and the stored time cannot be set by the writer | Consistency **documented** in Version 1.0's references; stored time **not stated** | PV-3 | Copy path step C3; register checks | **No** for read-after-write (C3 depends on it); the stored time is no longer relied on |
| V-20 | An R2 request already sent by a Worker that is then evicted or loses its connection completes within a known time, or not at all | **Not stated** | Not testable to a bound with confidence; the design assumes it may arrive at any time | Section 4.1 | Yes: the epoch restriction is designed not to depend on it |

**V-3 in detail: what must be established before implementation is approved** [Brief 2 §4]:
1. **Create-only:** on the exact path the writer uses (the Workers binding, or the S3 interface called from the Worker), a write conditioned to succeed only if the key does not exist is refused when it exists. It must be refused atomically when two writers try at once, with both identical and different bytes, and must leave the first stored bytes unchanged.
2. **Lock:** on that path, a lock rule covering the witness prefix refuses overwrite and delete, including from a credential with write access.
3. **Read-after-write:** the stored bytes are returned by an immediate read on that path.
4. **Evidence:** request and response records from staging for each case, repeated enough times to observe concurrent races, kept with the provider page versions read. One successful run does not prove atomicity. It shows only that the failure was not observed.

If the binding fails and the S3 path passes, D54 (a) applies. If neither passes, the design of section 4.1 does not hold, and D54 must be decided before any build. **No other provider is assumed to solve this.**

**Build prerequisites:** V-1, V-2, V-3, V-6, V-7, V-13 and V-19.

**Launch-gate items:**
- V-10, V-11 and V-18;
- PV-7, RD-11 and EW-1 to EW-3, before any time is claimed for the emergency list (section 5.7);
- OC-1 to OC-6, before the automatic 24-hour closure is relied on (section 5.6). OC-6 cannot run until the stale-check alarm path is decided, so the automatic closure stays BLOCKED until that decision is made and all six tests pass;
- BX-1 to BX-3, before a backup set with an exclusion is treated as verified (section 6.7);
- CT-1 to CT-6, before caretaker closure is relied on even partially (section 5.5).

**Human review needed** (by a person with security and storage experience, not by another instance of the same model) [Rev §10]:
- the copy path and its restriction (section 4.1);
- the register policy and rollback table (section 5);
- the epoch design (section 4.2);
- the compromise procedure;
- the deletion design, before it is ever built.

---

## 10. Remaining risks

Even if every recommended default were adopted:

1. **No provider behaviour has been observed.** The copy path depends on V-1, V-3 and V-19, which are BLOCKED until tested (D54).
2. **The copy path is coordination, not fencing.** A stale writer can fill an empty slot. Safety depends on create-only slots, the epoch restriction and the founder following the procedure (section 4.1).
3. **The design goal is not met in every case.** Rolled-back takedowns can be served for up to one check interval (RB-1), or up to H hours during a witness outage (RB-2). Uncopied takedowns can be lost without a trace (RB-3). A matching rollback of witness and database is undetectable (RB-4).
4. **Legal answers may block launch, remove stored originals from Stage 1 (D43 6), or force deletion into Stage 1** (section 6.3). No founder decision can override them. Deferral departs from Version 1.0 §16.8.
5. **Exclusion failures:** a document with personal data can be stored by mistake. The procedure of section 6.6 contains it but cannot remove copies on phones, in backups or in the locked bucket without a deletion mechanism.
6. **Takedowns during a witness outage depend on the Owner** (SV-3), through an emergency list whose propagation time is not documented or measured (section 5.7, LIMITED). Caretaker closure is untested and cannot work when database writes fail (section 5.5). Until it is established, a personal-data notice can stay public while the Owner is unreachable (SV-4, SV-5).
7. **A compromised Worker or main-account administrator can tamper,** forging takedowns, serving withdrawn content, or, under D46 (a), lifting the witness's lock. Authenticity of events in the suspected window cannot be established; recovery keeps tightenings and rejects loosenings (section 4.2 b).
8. **Fail-closed serving (D55 a) turns every database outage into a public outage.**
9. **The withheld inventory after a permanent witness loss can be incomplete** where every record of an item is lost (section 4.2 c).
   - **The 24-hour automatic closure is not established** (section 5.6). If the scheduled check stops, rollback detection stops too, and the stale-check alarm path is OPEN.
   - **Backup sets containing an exclusion cannot yet be verified as complete** (section 6.7).
   - **D43 option (6) does not remove the legal questions for other data classes** (D43).
10. **The epoch design is unreviewed,** and the repudiated-events list is unsigned until Stage 2.
11. **Every check in Stage 1 is a same-person check** unless a second reader is engaged (section 8.1).
12. **One person.** Language competence, availability and every credential sit with the founder. A caretaker and a second alarm contact reduce this; they do not remove it.
13. **The workload is unmeasured.** The normal-week margin of about 140 minutes is consumed by two or three adverse variations. Incident weeks exceed the cap.
14. **The 72-hour statement is not demonstrated.**
15. **The source documents and this plan were all written by the same AI assistant,** and the reviews were internal.

---

## 11. Exact prerequisites before writing Version 1.1

1. The founder records a decision, or a provisional decision, on:
   - D14, D43 (including whether the §16.8 departure is accepted), D47, R-POL and D44;
   - D42 and D46, or both of their outcomes;
   - D39, D48, D27 (limits and caretaker option), D24, D36 and D18;
   - D49 to D53, and D55.
2. The legal questions Q-L1 to Q-L10 are sent for review. Version 1.1 may be written before the answers arrive. It must show launch as blocked until the applicable legal requirements (at minimum Q-L1 to Q-L5 and Q-L10) are identified and satisfied, with no founder override.
3. The founder states language ability, and the three-language trial and the operational exercise (section 7.5) are planned.
4. The founder authorises the first provider checks and a separate Cloudflare account for staging and tests.
   - The build prerequisites (V-1, V-2, V-3, V-6, V-7, V-13, V-19) are run and their evidence kept.
   - **D54 is decided from the V-3 results.**
   - PV-15 and PV-16 are run if D46 (c) is chosen. CPU-1 is run if Workers Free is to be relied on.
5. A human security reviewer reads sections 4.1, 4.2 and 5, including the caretaker closure (5.5) and the authenticity rule (4.2 b).
6. **One smaller correction pass of the proposal** [Rev §10, step 3], limited to:
   - the simplifications adopted;
   - the critical and high findings that remain after them;
   - a corrected and recounted test plan [Rev H-7], retiring or rewriting the inherited MD, RD, SW and FN tests that contradict the new rules, and staging PV-3, PV-11, PV-12 and PV-13, plus tests for steps C1 to C5, the epoch sequences, CT-1 to CT-6, OC-1 to OC-6, EW-1 to EW-3 (with Version 1.0's PV-7 and RD-11), BX-1 to BX-3 and the exclusion-failure procedure (section 6.6);
   - the workload of section 7;
   - the 72-hour statement.
7. Only then is Version 1.1 written. It is consolidated so that each mechanism is described once [Audit R-40; Prop DOC-9], and it is followed by a consistency check of the whole document.

---

## 12. Questions requiring founder answers

1. **D14.** Will you commission a legal review now, and accept that launch waits until the applicable legal requirements (at minimum Q-L1 to Q-L5 and Q-L10) are identified and satisfied, with no override, while building continues?
2. **D43.** If the law allows it (Q-L4), do you accept that personal data found after publication is withheld but not deleted, which departs from Version 1.0 §16.8? Or should deletion be built before launch for personal-data documents only (option 5p)?
3. **Exclusion policy.** Do you accept not storing documents that list private individuals, keeping only their facts and official link?
4. **D47.** Do you accept keeping the originals bucket indefinitely locked while deletion is deferred, subject to Q-L3?
5. **R-POL.** Should public serving close whenever the witness holds a verifying event the database lacks (i-c), or stay open unless there is other rollback evidence (i-o)? The review instead advised a bounded automatic mode (ii).
6. **D44.** After an unrecoverable register loss, should the service restart with newly collected content only (b1), stay closed (a), or re-verify earlier content (b2, the proposal's recommendation)?
7. **D42 and D46.** Do you accept one witness in the main account, sharing its compromise risk with everything else and reversing Version 1.0's separate witness account? Or do you want the separate account, after its tests?
8. **D39 and D48.** Should the public service keep running for up to 24 hours while the witness cannot be read, closing earlier if a rollback is seen, with a 15-minute check?
9. **D27.** Do you accept provisional limits of 3 new notices a week and 20 open, all categories allowed, to be confirmed by the operational exercise? Which caretaker option do you choose: (e0), (e1), (e2) or (e3)? Who would the caretaker and the second alarm contact be?
10. **D24.** Is a recovery point of about 3 days (a backup after each publishing day) acceptable?
11. **D36.** Which of Bengali, Hindi and English can you verify at notice grade? Will you fund a second reader for any you cannot?
12. **D18.** Can you keep a second encrypted drive away from home and swap it monthly?
13. **D49.** Do you accept that S1 (24 hours) and S2 (same day for personal data; 2 working days otherwise) apply only while you or a caretaker are available? During a witness outage they apply only while you can use the emergency list, or once caretaker closure is established (section 5.3).
14. **D50 to D53.** Do you accept whole-disk encryption? Should the app sync in the background, subject to a prototype? What is the longest undetected-change window you accept per category? Should the backup key be kept offline only?
15. **RB-7.** If no head recorded by your tool can be recovered, may you reopen on weaker evidence, or must the service stay closed and go to D44?
16. **D54.** If R2 does not pass the V-3 tests on any path, which option do you prefer: another storage service that passes them, or no external witness in Stage 1?
17. **Human review.** Who will review the copy path, the register policy and the epoch design?
18. **Provider checks.** Do you authorise creating a separate Cloudflare account for staging and tests, and running the provider checks of section 9 and tests CT-1 to CT-6?
19. **D55.** Should public serving fail closed whenever the register gate cannot be read, making every database outage a public outage?
20. **D43 option (6).** If the legal answers do not support storing originals, do you accept a Stage 1 that keeps only facts, the official link and the file's hash, understanding that every other data class still needs its own legal assessment?
21. **Caretaker sign-in.** Should a second factor be required for the caretaker's Access sign-in (section 5.5, question 5)?
22. **Partial caretaker safeguard (D27).** If CT-1 to CT-6 pass, will you rely on caretaker closure for outages in which the database is writable, knowing it cannot work when writes fail?
23. **Gate-read interval (D55).** Is about a minute per Worker instance acceptable for a closure to take effect, or should the gate be read on every request at a higher database cost?
24. **Stale-check alarm (section 5.6).** How should you be alerted if the scheduled check stops running, given that the external monitor must not read the database [Rev M-10]? This is OPEN; the plan proposes no mechanism.

**Contradictions this plan could not resolve,** left to the founder:
- **R5 and the solo founder.** Requirement R5 (three verified languages before publication) and the founder's unknown language ability (D36). Only the founder's answer and the trial can resolve this.
- **Deferral and §16.8.** Deferring permanent deletion conflicts with Version 1.0's commitment to delete personal data found after publication. The exclusion policy narrows the case to exclusion failures; whether the rest is acceptable depends on the legal review and the founder (D14, D43).
- **The design goal and what can be detected.** Version 1.0's goal that a known takedown never silently reappears cannot be met in RB-3, RB-4 and RB-8. This plan states those limits instead of resolving them; no Stage 1 design examined here closes them.
- **R-POL.** This plan now advises (i-c), revision 1 advised (i-o), and the review advised (ii). They are alternatives, not a conflict of facts.
- **D44 and D46 against earlier recommendations.** This plan's defaults reverse the proposal on D44 (b2 to b1) and Version 1.0 on D46 ((c) to (a)), for the reasons stated. The founder decides.
- **S2 and one person.** Version 1.0's same-day personal-data target cannot be guaranteed by one person without a caretaker. During a witness outage it cannot be met without the Owner until caretaker closure is established. D49 restates when it applies; that is a founder decision.
- **Authenticity after compromise.** Stage 1 cannot prove which events in a suspected window were genuine. The keep-tightening rule makes reopening possible at the cost of possibly withholding genuine notices; it does not resolve the underlying gap.

---

*End of revision 5. Every decision is OPEN. No architecture document was changed, no test was run, no provider behaviour is recorded as verified, and no legal compliance is claimed.*
