# Bharat Notice — Technical Architecture Version 1.1: Correction Proposal

| Field | Value |
|---|---|
| Status | **PROPOSAL ONLY.** Nothing in this document is approved, and nothing in it changes the architecture. Version 1.0 remains the current document until the founder authorises Version 1.1 |
| Date | 21 November 2026 |
| Inputs | `docs/TECHNICAL_ARCHITECTURE.md`, Version 1.0 (unchanged since it was issued); `docs/TECHNICAL_ARCHITECTURE_AUDIT_V1.0.md` (findings R-01 to R-45) |
| Scope | Corrections to the critical and high findings, and to the medium and low findings named in the brief, with the aim of making Stage 1 simpler and more realistic for one person |
| Files changed | None. This proposal is the only file created |

## How this proposal was prepared, and what its labels mean

**Inputs read.** Both documents were read. The architecture document is 926 KB, so its full reading was shared between five independent reviewers. Each read one part of it line by line and checked a first draft of this proposal against that part; one of them also read the whole audit. Two reviewers were asked to try to break the register and deletion proposals. They found serious faults in the first draft, including two critical ones in the register rules. A sixth reviewer then tried to break the corrected register and deletion rules, and found further ways in which a takedown could still be lost. Those are corrected too. Section 13 lists both rounds. The version that results has not been re-read a third time.

**A warning that follows from this.** Two rounds of adversarial review each found a way for the register rules to lose a takedown silently. That is evidence about the register design itself: its edge cases are hard to see, and they will be hard for one person to build and test. It is one reason this proposal recommends the minimum register, together with a defined restart (D44), over anything more elaborate. The founder should weigh it when deciding D42, D44 and D46.

**Who wrote it.** The same assistant drafted Version 1.0, the audit and this proposal. Read the recommendations with that in mind. Where this proposal disagrees with the audit, it says so.

**What was not done.** Nothing was executed. No account, bucket, credential, schema or deployment was created. No test has been run, and none is recorded as passed.

**Labels.**

| Label | Meaning |
|---|---|
| **Documented** | A provider page says so, as read on 21 November 2026 (references in the Version 1.0 numbering, section 24) |
| **Not stated** | Looked for in the provider documentation and not found |
| [A] | An estimate or design assumption of this proposal |
| [P] | Has to be observed on the real service before it is relied on |
| **Founder** | A decision that belongs to the founder |

**Correction labels.** Corrections are numbered by workstream: REG (register, workstream A), DEL (deletion, B), PUB (publishing, C), OPR (operations, D), DAT (data and backups, E) and DOC (documentation and testing, F). OPR is used instead of OPS because Version 1.0 already uses OPS-1 to OPS-24 as reference identifiers. The letters A, B1, B2 and C on their own refer to the options of decision D42.

**Option letters in section 5** are this proposal's own and do not always match the letters Version 1.0 uses for the same decision. Each decision in section 5 says how its options relate to Version 1.0's.

**Sections 6 to 9** describe the design as it would be **if the recommendations of section 5 were adopted**. They are not a statement that anything has been decided.

---

## 1. Executive summary

The audit found the core of the architecture sound, and the register, deletion and operating model not. This proposal keeps the product, the launch scope and the technology stack. It changes how four things are done. In each case it removes machinery where it can, and it says what is given up.

1. **Permanent deletion would stop lifting bucket locks.** The recommendation is to replace the indefinite lock on the originals bucket with a lock limited by age, which the provider documents. A deletion would then be carried out, once the file is past that age, by overwriting it with a credential limited to objects in that one bucket. No account-wide credential would be created for a normal deletion. That removes the lifted-lock window, the account-wide session credential, the deadlock and most of the 27 deletion tests (DEL-1 to DEL-4).

   What is given up must be said plainly. After the lock age, an original, and also the marker left by a deletion, is no longer protected by the provider against a faulty API. That becomes detected, within about a month by content hashing, and repairable from the off-site copy. It is no longer prevented. **Founder decision** (D43, new D47), with the legal review.

2. **The register would keep its essential guarantee, with fewer parts and defined exits.** A minimum register is proposed: copy before effect, one write-once witness, a hash chain, deployments that start closed, and a periodic comparison. Three rules replace states that had no exit:
   - A slot spoiled by a bad write is voided on the Owner's command, and the not-yet-copied events are renumbered (REG-2). One bad write then blocks new takedowns until the founder acts, with the emergency list available meanwhile. It no longer closes the service.
   - The database never fills the witness with an event it shows as already copied. That case means either an API fault or a cut-short witness, and the two cannot be told apart. It becomes `BROKEN`, with an exit through recorded evidence or D44 (REG-3).
   - When the witness is ahead of the database, restricting events are applied automatically, with a short automatic closure while they are applied (REG-4).

   A defined restart after an unrecoverable loss is proposed for decision D44 (REG-6).

3. **Information accuracy would get stronger controls.** The database would be closed to a direct insert of a published version, or of rows attached to one (PUB-1). Version 1.0 already stores facts once and renders them in each language; the proposal makes the templates versioned and withdrawable, and sets realistic rules for verifying languages (PUB-2). Rechecks would leave evidence, an automatic marker would warn of a correction under way, and the public would get a simple way to report an error (PUB-3 to PUB-6).

4. **The operating model would fit the three hours a day Version 1.0 assumes, with margin.** Publishing limits are lowered (D27). Backups become one weekly command plus the database provider's own point-in-time restore. The design target is that the public stays safe for 72 hours without the founder, with three stated exceptions: urgent takedowns, corrections, and a refused witness key (section 7). The release gate falls from about 100 test procedures to about 40, staged (section 8).

**Cost.** By Version 1.0's own arithmetic, the database is kept awake mainly by public traffic and by the gate read, not only by the check. A 15-minute check costs about US$11–15 a month for the database, against about US$19 for the five-minute check. The expected Stage 1 bill is about **US$17–23** a month before the tax and currency allowance, or US$12–18 if the Workers Free plan proves enough. Version 1.0 gives US$26–27. All figures are estimates [A] (section 9).

**Founder decisions.** Ten, set out in section 5. Three can be taken first:
- how permanent deletion is done (D43);
- whether originals are locked (D47);
- what happens after an unrecoverable register loss (D44).

Decisions D42 and D46, on witnesses and where they are kept, should follow the first provider checks, or be recorded for both possible outcomes, as the audit asks (R-16). No decision is made here.

---

## 2. Current architecture problems

| Problem | Findings | Root cause |
|---|---|---|
| States with no exit. A bad write, an API fault or the loss of one account ends the service | R-01, R-03, R-07 | A rule that the witness may never be repaired, combined with slots that a bad object occupies for ever and sequence numbers fixed at recording time |
| The deletion procedure is the largest hazard in the design | R-02, R-04, R-05, R-06, R-24 | The indefinite lock on originals. Deleting anything requires lifting it. That requires an account-wide credential, which requires a twelve-check procedure, which deadlocks with the backup rule meant to protect the exposed files |
| Information can be wrong or stale and still look verified | R-08, R-09, R-10, R-19, R-26, R-27 | Insert paths not closed in the database; one person verifying three languages; no source watching in Stage 1; an app that syncs only when opened; no specified public reporting channel |
| The founder is assumed always available and always fast | R-11, R-12, R-13 | A time budget and alarm thresholds set by the design, not by what one person can do; failure modes that close the service until a person acts |
| Copies of data are not all known to the deletion rules | R-14, R-15, R-20, R-30 | Restore tests, local computer backups, drive copies and unclassified backup sets sit outside the status model |

Medium findings add cost (R-36), documentation drift (R-34, R-38, R-40) and test defects (R-33).

---

## 3. Proposed Stage 1 simplified architecture

The product, the launch scope and the technology stack are unchanged:
- scope: West Bengal; Bengali, Hindi and English; an Android app; a web dashboard; no public website at launch (requirement R4);
- stack: Cloudflare Workers with Hono, Neon PostgreSQL through Hyperdrive, R2, Drizzle, Cloudflare Access, React Native with Expo.

| Area | Version 1.0 | Proposed for Version 1.1 | Corrections |
|---|---|---|---|
| Register | Copy before effect; one witness in a separate account; 7-stage lifecycle; 5 states; 10-condition proof; checkpoints; stored-time condition; two switches; emergency list; closure at 20 minutes | **Minimum register:** copy before effect; one write-once witness; hash chain; voiding and renumbering on the Owner's command; automatic import of restricting events in the safe direction; start closed after any planned restore; incremental check; full proof weekly from the founder's tool; emergency list. Four states. Where the witness is kept, and how many, are left to D42 and D46 | REG-1 to REG-9 |
| Database rollback detection | The register gate, read from the database, and each Worker instance's memory of the highest number seen | Both kept. Also a "last proven head" object outside the database, updated on every enforcement and compared by number and hash | REG-5 |
| After an unrecoverable loss | Closed for good (D44 proposes nothing) | A defined restart, if the founder chooses it | REG-6 |
| Originals bucket | Indefinite lock; deletion lifts it | **Age-limited lock** of N days [Founder: D47]; no lifecycle rule allowed on this bucket | DEL-1, DEL-2 |
| Deletion credential | Account-wide, created for each session | **Object-only credential for one bucket**, created for the session. No account-wide credential in routine use | DEL-2, DEL-5 |
| Deletion procedure | 12 preflight checks and 10 steps, with the lock lifted and restored; the database step first | Seven steps; read-only checks first; an atomic database "start" before any overwrite; no lock change | DEL-3 |
| Lock check | Every five minutes, detection only | Kept, as a check of each bucket's whole configuration (lock rules, lifecycle rules, public access) | DEL-5 |
| Backup sets | One namespace; daily and monthly not distinguished; daily runs on every day with changes | Weekly sets under `weekly/` and monthly sets under `monthly/`, each with its own age lock and expiry; originals included in the encrypted sets | DEL-4, DAT-2, OPR-3 |
| Removable drive | Encrypted dumps and plain originals; a follow-up after every deletion | **Encrypted backup sets only, including originals.** Two drives, one kept away from home and swapped monthly | DEL-4, DAT-1 |
| Publishing guard | Privileges, the publish function, triggers on update and delete | Also column-level insert privileges, insert triggers on version and child tables, and roles changed only through a function | PUB-1 |
| Language verification | Facts stored once with localised labels; free text verified in three languages by one person | Templates served from the server, versioned and withdrawable; realistic rules for who verifies each language | PUB-2 |
| Freshness | "Last verified" (reset at each recheck); last-sync time and a caution after several days in the app | "Last checked" label; rechecks that leave evidence; offline age shown; server-issued sync cursor | PUB-3 to PUB-5 |
| Public error reports | "Report a problem" named, not specified | An email link in the app with the notice prefilled. No new write endpoint | PUB-6 |
| Daily operations | 3 hours assumed; 123–236 minutes needed before several duties | About 2.5 hours on average with every duty counted, within the 3 hours [A] [Founder: D27] | Section 7 |
| Backups | A manual run on every day with changes | Neon point-in-time restore (7 days) plus one weekly backup command | OPR-3 |
| Release gate | About 100 procedures, 190 variants | About 40, staged; most of the rest retired with reasons | Section 8 |

**Removed from Stage 1 by this proposal:**
- the account-wide session credential, the lock-lifting procedure and its "lifted" lock files;
- most deletion tests (MD);
- checkpoints and the stored-time proof condition (deferred);
- the daily manual backup;
- plain files on the removable drive;
- the 20-minute closure (subject to D39).

**Added by this proposal:**
- one object-only credential, used rarely;
- an Owner-commanded voiding and renumbering function;
- a last-proven-head object, and configuration-check records kept outside the database;
- a cache key that changes with the register;
- a narrow `owner_tool` database role;
- a "report a problem" email address;
- column-level insert privileges and insert triggers;
- versioned language templates.

None is a new provider, service or account.

---

## 4. Correction proposals by workstream

### 4.A Register durability and recovery

Findings: R-01, R-03, R-07, R-16, R-17, R-22; supports R-12. Version 1.0 sections: 16.13, 7.6, 9.3, 17.9, 20, 25.5, 25.9.

#### REG-1. A minimum Stage 1 register, compared with the existing design (R-01, R-22, R-12; section 16.13)

The essential requirement is that a known takedown or deletion must not silently reappear after a database restore.

