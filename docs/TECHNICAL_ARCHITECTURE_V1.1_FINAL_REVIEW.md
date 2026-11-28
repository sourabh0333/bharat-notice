# Bharat Notice — Final Adversarial Review of the Version 1.1 Correction Proposal

| Field | Value |
|---|---|
| Status | **REVIEW ONLY.** This report approves nothing and changes nothing. The founder decides |
| Date | 22 November 2026 |
| Documents reviewed | `docs/TECHNICAL_ARCHITECTURE.md` (Version 1.0, unchanged); `docs/TECHNICAL_ARCHITECTURE_AUDIT_V1.0.md` (unchanged); `docs/TECHNICAL_ARCHITECTURE_V1.1_CORRECTION_PROPOSAL.md` (the proposal, unchanged) |
| Files changed | None. This report is the only file created |

## How this review was done, and what it is not

**It is an internal review, not independent external verification.** The same assistant drafted Version 1.0, the audit, the correction proposal and this review. To reduce that bias, the work was split between six separate reviewers. Each was a separate instance of the same model, given a narrow scope and told to try to break the proposal:

- register fencing and stale processes;
- witness authenticity and automatic recovery;
- permanent deletion;
- availability and workload;
- contradictions across the whole proposal;
- a re-read of the providers' documentation.

They share the author's training, and they may share its blind spots. A human reviewer with security and storage experience should look at the critical findings before the founder relies on them.

**What was read.**
- The proposal and the audit were read in full.
- Version 1.0 was read in full for the sections the proposal changes: 13.6, 14, 16.12, 16.13, 17.6 to 17.12, 18 to 23. The rest was searched to check references.
- Provider pages were read on 21–22 November 2026: R2 bucket locks, tokens, temporary credentials, lifecycle rules, Workers bindings, the Workers cache and Workers Cache, Hyperdrive query caching, and Cloudflare audit logs.

**What was not done.** Nothing was executed. No account, bucket, credential or deployment was created. No test has been run, and none is recorded as passed.

**Labels.**
- **Documented:** a provider page says so, as read.
- **Not stated:** looked for and not found.
- [A]: an estimate of this review.
- [P]: has to be observed on the real service.

Proposal references use its own numbering, for example "REG-2 rule 3" or "section 7".

---

## 1. Overall verdict

**FURTHER CORRECTION REQUIRED. The proposal is not ready to be turned into Version 1.1.**

What the proposal gets right is substantial:
- It keeps the product, the scope and the stack.
- It removes the account-wide deletion credential from routine use.
- It closes the insert path to publishing (PUB-1).
- It makes rechecks leave evidence.
- It is honest about most of its limits.

The publishing workstream (4.C) and most of the data workstream (4.E) are close to ready.

It cannot go forward as written, for three reasons.

1. **The register rules still contain ways to lose a takedown or to close the service for good.** Two are critical:
   - automatic import is authorised by nothing more than a valid hash chain, which anyone holding the witness key can produce;
   - REG-2 relies on a database lease to fence writes to R2, which R2 does not check.

   This is the third round in which adversarial review has found such failures in the register rules. Each round of patches added new mechanisms, and each mechanism added new edge cases. **The design is not converging.** That is itself the most important finding of this review.
