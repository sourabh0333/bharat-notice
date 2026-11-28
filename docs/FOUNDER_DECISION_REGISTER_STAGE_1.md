# Bharat Notice — Founder Decision Register (Stage 1)

| Field | Value |
|---|---|
| Status | **Working register. Every item is OPEN.** Nothing in this register is decided, approved or authorised for implementation |
| Created | 23 November 2026 |
| Purpose | To track, in one place, every outstanding Stage 1 founder decision and unresolved question, what each needs before it can be decided, and in what order |
| What this is not | Not an architecture document, not a decision record, not legal advice, not a test record. It changes no source document |

## 0. Sources and how to read this register

**Sources** (read-only; none was changed). The first 16 characters of each file's SHA-256 at the time this register was created are given so that later readers can tell whether a source has changed since.

| Short name | File | SHA-256 prefix |
|---|---|---|
| R5 | `docs/FOUNDER_DECISIONS_STAGE_1.md` (Revision 5, with the revision 5.1 wording change) | `53486721a5cb3a75` |
| V1.0 | `docs/TECHNICAL_ARCHITECTURE.md` (Version 1.0). The founder's instruction called it `TECHNICAL_ARCHITECTURE(9).md`; the workspace file is named `TECHNICAL_ARCHITECTURE.md` | `bef429bd051aa208` |
| Audit | `docs/TECHNICAL_ARCHITECTURE_AUDIT_V1.0.md` | `d5f308aaeebb205d` |
| Prop | `docs/TECHNICAL_ARCHITECTURE_V1.1_CORRECTION_PROPOSAL.md` (cited only where R5 relies on it) | `179a2f0cea9de0c3` |
| Rev | `docs/TECHNICAL_ARCHITECTURE_V1.1_FINAL_REVIEW.md` (cited only where R5 relies on it) | `39d50f932fd2ba0b` |
| Brief | The final Founder Decision Brief (delivered in conversation; not a file) | — |

**Labels.**

| Label | Meaning |
|---|---|
| [R5 §x] | What Revision 5 states |
| [V1.0 §x], [Audit §x], [Prop §x], [Rev §x] | What that source states |
| **Interpretation** | This register's reading; not a source statement |
| Recommendation | A source's advice. It decides nothing |

**Status values** (for future use). Only **OPEN** is used today.

| Status | Meaning |
|---|---|
| OPEN | Not decided |
| PROVISIONAL | The founder has recorded a preference or a conditional choice, with its outstanding evidence listed. Not approved for implementation |
| DECIDED | The founder has decided, with the evidence and advice the item requires recorded in the history (section 7) |
| SUPERSEDED | Replaced by a later entry, which the history names |

**Evidence categories and dependency classification.**

Evidence categories (what an item needs before it can be decided):

| Code | Meaning |
|---|---|
| F | Founder-owned: a preference or policy choice the founder can make |
| T | Needs a practical test or demonstration (a trial, an exercise, a drill, a prototype) |
| P | Needs provider verification (a PV, V, CT, OC, EW, RD or BX test on real services) |
| L | Needs qualified legal advice |
| H | Needs an independent human security review |

Dependency classification (not an evidence category):

| Code | Meaning |
|---|---|
| M | Multi-dependency. Has multiple dependencies: it depends on two or more other decisions, or it needs two or more of T, P, L and H |

None of the tests, advice or reviews named in this register has been carried out.

---

## 1. Summary of the 20 numbered decisions

| ID | Decision | Main source | F | T | P | L | H | Multi-dependency (M) | Can decide now? | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| D14 | Legal review and launch gating | R5 §3 D14; §6 | ✔ | | | ✔ | | | Commissioning: yes. Answers: no | OPEN |
| D43 | Permanent deletion strategy for Stage 1 | R5 §3 D43; §6.5–6.6 | | | ✔ | ✔ | | ✔ | No | OPEN |
| D47 | Locking strategy for originals | R5 §3 D47 | | | ✔ | ✔ | | ✔ | No | OPEN |
| R-POL | Automatic or founder-led register recovery | R5 §3 R-POL; §5 | ✔ | | | | ✔ | | Provisionally | OPEN |
| D44 | Restart after an unrecoverable register loss | R5 §3 D44 | ✔ | | | | | | Yes | OPEN |
| D42 | Witness count (joint with D46) | R5 §3 D42 and D46 | ✔ | | ✔ | | ✔ | ✔ | Conditional record only | OPEN |
| D46 | Witness account separation (joint with D42) | R5 §3 D42 and D46 | ✔ | | ✔ | | | ✔ | Conditional record only | OPEN |
| D27 | Publishing limits, caretaker, second alarm contact | R5 §3 D27; §5.5; §7 | ✔ | ✔ | ✔ | | ✔ | ✔ | Limits provisionally | OPEN |
| D24 | Backup recovery point | R5 §3 D24 | ✔ | ✔ | ✔ | | | ✔ | Provisionally | OPEN |
| D36 | Language verification | R5 §3 D36 and D18 | ✔ | ✔ | | | | | State ability: yes. Choose: after trial | OPEN |
| D18 | Backup isolation | R5 §3 D36 and D18 | ✔ | ✔ | ✔ | | | ✔ | Preference only | OPEN |
| D54 | Witness storage path | R5 §3 D54; §9 | | | ✔ | | ✔ | ✔ | No (BLOCKED; provider evidence is mandatory first) | OPEN |
| D55 | Serving when the register gate cannot be read | R5 §3 D55; §5.5 | ✔ | ✔ | ✔ | | | ✔ | Stance only | OPEN |
| D39 | Serving during a witness outage | R5 §3 D39 and D48; §5.6 | ✔ | ✔ | ✔ | | | ✔ | Policy only | OPEN |
| D48 | Register check frequency | R5 §3 D39 and D48 | ✔ | | ✔ | | | | Provisionally | OPEN |
| D49 | S1 and S2 targets | R5 §3 "Further decisions"; §5.3; §5.7 | ✔ | ✔ | ✔ | | | ✔ | Wording only | OPEN |
| D50 | Whole-disk encryption | R5 §3 "Further decisions"; §12 Q14 | ✔ | ✔ | | | | ✔ | Preference only | OPEN |
| D51 | Background sync in the app | R5 §3 "Further decisions"; §12 Q14 | | ✔ | ✔ | | | ✔ | No | OPEN |
| D52 | Longest unnoticed-change window, per category | R5 §3 "Further decisions"; §12 Q14 | ✔ | | | | | ✔ | Provisionally | OPEN |
| D53 | Where the backup private key is kept | R5 §3 "Further decisions"; §12 Q14 | ✔ | ✔ | | | | | Preference only | OPEN |