| Version 1.0 safeguard (section 16.13) | What it protects | Proposal | Why |
|---|---|---|---|
| Copy before effect, with read-back | A takedown in force is always in the witness | **Essential. Keep** | The core of the requirement |
| One write-once object per event, named by sequence number | One event per number, refused by the provider | **Keep**, with voiding and renumbering (REG-2) | Removes the permanent-closure case |
| Hash chain | Detects a missing or altered event | **Essential. Keep** | Cheap and strong |
| Public-access switch; deployments start closed | No content is served after a planned restore until the register has been applied | **Essential. Keep** | The planned-restore case |
| Register gate (database row) | Unplanned rollback | **Keep** | Rollback detection |
| Each Worker instance's memory of the highest number seen | Fast detection of a rollback | **Keep** | It works even when R2 cannot be read |
| Emergency withhold list (Worker secret) | Urgent takedown while the witness cannot be written | **Keep** | Cheap |
| Seven-stage lifecycle | Bookkeeping of each event | **Simplify** to recorded, copied, in force, effect confirmed. The outside check of stage 5 and its retries stay. Stage 6's role as the anchor of the incremental check passes to the last-proven-head object (REG-5) | Stage 6 and 7 bookkeeping only reports |
| Five recovery states | Diagnosis | **Simplify to four** (REG-4), with every Version 1.0 case routed | Fewer states to build and test |
| Ten-condition proof | Completeness | **Keep conditions 2 to 6 and 8 to 9** in the weekly full proof. **Drop condition 1** (stored times, R-22). **Condition 7** compares against the heads recorded in backup sets and in the offline mirror instead of checkpoints. Condition 10 is an argument, not a check, and is stated as such | Condition 1 rests on provider behaviour that is not stated |
| Checkpoints | Detect a truncated witness | **Replace** with the last-proven-head object (REG-5) and the witness head recorded in each backup set and in the mirror at each backup run | Fewer objects; condition 7 keeps working |
| Hash-pinned reconstruction | Repair of one lost object below the head | **Keep**. It takes precedence over voiding | Cheap |
| Renumbering of a database event that disagrees with the witness (section 16.13, "Conflicts") | Divergence after an undetected rollback | **Keep, as routine** (REG-2, REG-4) | Gives divergence an exit |
| Full proof daily inside the Worker | Completeness | **Move** to the founder's tool, weekly, during the backup run | Fits the Worker's limits |
| Incremental check every five minutes | Rollback detection | **Keep**, at an interval the founder sets (D48) | A trade between cost and exposure |
| Closure after 20 minutes without a check | Rollback during a witness outage | **Founder** (D39) | Founder availability |
| Recovery procedure for a planned restore (closed switch, recovery lease, proof, import, head and fencing advance, list comparison, cache purge and wait, sample check) | Planned restores | **Keep** for planned restores, in full | Unchanged |
| Offline mirror at backup runs | Evidence | **Keep**, as the register export inside each backup set, with its head recorded | Used by condition 7 and REG-3 |

**What the minimum register still guarantees,** by design and untested:
- a takedown that was in force is in the witness;
- a database restored by the planned procedure serves nothing until it is level with the witness;
- a rollback outside the procedure that crosses a register event is caught within about a minute when the last-proven-head object can be read, and otherwise within the check interval (D48). A rollback that crosses no register event, such as one that undoes a correction or a withdrawal, is not a register matter and is not caught by these rules;
- one bad write no longer closes the service.

**What it gives up against Version 1.0:**
- detection of a refilled witness bucket by stored times (condition 1);
- the chain of checkpoints.

What replaces them: a refilled or truncated witness whose head is below the head recorded in a backup set or the mirror is caught by condition 7 and by the guards of REG-3. A truncation after the last backup run is not caught. That is a new limit, stated in REG-3, and wider than limit 3 of section 16.13 by up to one week.

#### REG-2. Bad writes, divergence, forgery and flooding (R-01; section 16.13)

**Why the first draft was wrong.** A first draft proposed that the next valid event could declare a spoiled slot void. That cannot work. Sequence numbers and the chain are fixed when an event is recorded, not when it is copied. An event already recorded after a spoiled slot names the hash of the event that should have been in that slot. Voiding automatically could therefore void a real takedown that was in force. The rules below replace it.

**The rules.**

1. **Detection at write time.** One module produces the canonical bytes of every event, and the writer checks those bytes before writing. After writing, the read-back hash must equal the event's hash. If it does not, the slot is *spoiled*. Copying then stops, an alarm is raised, and nothing is enforced. New takedowns wait; the emergency withhold list remains available; the service stays open.

2. **Voiding only on the Owner's command, through one database function.** The function voids slot *k* only if:
   - the database's event at *k* is neither marked copied nor in force. If it is, the state is `BROKEN` and the function refuses: a faulty writer may have stored wrong bytes while reporting the right hash, and voiding would lose an enforced takedown;
   - the object in slot *k* has a hash equal to no event in any copy (database, mirror, backup sets);
   - no later object in the witness names that hash;
   - the slot is not empty.

   Hash-pinned reconstruction always takes precedence: an object whose true content is pinned elsewhere is reconstructed for the proof, never voided.

3. **Renumbering, in the same function.** Every event recorded but not yet copied, which by definition has had no effect, is given a new number from *k*+1, with its chain recomputed from the last valid event. The first renumbered event carries `voids: [k]`. Any target identifier that can be read from the voided object is withheld, as a restricting action. Copying runs under a lease with a fencing token; the function takes that lease first, so no copy of an old number can land after renumbering. The superseded numbers and hashes are recorded, so that conditions 3 and 9 of the proof do not treat older copies (a backup set taken while the slot was spoiled) as duplicates or disagreements.

4. **A claim to void a verifying slot** makes the object that carries it non-verifying. It does not change the state. Empty slots can never be voided.

5. **Divergence.** The database and the witness may hold different events under one number. If the database's event was never copied, it is renumbered to the next free number, and the witness's event is imported in the safe direction (REG-4). This is the existing rule of section 16.13 for conflicts, made routine. If the database's event is in force with a confirmed copy, the two contradict each other and the state is `BROKEN`.

| Case | What the check sees | Outcome | Founder action |
|---|---|---|---|
| A software fault spoils a slot at write time | Read-back mismatch | Copying stops; state `UNAVAILABLE` (the witness cannot be written); alarm; service open; takedowns wait; emergency list available | Void and renumber (rule 2), within days |
| A faulty writer stores wrong bytes but marks the event copied, and it is enforced | Non-verifying object at the head; the database's event at that number is in force | `BROKEN`; voiding refused (rule 2) | Investigate; re-record the event as a new event before anything is voided |
| A malformed or altered object below the head | A later event pins a different hash | Reconstruction from the mirror, a backup set or the database. Without a pinned copy: `BROKEN` | Investigate |
| A forged, correctly chained event at the next number | The witness holds an event the database lacks; the database's next event, if any, gets status 412 | The forged event is imported in the safe direction (REG-4). The database's event is renumbered (rule 5). Alarm | Rotate the witness key (REG-7); record "access restored" for content withheld by the forgery |
| A forged object claiming to void verifying slots | Non-verifying object | Ignored (rule 4); alarm | Rotate the key |
| An object at an unexpected number beyond the head | Non-verifying | Alarm; the writer stops at that number | Void (rule 2) |
| Flooding with many objects | Long listing | Listing is documented as strongly consistent [CF-42]. More than a threshold of non-verifying objects [A: 20] raises an attack alarm; copying stops | Rotate the key; void the range in one command |
| Two verifying events for one number in the witness | Impossible under create-only, unless the provider's refusal fails | `BROKEN` | Investigate |

**What changes for R-01.** One bad write no longer closes the service. It stops new takedowns from taking effect until the founder voids the slot, with the emergency list as the path for urgent cases. Forgery with the API's key can withhold content until the founder restores it, and can stop copying until the key is rotated. Both outcomes have an exit, and both still depend on the founder. **Risk 93 of Version 1.0 is re-rated** as likelihood unknown, impact high, with these rules as its mitigation.

**Test.** T2 includes failure injection against a real staging witness: a malformed object at the head, a pre-placed correctly chained event, a void claim on a verifying slot, and a flood (section 8).

#### REG-3. When the database is ahead of the witness (R-07; section 16.13)

**Version 1.0** cannot tell apart two cases:
- an API fault that marked an event copied without writing it;
- a witness that lost its last events.

The second leads to permanent closure. Version 1.0 repairs only a database row that never showed a confirmed copy, which the functions in fact cannot produce.

**Why the first draft was wrong.** It proposed always filling the witness from the database when the database is ahead and agrees below. A witness that was emptied, recreated or cut short, together with a database rolled back to a point in between, satisfies that condition trivially. The catch-up would then complete the register from the database and silently lose every takedown after the rollback point.

**Second correction.** A second rule, with four guards, was also broken in review. The record that the lock had never changed could be lost in the same rollback. And a database row beyond the witness head that shows a confirmed copy, which Version 1.0 treats as evidence of a truncated witness, would have become the very trigger for filling the witness. The rule is now narrower.

**Proposed rule.**
1. Events the database holds beyond the witness head that were **never marked copied** are copied in the ordinary way, in sequence. That is normal operation, not a repair.
2. An event the database **shows as copied or in force, but which the witness lacks**, means either an API fault (Version 1.0, limit 7) or a witness that has lost its end. The two cannot be told apart from inside the system, so **the database never fills the witness with such an event**. The state is `BROKEN`. The same applies when:
   - the witness is empty, or its bucket identity (account, name, creation date) differs from the storage inventory;
   - the witness head is below a head recorded from the witness at an earlier backup run, in a backup set or the offline mirror (condition 7);
   - the witness head is below the last-proven-head object (REG-5). Under copy before effect, that means events in force have gone from the witness.

**Exits from `BROKEN`.**
- **Evidence-based (Founder).** The configuration check records its results outside the database, as create-only objects in the status bucket, so that a rollback cannot erase them. If those records, and the provider's account audit log where one exists, show that the witness's lock never changed since the earliest missing event, the witness cannot have lost objects. **Documented** that a bucket lock prevents deletion and overwrite [CF-19]. The Owner may then authorise copying the missing events, with the evidence recorded. Whether an audit log exists for R2 lock changes is **not verified** [P]. Whether a human authorisation of this kind is acceptable is for the founder to decide: it rests on recorded evidence, but it is a human gate.
- **Otherwise,** D44 decides what follows.

**What this means for R-07.** R-07 is not resolved automatically. It is given one rule and an exit: a `BROKEN` state, then either a recorded-evidence authorisation (if the founder accepts that) or the restart of D44. **This replaces a rule the founder set in the version 0.7 review only in its exit, not in its safety: the database is still never used to fill the witness on its own word.**

**Limit.** A lift-and-restore of the witness's lock between two configuration checks, followed by deletion of the newest events, would leave no record. Under D46 (c) that needs the witness account's holder. Under D46 (a), which this proposal recommends in some cases, any administrative credential or session in the main account could do it. Truncation after the last backup run, together with a matching database rollback and a lagging head object, is not detected. Both are forms of limit 3 of section 16.13.

#### REG-4. When the witness is ahead of the database, and four states (R-12, R-03; section 16.13)

**Version 1.0** closes the service (`RECOVERY_HOLD`) whenever the witness holds an event the database lacks, until the founder runs the recovery procedure. That is the common result of an unplanned rollback.

**Proposed: automatic import in the safe direction,** through one reserved database function. The function records only events that are present in the witness with a matching hash, and it records them as suspended unless they are restricting. The database cannot see the witness, so "present with a matching hash" is the API's statement (limit 7). The API may therefore import as enforced only the kinds it may record itself: takedowns and withheld language versions. Every other kind, including a "deletion cancelled", is imported as suspended, with its targets withheld. **This gives the `api` role an import function that Version 1.0 reserves to the migration role. It is a change of privilege, limited as stated.**

- Takedowns and withheld language versions are enforced at once. While they are being enforced, **the gate closes automatically**, typically for minutes [A], and reopens by itself when the import is complete.
- Loosening events (access restored, a language version released) are suspended for the Owner.
- A deletion intent, a deletion phase event or "deletion completed" is never carried out automatically. Every target of such a deletion, and every notice its redaction specification names, is withheld at once, and the deletion is reopened (DEL-3, rule 8).
- The **cache key includes the hash of the register head**. Any import therefore makes every response the Worker has cached a miss within the gate's reading interval, about a minute, without relying on a purge. This covers only caches the Worker controls. Version 1.0's text (section 10.5) has the Worker check the gate before its cache, but its diagrams (sections 7.3, 7.5, 8.9) put the edge cache in front of the Worker; DOC-4 corrects them. That no provider cache sits in front of the Worker for public routes is [P] (T0). If one does, the import purges everything. Hyperdrive's query cache is bypassed for the gate and for every public read that depends on the register [P]; otherwise its lifetime is added to the exposure below.
- **Exposure, stated honestly.** After an unplanned rollback, a takedown it undid can be served until detection: about a minute where each instance compares the database's head with the last-proven-head object at its gate read (REG-5), otherwise up to the check interval (D48). An instance that cannot reach the database keeps its old gate value, and so its old cache key, for up to 20 minutes. Phones keep what they synced until they sync again. The planned procedure (switch closed, one-hour wait) allows no exposure; this automatic path does not match it.
- The fencing counter is advanced past every value found anywhere, as section 17.10 requires after a restore.
- The emergency list is compared with the register, and an entry whose event is missing raises an alarm.
- The backup command refuses to run during an import. A weekly set cannot capture a rolled-back state.