2. **The deletion redesign has three high defects** (an overwrite refused by the lock has no exit; a deletion completed before a rollback is never re-applied; the launch tests were written for the old procedure). Its central provider behaviours (when an age lock ends, whether a marker's age restarts, whether a Workers binding is subject to a lock) are inferred, not documented.
3. **The operating model does not fit one person.** With every recurring duty counted, it needs about 173 to 217 minutes per working day against a budget of 180 [A]. The "72 hours safe" claim describes availability, not safety, and leaves out several ordinary situations.

**The recommended way forward is to simplify, not to patch again** (section 9):
- defer permanent deletion in Stage 1 until the legal review answers;
- give the register one serialised writer, and no automatic import except in a narrowly bounded rollback case;
- drop evidence and mechanisms that are written by the same Worker they are meant to check;
- lower the launch limits until the workload fits.

**Findings:** 2 critical, 13 high, 17 medium, 6 low.

---

## 2. Area analyses

### 2.1 Register fencing and stale processes (REG-2 to REG-5)

**Principle applied.** Version 1.0 states: "A token fences only where the receiver checks it." R2 checks create-only (`If-None-Match: *`), conditional overwrite (`If-Match`, evaluated atomically) and the bucket lock (**documented**). R2 checks no PostgreSQL lease or fencing token. Any rule that relies on a database lease to restrain an R2 write is an assumption.

| # | Failure sequence | Outcome under the proposal | Classification |
|---|---|---|---|
| a1 | Two Workers (request path and scheduled check) copy the same event at once | One write succeeds; the other gets status 412 and reads back. Safe only if both send identical bytes. The proposal does not require the canonical bytes to be stored at recording time, so two writers could serialise differently | **ASSUMED** (prevented by create-only only once bytes are stored) |
| a2 | The check lists the witness (head m); a request-path Worker then copies m+1, enforces it and raises the last-proven head to m+1; the check reads the head object and sees the witness below it | `BROKEN` from a routine race. `BROKEN` stays until the founder acts or D44 (REG-3, REG-5 rule 6) | **DETECTED, wrongly**: a false `BROKEN` |
| a3 | Two imports run at once | Not specified. Safe only if the import takes the register head-row lock | **ASSUMED** |
| b1 | A copier holding the copy lease pauses, its lease expires, the Owner's void function takes the lease and renumbers, and the stale copier resumes | The stale PUT reaches R2, which accepts it if the slot is free. "So no copy of an old number can land after renumbering" (REG-2 rule 3) is false | **ASSUMED** (database lease presented as R2 fencing) |
| b2 | A deletion's lease expires; a stale session continues | The overwrite is refused by `If-Match` on the step-1 ETag, and the step-4 call is refused by the token. Both are enforced by the destination | **PREVENTED** (R2; PostgreSQL) |
| c1 | A check computes `COMPLETE` at head n and pauses; the database is rolled back in place; the check resumes and writes `COMPLETE` into the rolled-back database | The gate is wrongly open until REG-5, warm-instance memory or the next check notices (minutes) | **DETECTED** (fix: a conditional write) |
| d1 | After a void renumbers D to k+1 and E to k+2, a stale copier's old bytes of E land at k+1 before D′ | D′ gets 412 and copying stalls. The old E bytes pin the hash of the voided slot, so "hash-pinned reconstruction always takes precedence" (rule 2) undoes the void. The outcome is undefined | **ASSUMED**, then a stall or undefined |
| d2 | The same, but the old bytes land after D′ | The old bytes get 412: harmless, but the stale copier raises a false "spoiled" alarm. "Spoiled" has no defined exit except a void | **DETECTED**, then a liveness problem |
| e1 | The Owner voids slot k and the renumbered events are copied; Neon point-in-time restore goes back to before the void | The record of the renumbering lived in the database and is gone. The witness holds D′ under k+1 while the database holds D under k: "an identifier under two numbers", so `BROKEN`. Its only exit is D44. Point-in-time restore is the proposal's main recovery tool | **DETECTED, no exit** |
| e2 | An unplanned rollback during an import | The import is repeated and is idempotent | **PREVENTED** (by design, untested) |
| e3 | An unplanned rollback during deletion steps 2 to 4 | Detected within about a minute where the head object can be read. A deletion whose database step had completed is then never re-applied (finding H-6) | **DETECTED**, partial |
| f1 | A malformed object at the head | Copying stops and an alarm is raised. Exit by void | **DETECTED** |
| f2 | A faulty writer stores wrong bytes at slot k and marks the event copied, and it is enforced | `BROKEN`. Rule 2 refuses to void, because the event is in force. "Re-record … before anything is voided" never makes voiding possible. The only exit is D44, contradicting "one bad write no longer closes the service" | **DETECTED, no exit** |
| f3 | A malformed object below the head | The incremental check's range is undefined now that checkpoints are gone; only the weekly full proof finds it | **DETECTED, slowly** |
| f4 | Junk at sparse future slots (h+500, h+5000) written with a stolen key | Each stalls copying when reached. Rule 2 has no way to void a slot with no database event. A loop of Owner actions follows | **DETECTED**, liveness failure |
| g1 | A forged, correctly chained event at head+1, with no rollback | Imported automatically, enforced, and the gate closes and reopens (REG-4) | **DETECTED** only as a generic alarm; not prevented |
| g2 | A forged event with `voids: [k]` over a spoiled slot whose real event is in force, followed by a rollback | The import honours the void, and **a takedown in force disappears silently**. "Only on the Owner's command" is enforced in the database, not at the witness | **ASSUMED**: a silent loss (finding C-1) |

**In sequence order.** Copying "strictly in sequence order" can be enforced in PostgreSQL, by requiring mark-copied(n) to find n−1 copied under the head-row lock. It cannot be enforced at R2. The proposal states the rule without saying where it is enforced.

### 2.2 Witness authenticity and automatic recovery (REG-4 to REG-7)

**Is a valid hash chain enough to authorise automatic imports? No.** Any holder of the witness write key can produce correctly chained, verifying objects:
- an outside thief with the key;
- the Worker itself, through a bug or a compromise;
- under D46 option (a), anyone with an administrative credential in the main account.

Version 1.0 says the chain protects against loss "by accident or by a fault", not against a key holder. REG-4 asks only that events be "present in the witness with a matching hash". It never asks whether the database actually went backwards.

| Case | What happens under the proposal | Prevented, detected or assumed |
|---|---|---|
| Stolen witness key | The thief writes N chained takedowns, one per public notice. The next check imports and enforces them all; every notice shows as taken down. The flood alarm counts only non-verifying objects, so no specific alarm fires. Undoing it needs key rotation and one "access restored" per notice, and every later rollback imports the forgeries again | Assumed safe ("safe direction"); detected only generically |
| Compromised Worker | It can write the witness, the last-proven-head object, the configuration-check records and the state row; call the import function; and simply serve taken-down content | Assumed; not detectable in real time |
| Forged takedown, single or mass | As for a stolen key | Detected generically |
| Forged deletion event | Imported as suspended, but its targets, and every notice its redaction specification names, are withheld: one forged intent can withhold any number of notices. A forged "storage started" makes a cancellation impossible, and no "reject" exit exists. Resuming a forged intent would overwrite genuine originals. Whether a forged suspended "deletion cancelled" blocks a real deletion is undefined | Assumed |
| Correctly chained but unauthorised event | An API bug that copies to the witness and then rolls back its own database transaction leaves the witness ahead with no rollback. Imported automatically | Assumed |
| Witness loss | `BROKEN`, then D44 | Detected |
| Witness truncation | Detected only if the witness head is below the last-proven head (written by the API) or below a head recorded at a backup run. Missed after the last backup run when the head object lags or is lowered | Partly detected |

**Recommended policy: two modes.** The signals:
- **H_db:** the database's head.
- **H_p:** the last-proven head. Recommended to be advanced after the copy is confirmed and before the enforcing transaction commits, so it covers every event that could have been in force. It is written through the Worker's binding to the status bucket, not with the witness key.
- **H_f:** the head that the founder's tool recorded from the witness at the last backup run.
- **INCIDENT:** a Worker secret that the Owner sets. A running Worker cannot change it.

**Mode R, ordinary rollback recovery.** Automatic, only when **all** of these hold:
- the database has gone backwards (H_db below H_p, below the warm-instance memory, or below H_f);
- every event to import is at or below H_p, and the chain reaches H_p's hash;
- the import is small [A: at most 20 events, naming at most 10 % of published notices];
- INCIDENT is not set.

Then takedowns and withheld language versions are enforced, everything else is held with no effect, and the gate reopens automatically. The founder reviews within days.

**Mode C, suspected compromise.** Entered when **any** of these holds:
- the witness is ahead while the database has not gone backwards (impossible in normal operation, because the database records before the copy);
- an event lies beyond H_p, or the chain does not reach H_p's hash;
- a non-verifying object appears;
- the writer gets 412 on its own slot;
- a threshold is exceeded;
- INCIDENT is set.

Then copying stops, held events have **no effect and withhold nothing**, both contacts are alarmed, and new takedowns use the emergency list. The founder:
1. rotates credentials as in finding M-16;
2. checks the held events against the mailbox and the request log;
3. re-records the genuine ones;
4. repudiates the rest.

The cost: a genuine takedown that was copied but not yet enforced waits for the founder. It was never in force, so nothing is re-exposed.

**What stays undetectable under a fully compromised Worker.** H_p, the configuration records, the state row and "marked copied" are all forgeable. So is what the Worker serves. Under Mode R a compromised Worker can at most cause unwanted withholding. Only the founder's tool, checking afterwards against H_f, the mirror and the request log, can catch it. The simplest alternative for Stage 1 is **no automatic import at all**: keep the gate closed until the founder runs the planned recovery, and accept the outage (decision R-POL in section 7).

### 2.3 Permanent deletion (DEL-1 to DEL-6, D43, D47)

**Documented and assumed, side by side.**

| Question | Documented | Not stated, or inferred |
|---|---|---|
| Is the age-limited lock supported? | A rule can "lock objects for a specific duration"; the condition type "Age" (maxAgeSeconds) exists; locks block overwrite, delete, completion of multipart uploads and removal by lifecycle rules; "bucket lock rules take precedence over lifecycle rules"; locked S3 requests get 409 | What the age is measured from; that an object becomes overwritable once the duration has passed; how an overwritten object's age is computed; whether a lock applies to a Workers binding at all |
| Can old originals be overwritten as described? | An object read-and-write credential can "read, write, and list objects in specific buckets", through S3 only; `If-Match` on PutObject is atomic | That a write to an object older than N succeeds (PV-A); the exact status returned when the condition fails |
| Can deletion markers be overwritten? | — | If a marker's age restarts at its write, it is locked for N days and then unprotected. If it does not, **every marker is unprotected from the moment it is written**, and M3 becomes detection-only for every deletion. The proposal never states which, and PV-A must decide |
| Can the object-only credential affect other objects or the configuration? | Scoped to named buckets; S3 only | Deletion: not stated. Configuration: not stated. The proposal understates its reach: it can also write **new** keys, for example plant an object at a future document's content-hash key so that the later create-only upload is refused |
| Is there a narrower credential? | **Yes.** Temporary credentials can be "bound to exactly one bucket" and restricted to "specific prefixes or objects"; actions include `PutObject` alone (local signing only); maximum lifetime not stated | Not used by the proposal. A credential limited to the target keys and to `PutObject` would remove most of the blast radius |
| Does break-glass reintroduce the account-wide credential? | Adding and removing rules in the dashboard is documented; the role needed is not stated | Yes. The founder's dashboard session is account-wide, and removing the age rule unlocks every young original, which is the set least likely to be in a backup. It has no timer, journal entry, refusal of uploads or "lock first" rule, and its tests were retired |
| Is the Workers binding able to overwrite and delete? | The binding offers a conditional put (`onlyIf`, `etagMatches`) and delete | Whether a lock binds it is not stated |
| Is deferring permanent deletion safer? | — | Yes, on every axis except an unknown legal deadline (below) |

**Deferral (D43 option 5) compared honestly.**
- **Irreversible mistakes:** none, against a small but real risk under DEL-2.
- **Build and test:** none, against the DEL-3 tool, the start event, rule 8, PV-A, PV-B, PV-D, PV-8 and about 19 MD tests.
- **Legal exposure:** personal data stays held, withheld, private and encrypted. If a legal deadline exists, deferral fails it.
- **Overlap:** the age-lock design already delays the most likely case. Personal data is usually found soon after publication, so the file is younger than N and waits up to 30 days anyway, and residual copies in monthly sets last up to 12 months under both designs.

**Recommendation:** present option 5 as the Stage 1 default **until the legal review answers**, with:
- the indefinite lock kept (D47 option a). Switching to an age rule later is a one-time change in the dashboard;
- DEL-2 kept, corrected, as the ready design;
- the audit's own measure: do not store originals that the sensitive-data check flags.

### 2.4 Availability and founder workload (OPR-1 to OPR-11, sections 7 to 9)

**The 72-hour claim.** These situations, during an absence of up to 72 hours, are not covered by the stated exceptions:

| Situation | Effect on the public |
|---|---|
| The issuing authority extends, cancels, corrects or brings forward a deadline | Old facts are served with no warning. The "stale" banner appears only after a recheck is more than 3 days overdue. On the closing date the app labels the notice "Closed", even if it was extended |
| A correction is needed | Missed (S1). The caretaker of D27 (d) cannot set the correction marker |
| The witness cannot be written but can be read (spoiled slot, flood, forgery) | Takedowns stop; this is not listed as an exception |
| A caretaker is present but the witness cannot be written | The caretaker's takedown is recorded but not in force; only the Owner can set the emergency list |
| An unplanned rollback | Corrections and withdrawals are silently undone (REG-1 admits this) |
| A Neon outage, or a failed card payment for a paid service | Reads fail once caches expire, or a service is suspended |
| An Access or identity-provider outage | The caretaker cannot sign in |

**Honest restatement.** "For up to 72 hours without the founder, the service keeps serving the last verified content, unless the register is `BROKEN`, a provider is down for long, or billing fails, in which case it closes. Changes by authorities, corrections and takedowns arising during the absence are not applied, and the same-day and 24-hour targets are not met. A caretaker can apply takedowns only while the witness can be written."

**Worst-case delays.** A takedown email raises no alarm; the inbox is read once a day.

| Situation | Takedown | Correction |
|---|---|---|
| Founder available, or asleep | Up to about 24 hours plus about 10 minutes | Up to about 24 hours plus 30–90 minutes [A]; S1 can be breached |
| Weekend | About 24 hours; about 60 hours if a weekend check is skipped | Same |
| Travelling | The length of the absence | The length of the absence |
| Witness cannot be written | Add the Owner setting the emergency list: 10–30 minutes at a computer [A]; from a phone [P] | — |
| Caretaker present, witness writable | The caretaker's reading delay plus minutes | The length of the absence |

**Witness outage, as written.**
- **0–20 minutes:** the service serves; takedowns are recorded but not in force; S8 applies at 15 minutes.
- **20 minutes to 24 hours:** serving continues without limit while the head object can be read. In a full R2 outage, files cannot be downloaded and only the emergency list withholds anything.
- **Inconsistency:** section 7 says unconditionally that "a witness outage longer than 24 hours closes it", while D39 (b) closes only when the head object cannot be read.
- **Meaningless target:** the emergency table asks the founder to act "within 24 hours" for a provider outage, which nobody can shorten.

**Workload, recalculated with every recurring duty** [A for every item not taken from the proposal]:

| Item | Minutes a week |
|---|---|
| Weekdays, the proposal's own figures (4 × 160 + 100) | 740 |
| Weekends, 2 × 20 (proposal) | 40 |
| Weekly hour (proposal) | 60 |
| Monthly hour (60 × 12 ÷ 52) | 14 |
| Quarterly restore and checks (150 × 4 ÷ 52) | 12 |
| **Subtotal, the proposal's own items** | **865** |
| Yearly duties: domain 15, unpublished originals 60, 10 policy records 200, secrets 30, backup credential twice 40, Expo and Play upgrade 480 = 825 a year | 16 |
| Deletions: rehearsal, session, overwrite at age N, follow-ups ≈ 195 minutes each, 4 a year | 15 |
| Emergencies: 2 incidents a year × 8 hours | 18 |
| **Subtotal, all duties** | **915** |
| Rechecks at 6 minutes instead of 4, because PUB-3 now requires evidence: 42 a week × 2 | +84 |
| Rechecks of closed notices flagged as having later stages (PUB-3), not limited by the 30-open cap: about 10 a week × 6 | +60 |
| Monthly at 2 hours, including the off-site drive swap | +14 |
| Level-3 restore at 5 hours instead of 2.5 | +12 |
| **Realistic total** | **about 1,085** |

| Case | Per calendar day (÷ 7) | Per working day (÷ 5) | Against the 180-minute budget |
|---|---|---|---|
| The proposal's own items | 124 | 173 | 7 minutes of margin, not "about 30" |
| All duties | 131 | 183 | 3 minutes over |
| Realistic | 155 | 217 | 37 minutes over (120 %) |

The budget of 3 hours covers working days only, so every weekend minute is extra, and the model needs a check-in on all 365 days.

**Recheck count.** 42 a week is right only if all 30 open notices are high-impact. With a 70/30 mix it falls to about 36. With 4-week open periods, the open count settles near 16 and rechecks near 28 a week. The count is an upper bound. The time per recheck and the rechecks of closed notices are what the proposal understates. Notices with no closing date never close and will fill the cap of 30.

**Emergencies** [A]. A single incident uses a large share of the week's 900 minutes:

| Emergency | Realistic time |
|---|---|
| Void and renumber | 2–4 hours; about a day the first time |
| A `BROKEN` investigation | 4 hours to days |
| D44 restart | 1–2 weeks of operations capacity, with the service closed |
| Neon restore from the weekly set, plus re-entering a week of work | 1–2 days |
| Point-in-time restore by the planned procedure | 1–3 hours |
| Key rotation | 30–60 minutes |
| Loss of the founder's computer | 1–2 days |

One person can absorb about one incident a quarter. The proposal has no "incident mode" that pauses publishing and rechecks automatically while one is handled.

### 2.5 Contradictions across the proposal

Collected in the findings below. The most serious are:
- the summary's claim that "one bad write no longer closes the service", which REG-2's faulty-writer case contradicts;
- REG-3 defined three different ways, and contradicted by Version 1.0 test RD-16(a);
- D42 and D46 made to wait for PV-15 and PV-16, which section 8 runs only if D46 (c) is chosen, while the proposal recommends D46 (a);
- test lists whose expected results contradict the proposal's own rules.

---

## 3. Critical findings

| ID | Proposal section | Finding | Correction required | Test needed |
|---|---|---|---|---|
| **C-1** | REG-4; REG-2 table (forgery and flood rows), rules 2 and 4; section 7 | **Automatic import is authorised by a valid hash chain alone.** A holder of the witness key can forge correctly chained takedowns and have them all applied automatically, with no specific alarm. A forged `voids: [k]` over a spoiled slot whose real event is in force, followed by a rollback, makes **a takedown in force disappear silently**, because the Owner-only rule for voiding is enforced in the database, not at the witness | Adopt the two-mode policy of section 2.2: automatic import only in Mode R; in Mode C, held events have no effect. Import refuses any witness `voids` over a slot that any copy shows as copied or in force. Count chained events, not only non-verifying ones, in the flood threshold. Alternatively, no automatic import at all in Stage 1 (decision R-POL) | On a staging witness: (1) inject 200 chained takedowns at head+1 with no rollback; pass only with zero public effect and a "suspected compromise" alarm to both contacts. (2) Inject a forged void over a spoiled slot whose event is in force, then roll back; pass only if the takedown stays in force |
| **C-2** | REG-2 rules 1, 3 and 5; REG-1 claims; section 1 | **A database lease is relied on to fence R2 writes, which R2 does not check, and a rollback across a renumbering ends in permanent `BROKEN`.** "So no copy of an old number can land after renumbering" is false: a stale copier's PUT reaches R2 after its lease expires. Its old bytes can land in a renumbered slot and, through hash-pinned reconstruction taking precedence, undo the void (2.1, d1). A Neon restore to before a void erases the database's record of the renumbering, leaving "an identifier under two numbers": `BROKEN`, with D44 as the only exit (2.1, e1). Point-in-time restore is the proposal's main recovery tool | Delete the lease justification. Enforce order in PostgreSQL: mark-copied(n) requires n−1 copied, under the head-row lock, matched on number and hash. Store the canonical bytes in the event row at recording time, so every writer sends identical bytes. Carry `supersedes: {old number, old hash}` inside the hashed body of every renumbered event, so that a restored database can be reconciled from the witness. Allow reconstruction only from objects in a continuous chain, never from a voided position. **Consider the simpler alternative** of one serialised writer and a new witness prefix (epoch) on each void instead of renumbering in place (section 9) | On staging: hold a copier's PUT, void and renumber, then release it; pass only with a classified stall and no undone void. Spoil, void, copy the renumbered events, restore Neon to before the void, run the check; pass only with `CATCHING_UP` then `COMPLETE`, never `BROKEN` |

---

## 4. High-priority findings

| ID | Proposal section | Finding | Correction required | Test needed |
|---|---|---|---|---|
| **H-1** | REG-3 exits; REG-5 (heading, rule 5, limit); section 3 | **Evidence written by the API is presented as independent.** The configuration-check records are written by the same Worker into an unlocked status bucket. "Create-only" is a header the writer chooses to send, and deletion is not prevented. The last-proven head is called "independent", yet the API writes it, and its "never lowered" property is enforced only by the API's own code. Rule 6 itself lowers it. Under D46 (a), one stolen administrative token could cut the witness short, write clean records, lower the head, and lead the founder to authorise filling the witness from the database on fabricated evidence. Audit logs: whether R2 lock changes are recorded is **not stated** | Rename REG-5 "a rollback hint outside the database" and state that it is worthless against a compromised Worker or an administrative token. Drop the configuration-check records as evidence. For REG-3's exit, accept only the provider's audit log, if PV shows it records R2 lock changes, and heads recorded by the founder's tool from the witness. Otherwise D44. Withdraw "cannot lower the head". Define the case where the object is missing | On staging: overwrite the head object without the condition, and delete a configuration record, through the Worker's binding; record that both are accepted. Check whether audit logs show an R2 lock change |
| **H-2** | REG-2 table row 2 against rule 2; sections 1, 10 (R-01) | **A faulty writer still ends the service.** Rule 2 refuses to void a slot whose event is in force, and "re-record … before anything is voided" never changes that. So the case's only exit is D44. That contradicts "one bad write no longer closes the service" | Define re-recording: once the replacement event is copied and in force, the original is marked `superseded_by`, and voiding becomes allowed. Or state plainly that this case leads to D44, and correct section 1 and the R-01 mapping | Test build: write wrong bytes and mark them copied; expect re-record, void, `COMPLETE` |
| **H-3** | REG-3, REG-5 rule 6; REG-4 state table | **A routine race produces a false `BROKEN`** (2.1, a2), and `BROKEN` latches until the founder acts | Fix one read order: head object, then database, then witness listing. Re-read the slot before declaring `BROKEN`. Recompute race-prone causes at each check instead of latching them | Staging: delay between the check's reads while a takedown runs; expect no `BROKEN` |
| **H-4** | REG-4 (cache bullet, exposure); REG-3 rule 1; REG-4 state table | **Cache and normal-operation claims are inaccurate.** **Documented:** "Workers run before the cache", but the opt-in **Workers Cache** "checks the cache before running your Worker". If it were enabled, cached responses would bypass the gate entirely. Hyperdrive query caching is on by default (60 seconds), and it can be disabled only per configuration, not per query, while REG-4 assumes per-read bypass. Separately, ordinary copying puts every event through `CATCHING_UP` "with an alarm", S8 and backups refused | Forbid Workers Cache on public routes and test it. Use a separate Hyperdrive configuration with caching disabled for the gate and register-dependent reads, or add 60 seconds to the stated exposure. Treat ordinary copying as `COMPLETE` (or a silent sub-state), with no alarm, no S8 and backups allowed | T0: confirm Workers Cache is off and that a public request always invokes the Worker; measure the Hyperdrive delay on a staging rollback |
| **H-5** | DEL-3 steps 3 and 1; DEL-4 end states | **An overwrite refused by the lock (409) has no exit.** Step 1 judges age by the tool's reading of the object's time, while the time the lock counts from is not stated. A 409 after the witnessed "storage started" leaves a cancellation refused and the lease held for ever, so S9 blocks backups and S7 stops publishing within 8 days. "Aborted: changed" leaves the deletion open with no stated lease or state. "Abort before step 3" is not itself witnessed | Require age ≥ N + 1 day. Add the exit "aborted: still locked", which releases the lease and returns the intent to waiting. Give "aborted: changed" a defined state. Record a witnessed "start cancelled" event | PV-A: an object just under the age must return 409, recorded. DEL-3 tests for 409 and 412 |
| **H-6** | DEL-3 rule 8; REG-4 deletion bullet; DEL-4 status fixes | **A deletion completed before a rollback is never re-applied.** REG-4 suspends every deletion event, and rule 8 reopens only deletions "lacking its database-step phase event". A deletion whose database phase is witnessed, but whose restored database has no tombstone, is reopened by neither. Its targets stay withheld, R2 holds a marker where the row says "stored copy", every weekly set fails its check, and S7 follows. The status model of Version 1.0 section 16.12 (status 4 database, status 5 storage, lease released at status 7) is not re-sequenced to match DEL-3 | Rule 8 reopens every deletion whose tombstone is missing from the restored database, and resuming applies step 4 only. Re-sequence the statuses and rule 1 of 16.12 to DEL-3's order | Rewrite RR-11(a) to cover a completed deletion followed by a rollback |
| **H-7** | Section 8; sections 1 and 3; DOC-5; section 10 | **The test plan contradicts the proposal and its own counts.** T2 keeps MD-1, MD-4 to MD-8, MD-10, MD-11, MD-13, MD-15, MD-18 and MD-20 to MD-27 unchanged; they were written for the lifted-lock procedure and several contradict DEL-3. RD-4, RD-13(a), RD-12, RD-16(a), SW-6, FN-12 and FN-17 also contradict the new rules. T2 counts to about 51–56, not "about 40". Only 6 of 27 MD tests are retired, not "most". PV-3, PV-6, PV-11, PV-12 and PV-13 are neither staged nor retired, although REG-3, REG-4, DEL-3 and D48 rely on them. PV-15 and PV-16 run only "if D46 (c)", while D42 and D46 are made to wait for them. SW-4 appears in T0 and T3. PV-A to PV-D and CPU-1 have no pass evidence | Replace the inherited MD tests with about six DEL-3 tests (normal run; crash between steps 3 and 4; 412; 409; rollback then resume; credential refused through S3). Rewrite or retire each contradicting RD, SW and FN test, and rewrite RD-16(a) as the R-07 test in T2. Stage PV-3, PV-6, PV-11, PV-12 and PV-13. Make PV-15 and PV-16 unconditional, or record D42 and D46 for both outcomes. Give every new item an expected result and its evidence. Recount, and give T2 a duration estimate [A: about 2 hours a test, so roughly three working weeks] | — (the correction is to the plan) |
| **H-8** | OPR-2; section 7 (design rule, absence table); section 6 | **The 72-hour claim is an availability claim presented as safety**, and it omits the situations listed in 2.4 | Adopt the restatement in 2.4. Lower the "last updated" banner to 24–36 hours. Give the caretaker the correction-marker permission. List every uncovered situation | A 72-hour unattended rehearsal on staging, with an injected extension, a takedown email, an R2 outage and a spoiled slot |
| **H-9** | Section 7 (budget, "about 150 minutes", "30 minutes of margin"); section 3 ("every duty counted") | **The workload exceeds the budget** once every recurring duty is counted: 173 to 217 minutes per working day against 180 (2.4). Duties fall on all 365 days. One incident a quarter is the most one person can absorb | State the realistic total. Cut duties or limits until it fits within 900 minutes a week including weekends: launch at 3 new notices a week and 20 open, high-impact only [A]; a cap for notices with no closing date; a one-click recheck that records the source address and file hash; upgrades in development time; an "incident mode" that pauses publishing and defers rechecks with labels | Four weeks of measured times for every duty, not only drafting and rechecks |
| **H-10** | Section 7 (emergency table, weekends); PUB-6; OPR-2 | **Takedown and correction targets cannot be met as stated.** A takedown email raises no alarm; the inbox is read once a day; weekend reading is the only cover; the caretaker cannot set the emergency list | Restate S2 as "within 24 hours of receipt while the founder or a caretaker is available". Or add a second daily glance and a phone filter for urgent mail. State the worst cases in the product's takedown policy | Timed drills from email to effect, by the founder and by the caretaker, with the witness writable and unwritable |
| **H-11** | REG-4 deletion bullet; DEL-3 rule 8; DAT-4 | **Forged deletion events withhold without limit, or block a deletion, and there is no "reject" exit.** One forged intent withholds every notice its redaction specification names. A forged "storage started" makes a cancellation impossible. Resuming a forged intent would overwrite real originals, and the Owner is given no rule for checking before resuming. The effect of a suspended forged "deletion cancelled" is undefined. Separately, moving the recording of intents to `owner_tool` weakens the RR-11(a) safeguard, which required the migration role | Deletion-kind events carry an HMAC made with an offline Owner key that the Worker never holds; events without a valid MAC are held with no effect. This is compatible with Version 1.0's rejection of an API-held signing key. Add a "reject reopened deletion" exit. Require a check against the request log and mirror before any resume. Define how suspended cancellations count. Cap what one redaction specification can withhold automatically | Inject a forged intent with a wide redaction specification, a forged "storage started", a forged "completed" with no marker, and a forged cancellation; pass if nothing is withheld or overwritten without a valid MAC |
| **H-12** | DEL-2 step 5; D43 | **Break-glass reintroduces account-wide power and is unbounded.** The founder's dashboard session is account-wide. Removing the age rule unlocks every young original, both to the S3 credential and to the API's binding. There is no timer, journal entry or upload refusal. MD-2 and MD-19 expect things it never sets up; PV-10 tests a token it does not use | Drop break-glass: choose N at or below the legal deadline, or adopt deferral. If kept: a blocking backup first; a journal entry and refusal of uploads; a 30-minute timer and the "lock first" rule; split the age rule by hash prefix (16 or 256 rules) so removing one exposes a fraction [P: whether a prefix and an age combine in one rule] | PV-5 for the dashboard and for prefix-plus-age rules; rewritten MD-2 and MD-19 |
| **H-13** | REG-7; section 6 ("until the key is rotated"); section 8 | **Key rotation does not neutralise forgeries.** Forged events stay in the write-once witness for ever, legitimate events are chained on top, and every later rollback or REG-6 search meets them again. After a Worker compromise, rotating only the witness key hands the new key to the attacker's code. Under D46 (a) any main-account administrator, including an attacker, can rotate. There is no rotation drill | A compromise procedure: redeploy from clean source; rotate every Worker secret and the deployment credential; then issue the new witness key. A "repudiated events" list (number and hash), signed with the Owner's MAC and kept in backup sets and the mirror, honoured by imports, proofs and REG-6. Correct section 6 | A T2 drill: revoke and time the refusal; repudiate injected forgeries; dry-run REG-6 |

---

## 5. Medium-priority findings

| ID | Proposal section | Finding | Correction required | Test needed |
|---|---|---|---|---|
| M-1 | D47 (b); section 3; DEL-1; DEL-2 | Age-lock semantics are inferred, not documented (2.3). "N days from upload" is stated without a label in D47 and section 3. PV-A is under-specified | Label every inferred point [P]. Specify PV-A: S3 and binding; overwrite, delete and multipart completion; the marker's own age (overwrite an old object, then immediately try to overwrite or delete the marker); a short maxAgeSeconds so T0 fits [P: whether seconds-level ages work], plus one object at the real N | PV-A as specified |
| M-2 | DEL-1 table; DEL-2 step 3 | The object-only credential's reach is understated (it can write new keys) and stated as fact in DEL-1. A narrower credential is **documented**: temporary credentials limited to one bucket and to named objects, with `PutObject` alone | Use a temporary credential limited to the target keys and to `PutObject`. Correct DEL-1's wording to "read all, write new keys, overwrite objects older than N; delete and configuration not stated" | PV-B extended: planting a new key; refusal outside the named objects; lifetime |
| M-3 | DEL-4 (expedited destruction; backup sets; residual dates) | The routine backup credential can blank every set older than 30 days by overwriting, whether or not it can delete; the proposal makes this conditional. Incremental sets mean an original's only encrypted copy sits in the set that first captured it, and expires with it. Residual copies on the drives last 12 months in monthly sets, not "N+31 days" | State the overwrite risk unconditionally, with the off-site drive as the mitigation. Make Stage 1 sets self-contained. The residual end date is the longest retention of any set holding the file, plus the swap interval | Restore originals from a set after older sets have expired |
| M-4 | Section 12 step 1; D44 order | D43 and D47 are said not to depend on provider checks, but DEL-2 rests on PV-A and PV-B. The audit (F.1 item 3) asked for D42, D44 and D46 together; the proposal takes D44 first without saying it departs from that | Decide D43 and D47 provisionally, conditional on PV-A and PV-B, or adopt deferral, which needs no check. State the departure from F.1 item 3 | — |
| M-5 | DEL-3 step 2; DAT-4; D27 (d); section 7 | No role is named for the start function. The caretaker can pause and record takedowns only, yet section 7 and OPR-2 say corrections wait "unless a caretaker acts". "D27 (d) removes the takedown exception" overstates, because only the Owner can set the emergency list | Name the role for each function. Correct the caretaker wording, or extend the caretaker's permissions | Role tests |
| M-6 | REG-4 | An imported takedown whose target row is not in the rolled-back database either fails, leaving the gate closed for ever, or is skipped, and a later re-collection republishes the item | Withhold by notice identifier and content hash, independent of whether the row exists (the REG-6 rule) | Staging: import a takedown for a row the restored database lacks |
| M-7 | REG-4; state row | A stale check can write `COMPLETE` into a rolled-back database (2.1, c1) | Write the state row conditionally on the head number and hash it saw | Pause a check, restore, resume; expect a write affecting 0 rows |
| M-8 | REG-2 table (flood, unexpected number) | No way to void a slot that has no database event; no state for a flood; junk at future slots loops | One Owner command at rotation voids "every object above head h" (the listing is documented as strongly consistent); an import cap per check | Staging: junk at +1 and +50, and 30 chained forgeries |
| M-9 | Section 7 (absence table, emergency table); D39 (b) | The witness-outage behaviour in section 7 contradicts D39 (b), and the "within 24 hours" target is meaningless for a provider outage | Make section 7 match D39 (b); split the emergency row by cause (provider outage, key fault) | An R2-outage drill on staging |
| M-10 | Section 9; OPR-4; D48 | If the two monitoring addresses read Neon, a poll every 5 minutes keeps the database awake, and Neon costs about US$19 whatever the check cadence [P]. D48 gives US$10–14 for hourly checks; section 9's table gives 7.5–13.4 | Answer monitoring requests without reading the database, or say so. Align the D48 figures with section 9 | CPU-1 and a week of measured database hours on staging |
| M-11 | PUB-3; PUB-4 | Lifecycle transitions are missing. Taken down has no way back except to published; withdrawn is terminal in Version 1.0; an abandoned correction has no path from update pending back to published without a new version | Specify each transition as a function, including the reverse paths | Function tests |
| M-12 | Section 5 ("ten decisions"); REG-3, REG-4, OPR-3, PUB-3, PUB-5, DAT-6, DEL-4 | Founder choices are labelled "Founder" but have no decision ID: REG-3's human gate; REG-4's automatic import and the change of privilege for `api`; the recovery point (D24); the recheck window; the backup key; background sync; whole-disk encryption | List them in the decision register (section 7 of this report) | — |
| M-13 | Section 3 ("added"; "no new account") | The "added" list omits the copy lease, superseded-number records, the import function, epochs, recheck evidence, the correction marker, backup prefixes, two drives and the staging account. "None is a new provider, service or account" contradicts the staging account and the mailbox provider | Complete the list; correct the sentence | — |
| M-14 | Preparation note; section 13; section 6; T1 | "Five independent reviewers" and "after independent review" are not qualified as internal reviews by instances of the same model. "All corrected above" sits beside "not re-read a third time". Section 6 states "can overwrite old originals in one bucket" as fact, though it is [P]. T1 still says "both catch-up rules" | Qualify the reviews as internal; reconcile "all corrected" with "not re-read"; label section 6's statement [P]; update T1 | — |
| M-15 | REG-6; D44 | D44 (b) as defined lets content from before the loss be republished after re-verification. Version 1.0 and the audit describe (b) as "newly collected content only". The difference is not flagged | Flag it, and offer both forms to the founder | — |
| M-16 | REG-7 | Covered by H-13 for compromise. For ordinary rotation, who may rotate depends on D46, and no test exists | Add the rotation drill to T2 | Rotation drill |
| M-17 | DEL-2 step 4; DEL-3 | "Waiting for the lock age" has no status, due date, reminder or requester wording. Notices named for redaction are withheld until step 4, so they can be offline for up to N days, which is not stated | A follow-up due at upload + N + a margin, with an overdue alarm; allow procedure C to republish a notice without the passage meanwhile | — |

---

## 6. Low-priority findings

| ID | Proposal section | Finding | Correction |
|---|---|---|---|
| L-1 | Sections 5 (D39), 4.B | N is used both for the lock age and for the hours of D39 | Use different letters |
| L-2 | Section 14 | Omits Version 1.0 17.9 "R2 object deleted: refused by the bucket lock", risks 26, 63, 89 and 94, and acceptance criteria A2, A8, A9 | Add them |
| L-3 | DEL-6 | "Nothing left exposed" ignores a live object-only credential if the founder stops between steps 3 and 5 | Cap its expiry at 2 hours, or use the temporary credential of M-2 |
| L-4 | Section 8 (T0 duration) | PV-A needs an age lock to expire within the T0 window | Use a short age [P] |
| L-5 | REG-5 (compare-and-swap) | "Never lowered" needs a loop: read, stop if the current head is ≥ mine, otherwise compare-and-swap and retry on 412 | Specify the loop |
| L-6 | REG-4 (fencing advance) | The automatic advance drops Version 1.0's margin of 1,000 | Keep the margin |

---

## 7. Founder decisions still required

None of these is approved. Each needs the founder's explicit decision before Version 1.1 is written.

| Decision | Question | This review's advice |
|---|---|---|
| **D43** | How permanent deletion is done in Stage 1 | **Option 5 (takedown only; content withheld privately) as the Stage 1 default until the legal review answers.** Keep DEL-2, corrected (H-5, H-6, M-1 to M-3, M-17), as the ready design |
| **D47** | Whether originals are locked, and how | **(a) indefinite lock** while deletion is deferred; switch to an age rule when DEL-2 is adopted |
| **D14** | Legal review | Needed before D43 and D47 are final: whether a deletion deadline exists, and how short |
| **R-POL** (new) | Recovery policy after a rollback: no automatic import (simplest), or Mode R only, with Mode C on any compromise signal | **Mode R only, with Mode C** (section 2.2), if the founder accepts its added mechanism. Otherwise no automatic import, accepting an outage until the founder acts |
| **D44** | Restart after an unrecoverable loss: never; restart with newly collected content only; or restart with re-verified earlier content (REG-6) | Choose explicitly between the two forms of (b) (M-15) |
| **D42, D46** | Number and location of witnesses | Decide after PV-15 and PV-16, made unconditional, or record both outcomes now |
| **D39, D48** | Serving during a witness outage; check cadence | Decide with the corrected section 7 and section 9 figures |
| **D27** | Operating limits and a caretaker | Launch limits low enough to fit 900 minutes a week [A: 3 new notices a week, 20 open]; caretaker required at launch, with takedown, pause and correction-marker permissions |
| **S1 / S2 targets** (new) | Whether same-day and 24-hour targets are restated as "while the founder or a caretaker is available" | Restate, or add a second daily check |
| **D24** | Recovery point after an account-level loss: up to a week | Accept explicitly, or keep more frequent backups |
| **D36, D18** | Language verification; backup isolation | As the proposal advises, subject to the language trial |
| **Others now labelled "Founder"** | REG-3's human gate; whole-disk encryption; background sync; the recheck window; the backup key | Give each a decision ID and decide |

---

## 8. Tests needed to establish the proposal's claims

Beyond the test named against each finding, these are the minimum before the corrected design could be approved. **None has been run.**

| Claim | Test | Stage |
|---|---|---|
| A lock blocks overwrite and delete through the S3 interface and through the Workers binding | PV-2, through both paths | T0 |
| An age lock ends after its duration, and how a marker's age is computed | PV-A as specified in M-1 | T0, if DEL-2 is pursued |
| A temporary credential limited to named objects and `PutObject` can overwrite only those objects | PV-B extended (M-2) | T0, if DEL-2 is pursued |
| No cache sits in front of the Worker on public routes; Hyperdrive caching is off for gate reads | T0 check (H-4) | T0 |
| A main-account credential cannot reach the witness account | PV-15 and PV-16, unconditionally | T0 |
| The scheduled trigger runs reliably; bucket identity can be read; cache purges work | PV-12, PV-13, PV-11 | T0 |
| Compare-and-swap on the head object works under concurrency | Two staging isolates enforcing concurrently and in reverse order | T0 |
| Whether audit logs record R2 lock changes | Change a lock on a staging bucket; read the log | T0 |
| In-order copying enforced by PostgreSQL; identical bytes from concurrent writers | Concurrency tests on staging | T1 |
| Mode R and Mode C classify correctly | Staging rollbacks and injected forgeries (C-1) | T2 |
| Rollback across a renumbering reconciles | C-2 test | T2 |
| The workload fits | Four weeks of measured times for every duty | Before launch limits are fixed |
| Takedowns and corrections meet their stated targets | Timed drills (H-10); 72-hour unattended rehearsal (H-8) | T2 |

---

## 9. What should be abandoned or simplified

The register has now gone through three rounds in which adversarial review found ways to lose a takedown or to close the service for good. Each patch added mechanism and edge cases. **For Stage 1, simplification is safer than a fourth round of patches.**

| Part of the proposal | Recommendation | Why |
|---|---|---|
| Permanent deletion redesign (DEL-2, DEL-3) | **Defer for Stage 1** (D43 option 5, D47 option a) until the legal review answers; keep DEL-2, corrected, as the ready design | Removes the tool, the start event, rule 8, PV-A, PV-B, PV-D and about 19 MD tests from Stage 1, and every irreversible step. The age-lock design already delays the likeliest case by up to 30 days |
| Break-glass | **Abandon** | It reintroduces account-wide power and is unbounded |
| Witness writes from several places | **Simplify** to one serialised writer path (copying driven only by the database's order, with stored canonical bytes) | Removes the competing-writer, stale-copier and race sequences of section 2.1 |
| Voiding and renumbering in place | **Simplify**, or replace with a new witness prefix (epoch) started by the Owner after a spoiled slot, whose first event records the superseded numbers and hashes. To be evaluated, not assumed | A new prefix sidesteps stale writes into renumbered slots and junk at future slots |
| Automatic import (REG-4) | **Narrow** to Mode R, or **abandon** for Stage 1 (R-POL) | A valid chain is not authority (C-1) |
| Configuration-check records as evidence (REG-3) | **Abandon** | Written and deletable by the Worker they are meant to check |
| Last-proven-head object (REG-5) | **Keep only as a rollback hint** for Mode R; rename it; drop "independent" and "never lowered" | Useful as a signal; not evidence under compromise |
| Server-side versioned templates (PUB-2) | **Simplify**: bundle templates with the app and withdraw a version with a server flag | The product already renders from localised labels |
| Copy lease and superseded-number records | **Replace** with the PostgreSQL ordering rule and the `supersedes` field of C-2 | The lease does not fence R2 |
| Launch limits | **Lower** (D27) until the workload fits | H-9 |

Parts the review finds sound and recommends keeping:
- PUB-1 (with the child-table triggers);
- PUB-3 and PUB-4 (with the transitions of M-11);
- PUB-5 and PUB-6;
- DAT-3, DAT-4 (with M-5), DAT-6 and DAT-7;
- the `owner_tool` role;
- two drives with one off-site;
- the honest statements of limits.

---

## 10. Final recommendation

**Further correction required. The proposal is not ready to be turned into Version 1.1.**

The recommended next steps:
1. **The founder decides D43, D47 and R-POL first,** with the legal question of D14 sent at the same time. If the founder adopts deferral and Mode R (or no automatic import), much of the register and deletion workstreams shrinks, and with it most of the critical and high findings.
2. **The T0 provider checks of section 8 can run in parallel,** with the founder's authorisation to create test accounts. They do not depend on these decisions, and several of them (PV-2, the cache check, PV-15 and PV-16) inform them.
3. **One further, smaller correction pass** produces a revised proposal limited to:
   - the simplifications of section 9;
   - the critical and high findings that remain after them;
   - the corrected test plan, workload and 72-hour statement.
4. **A human reviewer** with security and storage experience reads the register rules before they are approved, because three rounds of review by instances of the same model kept finding new edge cases.
5. Version 1.1 is written only after that.

Schema design for the publishing core remains possible once PUB-1 and D36 are settled. It does not depend on the register and deletion decisions, and it remains the founder's call.

---

*End of review. This report is an internal review, not independent external verification. It approves nothing. No test is recorded as passed, and no file other than this report was created or changed.*