Columns F, T, P, L and H are evidence categories. The Multi-dependency (M) column is a dependency classification, not an evidence category. "Can decide now" means a founder preference or provisional record only, never implementation approval. M is applied strictly by the definition in section 0; section 4 gives the reason for each M.

---

## 2. Decision entries

Option labels and wording are reproduced from the sources without change. Where the same identifier has a different meaning in another source, the entry says so.

### D14 — Legal requirements, personal data and launch gating

| Field | Content |
|---|---|
| Sources | R5 §3 D14; §6.3; §6.4; §12 Q1. V1.0 §23 D14 ("Legal review before public release") |
| Plain English | Whether to commission a lawyer now, and whether public launch waits until the lawyer's answers are in and satisfied |
| Options | (a) Legal review completed before building starts. (b) Legal review in parallel with building; public launch blocked until the legal requirements for each data class and function being launched (at minimum Q-L1 to Q-L5 and Q-L10) are identified and satisfied; uncertain classes or functions stay excluded or blocked. (c) Launch with deletion deferred and the review continuing after launch — "Listed for completeness; it does not meet the launch gate". (d) Launch without a review — "Does not meet the launch gate" |
| Existing recommendation | (b). "A founder's recorded disagreement ... cannot override an applicable legal obligation" [R5 §3 D14] |
| Evidence or advice required | Commissioning: none. Legal advice falls into three groups (section 3.3): **(1) Launch minimum:** Q-L1 to Q-L5 and Q-L10 must be answered and satisfied before public launch [R5 §6.3 "Launch"; §6.4]. **(2) Additional questions Q-L6 to Q-L9:** "The others gate the functions they concern" [R5 §6.4]. Whether any of them is needed before launch depends on the data classes, features and deletion strategy actually launched, and is not settled (ISS-03). **(3) Answers needed before specific decisions:** D43 needs Q-L3, Q-L4 and Q-L10 [R5 §3 D43]; D47 needs Q-L3 [R5 §3 D47]; storing originals at all needs Q-L1, Q-L3 and Q-L10 [R5 §6.3], and launching with stored originals needs Q-L3, Q-L4 and Q-L10 [R5 §6.6] (ISS-02); storing an excluded class needs Q-L1 and Q-L4; final requester statements need Q-L5; a retention period for requester data needs Q-L6 [R5 §6.3] |
| Dependencies | None to commission. D43, D47 and the launch gate depend on its answers |
| Decide now? | Commissioning, yes. The legal answers cannot be supplied by the founder |
| Status | OPEN |
| Source issues | ISS-01 (Q-L range pointer); ISS-02 (question sets for the originals gate); ISS-03 (Q-L6 to Q-L8 at launch) |

### D43 — Permanent deletion strategy for Stage 1

| Field | Content |
|---|---|
| Sources | R5 §3 D43; §6.3; §6.5; §6.6; §12 Q2, Q20. Prop §5 D43. Audit §C.3. V1.0 §23 D43 (different meaning: see source issues) |
| Plain English | How, if at all, a stored original document is permanently deleted in Stage 1 |
| Options (R5) | (0) Version 1.0's manual procedure. (1) No lock on originals. (3) Age-locked originals, overwritten after N days. (5) Deferral: takedown only, with the exclusion policy. (5p) Deferral, except deletion is built before launch for personal-data documents only. (6) Store no originals in Stage 1 |
| Existing recommendation | **(5)** with the exclusion policy, "only if the legal answers (Q-L3, Q-L4, Q-L10) permit deferral and the containment procedure of section 6.6, and the founder accepts the §16.8 departure". If erasure is required within a period: (5p) built and technically ready, or **(6)** adopted, or the affected classes stay excluded [R5 §3 D43]. R5 §1.4: "option (5), with (6) as the fallback". Option (6) "is not legal clearance" |
| Evidence or advice required | L: Q-L3, Q-L4, Q-L10. P: PV-A, PV-B, PV-D for (3) and (5p) |
| Dependencies | D14's answers first. Decided together with D47 |
| Decide now? | No |
| Status | OPEN |
| Source issues | ISS-04 (three meanings of D43; label (6) reused; (2) and (4) omitted). Record any decision with the full option wording and its source |

### D47 — Locking strategy for original documents

| Field | Content |
|---|---|
| Sources | R5 §3 D47; §9 V-2, V-3; §12 Q4. Prop §5 D47 |
| Plain English | Whether stored originals are locked forever, for N days, or not at all |
| Options | (a) Indefinite lock. (b) Lock for N days from upload. (c) No lock |
| Existing recommendation | (a) while deletion is deferred, only if Q-L3 accepts indefinite retention; if not, (5p) under D43 with (b) [R5 §3 D47] |
| Evidence or advice required | L: Q-L3. P: (a)'s protection is "documented for S3; not stated for the Workers binding" [R5 §3 D47]; R5 §9 links D47 to V-2 and V-3. The actual originals bucket's lock configuration and write path need verification; **no test identifier is defined for it** (ISS-11) |
| Dependencies | D14 (Q-L3); D43 |
| Decide now? | No |
| Status | OPEN |
| Source issues | ISS-11. Interpretation: under D43 (6), D47 is moot |

### R-POL — Automatic or founder-led register recovery

| Field | Content |
|---|---|
| Sources | R5 §3 R-POL; §5; §12 Q5. Rev §7 |
| Plain English | When the witness holds events the database lacks, does the system act automatically, and does the public service stay open meanwhile |
| Options | (i-c) Founder-led, closed. (i-o) Founder-led, open. (ii) The review's Mode R. (iii) The proposal's REG-4, which the review rejected |
| Existing recommendation | (i-c) [R5]. Revision 1 advised (i-o); the final review advised (ii) |
| Evidence or advice required | H: review of R5 §5 and §4.2 (b) [R5 §9; §11 item 5] |
| Dependencies | Interacts with D39 and D27 |
| Decide now? | Provisionally; confirm after the review |
| Status | OPEN |
| Source issues | ISS-09 (recommendations differ across documents) |