Apart from the short automatic closure while restricting events are enforced, the service stays open, with an alarm. Planned restores keep the full procedure of section 16.13.

**Four states.**

| State | Meaning | Public serving | Stop rule S8 |
|---|---|---|---|
| `COMPLETE` | Witness and database agree | Yes | No |
| `CATCHING_UP` | Ordinary copying is behind, or a REG-4 import is in progress | No while restricting imports are being enforced; yes otherwise, with an alarm | Yes |
| `UNAVAILABLE` | The witness cannot be read, or cannot be written (including a spoiled slot) | Founder decision D39; while the witness can still be read, yes | Yes |
| `BROKEN` | Two verifying events disagree; a gap has no pinned copy; the witness is empty, recreated, or below a recorded head or the last-proven head; the database shows as copied an event the witness lacks (REG-3); an identifier appears under two numbers outside a recorded renumbering | No | Yes |

**Every Version 1.0 case has a home:**

| Version 1.0 case (section 16.13) | New state |
|---|---|
| Witness ahead of the database | `CATCHING_UP` |
| Database ahead with events never marked copied | `CATCHING_UP` (ordinary copying) |
| Database ahead with an event marked copied that the witness lacks | `BROKEN` |
| Witness unreadable | `UNAVAILABLE` |
| Database and witness differ under one number, database event never copied | `CATCHING_UP` (renumbering) |
| Database and witness differ under one number, database event in force | `BROKEN` |
| Identifier under two numbers | `BROKEN` |
| Witness ends before a recorded head | `BROKEN` |
| A bucket created or filled after the loss | `BROKEN` |
| An empty bucket | `BROKEN`, not `UNAVAILABLE` |

The gate reopens automatically when the state returns to `COMPLETE`, never by an Owner command. Reopening tied to an evidence-based state is not an override. The backup command refuses to run in `CATCHING_UP` and `BROKEN`, and may run in `UNAVAILABLE` while the witness can be read.

#### REG-5. An independent "last proven head" (R-12; sections 16.13, 20)

1. An object in the status bucket holds the number and hash of the highest event in force.
2. It is updated on every enforcement and at every check, by a compare-and-swap on its ETag, so that it is never lowered. Conditional writes are **documented** for the S3 interface; this use is [P]. If the write fails after an enforcement, the object lags, and detection falls back to the check: safe, but slower.
3. Each Worker instance reads it when it reads the gate, at most once a minute, and the check reads it too. If the database's event at that number is missing, or has a different hash, the database has gone backwards, and the gate closes.
4. The gate reopens automatically once REG-4 has brought the database level.
5. The object is written by the API, so it proves nothing about completeness. It is used only to detect a rollback, and by REG-3.
6. **A head that is too high.** If the witness holds a verifying event at that number with a different hash, or its own chain passes that number without containing the object's hash, the object is wrong and is set aside automatically: a new object is started. This is the rule Version 1.0 applies to a checkpoint found outside the witness. If the witness head is below the object and the cases cannot be told apart, the state is `BROKEN`, which is the safe direction.
7. The object's name carries the register epoch, so that a restart under D44 starts a new one.

The warm-instance memory of Version 1.0 is kept alongside it.

**Limit.** In a full R2 outage the status bucket may be unreadable together with the witness, especially if both are in one account (D46 option a). Then only the warm-instance memory detects a rollback, and D39 decides what happens. A faulty API could write a wrong head. Too high, it closes the gate until rule 6 sets it aside. It cannot lower the head, because the writes are monotonic. Each instance's gate read adds one storage read a minute [A], inside the free allowance at this size.

#### REG-6. Restart after an unrecoverable loss (D44, R-03; section 16.13, "The unrecoverable case")

**Version 1.0** defines no restart. This proposal defines option (b) of D44 concretely, so that the founder can choose it or reject it knowingly.

1. A new register epoch starts, with a new witness. The incident and the unresolved range are recorded, and every surviving copy is preserved, as Version 1.0 already requires.
2. Every notice and document that existed before the loss stays withheld. Content is identified by notice identifier and by content hash, so a document collected again later is still recognised.
3. A notice or document is published again only after the founder has re-verified it as a new version, **and** the tool has searched every surviving source for a takedown or deletion that names it. The sources are: the old witness, including voided and non-verifying objects; the old database and its Neon branches; backup exports; the offline mirror; the emergency-list note kept offline; and the request log. Anything named there is not republished.
4. The public is told that content from before the date has been withdrawn for re-verification.

This does not prove the old register complete, and says so. It turns a permanent end into a slow restart checked against evidence. **Founder decision.**

#### REG-7. Witness key rotation (R-01; sections 16.13, 17.10)

A written procedure:
1. issue a new key in the account that holds the witness;
2. set it as the Worker's secret;
3. revoke the old key;
4. confirm the old key is refused;
5. record an incident.

It is added to the emergency procedures of section 7. If the witness is in a separate account (D46 option c), rotation needs that account's sign-in. A suspended witness account or a refused key stops takedowns until the founder acts. That is one of the three exceptions to the 72-hour rule.

#### REG-8. Decisions D42 and D46, and the wording of option B1 (R-16, R-17; sections 23, 25.5, 25.9, 27)

- **R-16.** Option B1 of D42 is described in Version 1.1 as "two copies in two accounts of one provider, written by one Worker", not as two independent witnesses. Its added bucket is in the main account, within reach of any credential there.
- **R-17.** Every sentence listed in audit R-17 is hedged or corrected. "No Cloudflare credential or session of any kind reaches it" is removed, because the Worker holds a write key.
- **Order.** D42 and D46 are decided after the T0 checks PV-15 and PV-16, or recorded for both outcomes (section 12).
- **Interaction with the deletion redesign.** Under DEL-2 no account-wide credential is in routine use, so the main reason for keeping the witness in a separate account (D46 option c) weakens. Survival of the main account's loss remains a reason.

#### REG-9. The stored-time condition (R-22; section 16.13, condition 1)

Condition 1 is removed from the minimum register, with the checkpoints. If the founder keeps the full register instead, the condition needs:
- a stated clock (the provider's reported time on both sides);
- a tolerance [A: 5 minutes];
- an exemption for events supplied by reconstruction;
- a rule for the case with no independent checkpoint.

### 4.B Permanent deletion redesign

Findings: R-02, R-04, R-05, R-06, R-14, R-15, R-20, R-24. Version 1.0 sections: 16.12, 16.13, 17.8, 17.10, 17.11, 17.12, 7.6, 5.8, 6, 25.3.

#### DEL-1. The six approaches of audit section C.3, compared (R-02; sections 17.10, 25.3)

**Facts used.**
- **Documented:** bucket lock rules can be limited by prefix and by age, up to 1,000 rules a bucket; a lock prevents deletion and overwriting, including "removal by lifecycle rules"; a locked object refuses S3 requests with status 409.
- **Documented:** the object read-and-write permission can be limited to named buckets and works only through the S3 interface. Whether it allows deletion is **not stated**.
- **Documented:** a conditional overwrite is evaluated atomically.
- Not verified this round: temporary credentials scoped to a prefix; lifecycle rules taking a prefix.

**Option 0 is Version 1.0 unchanged:** the manual procedure of section 17.10, with an account-wide session credential and the lock lifted.

| Dimension | 0. Version 1.0 | 1. No lock | 2. Prefix-scoped lock rules | 3. Age-based lock | 4. Dashboard only | 5. Takedown only; defer deletion | 6. Version 1.0, backups in another account |
|---|---|---|---|---|---|---|---|
| Credential for a deletion | Account-wide | Object-only, one bucket | Account-wide | Object-only, once past the age | The founder's dashboard session | None | Account-wide |
| Blast radius of that credential | Whole main account | Every object in one bucket | Whole account | Old objects in one bucket | Whole account | — | Originals and status |
| Bucket locking | Lifted | None on originals | Lifted for one prefix | Never lifted | Lifted by hand | Unchanged | Lifted |
| Irreversible steps | Database first, then storage | Storage after an atomic start | Lift, overwrite, restore | As 1 | By hand | — | As 0 |
| Backup coordination | P11 deadlock | Lease only | Prefix exposed while lifted | As 1 | As 2 | — | As 0 |
| Failed-deletion recovery | A lock may stay lifted | Repeat; idempotent | A lock may stay lifted | As 1 | A lock may stay lifted | — | As 0 |
| Founder availability | Needed to restore the lock | Nothing left exposed | Needed | As 1 | Needed | None | Needed |
| Originals against a faulty or compromised API | Prevented | **Detected only**, at every age | Prevented except the lifted prefix | **Prevented while younger than N days; detected after** | Prevented | Prevented | Prevented |
| Deletion markers after N days | Protected | Not protected | Protected | **Not protected**: the API's binding could remove a marker and empty the key | Protected | — | Protected |
| Legal fit | Fast | Fast | Fast | **Delayed for files younger than N days** | Fast | May not meet a duty | Fast |
| Tests | 27 MD tests | Few | Many | Few | Some | None | Many |

**This contradicts Version 1.0 section 25.3,** which says time-limited locks "do not remove the need for published ones", meaning a lift for published files. Option 3 accepts what that sentence avoided: after N days, published files are protected by detection only.

#### DEL-2. Recommended Stage 1 approach: age-limited lock with an object-only credential (R-02; sections 17.10, 16.12, 5.8)

**Proposal** (founder decisions D43 and D47; legal review D14):

1. **The lock.** The originals bucket's lock changes from "indefinite" to "locked for N days from upload". N is set at or below the legal deadline for deletion, once that is known, so that the break-glass path below is never needed for legal reasons [A: 30 days until advised]. **Documented** that a rule can lock objects for a stated duration [CF-19]. **Prototype** that an overwrite is refused before that age and accepted after it (PV-A).

2. **No lifecycle rule on the originals bucket.** The fixed configuration file states this, and the configuration check alarms on any lifecycle rule. Under an age lock, a lifecycle rule would remove every original older than N days. T0 tests that a lock refuses lifecycle removal and that a lifecycle rule is detected (PV-D).

3. **The overwrite.** A file older than N days is deleted by a conditional overwrite with an empty marker, using a credential limited to objects in the originals bucket. The credential is created for the session, with an expiry, and deleted afterwards.
   - **Documented:** such a credential can be limited to buckets, and the condition is atomic.
   - **Prototype** (PV-B): that it can overwrite; that it cannot change configuration or reach other buckets or accounts; whether it can delete; how soon it stops working once deleted.

4. **A file younger than N days** stays withheld from the public, as it already is from the takedown, and is overwritten when it reaches the age.

5. **Break-glass, if kept.** If the law requires faster removal than N allows, the steps are:
   1. remove the age rule in the provider's dashboard, which unlocks every young original, not just one;
   2. overwrite the target with the object-only credential through the S3 interface;
   3. compare the bucket listing before and after;
   4. restore the rule from the fixed file;
   5. confirm with the configuration check.

   The steps are recorded. Tests MD-2 and MD-19 stay for this path, and PV-5 and PV-10 join T0. The founder may instead drop break-glass by choosing N accordingly.

6. **Other buckets.** The register bucket keeps its indefinite lock. The backup bucket uses age locks by prefix (DEL-4).

**What this gives up, stated plainly.**
- After N days an original is protected against a faulty or compromised API only by the API's own code (create-only uploads, no delete path), by content hashing at backup runs, and by the off-site copy.
- The same applies to deletion markers. The API's binding could remove a marker and leave the key empty, and create-only uploads would then no longer refuse the old content (mechanism M3 becomes detection only for old deletions).
- Detection is by content hash: sampled weekly and complete monthly. Detection can therefore take up to a month (OPR-9).
- In Stage 2 the processor's object credential could also overwrite old originals.
- The object-only credential can read every original, including withheld ones, while it exists.

**Why it is the simplest safe approach.**
- No account-wide credential is used for a normal deletion, so R-02's worst case does not arise.
- No lock is lifted, so none can be left lifted, no other file is exposed, and the P11 deadlock (R-06) disappears.
- The procedure shrinks to seven steps.

Option 1, with no lock at all, would be simpler still. Option 3 keeps provider protection for the period in which most mistakes are made, at little extra cost.

#### DEL-3. The revised procedure, and its order (R-04, R-05, R-06; sections 17.10, 16.12, 16.13)

| Step | Action | Reversible? |
|---|---|---|
| 1 | Read-only checks: the intent is in force and witnessed; the delay has passed; each target key is present, with hash and size as recorded; each file is older than N days; a listing of the bucket is taken | Yes. Nothing has changed |
| 2 | **One database function, as the operation's start:** takes the lease; re-checks the intent, the delay, the absence of any cancellation, and that the intent has not been through a recovery since it was recorded (as Version 1.0 section 17.10 requires); and records a **"storage started" register event**, which is copied to the witness, by copy before effect, before step 3 may begin. From then on a cancellation is refused, and the refusal survives a rollback because the event is in the witness | Yes, until step 3 |
| 3 | Overwrite each target with a marker, conditionally, with the object-only credential. A target refused with status 412 (changed since step 1) is left unchanged and recorded as "aborted: changed" | No, for each target overwritten |
| 4 | Database step, for every target that holds a marker, whether written in this session or an earlier one: tombstone, derived rows, redactions. This needs the migration role, taken from offline storage (DAT-4). Release the lease | No |
| 5 | Take the listing again: only the overwritten targets differ. Delete the credential and confirm its refusal through the S3 interface | Yes |
| 6 | Purge the cache for the targets' addresses and check them; the register-head cache key (REG-4) makes stale responses misses | Yes |
| 7 | Replace the local copy with a marker; record the phase events, queued until the witness can be written | — |

**Order (R-05).** The read-only checks come first. A cancellation can no longer race the overwrite, because the start is recorded atomically, and witnessed, before any irreversible step. **When the intent is enforced, every notice its redaction specification names is withheld** until step 4 is confirmed, so a rollback that undoes step 4 cannot re-expose redacted text. Once any marker exists, a cancellation is refused. Storage is overwritten before the database step, and the deletion is complete for a target only when both are recorded. Before step 3 the content is already withheld, so a failure at any point exposes nothing.

**No deadlock (R-06).** P11 existed to protect files exposed by a lifted lock, and is removed as a blocking check. It stays as a warning when an original lacks an off-site copy, because under DEL-2 every old file depends on that copy.

**The lease covers steps 2 to 4 only.** Phase events are queued when the witness cannot be written, so an unreachable witness no longer holds the lease and blocks backups (R-25). While a deletion is open, the API refuses to link a new notice to its targets.

**Every exit defined.**
- *Abort before step 3:* nothing has changed; the start is cancelled by the same function.
- *A target refused at step 3:* recorded as "aborted: changed"; the deletion closes for the other targets and stays open for that one.
- *A target missing at step 1:* recorded as "not found" after the tool's reading confirms it (Version 1.0, section 16.12, rule 8).
- *A crash between steps 3 and 4:* the next session sees the marker and the witnessed "storage started" event and completes step 4.
- *A deletion following an expired backup lease:* the start function refuses until the abandoned backup's exclusion is recorded, as mechanism M5 requires.
- *"Close" for a deletion:* means reaching status 8 or later of section 16.12, or "aborted".

**Rule 8 (new): no automatic repetition after a restore.** Version 1.0 repeats a deletion in a restored database where storage shows a marker. It relied on the premise that only an account-level credential can write a marker. Under DEL-2 that premise no longer holds: after N days, the API's binding could write one. So after any restore, planned or detected:
- every deletion lacking its database-step phase event is reopened. A witnessed "storage started" event is imported as suspended (REG-4), so the reopened deletion knows storage was begun;
- its targets, and every notice its redaction specification names, are withheld at once;
- the Owner confirms the reopened deletion, by a resume command recorded with the migration role;
- the resumed run does not overwrite again a key that already holds a marker, and applies step 4 to every key that holds one.

Tests RR-11(a) and RD-13(c) are rewritten to match.

**Practice (R-04).** The procedure is short enough to rehearse on staging before each real use. It still depends on a tool that does not exist yet, and a person can still act wrongly. Detection is the listing comparison and the next content hash.

#### DEL-4. Copies, residual copies and backup expiry (R-14, R-15, R-20, R-30; sections 16.12, 17.8, 17.9)

| Copy | Version 1.0 | Proposal |
|---|---|---|
| Originals outside R2 | Plain in the local folder, the computer's own backup and the drive | The local folder (plain, as now), **and inside the encrypted backup sets** (incremental, by content hash) on the two drives. A deleted original remains as a residual copy in those sets until they expire |
| Removable drives | Encrypted dumps and plain originals; a follow-up after each deletion; lost-drive status | **Encrypted backup sets only.** Two drives, one kept away from home and swapped monthly [A]. A deletion leaves residual copies there, ending N+31 days after the last set holding it is rotated out, allowing for the monthly swap. A lost drive is an incident with an encrypted residual copy, not an untreated required copy. Rule 5 of section 16.12 is rewritten accordingly |
| Backups of the founder's computer | A follow-up closed on a statement | The local folder is **excluded** from those backups. The tool cannot check that, so the exclusion is recorded as a statement, labelled as such (section 16.12, rule 3) |
| Database branches at Neon | Closed on a statement | Listed by the tool with a read-only Neon API key, so closed by a check [P: whether Neon offers a read-only key]; otherwise a statement, labelled |
| Restore tests and decrypt checks (R-14) | Scratch copies untracked | Every scratch database, bucket and plain dump is deleted at the end of the test and listed in the restore log. The test applies the register before anything is inspected. Expiry is set where the provider allows it [P]; otherwise deletion is a step of the test |
| Backup sets (R-15) | One namespace; "30 daily, 12 monthly" with no mechanism | `weekly/(token)-(id)/`: age lock 30 days, lifecycle expiry 31 days. `monthly/(token)-(id)/`: age lock 30 days, expiry after 12 months. The first run of each month writes to `monthly/`. Whether lifecycle rules take a prefix is **not stated** this round [P: PV-C]. If they do not, the tool removes expired sets itself with the object-only credential, and that duty joins the weekly routine. The tool applies the same rotation on the drives |
| Expedited destruction of backup sets | A session with a lifted lock | Sets older than 30 days are removed with an object-only credential for the backup bucket, with no lift; sets younger than that wait at most 30 days. If that credential cannot delete [P: PV-B], each object is overwritten empty and left to the lifecycle rule. If it can delete, the routine backup credential, which is of the same class, can also delete every set older than 30 days; that is stated as a risk |
| "Fully complete" check (R-20) | Omits computer backups and branches; ignores database history after a restore | Checks every class above. After a restore the residual dates are recomputed from the restore date, and a restore that brings content back reopens the deletion |
| A marker on local media | Called deletion | The status table says that overwriting a file on a disk or drive is not erasure of the medium. Whole-disk encryption on the computer and on both drives is required [Founder] |

**Status model fixes (R-20).**
- Status 8 is recorded by a register event, not only a journal entry.
- Status 5 no longer depends on a step that comes after status 6: credential refusal is in step 5, before the cache check.
- One rule for status 9: a copy closed as lost never reaches status 9; it ends in "closed with an untreated copy".
- New end states: "aborted: changed" and "reopened after restore".

#### DEL-5. Credentials and configuration checks (R-24; section 17.10)

- The object-only credential is deleted at step 5. Its refusal is confirmed through the S3 interface, the only interface it works with. The delay is measured in PV-8 [P].
- The scheduled lock check becomes a **configuration check** of each bucket. It compares the lock rules, the lifecycle rules (none allowed on originals) and the public-access settings with fixed files.
- No account-wide token is in routine use.
- MD-8 tests the deployment credential and the object-only credential against bucket configuration, lifecycle rules, the other buckets and any witness account.

#### DEL-6. Founder availability during a deletion (R-04, R-12; sections 14.8, 17.10)

Nothing is left exposed between steps. A founder called away mid-session leaves a withheld file and, at most, a lease held for steps 2 to 4. Stop rule S9 changes:
- it stops backups and migrations for an open deletion, but not publishing;
- it applies when the lease, not the deletion, has been held for more than an hour.

Stop rule S7 counts weekly backups: it applies when no complete set is younger than 8 days [A].

### 4.C Publishing and information verification

Findings: R-08, R-09, R-10, R-19, R-26, R-27, R-45. Version 1.0 sections: 3, 8.3, 8.6, 8.7, 8.9, 10.5, 11.1, 13.4, 13.6, 13.7, 14.1, 14.3, 14.4, 14.5, 14.6, 14.7, 14.8, 15.2, 15.4, 16.2.

#### PUB-1. No published content can bypass verification (R-08; sections 14.3, 11.3, 9.3)

**Version 1.0, section 14.3:** `api` may insert notice versions and their child rows; the triggers act before update and delete only; the current-version pointer is protected only against update.

**Proposed:**
- **Version rows.** `api` gets `INSERT` only on the columns of a draft. Excluded: the state column (which defaults to draft), the publication fields, the verification reference, any "current" flag, and the notice's current-version pointer.
- **Insert trigger.** A trigger before insert on the version table **raises an error**, rather than silently changing the row, if the row is not a draft.
- **Child tables.** Triggers before insert on every child table (field statuses, language records, evidence links, verification records) refuse a row unless its parent version is a draft. Field statuses and language records become immutable once published, which today is only stated.
- **Roles.** Admin roles are changed only through a function that checks the Owner. `admin_users` is added to the privilege table of section 14.3.
- **Tests.** The role tests gain one case for each path above, each of which must fail.
- **Restores.** A restore loads the full schema with the data, so that an insert trigger never acts on restored rows.

PostgreSQL documents column-level privileges and insert triggers. **Prototype** on Neon through Hyperdrive.

#### PUB-2. Realistic language verification (R-09, D36; sections 3, 14.4, 14.7, 11.1, 15.2)

**Version 1.0 already does much of this.** Section 14.4 stores facts once and renders them "from localised labels". Lists are structured item by item, placeholders are used, and change-note templates are verified once in all three languages. The remaining problem is the free text, and the founder's assumed ability in three languages.

**Proposed:**
- **Server-side templates.** Templates are served from the server, versioned, and verified once by a qualified reader for each language. A template version can be withdrawn without a new app release. Templates become an entity in section 11.1, with privileges and immutability in section 14.3.
- **What the language-verification hash covers:** the facts, the template version and any prose.
- **Conditions outside the fixed list** block publication unless their text is verified in all three languages. An empty item still "cannot disappear quietly", as section 14.4 requires.
- **Combined conditions.** Conditions that combine (and/or, minimum/maximum) are shown as a verified sentence per language, not assembled from fragments.
- **Names.** Titles, post names and scheme names: the official name in the source script, with a transliteration in the other scripts, never a free translation [A].
- **Push and inbox short texts** (Stage 2) use the same templates.

**Who verifies is the founder's decision (D36).** The founder first states reading and writing ability in each language. A trial on real notices, with an independent reader checking a sample, follows. The fallback of the first draft, which showed only the facts and a link to the official text, is withdrawn: it breaks requirement R5, and usually no official text exists in that language.

#### PUB-3. Changed and withdrawn notices (R-10; sections 13.4, 14.1, 14.8, 8.1)

- **Label.** The public label becomes "Last checked on (date)". Version 1.0 already resets the "last verified" date at each recheck, so this is a change of label, not a new date.
- **Evidence.** A recheck records the source address visited and **either** the hash of the official document downloaded again **or** a snapshot of the source page. A recheck can no longer be a bare click.
- **Window.** The founder accepts a stated longest undetected-change window per category, for example "up to 7 days for recruitment notices" [A, Founder].
- **After closing.** Every notice keeps one recheck after its closing date, as Version 1.0 says. Further rechecks continue only for notices the founder flags as having later stages. A closed notice shows "Closed — later dates may change; see the official site".
- **Lifecycle.** New transitions, each through a function: closed → withdrawn; closed, withdrawn, archived or update pending → taken down; update pending → withdrawn.

#### PUB-4. Corrections trigger re-verification (R-26; sections 14.5, 14.4)

- **Carry-forward rule.** Section 14.5 lets a correction keep an earlier language verification when the text hash is unchanged. That rule is amended: if the correction touches a decision-critical field, every language's prose returns to the existing status "awaiting verification", whatever its hash.
- **Automatic marker.** The marker "Under correction — check the official notice" is set by the function that moves a notice from published to update pending, whenever the correction touches a decision-critical field, in **any** category. It is removed if the correction is abandoned.
- **Speed.** To meet stop rule S1's 24 hours, prose that cannot be re-verified in time is dropped from the corrected version rather than waited for.

#### PUB-5. Offline notices and reminders (R-19; sections 8.3, 8.6, 8.7, 8.9, 10.5, 15.4)

**Version 1.0 already** shows the time of the last sync and a caution after several days, and its reminders say "confirm on the official site".

**Proposed:**
- Section 8 states the Stage 1 limit plainly. The app learns of changes, including takedowns, only when it is opened. Until then an offline copy of a taken-down item stays on the phone, and **a deadline brought forward is missed** unless background sync is adopted.
- Stored notices are marked "may be out of date" after 3 days without a sync [A].
- The sync uses a cursor issued by the server, not "changed since timestamp T" from the device's clock (section 10.5 and the diagram in 8.9).
- Section 8.1's "last verified date" label follows PUB-3.
- **Founder option:** a background sync once a day. [P] whether Expo's background task support meets Play's rules for this use.

#### PUB-6. A practical way to report incorrect information (R-27; sections 14.6, 13.6, 10, 16.2)

**Proposed:**
- Every notice **in the app** has "Report a problem". It opens the user's email app with a dedicated address and the notice identifier and version prefilled. There is no public website at launch (requirement R4).
- No public write endpoint is needed, so the Stage 1 public API stays read-only.
- Section 13.6's "short form" becomes this email address.
- The inbox is read every day, including weekends (section 7).
- The mailbox's provider, its retention and the privacy notice are covered by DAT-7, including messages in which reporters send sensitive personal data they were not asked for.

**Stage labels.** "AI-versus-rules disagreement flags" and the "bot page" are marked as Stage 2 in sections 14.6 and 13.6.

#### PUB-7. Smaller publishing items (R-45; sections 9.2, 13.7, 16.5, 16.7)

- **Admin routes.** Refused on the public hostname and on preview addresses, with a negative test in T2.
- **PDFs in Stage 1.** No PDF is parsed. Uploads are checked for type, size and hash only [A].
- **Secret rotation.** Each Worker secret is rotated yearly and after any incident [A].
- **Per-host count (Stage 2).** Incremented in the acquire statement, so that a crashed request still counts.

### 4.D Solo-founder operations

Findings: R-11, R-12, R-13, R-30, R-32, R-35, R-36. Version 1.0 sections: 5.5, 5.9, 5.17, 6, 7.5, 14.4, 14.8, 17.6, 17.8, 17.9, 18, 19.1, 20, 21.2, 21.3. The operating model is in section 7, the test strategy in section 8 and costs in section 9.

| # | Correction | Version 1.0 | Finding |
|---|---|---|---|
| OPR-1 | Rebuild the time budget with every duty, and lower the limits until it fits (section 7). Every number in 14.4 and 14.8 that changes is listed in section 7 | 14.4, 14.8, 21.2, 18.7 | R-11 |
| OPR-2 | **"Safe for the public for 72 hours without the founder"**, with three stated exceptions: takedowns and corrections, whose worst case is the length of the absence unless a caretaker is appointed; and a refused witness key, which stops new takedowns. Every other failure either fails safe or degrades with a visible label. The outage for an absence of N days is stated in section 7 | 14.8, 17.6, 17.9, 20 | R-12 |
| OPR-3 | Backups: Neon point-in-time restore set to 7 days, plus one scripted weekly backup command (about 15 minutes attended) and one before every migration. The daily run is removed. **Founder decision:** the recovery point after loss of the Neon account becomes up to a week; Version 1.0's typical "under one working day" no longer holds. The recovery table in 17.8, stop rule S7 and decision D24 change accordingly | 17.8, 14.8 | R-11, R-32 |
| OPR-4 | The uptime monitor becomes **required** at hosted Stage 1 (decision D35 changes). A second alarm contact is recommended [Founder: D27]. Whether UptimeRobot's free plan alerts two contacts is [P] | 17.6, 7.5 | R-12 |
| OPR-5 | A staged release gate (section 8) | 17.8, 17.11, 17.12 | R-13 |
| OPR-6 | The 24-hour delay before a deletion is described as a delay, not as protection against a stolen credential | 17.10 | R-35 |
| OPR-7 | The register check's cadence and its cost become a decision (new D48) | 5.5, 5.9, 6, 18 | R-36 |
| OPR-8 | An off-site copy: two encrypted drives, one away from home (D18); and a separate Cloudflare account for staging and tests, so that a rehearsal credential cannot reach production | 7.6, 17.1, 17.8, 17.9 | R-30 |
| OPR-9 | A timed level-3 restore before launch. Content hashes checked by sample weekly and in full monthly | 17.8 | R-32 |
| OPR-10 | Section 5.17's simplicity comparison is redone against Stage 1 as now specified, including operator hours | 5.17 | R-36 |
| OPR-11 | An emergency-list drill, timed from the alert to the change taking effect, in T2. The worst case to withhold is stated as the founder's response time | 7.6, 9.3 | R-29 |

### 4.E Data, backups and retention

Findings: R-14, R-15, R-20, R-21, R-23, R-29, R-30, R-31, R-39. Version 1.0 sections: 7.6, 9.3, 16.1, 16.8, 16.12, 16.13, 17.5, 17.8, 17.9.

| # | Correction | Version 1.0 | Finding |
|---|---|---|---|
| DAT-1 | The drives hold encrypted backup sets only, including originals. The founder's computer and both drives use whole-disk encryption. The local folder is excluded from the computer's own backups. Section 17.9 gains rows for losing the computer and losing a drive | 7.6, 16.12, 17.8, 17.9 | R-20, R-30 |
| DAT-2 | Backup sets by prefix with their own locks and expiry; the same rotation on the drives; restore-test copies deleted at the end of each test and logged (DEL-4) | 16.12, 17.8 | R-14, R-15 |
| DAT-3 | **Redaction hash.** Store only the position, the length and the hash of the field *after* redaction, and drop the "before" hash. If the field has changed, the result will not match the "after" hash, and the tool stops. A field that already equals the "after" hash is skipped, so re-applying is idempotent. Passages are applied in a fixed order inside one transaction. This removes a hash from which a short number could be recovered. The text of section 16.13 on the "before" hash changes | 16.13 | R-21 |
| DAT-4 | **A narrow role for the founder's tool.** A new `owner_tool` role may execute only: recording an intent or a cancellation; recording phase events; closing follow-ups; the lease functions for backups. It may **not** execute the database step of a deletion, which lifts the immutability triggers, the voiding and renumbering function, the general import function of a planned recovery, or write the state row or head row. Those stay with the migration role, kept offline as Version 1.0 says and brought out for each deletion and recovery. (The `api` role's limited import of takedowns and withheld language versions, REG-4, is separate) | 7.6, 16.1, 16.13 | R-23 |
| DAT-5 | **Takedown wording.** "Automatic and immediate" becomes "immediate when the witness can be written; otherwise through the emergency withhold list, which only the Owner can set, in the Cloudflare account". The worst case is the founder's response time. Whether the list can be changed from a phone is [P]. A timed drill is in T2 (OPR-11) | 7.6, 9.3 | R-29 |
| DAT-6 | **The backup key.** The backup private key is kept offline only, in two copies in two places, neither of them with the off-site drive, and not in the password manager. The password manager is listed as a single point of failure for everything else it holds. **Founder** may choose instead to keep it in the password manager and say so | 17.5, 17.8 | R-31 |
| DAT-7 | **Requesters' and reporters' data.** The register already holds only a request reference. Version 1.1 makes three changes. (1) The request log's personal fields (names, email addresses, messages) are deleted after a stated period [A: 2 years after the request is closed], while the reference and the target identifiers are kept as evidence for REG-6. (2) The mailbox of PUB-6 is listed with its provider, retention and privacy notice. (3) The statements that the system "holds no data about any citizen" (sections 16.8 and 9.3) are corrected | 9.3, 16.8, 16.12, 16.13 | R-39 |
| DAT-8 | Deletion statuses: residual dates recomputed after a restore; the end states of DEL-4; every copy class checked before "fully complete" | 16.12 | R-20 |
| DAT-9 | Backup isolation (D18) | 17.8 | R-30 |