### D44 — Restart after an unrecoverable register loss

| Field | Content |
|---|---|
| Sources | R5 §3 D44; §4.2 (c); §12 Q6. V1.0 §23 D44. Audit §F.1 item 3 |
| Plain English | If the takedown record can never be proven complete, may the public service ever restart |
| Options | (a) Never. (b1) Restart with newly collected content only. (b2) Restart with earlier content re-verified item by item |
| Existing recommendation | (b1) [R5]. The proposal recommended (b2) |
| Evidence or advice required | None |
| Dependencies | None. The audit says to write it down first among D42, D44 and D46 [Audit §F.1 item 3] |
| Decide now? | Yes |
| Status | OPEN |
| Source issues | ISS-09 |

### D42 — Witness count (joint decision with D46)

| Field | Content |
|---|---|
| Sources | R5 §3 "D42 and D46"; §12 Q7. V1.0 §23 D42. Audit §C.2, §F.1 item 3 |
| Plain English | How many independent copies of the takedown register are kept |
| Options | A one witness. B1 two copies in two Cloudflare accounts. B2 two copies with two providers. C one witness with a non-blocking mirror |
| Existing recommendation | "Record both outcomes now". A with D46 (a) if the founder accepts D44 (b1), D43 (5) and the shared-compromise risk; otherwise A with D46 (c), after PV-15 and PV-16 pass [R5 §3] |
| Evidence or advice required | P: the D54 witness-path evidence (PV-1, PV-2, PV-16). H: the copy-path and register reviews. Option C: mirror rules and tests are "not yet written" [Audit §C.2] |
| Dependencies | D44 first; then D43's direction; then D54. Joint with D46 |
| Decide now? | A conditional record covering both outcomes only |
| Status | OPEN |
| Source issues | ISS-13 (D54 not listed in R5's dependencies for D42/D46); ISS-15 (audit and review timing) |

### D46 — Witness account separation (joint decision with D42)

| Field | Content |
|---|---|
| Sources | R5 §3 "D42 and D46"; §9 V-8; §12 Q7. V1.0 §23 D46; §16.13. Audit D46 entry |
| Plain English | Whether the witness lives in the main Cloudflare account or somewhere separate |
| Options | (a) Main account. (b) Second account, same sign-in. (c) Second account, separate sign-in. (d) Second provider |
| Existing recommendation | As D42. R5's default reverses Version 1.0's recommendation of (c). A with (a) "is not equivalent to an isolated witness account" [R5 §3] |
| Evidence or advice required | P: PV-16 as part of the D54 evidence whatever option is chosen; PV-15 in addition if (c) remains under consideration [R5 §9 V-8] |
| Dependencies | D44; D43; D54; joint with D42 |
| Decide now? | A conditional record only |
| Status | OPEN |
| Source issues | ISS-15 |

### D27 — Publishing limits, caretaker permissions and workload

| Field | Content |
|---|---|
| Sources | R5 §3 D27; §5.3; §5.5; §7; §12 Q9, Q22. V1.0 §23 D27; §14.8 |
| Plain English | How many notices to publish, who covers absences, and what that person may do |
| Options | Limits: (a) 2 a day, 10 a week, 80 open; (b) 1 a day, 4 a week, 30 open; (c) at most 3 a week, 20 open, with further caps, on three fixed days. Caretaker: (e0) none; (e1) pause banner, takedown, correction marker; (e2) as (e1) plus caretaker closure; (e3) as (e1) plus a per-notice hold. Second alarm contact: yes or no |
| Existing recommendation | Limits (c), provisional until the operational exercise; caretaker (e2), which counts as (e1) until established; a second alarm contact [R5 §3 D27] |
| Evidence or advice required | T: the operational exercise [R5 §7.5]. P: CT-1 to CT-6 for (e2) [R5 §5.5]. H: caretaker closure is in the review scope [R5 §11 item 5]. A real person for the caretaker and second-contact roles |
| Dependencies | D55 (CT tests); D36 (time per notice) |
| Decide now? | Limits provisionally; caretaker after a person is found and the tests pass |
| Status | OPEN |
| Attached questions | UQ-07 (who), UQ-08 (partial reliance) |
| Source issues | ISS-16 (unmeasured workload) |

### D24 — Backup recovery point

| Field | Content |
|---|---|
| Sources | R5 §3 D24; §12 Q10. V1.0 §23 D24 (wider scope) |
| Plain English | How much data entry could be lost if the database is lost entirely |
| Options | (a) Weekly backup set only. (b) A scripted backup after each publishing day. (c) A backup on every day with changes |
| Existing recommendation | (b) [R5] |
| Evidence or advice required | T and P: the backup procedure "Assumed; never executed" (V-10); manifest prototype; backup acceptance cases; level-3 restore [R5 §9] |
| Dependencies | D27 (publishing days) |
| Decide now? | Provisionally |
| Status | OPEN |
| Source issues | ISS-05 (D24's scope is narrower than Version 1.0's) |

### D36 — Language verification

| Field | Content |
|---|---|
| Sources | R5 §3 "D36 and D18"; §8.1; §12 Q11. V1.0 §23 D36. Audit §F.1 item 7 |
| Plain English | Who confirms each notice is correct in Bengali, Hindi and English |
| Options | (a) The founder verifies all three. (b) The founder plus a paid second reader for any language the founder cannot verify. (c) Version 1.0's exception to requirement R5 |
| Existing recommendation | The founder states ability per language and runs a timed trial with an independent reader; then (a) or (b) [R5] |
| Evidence or advice required | T: the language trial |
| Dependencies | None to state ability |
| Decide now? | State ability: yes. Choose an option: after the trial |
| Status | OPEN |
| Source issues | R5 §12 unresolved contradiction "R5 and the solo founder" (ISS-20) |

### D18 — Backup isolation

| Field | Content |
|---|---|
| Sources | R5 §3 "D36 and D18"; §12 Q12. V1.0 §23 D18 (different option letters). Prop DAT-6 |
| Plain English | Where backups are kept away from the main account |
| Options | (a) The founder's computer and one drive. (b) Two encrypted drives, one away from home, swapped monthly. (c) or (d) An encrypted copy in a second account or at a second provider |
| Existing recommendation | (b) [R5] |
| Evidence or advice required | T and P: backup tests (V-10, the manifest prototype, acceptance cases, BX-1 to BX-3) |
| Dependencies | D50; D53 (the key must not sit with the off-site drive [Prop DAT-6]) |
| Decide now? | Preference only |
| Status | OPEN |
| Source issues | ISS-06 (option letters differ from Version 1.0); ISS-12 (D18 and D53 not cross-referenced in R5) |

### D54 — Witness storage path if R2 cannot provide the guarantee

| Field | Content |
|---|---|
| Sources | R5 §3 D54; §9 V-1, V-2, V-3, "V-3 in detail"; §12 Q16. V1.0 §17.12 PV-1, PV-2, PV-16 |
| Plain English | If the storage service can't prove that a written takedown record can never be changed, how is the witness written instead |
| Options | (a) Use the S3 interface from the Worker, if the S3 path passes and the binding does not. (b) A different storage service, only if it passes the same three tests. (c) No external witness in Stage 1; the design goal of section 5 is not met. (d) Keep D42's mirror idea (C) as detection only |
| Existing recommendation | "None yet. BLOCKED on PV-1, PV-2 and PV-16. Decide after the tests" [R5 §3 D54] |
| Evidence or advice required | P (**mandatory before deciding**): PV-1, PV-2, PV-16 (V-1 to V-3); the read-back part maps to V-19/PV-3. H: for **option (a)**, the required copy-path review is identified [R5 §9 "Human review needed"; §11 item 5; §4.1 C2]. For **options (b), (c) and (d)**, the required human-review scope is not specified in the sources and remains unresolved (ISS-13) |
| Dependencies | Provider evidence first |
| Decide now? | No |
| Status | OPEN (BLOCKED) |
| Source issues | ISS-13 (decision logic not defined for every case); ISS-19 (PV-1 path scope); ISS-11 |

**Test mapping, as Revision 5 §9 states it** (not changed here): V-1 → "PV-1 through the path the writer uses"; V-2 → "PV-16 (S3 path)"; V-3 → "PV-2 on the binding; PV-1 and PV-16 on the S3 path"; V-8 → "PV-15 and PV-16"; V-19 → "PV-3". Version 1.0 defines PV-1 and PV-2 on the Workers binding (scratch bucket) and PV-16 as "The API's path to the witness account" through S3 [V1.0 §17.12]. Neither PV-2 nor PV-16 alone proves the actual originals bucket is correctly configured.

### D55 — Public serving when the register gate cannot be read

| Field | Content |
|---|---|
| Sources | R5 §3 D55; §5.1; §5.3 SV-7, SV-8; §5.5; §12 Q19, Q23. V1.0 §16.13 |
| Plain English | If the app can't check whether serving is allowed, does it stop serving |
| Options | (a) Fail closed at once. (b) Version 1.0's rule: keep the last value read for up to 20 minutes, then refuse. (c) Keep serving without limit. Separately, gate-read interval: at most once a minute per instance, or on every request |
| Existing recommendation | (a), with the once-a-minute interval; this departs from Version 1.0's 20-minute rule [R5 §3 D55] |
| Evidence or advice required | P: CT-3, CT-4. T: a cost measurement for the read interval |
| Dependencies | Caretaker closure (R5 §5.5) depends on D55, and D55's reasoning relies on caretaker closure (ISS-08) |
| Decide now? | Stance only |
| Status | OPEN |
| Attached questions | UQ-09 (gate-read interval) |

### D39 — Serving during a witness outage

| Field | Content |
|---|---|
| Sources | R5 §3 "D39 and D48"; §5.3 SV-2; §5.6; §12 Q8. V1.0 §23 D39 (different option letters) |
| Plain English | Does the public app keep working while the takedown-record storage is unreachable, and for how long |
| Options | (a) Close after 20 minutes. (b) Keep serving while the rollback hint can be read, and close when it shows a rollback. (c) Keep serving up to H hours, then close |
| Existing recommendation | A combination: keep serving; close at once on rollback evidence; in any case close no later than H = 24 hours [A] after the last successful register check, which can be earlier than 24 hours after the outage began [R5 §3] |
| Evidence or advice required | The automatic closure is BLOCKED until the stale-check alarm path is decided and OC-1 to OC-6 pass [R5 §5.6; §9] |
| Dependencies | UQ-06 (alarm path); D48; D55; R-POL |
| Decide now? | Policy only |
| Status | OPEN |
| Source issues | ISS-06 (option letters differ; default is a combination) |

### D48 — Register check frequency

| Field | Content |
|---|---|
| Sources | R5 §3 "D39 and D48"; §9 V-13 |
| Plain English | How often the system checks the takedown register |
| Options | Every 5, 15 or 60 minutes |
| Existing recommendation | 15 minutes [A]. Neon about US$11–15 a month only if monitoring does not read the database; otherwise about US$19 [R5] |
| Evidence or advice required | P: V-13 / PV-12. Cloudflare documents no guarantee that Cron Triggers run [R5 §9 V-13] |
| Dependencies | None |
| Decide now? | Provisionally |
| Status | OPEN |

### D49 — S1 and S2 targets

| Field | Content |
|---|---|
| Sources | R5 §3 "Further decisions"; §5.3; §5.5; §5.7; §8; §12 Q13. V1.0 §14.8. Rev H-10 |
| Plain English | What the plan says about how fast corrections and takedowns are handled, and when |
| Options | No labelled options in R5. Proposed restatement: S1 within 24 hours; S2 the same day for personal data and within 2 working days otherwise; each applies while the Owner or a caretaker is available; during a witness outage, only via SV-3 or once caretaker closure is established. Rev H-10's alternatives ("within 24 hours of receipt"; "a second daily glance and a phone filter") are not listed in R5 |
| Existing recommendation | The restatement above [R5 §3] |
| Evidence or advice required | Normal operation: timed takedown drills [R5 §8; Rev H-10]. Witness outage: PV-7, RD-11, EW-1 to EW-3 [R5 §5.7]. Caretaker closure: CT-1 to CT-6 [R5 §5.5] |
| Dependencies | D27; D55 |
| Decide now? | Wording provisionally |
| Status | OPEN |
| Distinctions to keep | In Version 1.0, S1 and S2 are **stop rules** that stop "Publishing new notices" when work is overdue [V1.0 §14.8]. A written target is not evidence of performance. The emergency-list tests apply to outage claims, not to normal-operation performance. No takedown time is guaranteed |
| Source issues | ISS-10 (launch status of safeguard tests); ISS-14 (stop rules recast as targets) |

### D50 — Whole-disk encryption

| Field | Content |
|---|---|
| Sources | R5 §3 "Further decisions"; §12 Q14. Prop DEL-4 |
| Plain English | Encrypt the founder's computer and both backup drives |
| Options | No labelled options; R5 §12 Q14 asks yes or no |
| Existing recommendation | None in R5. Prop DEL-4 calls it "required [Founder]" |
| Evidence or advice required | Interpretation: a recovery-key check and a restore from an encrypted drive. R5 defines no test |
| Dependencies | D18; D53 |
| Decide now? | Preference only |
| Status | OPEN |
| Source issues | ISS-12 |

### D51 — Background sync in the app

| Field | Content |
|---|---|
| Sources | R5 §3 "Further decisions"; §8 (deferred list); §12 Q14. Prop PUB-5 |
| Plain English | Whether the app updates notices without being opened |
| Options | No labelled options. Prop PUB-5: "a background sync once a day" as a founder option |
| Existing recommendation | None; deferred, "Play rules unverified" [R5 §8] |
| Evidence or advice required | T: an Expo prototype. P: whether background tasks meet Play's rules |
| Dependencies | None |
| Decide now? | No |
| Status | OPEN |

### D52 — Longest unnoticed-change window, per category

| Field | Content |
|---|---|
| Sources | R5 §3 "Further decisions"; §12 Q14. Prop PUB-3 |
| Plain English | How long a changed deadline can go unnoticed before a recheck catches it, for each category |
| Options | No labelled options; a value per category. Prop PUB-3 example: "up to 7 days for recruitment notices [A, Founder]" |
| Existing recommendation | None |
| Evidence or advice required | None to set provisionally; confirmed by the operational exercise [R5 §7.5] |
| Dependencies | D27; D51 |
| Decide now? | Provisionally |
| Status | OPEN |

### D53 — Where the backup private key is kept

| Field | Content |
|---|---|
| Sources | R5 §3 "Further decisions"; §12 Q14. Prop DAT-6. V1.0 §16.13 (offline note "kept with the backup key") |
| Plain English | Who and what can decrypt the backups |
| Options | No labelled options in R5. Prop DAT-6: offline only, two copies in two places, neither with the off-site drive, not in the password manager; or, if the founder chooses, the password manager |
| Existing recommendation | None in R5. Prop DAT-6's position is offline only |
| Evidence or advice required | Interpretation: a restore drill proving the stored key decrypts a real backup set |
| Dependencies | D18 |
| Decide now? | Preference only |
| Status | OPEN |
| Source issues | ISS-12 |

---

## 3. Unresolved questions without their own decision ID

Register identifiers UQ-01 to UQ-09 are assigned here for tracking only. They are not decision IDs and do not appear in the sources.

### 3.1 Standalone questions (R5 §12)

| ID | R5 ref | Question (R5 wording, condensed) | Plain English | Needs | Depends on | Decide now? | Status |
|---|---|---|---|---|---|---|---|
| UQ-01 | §12 Q3; §6.2 | Accept not storing documents that list private individuals, keeping only facts and the official link? | Adopt the exclusion policy | F, with L context (Q-L1, Q-L3) | D14 | Provisionally | OPEN |
| UQ-02 | §12 Q15; §5.2 RB-7 | If no tool-recorded head can be recovered, may the founder reopen on weaker evidence, or must the service stay closed and go to D44? | What to do when the evidence for a safe reopening is gone | F, H | D44; R-POL | Provisionally | OPEN |
| UQ-03 | §12 Q17; §9; §11 item 5 | Who will review the copy path, the register policy and the epoch design? | Find the independent human security reviewer | F (choose a person) | None | Yes | OPEN |
| UQ-04 | §12 Q18; §9; §11 item 4 | Authorise a separate Cloudflare account for staging and tests, and running the provider checks and CT-1 to CT-6? | Allow the tests to happen | F | None | Yes | OPEN |
| UQ-05 | §12 Q21; §5.5 question 5 | Require a second sign-in factor for the caretaker? | Caretaker sign-in security | F (depends on the identity provider configured for Access) | D27 | Provisionally | OPEN |
| UQ-06 | §12 Q24; §5.6 question 4 | How is the founder alerted if the scheduled check stops, given that the monitor must not read the database [Rev M-10]? "This is OPEN; the plan proposes no mechanism" | Choose an alarm path for a dead check | F, P (OC-6) | — | No mechanism exists to choose yet | OPEN |

### 3.2 Questions attached to a numbered decision

| ID | R5 ref | Question | Attached to | Needs | Status |
|---|---|---|---|---|---|
| UQ-07 | §12 Q9 | "Who would the caretaker and the second alarm contact be?" | D27 | F (find people) | OPEN |
| UQ-08 | §12 Q22; §5.5 | If CT-1 to CT-6 pass, rely on caretaker closure as a partial safeguard for outages in which the database is writable, knowing it cannot work when writes fail? | D27 | F, P (CT-1 to CT-6) | OPEN |
| UQ-09 | §12 Q23; §5.5 question 2 | Is about a minute per Worker instance acceptable for a closure to take effect, or read the gate on every request at higher database cost? | D55 | F, T (cost) | OPEN |

### 3.3 Legal questions for qualified review (R5 §6.4)

These are questions for a lawyer, not founder decisions. The founder cannot answer them; the founder decides whether and when to ask (D14).

**The ten questions do not share one launch-gate status.** R5 §6.4: "Minimum set for launch: Q-L1 to Q-L5 and Q-L10 (D14). The others gate the functions they concern." The "Gates named in R5" column lists every place R5 ties a question to a decision or function. Where R5 names none, the table says so.

| ID | Question (R5 §6.4, condensed) | Group | Gates named in R5 | Status |
|---|---|---|---|---|
| Q-L1 | May the service store and republish government notices that name officials and offices, and keep originals indefinitely? | Launch minimum | Public launch [§6.3, §6.4]; storing originals at all [§6.3]; storing an excluded class [§6.3] | OPEN |
| Q-L2 | Do each source's collection terms permit downloading, storing and republishing? | Launch minimum | Public launch [§6.4] | OPEN |
| Q-L3 | If a stored original is later found to hold a private individual's personal data, may it be kept privately (locked, in backups), and for how long? | Launch minimum | Public launch; storing originals at all [§6.3]; launching with stored originals [§6.6]; legal permission to defer deletion, with Q-L4 [§6.3]; D43; D47 [§3] | OPEN |
| Q-L4 | Is there a duty, with a deadline, to erase such data permanently? | Launch minimum | Public launch; storing an excluded class [§6.3]; launching with stored originals [§6.6]; a legal requirement to delete [§6.3]; D43 [§3] | OPEN |
| Q-L5 | What must a person asking for takedown or deletion be told at each status? | Launch minimum | Public launch; final wording of requester and takedown statements [§6.3] | OPEN |
| Q-L6 | How long may requesters' and reporters' data be kept? | Additional, conditional | A retention period for requester data [§6.3]. Whether it is needed before launch is unsettled (ISS-03) | OPEN |
| Q-L7 | Is a hash of a redacted short number acceptable in the register? | Additional, conditional | No specific gate named in R5. Whether it is needed before launch is unsettled (ISS-03) | OPEN |
| Q-L8 | Must anything be done about copies on phones, in Neon history or in computer backups? | Additional, conditional | No specific gate named in R5. Whether it is needed before launch is unsettled (ISS-03) | OPEN |
| Q-L9 | If deletion is later built with an age lock, is waiting for the lock age acceptable? | Additional, conditional | No specific gate named in R5. **Interpretation:** by its wording it matters only if deletion is built with an age lock (D43 (3) or (5p) with D47 (b)) | OPEN |
| Q-L10 | After an exclusion failure, must anyone be notified, when, and what incident evidence must or may be kept? | Launch minimum | Public launch; storing originals at all [§6.3]; launching with stored originals [§6.6]; D43 [§3]; incident procedure steps 5 and 6 [§6.6] | OPEN |

---

## 4. Items by evidence category and dependency classification

| Category | Items |
|---|---|
| **F — Founder-owned** (a preference or policy the founder can state) | D14 (commissioning), R-POL (stance), D44, D42/D46 (conditional record), D27 (limits; people), D24, D36 (stating ability), D18, D55 (stance), D39 (policy), D48, D49 (wording), D50, D52, D53; UQ-01, UQ-02, UQ-03, UQ-04, UQ-05, UQ-06, UQ-07, UQ-08, UQ-09 |
| **T — Practical test or demonstration** | D36 (language trial); D27 (operational exercise); D24 and D18 (backup and restore); D39 (automatic closure); D49 (timed takedown drills); D50 and D53 (key and restore checks, interpretation); D51 (prototype); D55 (cost measurement); UQ-09 |
| **P — Provider verification** | D54 (PV-1, PV-2, PV-16); D42/D46 (via D54; PV-15 for D46 (c)); D47 (originals bucket and path; no test ID defined); D43 options (3) and (5p) (PV-A, PV-B, PV-D); D27 (e2) and UQ-08 (CT-1 to CT-6); D55 (CT-3, CT-4); D39 (OC-1 to OC-6); D48 (V-13); D49 outage claims (PV-7, RD-11, EW-1 to EW-3); D24 and D18 (V-10, V-11, BX-1 to BX-3); D51 (Play rules); UQ-06 (OC-6) |
| **L — Legal advice** | D14; D43; D47; UQ-01; Q-L1 to Q-L10 |
| **H — Independent human security review** | R-POL; D42 (witness design); D54 (option (a): the required copy-path review is identified; options (b), (c) and (d): the required review scope is not specified and remains unresolved, ISS-13); D27 (caretaker closure); UQ-02 [R5 §9; §11 item 5] |
| **M — Multiple dependencies** (two or more other decisions, or two or more of T, P, L, H) | D43 (P, L; D14, D47); D47 (P, L; D14, D43); D42 (P, H; D44, D43, D54); D46 (D44, D43, D54); D27 (T, P, H; D55, D36); D24 (T, P); D18 (T, P; D50, D53); D54 (P, H); D55 (T, P); D39 (T, P; UQ-06, D48, D55, R-POL); D49 (T, P; D27, D55); D50 (D18, D53); D51 (T, P); D52 (D27, D51); UQ-02 (D44, R-POL) |
| **Not M** (for checking) | D14 (L only; no decision dependency); R-POL (H only); D44; D36 (T only); D48 (P only); D53 (T only; one decision dependency, D18); UQ-01 (L context; one dependency, D14); UQ-03; UQ-04; UQ-05 (one dependency, D27); UQ-06 (P only); UQ-07, UQ-08 (one attached decision, D27); UQ-09 (T only; attached to D55) |

---

## 5. Resolution sequence (dependency-aware)

Each phase lists what must come first. Nothing in a later phase should be recorded as DECIDED before its prerequisites are met.

| Phase | Items | Must come first | Output |
|---|---|---|---|
| **0. Enablers** | UQ-04 (authorise staging account and tests); UQ-03 (find the reviewer); D14 (commission the lawyer) | Nothing | The three evidence tracks can start |
| **1. Founder records, provisional** | D36 (state language ability); D44; UQ-01; then D42/D46 conditional record; R-POL stance; D18, D50, D53 preferences; D24; D48; D27 limits and UQ-07 (people); D55 stance; D39 policy; D49 wording; D52; UQ-05 | Phase 0 for the D42/D46 record only (D44 written down first, per Audit §F.1 item 3) | PROVISIONAL entries in section 7, each listing its outstanding evidence |
| **2. Evidence gathering, in parallel** | Legal, launch minimum: Q-L1 to Q-L5 and Q-L10 (this includes Q-L3, Q-L4 and Q-L10, which D43 and D47 also need). Legal, additional and conditional: Q-L6 to Q-L9, as the data classes, features and deletion strategy require; whether any is needed before launch is unsettled (ISS-03). Provider: PV-1, PV-2, PV-16 (D54); PV-15 if D46 (c); V-6, V-7, V-13, V-19; verification of the actual originals bucket and write path; V-10, V-11, V-18. Safeguards: CT-1 to CT-6; OC-1 to OC-6 (after UQ-06); PV-7, RD-11, EW-1 to EW-3; BX-1 to BX-3. Practical: language trial; operational exercise; takedown drills (normal and outage); 72-hour rehearsal; restore and key drills. Review: R5 §§4.1, 4.2, 5, 5.5, 4.2 (b) | Phase 0 | Evidence and advice recorded |
| **3. Evidence-dependent decisions** | Witness and deletion chain, in this order: (1) D43 direction, decided together with D47, after the legal answers Q-L3, Q-L4 and Q-L10; (2) the final D54 decision, after its provider evidence (PV-1, PV-2, PV-16). That evidence is gathered in parallel during Phase 2; only the final D54 decision follows D43's direction. R5 does not itself make D54 depend on D43; this order follows the register's D42/D46 chain below; (3) D42/D46 final configuration, after D43's direction, the D54 decision and the required provider evidence (PV-16; PV-15 if D46 (c)). Independently of that chain: D36 option; D27 caretaker option and UQ-08; D55 final and UQ-09; UQ-06 then D39 mechanism; D49 claims; D51; D24 confirmation; D50 and D53 implementation; UQ-02 | The relevant Phase 2 evidence | DECIDED entries, each citing its evidence |
| **4. Before any launch approval** | The launch-minimum legal questions (Q-L1 to Q-L5 and Q-L10) answered, with every resulting requirement satisfied [R5 §6.3]. Clarify the open launch-gate questions: ISS-03 (whether any of Q-L6 to Q-L9 applies to what is launched); ISS-02 (the originals conditions); ISS-10 (whether launch may proceed with safeguards LIMITED or BLOCKED; Version 1.0 §17.12 A1 to A12; "Required for Stage 1" versus launch, tied to Version 1.0 D21) | Phases 2 and 3 | A clarified launch gate. This register does not grant launch approval |

Critical chains:
- D14 → launch minimum (Q-L1 to Q-L5, Q-L10) answered and satisfied → launch gate. Q-L6 to Q-L9 join this chain only where the data classes, features or deletion strategy require them (ISS-03).
- D14 → Q-L3, Q-L4, Q-L10 → D43 ↔ D47 (decided together).
- D44 → D42/D46 conditional record → D43 direction → D54 (PV-1, PV-2, PV-16; PV-15 if D46 (c)) → D42/D46 final.
- UQ-06 → OC-1 to OC-6 → D39 automatic closure.
- D55 ↔ caretaker closure (CT-1 to CT-6) → D27 (e2) and UQ-08 → D49 outage claims.
- D36 trial and the operational exercise → D27 limits → D52.

---

## 6. Source issues and ambiguities

Recorded as found; none is resolved by this register.

| ID | Issue | Where |
|---|---|---|
| ISS-01 | D14's Question row points to "Q-L1 to Q-L9", but §6.4 lists Q-L1 to Q-L10 (Q-L10 added in revision 3) | R5 §3 D14; §6.4; §1.2 |
| ISS-02 | The originals conditions name different question sets: §6.3 (Q-L1, Q-L3, Q-L10) and §6.6 (Q-L3, Q-L4, Q-L10). They apply cumulatively but lack a cross-reference; before launch, §6.3 alone omits Q-L4 and Q-L2 | R5 §6.3; §6.6; §3 D43 |
| ISS-03 | Whether Q-L6, Q-L7 and Q-L8 must be answered before launch; their data classes exist at launch, and the minimum set is "at minimum" | R5 §6.3; §6.4 |
| ISS-04 | D43 has three meanings across documents (V1.0: who deletes; Audit §C.3 numbering; Prop and R5: how). R5 reuses label (6) with a new meaning ("store no originals"; in Prop and Audit, (6) is "Option 0, with backups in another account") and omits (2) and (4) without explanation | V1.0 §23; Audit §C.3; Prop §5; R5 §3 |
| ISS-05 | D24's scope in R5 is narrower than Version 1.0's (which also covers RTO, the backup role, the encryption tool and the acceptance test) | V1.0 §23 D24; R5 §3 D24 |
| ISS-06 | Option letters differ across documents for D39, D18 and D46; R5's D39 default is a combination of options | V1.0 §23; R5 §3 |
| ISS-07 | About 30 Version 1.0 decisions are OPEN outside R5's register, including D31 (which V1.0 says to review first), D11, D12, D13, D20, D21, D29, D33, D35, D38, D40 and D41 | V1.0 §23 |
| ISS-08 | Circular dependencies: D43 ↔ D47; D55 ↔ caretaker closure; D49 ↔ D27 and the emergency list; D42/D46 ↔ D44, D43, D54 | R5 §3; §5.5 |
| ISS-09 | Recommendations differ between documents: R-POL ((i-o) in revision 1, (i-c) in R5, (ii) in Rev); D44 ((b2) in Prop, (b1) in R5); D46 ((c) in V1.0, (a) in R5) | R5 §3; §12; Rev §7; Prop; V1.0 §23 |
| ISS-10 | Whether public launch may proceed with the emergency list LIMITED and caretaker closure and the automatic closure BLOCKED. R5 §8 lists the tests as required for Stage 1 without qualification; R5 §9 qualifies them; V1.0 §17.12 A2 and A7 are not reconciled, and A8 conflicts with deferring deletion; "Stage 1" versus launch ties to V1.0 D21 | R5 §8; §9; §11 item 6; V1.0 §17.12; §23 D21 |
| ISS-11 | No test identifier for the actual originals bucket's lock configuration or write path. V-2's named test, PV-16, covers the witness-account S3 path; PV-2 (part of V-3) covers the binding on a scratch bucket. Neither alone proves the originals bucket is correctly configured. The build-prerequisite list is not branched by D54 outcome | R5 §9; §3 D47; V1.0 §17.12 |
| ISS-12 | D50 is optional in R5 but "required [Founder]" in Prop DEL-4. D53 and D18 interact (the key must not sit with the off-site drive) and R5 does not cross-reference them | R5 §3; Prop DEL-4, DAT-6 |
| ISS-13 | D54 decision logic is not defined for every case: what happens if the binding passes; whether options other than (a) remain if the binding fails and S3 passes; which option if both fail; whether (c) may be chosen before the tests; whether PV-3 belongs in D54's evidence; whether (b) corresponds to D46 (d); (b) not linked to V1.0 D41; (c) has no design; the (d) mirror is undefined and "mirror" has two meanings; D54 is not listed in D42/D46's dependencies; whether the required human review covers (b), (c) or (d) | R5 §3 D54; §9; §11 item 5; Audit §C.2, R-43; V1.0 §23 D41 |
| ISS-14 | D49 recasts Version 1.0's stop rules S1 and S2 as targets; whether the restatement changes when the stop rules trigger is not stated; Rev H-10's alternatives are not listed; whether to publish a takedown policy with stated worst cases is open | R5 §3 D49; V1.0 §14.8; Rev H-10 |
| ISS-15 | Timing of D46: the Audit says do not decide D46 until PV-15 and PV-16 have run and decide D43 before D46; R5 and Rev allow recording both outcomes now. Reconcilable only if the early record is conditional. R5 also lists PV-16 both as D54 evidence and under V-8 for D46 (c) | Audit D43, D46 entries; Rev §7, H-7; R5 §3; §9 |
| ISS-16 | Unmeasured assumptions underpin several defaults: the 758-minute week, H = 24, 10 minutes per language, costs, a 60-second propagation target | R5 §7; §3; §5.6; §5.7 |
| ISS-17 | No guarantee in rollback scenarios RB-3, RB-4 and RB-8; authenticity of events cannot be established after a compromise | R5 §5.2; §4.2 (b); §12 |
| ISS-18 | Revisions 2 to 5 of R5 were not cross-checked by a second reviewer; the revision label was not updated after the 5.1 wording change. All documents were produced by the same AI assistant and are not an independent audit | R5 §1 |
| ISS-19 | PV-1 path scope: Version 1.0 defines PV-1 on the Workers binding only; R5 applies it "through the path the writer uses" (V-1) and "on the S3 path" (V-3). R5's V-3 test column lists only PV-2 for the binding. Version 1.0's S3 create-only evidence (PV-16) does not mention concurrent attempts, which the guarantee requires | V1.0 §17.12; R5 §9 |
| ISS-20 | Contradictions R5 itself leaves to the founder: R5 and the solo founder (D36); deferral and Version 1.0 §16.8 (D14, D43); the design goal and what can be detected (RB-3, RB-4, RB-8); R-POL alternatives; D44 and D46 reversing earlier recommendations; S2 and one person; authenticity after compromise | R5 §12 "Contradictions this plan could not resolve" |
| ISS-21 | The stale-check alarm (UQ-06) has no decision ID or mechanism, yet blocks D39's automatic closure. Version 1.0 plans heartbeat monitoring under D35 for Stage 2 only | R5 §5.6; §12 Q24; V1.0 §23 D35 |

---

## 7. Decision history

Every change to any item is recorded here, newest last. An entry records what changed, not a reason to skip evidence.

| # | Date | Item | Change | Status before → after | Evidence or advice relied on | Recorded by | Notes |
|---|---|---|---|---|---|---|---|
| 1 | 23 Nov 2026 | All | Register created from R5 and the final Founder Decision Brief | — → OPEN (all 20 decisions, UQ-01 to UQ-09, Q-L1 to Q-L10) | None | Prepared by the AI assistant; not reviewed | No decision taken; no test, legal review or provider verification performed |
| 2 | 23 Nov 2026 | Register only | Consistency correction. M applied strictly (added to D24, D51, D54, D55, UQ-02; removed from D53). UQ-06 and UQ-08 added to F in section 4. D14's legal evidence split into launch minimum, additional conditional questions and decision-specific answers. Section 3.3 and the sequence distinguish the legal groups. D54's review scope stated per option | OPEN → OPEN (no status changed) | None | Prepared by the AI assistant; not reviewed | Classification and wording only; no option, recommendation or decision changed |
| 3 | 23 Nov 2026 | Register only | Corrected UQ-02 evidence requirements from F, H, M to F, H; M remains its multiple-dependency classification in section 4. Corrected Phase 3 ordering to D43 with D47 first, final D54 after provider evidence, then final D42/D46 configuration | OPEN → OPEN (no status changed) | None | Prepared by the AI assistant; not reviewed | Classification and sequencing corrections only; no founder decision, option, recommendation or approval changed |
| 4 | 23 Nov 2026 | Register only | Terminology clarification: section 0 now separates the evidence categories (F, T, P, L, H) from the dependency classification (M); the section 1 column is renamed "Multi-dependency (M)", with an explanatory sentence | OPEN → OPEN (no status changed) | None | Prepared by the AI assistant; not reviewed | Terminology only; no definition, classification, decision, option, recommendation or sequence changed |

**How to record a future change.** Add a row with:
- the item ID;
- the exact option chosen, quoted with its source (for D43, the full option text, because of ISS-04);
- PROVISIONAL or DECIDED;
- the evidence, advice or review relied on, with dates and where it is kept;
- any condition attached (for example "conditional on D43 (5)");
- who recorded it.

Do not record DECIDED for an item whose section 2 entry lists evidence that has not been obtained. Mark earlier entries SUPERSEDED rather than deleting them.

---

*All 20 numbered decisions, the nine additional questions UQ-01 to UQ-09 and the ten legal questions Q-L1 to Q-L10 are OPEN. Nothing here approves any architecture, authorises implementation, or records any test, legal review or provider verification as done.*