### 4.F Documentation and testing

Findings: R-17, R-18, R-24, R-25, R-28, R-33, R-34, R-37, R-38, R-40, R-41, R-42, R-43, R-44. Version 1.0: the whole document; the lines affected are listed in section 14.

| # | Correction | Finding |
|---|---|---|
| DOC-1 | Hedge or correct every isolation and survival statement listed in audit R-17 (sections 25.9, 25.5, 27, 23.10, 16.13) | R-17 |
| DOC-2 | Run the T0 provider checks (section 8) before the design is approved (sections 17.10, 17.12) | R-18 |
| DOC-3 | One table for the stop rules (section 14.8): for each, what stops, whether the Owner can override it, behaviour during a deletion session, and how it ends | R-25 |
| DOC-4 | Correct the diagrams in sections 7.3, 7.5 and 8.9: the Worker runs before the cache and checks the switch and gate first. Correct the cost sentences that assume the database sleeps (sections 5.5, 10.5, 18.4, 18.7, 19.1) | R-28 |
| DOC-5 | Test defects (sections 17.11, 17.12): align RD-3 with MD-20; give the six lease tests identifiers and a status column; remove FN-13 and FN-15 from the Stage 1 mandatory list; turn record-only tests into pass conditions that can fail, or label them "observation"; add the missing tests of R-33 that still apply; rewrite SW-1, SW-2, RD-13(c), RR-11(a) and acceptance case 9 to match REG-3, REG-4, D39 and DEL-3. PV-15 and SW-4 are merged; PV-8 and MD-15 are not, because PV-8 now measures the object-only credential | R-33 |
| DOC-6 | One list of approval conditions, in the decision register; one test gate for D46; one option scheme for D46; "Unknown" instead of "Low" for untested likelihoods; section 26 no longer "recommends one witness"; D38(c), D41(e), risks 30 and 61 updated; the 23.3 rows "D44: nothing is proposed" and "D42: can be decided now" changed (sections 22, 23, 25, 26, 27, 17.12) | R-34 |
| DOC-7 | Run the Bengali search test before launch on a prepared set of about 200 real notices from public archives (section 5.16) | R-37 |
| DOC-8 | **Evidence labels** (sections 1.2, 16.12, 17.10, 17.12, 24): add [N] "not stated in the documentation read", and use it instead of [V] for absences; date section 24 "20–21 November 2026"; state that prefix and age lock rules are documented; mark "R2 keeps no earlier version" as [A] with a provider item; re-verify the client-library claims the audit lists | R-38 |
| DOC-9 | **Consolidation** (whole document): each thing described once. Permanent deletion in 16.12, with 17.10 holding only the lease and coordination. Tests defined once in 17.11, deferred tests listed by identifier only. Unverified provider behaviour listed once in 17.12. History (23.1 to 23.10, and 26) moves to an appendix at the end. Step numbers carry a prefix (D-1 for procedure D, M-1 for the manual procedure). Target size under 500 KB [A]. **Founder option:** move the history to a separate file, which this brief's restrictions do not allow | R-40, R-42 |
| DOC-10 | If D46 option (c) is kept: add the deployment credential to PV-15; re-run it on the production pair of accounts; rehearse recovery of the witness sign-in by email; ask the provider in writing about a second account, inactivity, and recovery through support; audit members and tokens quarterly (section 25.9) | R-41, R-03 |
| DOC-11 | Credential clean-up and configuration checks (DEL-5) | R-24 |
| DOC-12 | The citation of "the review's list" (sections 16.13, 17.10), which refers to a document outside the project, is removed | R-42 |
| DOC-13 | The one-line corrections of R-43 (sections 7.6, 17.11, 22, 23, 16.13) | R-43 |

---

## 5. Founder decision register

Every decision below is **open**. The recommendations are advice, given because this brief asks for a recommendation on each decision. Nothing here marks a decision approved. The founder decides.

### D43 — How permanent deletion is carried out (reframed)

Version 1.0's D43 asks *who* carries out the storage steps, with options (a) executor, (b) Durable Object, (c) the founder's long-running tool, and (d) the Owner by hand. This proposal reframes it as *how*. Version 1.0's recommended option (d) is option 0 below. Its options (a) to (c) remain deferred, under D45.

| | Content |
|---|---|
| Options | (0) The Version 1.0 manual procedure, unchanged. (1) No lock on originals. (2) Prefix-scoped lock rules. (3) Age-based lock with an object-only credential. (4) Dashboard only. (5) Takedown only in Stage 1; permanent deletion deferred. (6) Option 0, with backups in another account |
| Advantages | (0): provider protection at every age; already written. (1): simplest; deletion at any age. (2): protection outside one prefix. (3): no account-wide credential, no lift, short procedure, provider protection while files are new. (4): no tool or token. (5): nothing to build. (6): backups survive a mistaken session |
| Disadvantages | (0): account-wide credential, lifted window, deadlock, 27 tests (R-02, R-04, R-06). (1): no provider protection; markers unprotected. (2): account-wide credential remains. (3): files younger than N days wait; old files and markers protected by detection only. (4): account-wide session; no tool checks. (5): may not meet a legal duty. (6): as (0), with another account |
| Cost | None for any option |
| Operational complexity | (0), (2) and (6) high; (3) and (1) lowest |
| Security | (3) and (1) remove the account-wide credential from routine use; (1) also removes provider protection for new files. (0), (2), (4) and (6) keep account-wide exposure during each deletion |
| Availability | (3) and (1) leave nothing exposed if the founder is called away; (0), (2), (4) and (6) can leave a lock lifted |
| Recommendation | **(3)**, with break-glass only if the legal deadline is shorter than N, subject to the legal review |

Version 1.0 rows that change with this decision include: risks 70 to 72 and 78; test SP-9; sections 26.2 and 25.3; the D43 row in 23.3; condition 3 of 27.8.

### D47 — Whether the originals bucket is locked in Stage 1 (new)

| | Content |
|---|---|
| Options | (a) Indefinite lock, as Version 1.0. (b) Lock for N days from upload. (c) No lock |
| Advantages | (a): strongest protection. (b): protection while files are new, and deletion without a lift. (c): simplest |
| Disadvantages | (a): forces lock lifting and an account-wide credential for every deletion. (b): old files and markers protected by detection only. (c): no provider protection at all |
| Cost | None |
| Operational complexity | (a) high; (b) and (c) low |
| Security | (a) prevents tampering by the API; (b) prevents it for N days; (c) detects only |
| Availability | No effect |
| Recommendation | **(b)**, with N at or below the legal deadline once known [A: 30 days until then]. Decided together with D43. Version 1.0 section 16.12 placed time-limited locks under D29; that decision is affected too |

### D44 — Restart after an unrecoverable witness loss

| | Content |
|---|---|
| Options | (a) Never: the service stays closed (Version 1.0's option (a)). (b) Restart as defined in REG-6 |
| Advantages | (a): nothing can reappear unproven. (b): the product survives |
| Disadvantages | (a): one lost account or one unresolved fault ends the service. (b): slow re-verification; relies on surviving evidence, not proof |
| Cost | None for (a); founder time for (b) |
| Operational complexity | (b) is a procedure used only after a disaster |
| Security | (b) never claims completeness. A document taken down before the loss could in principle be republished if no surviving copy records its takedown |
| Availability | (b) restores a service; (a) does not |
| Recommendation | **(b)**. Decided before D42 and D46, because it changes what is at stake in them |

### D42 — Number of register witnesses

**Version 1.0 withdrew all advice on D42**, and the audit gave none. This proposal gives a recommendation only because the brief asks for one on every decision. It is advice, and the founder may disregard it.

| | Content |
|---|---|
| Options | A: one witness. B1: two copies in two Cloudflare accounts (one provider, one Worker). B2: two copies with two providers. C: one witness and a non-blocking mirror |
| Advantages | A: simplest. B1: cross-checks the last events; survives the loss of one account. B2: survives the loss of a provider. C: extra evidence |
| Disadvantages | A: loss of the witness needs D44; a truncation after the last backup run is not caught (REG-3). B1: not independent of the provider or the Worker; its added copy is in the main account. B2: a third provider, more tests, more delay to takedowns. C: most of B's parts without B's recovery |
| Cost | None expected for any option at this size [A] |
| Operational complexity | A lowest; B2 highest |
| Security | B1 and B2 detect removal of the last events; A does not (limit 3) |
| Availability | B2 keeps serving through one provider's outage; the others as A |
| Recommendation | **A, if D44 (b) is adopted**, to be confirmed after PV-15 and PV-16 (R-16). With a defined restart, A's main consequence is no longer terminal, and B1 adds little that is independent. B2 is a later hardening step if the founder wants independence from one provider |

### D46 — Where the witness is kept

| | Content |
|---|---|
| Options | (a) Main account. (b) Second account, same sign-in. (c) Second account, separate sign-in. (d) Second provider |
| Advantages | (a): nothing new to keep. (c): expected to survive the loss of the main account and to be out of reach of main-account tokens [P]. (d): independent of Cloudflare |
| Disadvantages | (a): lost with the main account; reachable by any admin credential there; shares R2 outages with the status bucket, weakening REG-5. (c): a rarely used account and sign-in to keep alive; isolation unproven; a new way for the service to close. (d): the most work |
| Cost | None expected; a payment method may be needed for (c) |
| Operational complexity | (a) lowest; (c) adds four credentials and a quarterly check |
| Security | Under D43 (3) no admin credential is in routine use, so (a)'s exposure is the founder's own dashboard session and a stolen main-account token |
| Availability | (c) adds a failure mode: a suspended witness account stops takedowns |
| Recommendation | **(a) if D43 (3) and D44 (b) are adopted; otherwise (c)**. In either case decided only after PV-15 and PV-16, or recorded for both outcomes |

### D39 — Public serving while the witness cannot be read

Version 1.0's options are (a) close after 20 minutes and (b) keep serving. This proposal adds (c).

| | Content |
|---|---|
| Options | (a) Close after 20 minutes. (b) Keep serving while the last-proven-head object can be read, closing at once if it shows a rollback; when it cannot be read, keep serving up to N hours using the warm-instance memory, then close. (c) Keep serving up to N hours, then close |
| Advantages | (a): covers a rollback during an outage. (b): no outage from a storage fault while rollback detection works. (c): simple and bounded |
| Disadvantages | (a): a total outage until the founder acts. (b): weaker in a full R2 outage, which removes the head object too. (c): an outage for longer faults |
| Cost | None |
| Operational complexity | Low for all |
| Security | In a rollback during a witness outage, takedowns undone by the rollback can be served until detection: under (b), immediately if the head object can be read, otherwise when an instance notices, or after N hours |
| Availability | (b) best; (a) worst |
| Recommendation | **(b)**, with N [A: 24 hours]. Closures reopen automatically on `COMPLETE` |

### D48 — Register check cadence (new)

| | Content |
|---|---|
| Options | Every 5, 15 or 60 minutes |
| Advantages | A shorter interval detects a rollback sooner |
| Disadvantages | A shorter interval keeps the database awake more. It suspends after five minutes without a query, so a 15-minute check keeps it awake about a third of every quiet hour |
| Cost | Neon about US$19 (5 minutes), US$11–15 (15 minutes), US$10–14 (60 minutes) a month, depending on traffic hours [A] (section 9) |
| Operational complexity | None |
| Security | The interval, plus up to a minute for each instance to read the gate, is the longest time a rolled-back takedown can be served when REG-5 cannot see the rollback |
| Availability | None |
| Recommendation | **15 minutes** [A], with the full proof weekly from the founder's tool |

### D36 — Who verifies each language

Version 1.0's D36 asks whether to allow an exception to requirement R5. Its option (b), the exception, is option (c) below.

| | Content |
|---|---|
| Options | (a) The founder verifies all three languages, with Version 1.0's structured facts plus the server-side templates of PUB-2. (b) As (a), but a paid second reader verifies the prose in any language the founder cannot. (c) The R5 exception of Version 1.0 |
| Advantages | (a): no extra cost. (b): verification that is real in every language. (c): faster publication |
| Disadvantages | (a): depends on ability the founder has not yet stated. (b): cost and a delay for each notice. (c): departs from R5 |
| Cost | (b): a payment for each notice [A]; templates need a qualified reader once in every option |
| Operational complexity | (b) adds coordination |
| Security | Not applicable; accuracy depends on real competence |
| Availability | (b) can slow publication |
| Recommendation | **(a) if the founder's trial shows ability in all three languages; otherwise (b)** |

### D27 — Operating limits and emergency responsibility

Version 1.0's D27 adopts its section 14.8 limits as assumptions. Options (b) to (d) are new.

| | Content |
|---|---|
| Options | (a) Version 1.0 limits: 2 a day, 10 a week, 80 open. (b) Lower limits: at most 1 a day, 4 a week, 30 open, 5 drafts. (c) (b) plus a second alarm contact. (d) (c) plus a caretaker with two permissions: setting the pause banner, and recording a takedown in the dashboard |
| Advantages | (b): fits the budget of section 7. (c): alarms are not lost when the founder is asleep. (d): takedowns and pauses during an absence |
| Disadvantages | (b): fewer notices. (c) and (d): involve another person |
| Cost | None |
| Operational complexity | Low |
| Security | (d) gives a second person a narrow role, using Version 1.0's takedown permission for Verifiers |
| Availability | (c) and (d) improve response, and (d) removes the takedown exception of OPR-2 |
| Recommendation | **(c)** at launch, **(d)** before the founder's first planned absence. Limits recomputed after four weeks of measured work |

### D18 — Backup isolation

| | Content |
|---|---|
| Options | (a) Founder's computer and one drive (Version 1.0, Stage 1). (b) Two encrypted drives, one kept away from home, swapped monthly. (c) (b) plus encrypted sets in a bucket outside the main account. (d) (b) plus encrypted sets at a second provider's free tier |
| Advantages | (b): survives the loss of the home and the computer, with no new account. (c) and (d): survive without travel |
| Disadvantages | (b): the off-site copy may be up to a month old. (c) and (d): one more account or provider |
| Cost | (b): about US$60–80 once for two drives [A]. (c) and (d): none expected |
| Operational complexity | (b): a monthly swap |
| Security | The sets are encrypted, and the key stays offline, so little trust in the provider is needed |
| Availability | Better recovery after a local disaster |
| Recommendation | **(b)**; (c) if D46 (c) is chosen anyway |

**Other Version 1.0 decisions affected:**
- D24 (recovery point, OPR-3);
- D29 (statuses, the procedure, and time-limited locks);
- D35 (monitoring becomes required);
- D12 (Workers Paid remains the default);
- D45 (the deferred automation options).

---

## 6. Security and recovery trade-off analysis

If the recommendations were adopted:

| Protection in Version 1.0 | Proposal | What replaces it | Net effect |
|---|---|---|---|
| Indefinite provider lock on every original and marker | Age lock (D47) | Create-only upload code, no delete path, content hashing (up to a month), the off-site copy | Old files and markers: prevention becomes detection and repair |
| Account-wide credential kept out of services | No account-wide credential in routine use | — | Removes the largest exposure (R-02) |
| Register never filled from the database | Unchanged in safety: an event the database shows as copied is never copied in from the database; the case becomes `BROKEN` | An exit through recorded evidence (Founder) or D44 | R-07 gets an exit, not an automatic repair |
| Recovery from an unplanned rollback always by a person | Automatic import in the safe direction (REG-4), with a short automatic closure | Alarms; loosening events and deletions suspended; cache key changed; fencing advanced | Higher availability; a takedown undone by the rollback can be served for minutes, which the planned procedure does not allow; one more automated path to test |
| Checkpoints and stored-time condition | Heads recorded at backup runs, plus the last proven head | Comparison of heads | A truncation after the last backup run is not caught |
| Closure after 20 minutes | D39 (b) | REG-5 and warm-instance memory | Higher availability; weaker in a full R2 outage |
| Service closed for good after loss | D44 (b) | A restart checked against evidence | The product survives; completeness is not claimed |
| Deletion repeated after a restore where a marker exists | Never repeated automatically (DEL-3 rule 8) | Owner records a new intent | Closes the forged-marker route |

**Threats, before and after.**

| Threat | Version 1.0 | Proposal |
|---|---|---|
| A planned database restore loses a takedown | Prevented by design (untested) | Same |
| An unplanned rollback | Detected within about 7 minutes; service closed until the founder acts | Detected within about a minute by REG-5 where its object can be read, otherwise within the check interval; a short automatic closure while restricting events are re-applied, then reopened automatically |
| A bad write in the witness | Service closed for good | New takedowns wait until the founder voids the slot; emergency list meanwhile |
| An API fault leaves the witness behind | Possibly closed for good | `BROKEN`; exit through recorded evidence (Founder) or D44 |
| A stolen API witness key | Forged events; possible permanent closure | Forged takedowns, or copying stopped, until the key is rotated |
| A mistaken or compromised deletion session | Can destroy originals, backups and status | Can overwrite old originals in one bucket |
| A faulty API overwrites an old original or marker | Prevented by the lock | Detected within about a month; repaired from the off-site copy |
| Loss of the main account | Survived only with D46 (c) | Same; with D46 (a), the restart of D44 (b) |
| Loss of the founder's home and computer | Possibly everything outside the cloud | The off-site drive holds encrypted dumps and originals (D18 b) |
| Founder unreachable for three days | Outages after 20 minutes in several cases | The service continues and labels staleness. Takedowns and corrections wait, unless a caretaker exists |

---

## 7. Revised solo-founder operating model

If the recommendations were adopted. Every time below is an assumption [A], to be replaced by measured times after four weeks (D27).

**Design rule (OPR-2).** The system stays safe for the public for 72 hours without the founder, except for:
- takedowns and corrections, which wait for the founder or a caretaker;
- a refused or suspended witness key, which stops new takedowns from taking effect.

Everything else fails safe or degrades with a visible label.

**What an absence of N days means for the public:**

| Absence | Effect |
|---|---|
| Up to 3 days | Service continues. Takedowns and corrections wait (24-hour targets missed) unless a caretaker acts |
| 3 to 7 days | "Last updated" banner. Rechecks fall due; stop rule S3 stops publishing |
| Over 7 days | Every notice shows the "confirm on the official site" warning (section 14.8) |
| During any absence | A register fault in `BROKEN` keeps the service closed until the founder returns. A witness outage longer than 24 hours closes it (D39) |

**Daily time budget** with the limits of D27 (b): at most 1 new notice a day and 4 a week, 30 open notices.

| Task | Minutes on a day with a new notice | Minutes on a day without |
|---|---|---|
| Watch the named sources for new notices and corrigenda | 20 | 20 |
| One new notice, in three languages, verified against the original (Version 1.0's 45–70 minutes; 60 used) | 60 | — |
| Rechecks: about 8–9 a working day at 30 open notices (30 a week by cadence, plus about 12 event-driven checks a week), at 4 minutes | 35 | 35 |
| Next-day re-read of a high-impact notice (section 14.6) | 10 | 10 |
| Report and takedown inbox | 10 | 10 |
| Dashboard and alarms | 5 | 5 |
| Reserved for corrections and takedowns (section 14.8) | 20 | 20 |
| **Total** | **about 160** | **about 100** |

Over a five-day week with four new notices, the average is about **150 minutes a day**. That is within Version 1.0's 3-hour assumption, with about 30 minutes of margin.

The figure depends on D36 (a) or (b). A paid second reader moves part of the 60 minutes to that reader. A policy record for each new source domain takes about 30 minutes once per domain and is scheduled in the weekly hour.

**Weekends:** about 20 minutes a day, for closing-date rechecks and the report and takedown inbox. Personal-data takedowns are due the same day under stop rule S2. A weekend look at the inbox is therefore required unless a caretaker is appointed.

**Numbers in Version 1.0 that change:**
- the limits table of 14.8 (2, 10, 80, 10 drafts);
- the reasoning "11 to 16 rechecks";
- "about two notices a working day" in 14.4;
- stop rules S5 and S7;
- the 3-hour figures in 21.2;
- the 40 notices a month in 18.7.

**Weekly** (about 1 hour):
- the backup command (about 15 minutes attended), which also runs the full register proof, records the witness head, and hashes a sample of stored files;
- removal of expired sets if lifecycle rules cannot do it (DEL-4);
- review of follow-ups and residual dates;
- source policy records;
- a look at usage.

**Monthly** (about 1 hour):
- swap the off-site drive;
- a decrypt-and-list check of one backup set with the offline key;
- a full content hash of stored files;
- billing and usage;
- a review of members and credentials in each account.

**Quarterly** (2–3 hours):
- a full level-3 restore into scratch copies, timed, with clean-up;
- a sign-in check of any second account;
- a review of measured times and limits.

**Yearly:**
- domain renewal;
- review of unpublished originals;
- source policy records;
- Expo SDK and Play target-API upgrades;
- rotation of Worker secrets.

**Emergency procedures.**

| Event | What the system does by itself | Founder action and target |
|---|---|---|
| Takedown request for personal data | Nothing automatic | Same day (stop rule S2); emergency list if the witness cannot be written |
| Witness cannot be read | Keeps serving (D39 b); new takedowns queue; alarm | Within 24 hours, before D39's limit closes the service |
| Unplanned database rollback | REG-5 closes the gate; REG-4 imports and enforces restricting events; the gate reopens automatically when level, typically within minutes [A] | Review within days |
| A slot spoiled at write time | Copying stops; alarm | Void and renumber (REG-2), within days; emergency list for urgent takedowns |
| Register `BROKEN` | Service closed | Investigate; evidence-based catch-up or D44 |
| Witness key compromised, or forged events | REG-4 withholds; alarm | Rotate the key (REG-7); restore content withheld by forgery |
| Neon project or account lost | — | Restore from the weekly backup set; restore time untimed [A] |
| Mistake noticed within 7 days | — | Neon point-in-time restore, by the planned procedure |
| Main account lost | — | Days: new account; witness per D46; or D44 |
| Founder's computer lost | — | Rotate all credentials; restore originals and dumps from the off-site drive |
| A deletion session interrupted | Nothing exposed; the lease, held for steps 2 to 4, never expires by itself | Resume within days; backups and migrations wait meanwhile (S9) |

**Founder absence.**
- *Planned:* set the pause; publishing stops; the banner explains it. Appoint the caretaker (D27 d) beforehand if takedowns must not wait.
- *Unplanned:* see the absence table above. The second alarm contact telephones.

**Backup routine.**
- Neon point-in-time restore for 7 days covers recent mistakes.
- The weekly backup command covers loss of the Neon project or account, with a recovery point of up to one week, and one more run before every migration.
- **Founder decision:** whether a recovery point of up to a week is acceptable after an account-level loss (OPR-3, D24).
- Originals are copied to the founder's computer at upload, as now, and into the weekly sets.

**Monitoring.**
- UptimeRobot, free plan: 50 monitors, 5-minute interval, commercial use allowed, and its terms ask for a single account (documented).
- Two monitoring addresses: alarms, and overdue follow-ups.
- Alerts by email and phone app. Delivery to a second contact is [P].
- Sentry's free plan for errors (documented: one user, 5,000 errors).
- The dashboard shows everything else.

---

## 8. Revised test strategy

The audit counted about 100 procedures with roughly 190 variants before launch. The proposal stages them so that the ones able to overturn the design come first, and retires those made unnecessary by the deletion redesign, each with a reason. **No test has been run.**

| Stage | When | Tests | Count [A] |
|---|---|---|---|
| **T0 — provider checks** | Before the design is approved; about two to three days | **Always:** PV-1 (create-only write through the Workers binding), PV-2 (lock through the binding), PV-4 (lease), PV-7 (secrets on rollback), PV-8 (the object-only credential stops working when deleted, and how soon), PV-9 (read-only configuration check from the Worker), **PV-A** (age lock refuses overwrite before the age and accepts it after), **PV-B** (object-only credential: overwrite, conditional overwrite, refusal of configuration changes and of other buckets, whether it can delete), **PV-C** (lifecycle rules by prefix), **PV-D** (a lock refuses lifecycle removal; a lifecycle rule is detected by the configuration check), **CPU-1** (Worker CPU per route and for the scheduled check, as section 21.3 step 0 asks). **If D46 (c):** PV-15 (merged with SW-4) and PV-16. **If break-glass is kept:** PV-5 (lock semantics, including in the dashboard) and PV-10 | 11, up to 15 |
| **T1 — built with the code** | During implementation | Unit and property tests of the canonical event format, voiding and renumbering, both catch-up rules and REG-5; role tests including every insert case of PUB-1; the six lease tests, numbered. Fault injection inside test builds only, never in a production deployment | Continuous |
| **T2 — launch gate** | Before public release | **Backups:** the 12-step manifest prototype; acceptance cases 1 to 10 and 14 to 17 of section 17.8, including case 17 (Neon in-place restore, now the main recovery tool); a timed level-3 restore. **Register:** RD-1, RD-4, RD-13; SW-1, SW-2, SW-3 (as rewritten); failure injection on a real staging witness (malformed head object, pre-placed chained event, void claim, flood); an unplanned-rollback drill exercising REG-4 and REG-5. **Deletion:** DEL-3 rehearsed end to end with an interrupted session; MD-1, MD-4 to MD-8, MD-10, MD-11, MD-13, MD-15, MD-18, MD-20 to MD-25, MD-26 (d), (e) and (g), MD-27; SP-5. **Operations:** an alarm reaching the founder's phone and the second contact; the emergency-list drill (OPR-11); admin routes refused on the public hostname. **Product:** a device test of withdrawal and date change without opening the app; the Bengali search test on a prepared set; the three-language trial with an independent reader | About 40 |
| **T3 — after launch** | Phased over the first months | RD-2, RD-3, RD-5 to RD-12, RD-14 to RD-16; SW-4 to SW-6 if D46 (c); RR-1 to RR-6 and RR-8 to RR-11; FN-1 to FN-6, FN-10 to FN-12, FN-17; SP-1, SP-2, SP-4, SP-7, SP-9, SP-11; acceptance cases 11 to 13 and 18 | As needed |

**Retired, with reasons** (if D43 (3) is adopted):

| Tests | Reason |
|---|---|
| MD-3, MD-9, MD-12, MD-14, MD-16, MD-17 | They test lifting and restoring the lock, sleep while it is lifted, or lifted and fixed lock files. No lock is lifted |
| MD-26 (a) to (c) and (f) | They test preflight checks P6, P10, P11 and the ten-minute lock-check rule, which are removed or become warnings |
| MD-2, MD-19 | Retired only if break-glass is dropped. Otherwise kept in T2 |
| FN-13, FN-15 | They need Stage 2 components |

**Evidence standard for "passed":** a dated log with the account, the commands, the provider's raw responses and status codes, listings before and after, and, for alarms, the time the notification arrived.

---

## 9. Cost implications

If the recommendations were adopted. Figures are monthly, in US dollars, before the 25 % tax and currency allowance of Version 1.0. All are estimates [A] unless marked documented.

**Neon compute** at 0.25 CU and US$0.106 per CU-hour (Version 1.0's figures). The database suspends after five minutes without a query.

| Public traffic a day | Check every 5 minutes | Every 15 minutes | Every 60 minutes |
|---|---|---|---|
| 8 hours | About 19.4 (always awake) | 8 h + 16 h × ⅓ ≈ 13.3 h awake → about 10.7 | 8 h + 16 × 5 min ≈ 9.3 h → about 7.5 |
| 16 hours | About 19.4 | 16 h + 8 h × ⅓ ≈ 18.7 h → about 15.0 | 16 h + 8 × 5 min ≈ 16.7 h → about 13.4 |

| Item | Version 1.0, scenario B | Proposal (15-minute check) | Basis |
|---|---|---|---|
| Neon compute | About 19 | **About 11–15** | Table above |
| Neon storage and history | 0.50–2 | 0.50–2 | Unchanged |
| Workers | 5 (Paid) | **5** (Paid) by default; 0 if CPU-1 shows the Free plan suffices | Version 1.0 advises budgeting for Paid in production: verifying a JWT is "tight" in 10 ms (section 5.4), and section 19.1 expects to move at or before launch |
| R2, Hyperdrive, Access | 0 | 0 | Free allowances (documented) |
| Second Cloudflare account | 0 (a payment method may be needed) | 0, or none if D46 (a) | — |
| Monitoring | 0 | 0 | Free plans (documented) |
| Domain | About 1 | About 1 | — |
| **Subtotal** | **26–27** | **About 17–23** (12–18 with Workers Free) | — |
| One-time | Play registration US$25 | Play US$25; two drives about US$60–80; template verification by a qualified reader; per-notice reader fees under D36 (b) | — |

**A correction to the audit, and its limits.** The audit (R-36, section C.5) estimated that a slower check would save US$13–17 a month, on the assumption that the database would otherwise sleep for most of the day. Version 1.0 itself has each Worker instance read the gate before its cache, at most once a minute (section 16.13), and section 18.4 assumes about 16 hours of daytime traffic. So the database is awake longer than the audit assumed. The saving against the five-minute check is about **US$4–9 at a 15-minute check**, and about US$6–12 at an hourly one, depending on traffic hours [A]. The direction of the audit's finding stands; its size was overstated.

---

## 10. Mapping of every audit finding

| Finding | Severity | Category | Correction or decision | Version 1.0 section |
|---|---|---|---|---|
| R-01 | Critical | Proposed correction | REG-1, REG-2 (voiding and renumbering on the Owner's command; risk 93 re-rated), REG-7; failure injection in T2 | 16.13, risk 93 |
| R-02 | Critical | Founder decision required | D43, D47; recommended DEL-1, DEL-2 | 17.10, 7.6 |
| R-03 | Critical | Founder decision required | D44 (REG-6), D42, D46; REG-4; DOC-10 (rehearsal of witness sign-in recovery) | 16.13, 17.9, 25.5, 25.9 |
| R-04 | High | Proposed correction | DEL-2, DEL-3, DEL-6; depends on D43 | 17.10 |
| R-05 | High | Proposed correction | DEL-3 (checks first; atomic start; storage before the database step) | 17.10, 16.12 |
| R-06 | High | Proposed correction | DEL-3 (P11 no longer blocking; every exit defined, including after an expired backup lease) | 17.10, 16.12 |
| R-07 | High | Proposed correction | REG-3 (one rule: an event shown as copied but absent from the witness is `BROKEN`, never filled from the database; exit through recorded evidence, if the founder accepts it, or D44) | 16.13 |
| R-08 | High | Proposed correction | PUB-1 | 14.3, 11.3, 9.3 |
| R-09 | High | Founder decision required | D36; PUB-2 | 14.4, 3 |
| R-10 | High | Proposed correction | PUB-3; the founder accepts the window | 13.4, 14.1, 14.8 |
| R-11 | High | Proposed correction | OPR-1, section 7 (every duty counted); D27 | 14.4, 14.8, 21.2 |
| R-12 | High | Founder decision required | D39, D27; OPR-2 with the absence table; OPR-4; OPR-11; REG-4, REG-5 | 7.6, 17.6, 17.9, 20 |
| R-13 | High | Proposed correction | OPR-5, section 8 | 17.8, 17.11, 17.12 |
| R-14 | High | Proposed correction | DEL-4, DAT-2 | 17.8 |
| R-15 | High | Proposed correction | DEL-4, DAT-2; PV-C, with a fallback | 17.8, 16.12 |
| R-16 | High | Proposed correction | REG-8 (wording; D42 and D46 after PV-15 and PV-16, or recorded for both outcomes) | 23, 25.5 |
| R-17 | High | Proposed correction | REG-8, DOC-1 | 25.9, 25.5, 27, 23.10, 16.13 |
| R-18 | High | Test required | DOC-2, T0 (now including PV-8, and PV-10 if break-glass is kept) | 17.10, 17.12 |
| R-19 | High | Proposed correction | PUB-5 (including the stated limits for taken-down copies and earlier deadlines) | 8.3, 8.6, 8.7, 8.9, 10.5, 15.4 |
| R-20 | Medium | Proposed correction | DEL-4 (status model fixes), DAT-8 | 16.12, 16.13 |
| R-21 | Medium | Proposed correction | DAT-3 | 16.13 |
| R-22 | Medium | Proposed correction | REG-9 (condition removed in the minimum register) | 16.13 |
| R-23 | Medium | Proposed correction | DAT-4 | 16.1, 16.13, 7.6 |
| R-24 | Medium | Proposed correction | DEL-5, DOC-11 | 17.10 |
| R-25 | Medium | Proposed correction | DOC-3; DEL-3 (narrow lease, queued events); DEL-6 (S7 and S9) | 14.8, 17.10 |
| R-26 | Medium | Proposed correction | PUB-4 | 14.5, 14.4, 14.8 |
| R-27 | Medium | Proposed correction | PUB-6 | 14.6, 13.6, 10, 16.2 |
| R-28 | Medium | Proposed correction | DOC-4; REG-4 (cache key) | 7.3, 7.5, 8.9, 10.5, 18.4 |
| R-29 | Medium | Proposed correction | DAT-5, OPR-11 | 7.6, 9.3 |
| R-30 | Medium | Founder decision required | D18; DAT-1, DAT-9, OPR-8 (including a separate staging account) | 7.6, 17.1, 17.8, 17.9 |
| R-31 | Medium | Proposed correction | DAT-6; the founder may choose the alternative | 17.5, 17.8 |
| R-32 | Medium | Test required | OPR-9; timed level-3 restore in T2 | 17.8 |
| R-33 | Medium | Proposed correction | DOC-5 | 17.11, 17.12 |
| R-34 | Medium | Proposed correction | DOC-6 | 22, 23, 25, 26, 27, 17.12 |
| R-35 | Medium | Proposed correction | OPR-6 | 17.10 |
| R-36 | Medium | Founder decision required | D48, OPR-7, OPR-10; section 9 corrects the size of the audit's saving | 5.5, 5.9, 5.17, 18 |
| R-37 | Medium | Test required | DOC-7 | 5.16 |
| R-38 | Medium | Proposed correction | DOC-8 | 1.2, 16.12, 17.10, 17.12, 24 |
| R-39 | Medium | Proposed correction | DAT-7 | 9.3, 16.8, 16.12, 16.13 |
| R-40 | Medium | Proposed correction | DOC-9 | Whole document |
| R-41 | Medium | Test required | DOC-10, if D46 (c) is kept | 25.9, 17.12 |
| R-42 | Low | Proposed correction | DOC-9 (history to an appendix), DOC-12 (citation removed) | 16.13, 17.10, 14.3, 24.7 |
| R-43 | Low | Proposed correction | DOC-13 | 7.6, 17.11, 22, 23, 16.13 |
| R-44 | Low | Safe to defer | Uncited and duplicate references do not affect the design; tidied in a later edit | 24 |
| R-45 | Low | Proposed correction | PUB-7 (admin routes with a negative test; Stage 1 PDF handling; rotation schedule; per-host count) | 9.2, 13.7, 16.5, 16.7 |

**Corrections not tied to a single finding,** with the findings they support:

| Correction | Supports |
|---|---|
| REG-1 | R-01, R-22, R-12 |
| REG-4 | R-12, R-03, R-28 |
| REG-5 | R-12 |
| REG-7 | R-01 |
| DEL-1 | R-02 |
| DEL-6 | R-04, R-12, R-25 |
| OPR-3 | R-11, R-32 |
| OPR-7 | R-36 |
| DAT-9 | R-30 |

**No finding is mapped to "no change required".** All 45 findings are covered.

---

## 11. Remaining risks

Even if every correction were adopted:

1. **Nothing is proven until T0 and T2 are run.** The age lock, the object-only credential, create-only writes and the lock through each interface are all unobserved.
2. **Old originals and deletion markers are protected by detection, not prevention** (D47 b). A faulty or compromised API could overwrite an original or remove a marker. Content hashing would find it within about a month, and the off-site copy would repair it.
3. **The witness proves "written by a key holder".** A stolen API key allows forged takedowns, or stops copying, until rotation. A bad write stops new takedowns until the founder voids the slot.
4. **Truncation of the witness is not detected in two cases:** together with a matching database rollback (limit 3), or after the last backup run (REG-3). This holds under any option except B1 or B2.
5. **A restart under D44 (b) relies on evidence, not proof.**
6. **One person.** Language competence, availability, every credential and every device belong to one person. A second alarm contact and a caretaker reduce this; they do not remove it.
7. **One provider for the cloud parts,** unless the founder chooses B2 or D18 (d). In a full R2 outage the witness and the head object may both be unreadable (D39).
8. **Legal answers are missing** (D14):
   - the deletion deadline, which sets N;
   - what a requester is told at each status;
   - the retention period for request-log and mailbox data;
   - whether waiting for the lock age is acceptable.
9. **The tools do not exist yet.** The deletion, backup and voiding tools will be written by the person they are meant to check.
10. **Stale information in Stage 1** is bounded by the recheck window and the app's sync. It is not eliminated, and a deadline brought forward is missed on a phone that is not opened.
11. **The recovery point after an account-level loss** becomes up to a week (OPR-3).
12. **The times and costs in sections 7 and 9 are assumptions** until measured.
13. **REG-3's evidence-based exit** depends on configuration-check records and on a provider audit log whose existence for R2 lock changes is not verified. Without them, an API fault that marks an event copied ends in D44.
14. **The register design's complexity is itself a risk.** Two rounds of adversarial review each found a way to lose a takedown silently in rules that looked sound. Further edge cases may remain.
15. **An unplanned rollback can serve undone takedowns for minutes** under REG-4, and for up to 20 minutes from an instance that cannot reach the database.

---

## 12. Recommended next steps

1. **The founder reads this proposal and the audit.** Then holds one decision session on D43, D47 and D44, which do not depend on the provider checks, and records a provisional view on D39, D48, D36, D27 and D18.
2. **The founder authorises stage T0:** a separate Cloudflare account for staging and tests, scratch buckets, and the 11 to 15 provider checks. About two to three days. Nothing in Version 1.1 is approved before their results are known.
3. **D42 and D46 are decided after PV-15 and PV-16**, or recorded now for both possible outcomes (R-16).
4. **The legal questions are sent for review** (D14): the deletion deadline and the lock age N, request-log and mailbox retention, and what a requester is told.
5. **The founder states language ability and runs the three-language trial** (D36).
6. **Version 1.1 is written** from the chosen options, in place of Version 1.0, consolidated as DOC-9 proposes, using the list of affected text in section 14, and reviewed again.
7. **Schema design for the publishing core** (notices, versions, child rows, verification records, language templates, audit) can begin once PUB-1 and D36 are settled. It does not depend on the register and deletion decisions. That remains the founder's call.

Nothing beyond this proposal has been started.

---

## 13. Changes made to this proposal after independent review

The first draft was checked by five reviewers, and the corrected register and deletion rules by a sixth. Their main findings, all corrected above:

| Finding against the first draft | Correction |
|---|---|
| Critical: the automatic void-slot rule could void a real takedown in force, because numbers are fixed at recording time | REG-2 rewritten: voiding only on the Owner's command, with renumbering and a hash precedence rule |
| Critical: the catch-up rule could rebuild an emptied, recreated or truncated witness from the database | REG-3 rewritten: four guards, otherwise `BROKEN` |
| High: automatic import skipped the cache wait, the fencing advance, the list comparison and the reopening of deletions | REG-4 amended |
| High: the head object did not make D39 (b) safe | REG-5 amended: hash comparison, monotonic writes, updated on every enforcement, warm-instance memory kept |
| High: a cancellation could race the overwrite; a forged marker could trigger an irreversible deletion after a restore; originals lost their off-site copy | DEL-3 (atomic start, rule 8), DEL-4 (originals in the encrypted sets) |
| High: the backup gates were missing from the launch gate; some deletion tests were retired wrongly | Section 8 rewritten |
| High: the publishing guard did not cover child tables, the current pointer or roles; the language proposal misdescribed Version 1.0 and broke R5 | PUB-1 and PUB-2 rewritten |
| High: the 72-hour rule was not met for takedowns | OPR-2 states the exceptions and the absence table |
| Medium: cost figures too low; time budget missing duties; decision and mapping inconsistencies; label clash with Version 1.0's OPS references | Sections 5, 7, 9 and 10 corrected; OPS renamed OPR |
| **Second round.** High: REG-3's guard rested on records a rollback could erase, and dropped condition 8 | REG-3 narrowed: an event shown as copied is never filled from the database; configuration-check records kept outside the database; head comparisons added |
| High: the void function could void an enforced event written with wrong bytes | REG-2: voiding refused when the database's event is copied or in force |
| High: a rollback during a deletion could go undetected and re-expose redacted text; resumed runs skipped step 4 | DEL-3: witnessed "storage started" event; redaction-named notices withheld from intent enforcement; step 4 covers every marked key |
| Medium-high: REG-4's exposure and cache claims; import privilege; renumbering race; a too-high head with no exit; inconsistencies between REG-4, REG-5 and section 7 | REG-4, REG-5, REG-2, sections 6 and 7 corrected |

---

## 14. Version 1.0 text that the corrections would change

To keep Version 1.1 consistent (Version 1.0 section 7.6 treats any divergence from it as an error), the edit must cover at least the following. Line numbers are those of Version 1.0.

| Correction | Version 1.0 text affected |
|---|---|
| DEL-1 to DEL-6 | Section 5.8 (line 462: lifting is "the only route by which a file's content is ever permanently removed"); section 6 (rows near line 800); 7.6 rows on deletion and credentials (lines 1031–1034); lines 943, 976; 16.12 procedure D and statuses; 16.13 recovery rule (line 3146); 17.10 throughout; 17.11 MD tests; 17.12 items; 20 (line 4565); 21.2 (line 4606); 25.3; risks 79, 83–88 |
| REG-1 to REG-9 | 7.6 (register rows; five states at line 1027; 20-minute closure at lines 1028 and 4561); 9.3 (stage names at line 1363); 16.13 throughout; 17.9; 20; risks 41, 53, 55, 57, 58, 59, 60, 75, 80, 90–93 |
| D46 (a), if chosen | Lines 222, 763, 799, 814, 880, 942, 965, 985, 997, 1025, 1038, 4315, 4420, 4604, 4607 |
| D48, OPR-7 | 5.9 (line 484); 6 (row 798); 18.4 and 18.7 |
| OPR-1 | 14.4 (line 2160); 14.8 limits table, the "11 to 16 rechecks" reasoning, S5, S7; 18.7 (line 4413); 21.2 (lines 4605, 4608–4609) |
| DOC-4 | Lines 375, 390, 1444, 4354, 4364, 4463; 19.1 row 3; diagrams at lines 882, 968, 1166–1175 |
| DAT-4 | 7.6 (line 1038); 16.1 role table |
| DAT-7 | Line 946 and section 16.8 (statements that no citizen data is held) |
| PUB-3, PUB-5 | 8.1 (line 1070); 10.5 (line 1445, the device-time cursor); the 8.9 diagram |
| OPR-10 | 5.17 (line 764) |
| D43 reframing | Risks 70–72 and 78; SP-9; 26.2; the 23.3 row for D43; 27.8 condition 3 |
| DOC-6 | 23.3 rows for D42 and D44; D38 (c); D41 (e); risks 30, 61; section 26 (lines 5971, 6024) |

This list was compiled from the reviewers' line-by-line reading. It may not be exhaustive. The Version 1.1 edit should be followed by a consistency check of the whole document.

---

*End of proposal. Nothing in it is approved, Version 1.0 is unchanged, and no test is recorded as passed.*
