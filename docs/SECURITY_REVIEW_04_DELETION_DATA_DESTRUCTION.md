# Bharat Notice — Security Review 4: Deletion and Data Destruction

> **INVESTIGATION ONLY — NOT APPROVED**

| Field | Value |
|---|---|
| Review | Security Review 4: deletion authority, scope, consistency, restoration, evidence and destruction risks |
| Status | Investigation only; NOT APPROVED |
| Prepared | 24 November 2026, by the AI assistant (Claude), as review assistant to the founder |
| Related | Security Reviews 1, 2 and 3; UQ-03 decision document |

---

## 1. Review status and limitations

**What this review is not:**
- **AI-assisted and preliminary.** The founder is conducting the review, with Claude as an AI review assistant.
- **Not an independent human security audit.** UQ-03 remains **OPEN**.
- **Not provider verification.** No deletion, backup, restore or provider test has been run by anyone: MD-1 to MD-27 are BLOCKED or NOT RUN; PV-A, PV-B, PV-D, PV-6, PV-8 and PV-10 are not run; the backup deletion drill (case 9) is not run.
- **Not proof that any deletion works, or that any provider securely destroys data.**
- **Not an approval.** It approves nothing.

**Two designs are assessed, and they differ.** The conflict is recorded, not reconciled.
- **Version 1.0 (V1.0)** contains a full manual permanent-deletion procedure with lock lifting [V1.0 §16.12, §17.10].
- **Revision 5 (R5)** recommends **deferring** permanent deletion in Stage 1 (D43 option 5), with an exclusion policy. It names (5p) and (6) as alternatives and the proposal's age-lock design as a "ready design" [R5 D43; §6.5].

  **D43, D47 and D14 are all OPEN.**

**Evidence labels:**
- **CONFIRMED:** stated by the source.
- **PARTIALLY ESTABLISHED:** some evidence; details missing.
- **NOT ESTABLISHED:** the source doesn't show the control.
- **CONFLICT:** the sources disagree.
- **UNVERIFIED:** needs provider evidence or testing.

Source facts are separated from inference, and inference is labelled.

**Abbreviations:**
- **V1.0:** `TECHNICAL_ARCHITECTURE.md`; line numbers are given as L.
- **R5:** `FOUNDER_DECISIONS_STAGE_1.md`.
- **PROP:** the correction proposal.
- **REV:** the final review.
- **AUD:** the audit.
- **SR1, SR2, SR3:** Security Reviews 1 to 3.

---

## 2. Source documents inspected

| File (`docs/`) | SHA-256 (first 16 hex) at review time | How inspected |
|---|---|---|
| `TECHNICAL_ARCHITECTURE.md` (V1.0) | `bef429bd051aa208` | §16.12 (L2757–2946), §17.10 (L3698–4071), §25.4 (L5638–5676), §26.2 (L5862–5945) and the MD rows of §17.11 (L4136–4166), read in full by a read-only extraction subagent, which returned exact quotations. I spot-checked the key lines (L2770, L2822, L2826, L2843, L2858, L2864, L2872, L2883, L3757, L3764, L3888, L3890, L3910, L3916, L3926, L3932, L3934, L4047, L5634) directly |
| `FOUNDER_DECISIONS_STAGE_1.md` (R5) | `53486721a5cb3a75` | Read directly: D43, D47 (L190–216); §6.1 to §6.7 (L792–923); §4.2 (b) repudiation of deletion-kind events |
| `FOUNDER_DECISION_REGISTER_STAGE_1.md` | `1f72ebc0127d70c9` | Decision status |
| `TECHNICAL_ARCHITECTURE_V1.1_CORRECTION_PROPOSAL.md` | `179a2f0cea9de0c3` | DEL-1 to DEL-6, D43/D47 and §8, read in full by subagent |
| `TECHNICAL_ARCHITECTURE_V1.1_FINAL_REVIEW.md` | `39d50f932fd2ba0b` | §2.3, H-5 to H-7, H-11, H-12, M-1 to M-5, M-12, M-14, M-17, L-2 to L-4, §7 to §9, read in full by subagent |
| `TECHNICAL_ARCHITECTURE_AUDIT_V1.0.md` | `d5f308aaeebb205d` | R-02, R-04 to R-06, R-14, R-15, R-18, R-20, R-21, R-23 to R-25, R-35, R-38; C.3; C.4; C.6; F, read in full by subagent |
| `SECURITY_REVIEW_01` to `03` | as on disk | Cross-references (section 11) |
| `UQ-03_HUMAN_SECURITY_REVIEWER_DECISION.md` | `c0dc21521ff813c6` | Reviewer status |

**Unavailable:**
- **UQ-04 brief, Revision 14:** not a project file. Its content isn't relied on.
- **Founder Decision Brief:** not a project file.

---

## 3. Existing deletion architecture

### 3.1 Version 1.0: manual permanent deletion (procedure D)

| Element | Source statement |
|---|---|
| Authority | "Decided, recorded and carried out by the Owner, by hand. No running service can decide a deletion, record its intent or carry out any step of it" [L2815] |
| Intent and delays | The intent is recorded by the Owner's tool with the migration role and copied to the witness. "At least 24 hours, or one hour for an intent marked urgent. [A]" [L2820]. The seven-day wait after takedown "is a rule for the Owner and is not checked by the system" [L2820] |
| Database step | The migration role lifts the immutability triggers; the document row becomes a tombstone; reproduced sensitive passages are redacted "[removed]"; "The audit rows themselves are kept" [L2821] |
| Storage step | 12 preflight checks [L3830–3845], then 10 manual steps [L3849–3860]: lift the lock with an account-wide **session credential**; replace the object with an empty **deletion marker**; restore the lock; compare listings; verify public refusal; delete the credential and poll until it is refused; mark the local second copy |
| Credential | "**It is treated as able to destroy any stored file and any bucket in the main account**" [L3821]; "No evidence was found that a lock-changing credential can be limited to one bucket" [L3821] |
| Statuses | 1 Requested … 11 "Deletion fully complete"; plus "Cancelled" and "Closed with an untreated copy" [L2835–2847]. "Only the last status may be reported as the deletion being complete" [L2831] |
| Residual copies | Backup sets (up to 12 months), Neon history (up to 7 days), the founder's computer backups (where they can't remove one file), and "Phones, third parties, and whatever the provider retains internally" [L2858–2864] |
| Backup-set destruction | Expedited mode: "Older restore points are lost" [L2884]; "The objects are deleted, not replaced… R2 keeps no earlier version" [L3916] |
| Self-assessment | "That procedure is a human control. It is not fencing, and it is not free of risk" [L2770]; "None has been run" [L2945] |

### 3.2 Revision 5 (recommended, OPEN)

- **D43 (5), deferral:** "Permanent deletion is not performed in Stage 1… This departs from Version 1.0 §16.8 and §16.12" [R5 §6.5 item 2].
- **The exclusion policy:** classes that list private individuals aren't stored [R5 §6.2].
- **Where a withheld document remains** [R5 §6.5]:
  - the locked originals bucket;
  - the local folder;
  - every new backup set on R2 and both drives;
  - Neon history;
  - computer backups;
  - phones.
- **If deletion is built later:**
  - a "temporary credential limited to the target keys and to `PutObject`";
  - D47 becomes (b);
  - PV-A, PV-B and PV-D run first;
  - the review's fixes are applied;
  - "break-glass is not used" [R5 §6.5 item 4].
- **Deletion-kind events:** "any deletion-kind event is repudiated while deletion is deferred" [R5 §4.2 b].
- **Status:** "Deferral is a temporary state awaiting the legal answers. It is not a retention policy" [R5 §6.5].

### 3.3 The proposal's age-lock design (DEL-2 to DEL-6), kept as the "ready design" by REV §7

- Originals use an age lock of N days. After N days they are overwritten by an object-only credential, with no lock lift [PROP L369].
- "Old originals and deletion markers are protected by detection, not prevention (D47 b)" [PROP L1020].
- The central provider behaviours "are inferred, not documented" [REV L60].

---

## 4. Deletion authority and credential analysis

| Question | Answer from the sources | Status |
|---|---|---|
| Who initiates? | The Owner records the intent with the migration role [L2820; L3970] | CONFIRMED |
| Who approves or executes? | The Owner alone. A second-person approval is **NOT STATED**. "If the founder does not see or cannot act on an alarm, nobody else does" [L3902] | CONFIRMED (single person) |
| Credentials needed | V1.0: the migration role (database step); an account-wide session credential (storage); read-only credentials for checks [L3820–3821]. R5, if built: R5 **proposes** a temporary credential limited to the target keys and to `PutObject` [R5 §6.5] | V1.0: CONFIRMED as designed. R5: the source establishes a **proposed design**, not actual provider capability. R5 cites provider documentation for binding a temporary credential to one bucket and to "specific prefixes or objects", and notes that a `PutObject`-only use "requires local signing". This project hasn't verified it. **The provider-supported scope and behaviour of such a credential remain UNVERIFIED, pending PV-B and PV-10** |
| Excessive power? | V1.0: **yes**. The session credential covers "the whole main account" [L3821]; "On a compromised computer, during a session, it could be used to delete every bucket in that account: originals, backups and status" [L3933]. AUD R-02 (Critical) | CONFIRMED |
| Separation from operational credentials? | Partial. No service holds a lock-changing credential [L2691]. But the founder's main sign-in can lift any lock [L3822], and the migration role "is in regular use on the founder's computer" [AUD R-23] | PARTIALLY ESTABLISHED |
| Can one compromise destroy originals, backups and status together? | **Yes**, in the main account: the founder's sign-in at any time; the session credential during a session (SR1 CPB-01). Under D46 (a), the witness too | CONFIRMED |
| Stolen migration credential | It "allows a deletion intent to be recorded. Every new intent raises an alert" [L4003]; "The thief can mark the intent urgent, which makes the delay one hour" [AUD R-35] | CONFIRMED |

---

## 5. Deletion scope and completeness

| Location | V1.0 treatment | R5 (deferral) | Status |
|---|---|---|---|
| Database rows | Tombstone and redaction (status 4) | Kept, withheld | CONFIRMED design |
| Audit rows | Values redacted; rows kept [L2821] | Kept | CONFIRMED |
| R2 originals | Marker replaces content (status 5) | Kept, locked | CONFIRMED design; marker behaviour UNVERIFIED (PV-6) |
| Provider-internal copies of replaced bytes | "Whether replaced bytes persist inside the provider's systems for some time is not documented" [L2822] | — | UNVERIFIED |
| Edge cache | Purge; "A successful purge request shows that the request was received. It does not confirm that anything was evicted" [L3910] | — | PARTIALLY ESTABLISHED |
| Local second copy (founder's computer) | Marker (status 7) | Kept | CONFIRMED design |
| Removable drive(s) | Marker "when the drive is next connected, due within seven days [A]" [L2858] | Kept on both drives | CONFIRMED design |
| Founder's computer backups | "Required where the backup tool can remove a single file; otherwise residual" [L2860]; closed on a statement where no check is possible [L2870] | Kept unless excluded | PARTIALLY ESTABLISHED |
| Backup sets (R2, drives) | Residual: "up to 12 months" in standard mode [L2862, L2883] | Every new set holds the document | CONFIRMED |
| Neon history and branches | Residual; "when history is physically removed is not documented" [L2826] | Kept for their windows | UNVERIFIED |
| Restore-test scratch copies | AUD R-14: "No clean-up or tracking is defined"; PROP DEL-4 adds clean-up | **Not found in R5** (SR1 CPB-15) | NOT ESTABLISHED in R5 |
| Logs, error reports, monitoring | **Not a deletion target** in V1.0 §16.12 (only "Source-check logs… 90 days" [L2925]) | "retention as each provider sets it [not checked here]" [R5 §6.1] | NOT ESTABLISHED |
| Register events and tombstone | Kept: hash, dates, reason, reference [L2890] | Kept | CONFIRMED. AUD R-21: a short redacted-number hash can be reversed by trying every value |
| Phones and third parties | "That cannot be recalled" [L2808]; "Outside the operator's control" [L2864] | Same | CONFIRMED limit |
| Overwriting on disks and drives | PROP DEL-4: "overwriting a file on a disk or drive is not erasure of the medium" | R5 §6.2 item 4: "it does not guarantee the bytes are unrecoverable from the disk (D50)" | CONFIRMED limit |

**Original versus backup versus metadata.** The three are distinguished in V1.0: required copies, residual copies, and the tombstone and register entry, which are kept. **Retention of residual copies is defined for backups and Neon only. Logs are not covered.**

---

## 6. Accidental and malicious deletion analysis

- **Wrong object:**
  - the tool checks the hash before the change, and the Owner types the key's last eight characters [L3855];
  - "where it does not [support a conditional write], the hash check made immediately before is the only guard" [L2822];
  - "A person can still type a different command. **Unresolved**" [L5634];
  - MD-4 variant (b) "is recorded as the stated human risk and is not counted as prevention".
- **Wrong bucket or account:** P3 to P5 (type the environment; the bucket identity matches the inventory) [L3836–3838]. Untested (MD-10, MD-11).
- **Wrong backup sets:** the tool refuses the newest sealed set and any list leaving no verified set [L3918]. But "an intent that names the wrong sets, once approved and past its delay, destroys restore points for good. The delay and the alert raised by every new intent are the only guards" [L3926].
- **Repetition:** "No command that changes anything loops"; a command refuses after two minutes since confirmation [L3828]. Markers make step 5 idempotent ("A key that already holds a deletion marker is reported as done and skipped" [L3841]).
- **Bulk deletion:**
  - the tool forbids prefix and recursive commands for backup destruction [L3920];
  - "no session lifts two locks" [L3921].

  These are **tool rules**. Nothing at the provider prevents a person or attacker with the session credential or the dashboard from deleting in bulk: "nothing at R2 tells a right request from a wrong one made with the same credential" [L3807].
- **A malicious attacker** with the main sign-in, or the session credential during a session, can delete buckets (SR1 CPB-01). With the migration role, they can record intents that start only after the delay, but with "urgent" the delay is one hour [AUD R-35].

---

## 7. Ordering, interruption and consistency analysis

| Question | Source | Status |
|---|---|---|
| Interrupted deletion | "**Resume the same operation; never start a new one.** Every phase is idempotent and only ever moves forward… There is no rolling back, because a deleted file cannot be restored" [L3764]. "After any interruption of any kind, the first act is to find out the lock's state and to write the fixed configuration back" [L3875] | CONFIRMED design; untested (MD-5, MD-16 to MD-18) |
| Can the database say complete while objects remain? | Status 11 needs every residual copy gone [L2845]. Status 8 releases the lease "This is not completion" [L2828]. AUD R-20: "A deletion can be shown as fully complete while a copy exists" (statement-closed copies) | CONFLICT (V1.0 design versus AUD R-20 finding) |
| Can objects be deleted while the register says they exist? | The intent must be in force in the witness before any destructive step [L2820] | CONFIRMED design |
| Unknown outcome | "a request returns an unexpected status, or ends without a result, so that its effect is unknown" [L3867]; "The lock may be lifted" [L3883] | CONFIRMED as recognised. The recovery rule is "put the lock back first" |
| The lease and backups | "Nothing may take the lease automatically. It stays held" [L3757]; S9 after an hour; backups blocked while open. AUD R-25: an unreachable witness "blocks backups without limit" | CONFIRMED risk |
| The proposal's design | REV H-5: "An overwrite refused by the lock (409) has no exit… the lease held for ever" | CONFIRMED defect in PROP (not V1.0) |
| States distinguished | Statuses 1 to 11, Cancelled, Closed with an untreated copy; journal outcomes "active, completed…, failed, abandoned, superseded by a restore, or needs review" [L3730] | CONFIRMED design |

---

## 8. Backup, restoration and deletion-marker analysis

| Question | Source | Status |
|---|---|---|
| Can deleted data reappear after a restore? | V1.0: a restore "re-applies the deletion from the register before the restored system serves anything; the deletion drill tests this [T]" [L2883]. "A file whose hash has a deletion event is never restored" [L3990]. A deletion is repeated in the restored database "only where the storage itself shows that it was carried out" (§16.13). An unfinished deletion "is listed for the Owner, who records a new intent" [L4047] | CONFIRMED design; untested |
| The proposal's design | REV H-6: "A deletion completed before a rollback is never re-applied" | **CONFLICT** with V1.0's re-application, in PROP's age-lock design |
| R5's exclusion records | "A database rollback to before the exclusion record was written removes the record. The next backup would then include the file again" [R5 §6.7 Limits] | CONFIRMED weakness |
| Durability of markers | V1.0: the marker sits under an indefinite lock once it is restored [L3801]. PROP: under an age lock, "The API's binding could remove a marker and leave the key empty" [PROP L388]; REV §2.3: if the marker's age isn't reset, "every marker is unprotected from the moment it is written" [REV L160] | V1.0: CONFIRMED design. PROP: UNVERIFIED (PV-A) |
| Can the founder show that restored data must not be served? | It depends on the register being proven complete and authentic (SR2 RIE-01, RIE-04). Forged or missing deletion events affect this (REV H-11) | PARTIALLY ESTABLISHED |
| Backup and deletion coordination | One operation lease protects the "evidence store" [L3713]. A destructive operation can't start while an abandoned backup lacks its exclusion (M5) [L3803]. "PostgreSQL cannot verify the statement" [L4011] | CONFIRMED design; untested (case 13) |
| A restore undoing a takedown | Covered by the register re-application (SR2). RB-4 is an undetected limit (SR1 CPB-09) | — |

---

## 9. Evidence and verification analysis

| Evidence | What it shows | What it doesn't | Can the same attacker alter it? |
|---|---|---|---|
| Register intent and phase events (witness and database) | That an intent and its phases were recorded by a key holder (SR2 RIE-01) | Authorisation by the Owner; deletion-kind events have no Owner MAC (REV H-11) | Database: migration role. Witness: under D46 (a), an account administrator (SR2 RIE-04) |
| Journal entries (database) | Phase progress; lock lifted | — | Migration role; "the journal entry for a lifted lock is lost with the database" [L4047] |
| Listing comparison (steps 3 and 7) | Only the targets changed in the listing | Content destroyed at the provider | The session credential holder |
| Marker read-back and the read-only credential | The key holds a zero-length marker | Physical destruction of the earlier bytes: "not documented" [L2822] | — |
| Purge result | "the request was received" [L3910] | Eviction | — |
| Credential refusal poll (step 9) | The credential is refused through one interface, timed | Refusal through all interfaces (AUD R-24) | — |
| Session log and the Owner's statements | The Owner's account | Independent verification | The founder |
| Provider certificate of destruction | **NOT STATED** anywhere | — | — |

**Interpretation rules this review applies:**
- A hash comparison shows the bytes match. It doesn't show that a copy elsewhere is gone.
- A provider "success" reply shows the request was accepted. It doesn't show the earlier bytes were destroyed (UNVERIFIED for R2 and Neon).
- A listing shows keys, not provider-internal retention.

**Claims that need provider testing:**
- marker behaviour and conditional writes (PV-6);
- revocation timing (PV-8, MD-15);
- lock-lifting credential scope (PV-10);
- whether a lock binds the Workers binding (AUD R-18);
- age-lock semantics (PV-A);
- object-only credential reach (PV-B);
- lock precedence over lifecycle (PV-D);
- deployment-credential power over locks (MD-8).

---

## 10. Attack and failure scenario assessment

"Applies to" says which design the scenario concerns. Every safeguard is untested.

| # | Scenario | Applies to | What can happen | Safeguards | Established? | Residual |
|---|---|---|---|---|---|---|
| 1 | Accidental deletion of the wrong bucket or database | V1.0 session; any dashboard session; Neon console | Irreversible loss: "R2 keeps no earlier version" [L3916]; a wrong click can delete a bucket (V1.0 W4 [L5813]) | P3 to P5; typed confirmations; locks (removable by the account holder) | Tool checks: design only. Dashboard: none beyond locks | **High** (DD-01, DD-06) |
| 2 | Compromised deletion credential | V1.0 | Delete every bucket in the main account [L3933] | Two-hour expiry; deletion at step 9 | CONFIRMED exposure | **Critical** during a session (DD-01) |
| 3 | Compromised Cloudflare main account | All designs | Lift locks; delete originals, backups, status; and the witness under D46 (a) | Lock check (detection only); off-account copies | CONFIRMED (SR1 CPB-01) | **Critical**: survivors are only the off-account drives and computer |
| 4 | Deletion interrupted halfway | V1.0; PROP | Lock left lifted; lease held; backups blocked; S9 and S7 | Lock-first rule; resume rule | Design CONFIRMED; untested | **High** if the founder can't resume (DD-02, DD-09) |
| 5 | Founder computer lost or compromised during deletion | V1.0 | The session credential "can destroy anything in the account's storage until it is deleted or expires" [L4003] | Expiry; another device to restore the lock (P12) | CONFIRMED exposure | **Critical** (DD-01) |
| 6 | Removable-drive loss during a deletion | V1.0; R5 | Residual copy on a lost drive; "A lost drive that is not encrypted exposes every file on it" [L2872] | "Closed with an untreated copy"; D50 encryption (OPEN) | PARTIALLY ESTABLISHED | **Medium** (DD-12) |
| 7 | Backup restored after a deletion was recorded | V1.0; PROP | Content returns if re-application fails | Register re-application; markers; a deletion event blocks restore of that hash | V1.0: design. PROP: H-6 defect | **Medium** (DD-07) |
| 8 | Database tombstone and object marker inconsistent | V1.0; PROP | Backup-set check fails ("R2 holds a marker where the row says 'stored copy'… S7 follows" [REV H-6]); or a marker without its phase event after a restore (AUD C.3 L221: "No test") | Backup run checks tombstone keys (backstop) | PARTIALLY ESTABLISHED | **Medium** (DD-07) |
| 9 | Provider reports success but copies remain | All | Earlier bytes persist at the provider or in Neon history | None; "not documented" [L2822, L2826] | UNVERIFIED | **Medium** (DD-05) |
| 10 | Temporary files, exports or logs survive | All | Restore-test scratch copies, plain decrypted dumps, or logs and error reports **may** retain content: logs are outside the deletion target, and scratch clean-up isn't defined in R5 (R-14) | PROP DEL-4 clean-up (not in R5); none for logs | NOT ESTABLISHED that they are removed; whether they hold content is not established | **High**, because completeness can't be demonstrated (DD-04) |
| 11 | Deletion evidence lost or modified | All | The journal is lost on restore; the register is alterable by a key holder or administrator | Witness lock | PARTIALLY ESTABLISHED | **Medium** (DD-10) |
| 12 | A retry repeats an irreversible operation | V1.0 | Markers make step 5 skip-if-done [L3841]; backup destruction: one exact key per request [L3920] | Idempotent phases; "never start a new one" [L3764] | Design CONFIRMED; untested | **Low to Medium** |
| 13 | One deletion operation affects originals and backups together | V1.0 | Tool rule: "no session lifts two locks" [L3921]. **But** the session credential can reach every bucket [L3933] | A tool rule only | CONFIRMED gap between tool rule and credential power | **High** (DD-01, DD-11) |
| 14 | Founder unavailable before completion is verified | V1.0; R5 | "The lock stays lifted until the Owner returns… **Nothing restores the lock automatically**" [L3888]; "has no upper limit" [L3932]; follow-ups stay open | S8 stops publishing; uploads refused; alarms | CONFIRMED | **High** (DD-02, DD-13) |
| 15 | **Additional:** forged deletion intent (stolen migration role or witness key) | V1.0; PROP | Withholds named notices; if resumed, could overwrite real originals [REV H-11]; "urgent" makes the delay one hour [AUD R-35] | Alert per intent; delay; under R5 deferral, deletion-kind events are repudiated | PARTIALLY ESTABLISHED | **Medium** (DD-08) |
| 16 | **Additional:** a legal deletion deadline arrives under deferral | R5 | Deletion not technically ready; personal data remains in at least six locations [R5 §6.5] | Combination rule: exclude the class or block launch [R5 §6.3] | CONFIRMED gap | **High** (DD-03) |
| 17 | **Additional:** lifecycle or expiry misconfigured or abused | R5 backup design | Backup sets expire early, or the routine credential removes or blanks sets older than the lock age (SR1 CPB-02; REV M-3) | Tool refusals; age lock | UNVERIFIED (PV-C, PV-D) | **Medium** (DD-11) |

**17 scenarios** were examined: the 14 required, plus 3 the sources revealed.

---

## 11. Cross-reference to Security Reviews 1–3

| Interaction | Earlier finding | What this review adds |
|---|---|---|
| Backup authenticity and deletion | SR1 CPB-04 (unsigned seals) | A forged backup set could omit tombstones or markers. Register re-application then decides what is withheld, which depends on the register's integrity (SR2) |
| Shared account and deletion credentials | SR1 CPB-01, CPB-02 | The tool's "no session lifts two locks" is not a credential limit (DD-01, scenario 13) |
| Founder computer | SR1 CPB-03 | The session credential, migration role, local copies and drive sync all converge there during a deletion |
| Residual copies and scratch copies | SR1 CPB-15 | R5 doesn't carry PROP DEL-4's scratch clean-up; logs are outside the deletion scope (DD-04) |
| Witness and register integrity | SR2 RIE-01, RIE-04, RIE-06 | Deletion events have no Owner authentication (REV H-11). Proof that something must not be served after a restore rests on the register (DD-07, DD-08) |
| Compromise detection and deletion credentials | SR3 CDR-01, CDR-03 | Intent alerts reach only the founder. A lock lifted during a compromise is detected by a Worker-run check (DD-02, DD-10) |
| Interrupted deletion and recovery | SR3 CDR-08 | One person; no upper bound on a lifted lock (DD-02, DD-13) |
| Restoration and deletion markers | SR1 CPB-09 | A matching rollback (RB-4) could also remove deletion intents (an inference); V1.0 then re-applies nothing (DD-07) |

**Source conflicts preserved (both positions kept):**
1. **V1.0 commits to deletion** ("found after publication it is taken down the same day and then permanently deleted" [V1.0 §16.8 L2718]). **R5 defers deletion**, "departs from Version 1.0 §16.8 and §16.12" [R5 §6.5].
2. **V1.0 re-applies completed deletions after a restore** [L2883, §16.13]. **REV H-6 says PROP's design never re-applies them.**
3. **V1.0's status 11** requires every copy gone [L2845]. **AUD R-20:** "A deletion can be shown as fully complete while a copy exists".
4. **Credential for deletion:**
   - V1.0 uses an account-wide session credential;
   - PROP uses an object-only credential (reach understated, REV M-2);
   - R5, if built, uses a temporary credential limited to target keys and `PutObject`.
5. **Residual end dates:** PROP "N+31 days" versus REV M-3 "12 months in monthly sets".

---

## 12. New findings and severity summary

| ID | Title | Severity | Evidence | Type |
|---|---|---|---|---|
| DD-01 | V1.0's deletion uses an account-wide session credential that can destroy originals, backups and status together | **Critical** | CONFIRMED | Architectural weakness |
| DD-02 | A lifted lock has no upper time bound if the founder can't restore it, and exposes the whole bucket | **High** | CONFIRMED | Architectural / operational weakness |
| DD-03 | Under R5's deferral, no deletion capability exists, while personal data persists in at least six locations | **High** | CONFIRMED | Architectural weakness |
| DD-04 | Deletion completeness can't be demonstrated: logs are outside the deletion target, scratch-copy clean-up is undefined in R5, provider retention is unverified, and statement-closed copies aren't independently checked | **High** | CONFIRMED (gaps); UNVERIFIED (provider) | Architectural weakness / documentation gap |
| DD-05 | Provider "success" is not evidence of destruction | **Medium** | UNVERIFIED | Unverified provider dependency |
| DD-06 | Wrong-object and wrong-set deletions are guarded by tool checks and delays only | **Medium** | CONFIRMED | Operational weakness |
| DD-07 | Re-applying deletions after a restore differs between designs, and exclusion records can be lost | **Medium** | CONFLICT | Architectural weakness |
| DD-08 | Deletion-kind events are unauthenticated; a forged intent can withhold, or later overwrite, originals | **Medium** | PARTIALLY ESTABLISHED | Architectural weakness |
| DD-09 | An interrupted deletion holds the lease indefinitely, blocking backups and publishing | **Medium** | CONFIRMED | Operational weakness |
| DD-10 | Deletion evidence is held where the same attacker or a restore can alter or lose it | **Medium** | PARTIALLY ESTABLISHED | Architectural weakness |
| DD-11 | Bulk-deletion limits are tool rules, not credential or provider limits; backup expiry is a second deletion path | **Medium** | CONFIRMED; UNVERIFIED (PV-C, PV-D) | Architectural weakness |
| DD-12 | Deletion on drives and the founder's computer isn't erasure, and drive encryption is undecided | **Medium** | CONFIRMED | Architectural weakness |
| DD-13 | The deletion and its recovery depend entirely on one person | **Medium** | CONFIRMED | Operational weakness |
| DD-14 | V1.0, PROP and R5 describe conflicting deletion designs and credentials | **Low** | CONFLICT | Documentation gap |
| DD-15 | No deletion procedure, provider behaviour or restore drill has been tested | **Informational** | CONFIRMED | Documentation gap |

**Count:** 15 findings: Critical 1; High 3; Medium 9; Low 1; Informational 1.

---

### DD-01 — V1.0's deletion uses an account-wide session credential that can destroy originals, backups and status together

| Field | Content |
|---|---|
| Severity / Evidence | **Critical** / CONFIRMED |
| Sources | V1.0 L3821: "**It is treated as able to destroy any stored file and any bucket in the main account**". V1.0 L3933: "On a compromised computer, during a session, it could be used to delete every bucket in that account: originals, backups and status". V1.0 L4003: it "can destroy anything in the account's storage until it is deleted or expires". V1.0 L3916: "R2 keeps no earlier version". AUD R-02 (Critical) |
| Scenario | Scenarios 2, 5 and 13: the founder's computer is compromised during a session, or a mistaken command is typed |
| Impact | Irreversible loss of every R2 copy in the main account, plus the witness under D46 (a). Only the off-account drives and computer survive (SR1 CPB-01, CPB-03) |
| Existing safeguards | Two-hour expiry; deletion at step 9 with a refusal poll; 12 preflight checks; tool rule "no session lifts two locks"; another device for lock restoration |
| Why insufficient | The tool rules don't limit the credential: "nothing at R2 tells a right request from a wrong one made with the same credential" [L3807]. No evidence that it can be scoped to one bucket [L3821]. Revocation timing isn't documented [L3882] |
| Why Critical | Irreversible, account-wide destruction from one compromise, with no provider protection, in a procedure V1.0 itself rates "**severe** during a session" (risk 63). It applies to V1.0 as written and to D43 option (0). R5 recommends against (0), but D43 is OPEN |
| Recommendation (further design) | Don't adopt D43 (0) without accepting this risk explicitly. If deletion is built, use the narrowest credential whose scope provider tests confirm. R5 §6.5 proposes a temporary credential limited to target keys and `PutObject`; its actual scope is UNVERIFIED pending PV-B, PV-8 and PV-10. Keep backups outside the credential's account (AUD C.3 option 6) |
| Related | D43, D46, D18 (OPEN); UQ-03 |

### DD-02 — A lifted lock has no upper time bound if the founder can't restore it, and exposes the whole bucket

| Field | Content |
|---|---|
| Severity / Evidence | **High** / CONFIRMED |
| Sources | V1.0 L3932: "**A lifted lock protects nothing in that bucket.** … The window is minutes when all goes well, and has no upper limit when the Owner cannot put the lock back". L3888: "**Nothing restores the lock automatically.**". L3890: a faulty API "would not be restrained". REV H-12 (break-glass "unbounded") |
| Scenario | Scenarios 4 and 14: an interruption, or the founder becoming unavailable, after step 4 |
| Impact | Every original in the bucket is open to deletion or overwrite by the Worker binding or any credential, for an unbounded time |
| Existing safeguards | S8 stops publishing; the API refuses uploads to that bucket [L3853]; alarms; another device |
| Why insufficient | Every restorative action needs the founder (L3934: "Putting a lock back waits for the founder"). The API's refusal is its own code |
| Why High | The documented exposure window is unbounded and covers every original. The likelihood is limited to deletion sessions, which is why it is not Critical |
| Recommendation | Under R5 deferral this path is not used. If deletion is built, prefer designs that never lift a lock (R5 §6.5's credential). Decide D27 with this scenario in view |
| Related | D43, D47, D27 (OPEN) |

### DD-03 — Under R5's deferral, no deletion capability exists, while personal data persists in at least six locations

| Field | Content |
|---|---|
| Severity / Evidence | **High** / CONFIRMED |
| Sources | R5 §6.5: "Permanent deletion is not performed in Stage 1"; the document remains in the locked bucket, the local folder, "every new encrypted backup set, on R2 and on both drives", Neon history, computer backups and phones. R5 §6.3: if a deletion deadline exists and deletion isn't ready, "the affected data class stays excluded… If the class cannot be excluded, launch stays blocked". REV §2.3 L170: "If a legal deadline exists, deferral fails it" |
| Scenario | Scenario 16: an exclusion failure, then a legal duty or demand to erase |
| Impact | Personal data stays in many copies, including a **plain** local folder [PROP DEL-4 table], with no means to erase it in time. There is legal and confidentiality exposure. **This review makes no legal conclusion** |
| Existing safeguards | The exclusion policy at intake; the containment procedure (§6.6); the combination rule |
| Why insufficient | Exclusion "cannot guarantee that every such document is identified before storage" [R5 §6.2 item 5]. Containment "does not undo" [R5 §6.6] |
| Why High | Every exclusion failure leaves personal data in many places, and the only remedies are not ready |
| Recommendation | Obtain the legal answers (Q-L3, Q-L4, Q-L10) and appropriate legal advice before choosing D43, which remains **OPEN**. **Neither alternative automatically satisfies a legal deletion obligation:**<ul><li>**Option (5p)** helps only if deletion is technically ready (PV-A, PV-B, PV-D and the review's fixes, demonstrated on staging) **and** its legal implications are resolved, for example whether its timing meets any deadline (Q-L4, Q-L9).</li><li>**Option (6)** means no originals are retained from then on. It **does not establish legal clearance** for any data class (R5 D43, "Limits of option (6)"). It **does not show that copies already stored, in backups, drives, Neon history or the local folder, have been deleted**.</li></ul>This review makes **no legal conclusion**. Separately, exclude the local folder from computer backups, as R5 proposes |
| Related | D43, D47, D14, D50 (OPEN) |

### DD-04 — Deletion completeness can't be demonstrated: logs are outside the deletion target, scratch-copy clean-up is undefined in R5, provider retention is unverified, and statement-closed copies aren't independently checked

| Field | Content |
|---|---|
| Severity / Evidence | **High** / CONFIRMED (scope gaps); UNVERIFIED (provider retention) |
| Sources | V1.0 L2864: "whatever the provider retains internally \| Outside the operator's control". L2826: Neon "when history is physically removed is not documented". L2870: follow-ups closed "on the Owner's recorded statement". AUD R-14 (scratch copies) and R-20 ("A deletion can be shown as fully complete while a copy exists"). AUD C.4 L257: "A requester may be told 'deleted' at statuses 9 and 10 while encrypted backups hold the content for up to twelve months". R5 §6.1: logs and error reports, "retention as each provider sets it [not checked here]" |
| Scenario | Scenarios 9 and 10 |
| What is established | <ul><li>**Logs, error reports and monitoring records are outside the documented deletion target** (V1.0 §16.12; R5 §6.1, "not checked here"). Whether any of them hold the deleted content is not established.</li><li>**Scratch-copy clean-up after restore tests is not defined in R5** (AUD R-14; PROP DEL-4 not carried over). Whether scratch copies exist depends on how the tests are run.</li><li>**Provider-internal retention** (R2 replaced bytes, Neon history) is **UNVERIFIED** [L2822, L2826].</li><li>**Statement-closed copies are not independently verified** [L2870].</li></ul>So the finding isn't that every such copy definitely remains. It is that **completeness can't be demonstrated** for these classes |
| Impact | Statements to requesters, or records of completion, may be inaccurate. Personal data **may** persist in logs, scratch copies or provider systems outside any status, without the founder being able to show otherwise |
| Existing safeguards | Statuses 9 to 11; "Only the last status may be reported as the deletion being complete" [L2831]; PROP DEL-4 clean-up (not carried into R5) |
| Why insufficient | Logs aren't a deletion target. Scratch clean-up isn't defined in R5. Statement-closed copies aren't verified. Provider retention is undocumented |
| Why High | Completeness is the property deletion exists to provide, and it can't be demonstrated for several copy classes |
| Recommendation | Extend the copy inventory to logs, Sentry, the monitor, scratch restores and decrypted dumps. Carry PROP DEL-4's clean-up into Version 1.1. Word requester statements to match what can be shown (Q-L5) |
| Related | D14, D43 (OPEN) |

### DD-05 — Provider "success" is not evidence of destruction

| Field | Content |
|---|---|
| Severity / Evidence | Medium / UNVERIFIED |
| Sources | V1.0 L2822: "Whether replaced bytes persist inside the provider's systems for some time is not documented". L2826 (Neon). L3910: a purge "does not confirm that anything was evicted". L3882: revocation timing "not documented". No certificate of destruction is described |
| Scenario | Scenario 9 |
| Recommendation | Describe deletion evidence as "accepted by the provider", not "destroyed". Seek written provider statements; treat them as UNVERIFIED until obtained |
| Related | D14 |

### DD-06 — Wrong-object and wrong-set deletions are guarded by tool checks and delays only

| Field | Content |
|---|---|
| Severity / Evidence | Medium / CONFIRMED |
| Sources | V1.0 L5634: "A person can still type a different command. **Unresolved**". L2822: "the hash check made immediately before is the only guard". L3926: "destroys restore points for good. The delay and the alert raised by every new intent are the only guards". AUD R-04: checks "made by a tool that does not exist yet and will be written by the person it is meant to check" |
| Scenario | Scenarios 1 and 12 |
| Recommendation | Wherever the provider supports it, a conditional write (by version or ETag) for each replacement. For backup-set destruction, require the delay to pass **and** a fresh verify of the surviving set (already proposed), and consider a longer delay than for documents |
| Related | D43, D24 |

### DD-07 — Re-applying deletions after a restore differs between designs, and exclusion records can be lost

| Field | Content |
|---|---|
| Severity / Evidence | Medium / CONFLICT |
| Sources | V1.0 L2883: the restore "re-applies the deletion from the register before the restored system serves anything… [T]". REV H-6 (on PROP): "A deletion completed before a rollback is never re-applied". R5 §6.7: a rollback "removes the record. The next backup would then include the file again". AUD C.3 L221: "A marker is written, the phase event is not recorded, and the database is then restored. No test" |
| Scenario | Scenarios 7 and 8 |
| Impact | Deleted or excluded content re-enters backups or serving, or backup checks fail and S7 stops publishing |
| Recommendation | Whichever design is chosen, apply REV H-6's correction. Make exclusion records part of the register, or check them against the §6.6 incident record before each backup |
| Related | D43 (OPEN); SR2 |

### DD-08 — Deletion-kind events are unauthenticated; a forged intent can withhold, or later overwrite, originals

| Field | Content |
|---|---|
| Severity / Evidence | Medium / PARTIALLY ESTABLISHED |
| Sources | REV H-11: "Forged deletion events withhold without limit, or block a deletion, and there is no 'reject' exit"; "Resuming a forged intent would overwrite real originals". AUD R-35 (urgent: one hour). R5 §4.2 (b): deletion-kind events are repudiated while deletion is deferred |
| Scenario | Scenario 15 |
| Impact | Under deferral: repudiation handles it. If deletion is built: genuine originals destroyed on a forged intent |
| Recommendation | If deletion is built, adopt REV H-11's Owner MAC on deletion-kind events and a "reject" exit, and cap automatic withholding per intent |
| Related | D43 (OPEN); SR2 RIE-01 |

### DD-09 — An interrupted deletion holds the lease indefinitely, blocking backups and publishing

| Field | Content |
|---|---|
| Severity / Evidence | Medium / CONFIRMED |
| Sources | V1.0 L3757: "**Nothing may take the lease automatically.** It stays held". L3873: "no backup or migration can start, and rule S9 applies after an hour". AUD R-25: "blocks backups without limit". REV H-5 (PROP: "held for ever") |
| Scenario | Scenario 4 |
| Impact | No new backups (recovery point grows); publishing stops under the stop rules |
| Recommendation | Define, for each design, every exit including "still locked" (REV H-5). State a maximum time after which a founder decision is forced |
| Related | D24, D43 |

### DD-10 — Deletion evidence is held where the same attacker or a restore can alter or lose it

| Field | Content |
|---|---|
| Severity / Evidence | Medium / PARTIALLY ESTABLISHED |
| Sources | V1.0 L4047: "the journal entry for a lifted lock is lost with the database". The register is alterable as described in SR2 (RIE-01, RIE-04). The session log is the founder's own |
| Scenario | Scenario 11 |
| Recommendation | Keep a copy of each deletion's phase record and listings off-account. If it is on the founder's computer, it isn't an independent security boundary (SR1 CPB-10) |
| Related | D46 |

### DD-11 — Bulk-deletion limits are tool rules, not credential or provider limits; backup expiry is a second deletion path

| Field | Content |
|---|---|
| Severity / Evidence | Medium / CONFIRMED; UNVERIFIED (PV-C, PV-D) |
| Sources | V1.0 L3920–3921: no recursive or prefix commands; "no session lifts two locks" (tool rules). V1.0 L3807: R2 can't tell right from wrong requests. R5 V-17: "the tool removing expired sets". REV M-3: the routine credential "can blank every set older than 30 days". SR1 CPB-02 |
| Scenario | Scenarios 13 and 17 |
| Recommendation | Treat backup expiry and destruction as deletion operations with their own credential separation. Prove the lifecycle and lock interaction before relying on it |
| Related | D24 (OPEN) |

### DD-12 — Deletion on drives and the founder's computer isn't erasure, and drive encryption is undecided

| Field | Content |
|---|---|
| Severity / Evidence | Medium / CONFIRMED |
| Sources | PROP DEL-4: "overwriting a file on a disk or drive is not erasure of the medium". R5 §6.2 item 4 (D50). V1.0 L2872: "A lost drive that is not encrypted exposes every file on it" |
| Scenario | Scenario 6 |
| Recommendation | Decide D50 (whole-disk encryption). Treat drive loss as an incident with residual exposure |
| Related | D50, D18 (OPEN) |

### DD-13 — The deletion and its recovery depend entirely on one person

| Field | Content |
|---|---|
| Severity / Evidence | Medium / CONFIRMED |
| Sources | V1.0 L3934: "A deletion waits for the founder. Putting a lock back waits for the founder. Alarms reach only the founder". AUD C.3 L224: "Is it realistically safe for one person? The reviewer's judgement is no". Second-person approval: NOT STATED |
| Scenario | Scenario 14 |
| Recommendation | Decide D27. Consider whether any destructive operation should need a second person's confirmation (a founder decision) |
| Related | D27 (OPEN); SR3 CDR-08 |

### DD-14 — V1.0, PROP and R5 describe conflicting deletion designs and credentials

| Field | Content |
|---|---|
| Severity / Evidence | Low / CONFLICT |
| Sources | Section 11, conflicts 1 to 5 |
| Recommendation | Version 1.1 should state one deletion design, once, after D43, D47 and D14 |

### DD-15 — No deletion procedure, provider behaviour or restore drill has been tested

| Field | Content |
|---|---|
| Severity / Evidence | Informational / CONFIRMED |
| Sources | AUD L448: "Manual deletion \| MD-1 to MD-27 \| 27 \| BLOCKED"; V1.0 L2945: "None has been run"; PROP L1019: "Nothing is proven until T0 and T2 are run"; REV H-7 (the MD tests contradict DEL-3) |
| Recommendation | Rewrite the tests for whichever design is chosen (REV H-7). Run the deletion drill (backup case 9) before relying on any deletion |

---

## 13. Recommended corrections

Recommendations only; none is approved.

| # | Recommendation | Findings |
|---|---|---|
| RE-1 | Don't adopt D43 (0) unless its account-wide destruction risk is explicitly accepted. Any built deletion should use the narrowest credential whose scope provider tests confirm (for example R5's proposed temporary credential limited to target keys and `PutObject`, whose actual scope is UNVERIFIED), and should never lift a lock. Subject to PV-B, PV-8 and PV-10 | DD-01, DD-02 |
| RE-2 | Obtain Q-L3, Q-L4, Q-L10 and appropriate legal advice before deciding D43 (OPEN). Neither (5p) nor (6) automatically satisfies a legal obligation. (5p) needs deletion technically ready and its legal implications resolved. (6) retains no originals from then on, but doesn't establish legal clearance or show that previously stored copies are deleted. No legal conclusion is made here | DD-03 |
| RE-3 | Extend the copy inventory and statuses to logs, monitoring, error reports, scratch restores and decrypted dumps. Carry DEL-4's clean-up into Version 1.1 | DD-04 |
| RE-4 | Word deletion evidence and requester statements to what can be shown ("accepted", not "destroyed") | DD-04, DD-05 |
| RE-5 | Conditional writes for each replacement where supported; stronger guards on backup-set destruction | DD-06, DD-11 |
| RE-6 | Apply REV H-6's re-application fix. Make exclusion records robust to rollback | DD-07 |
| RE-7 | If deletion is built: Owner MAC on deletion-kind events; a reject exit; caps on automatic withholding | DD-08 |
| RE-8 | Define every exit, and a maximum open time, for an interrupted deletion | DD-09 |
| RE-9 | An off-account copy of deletion records (not an independent boundary if on the founder's computer) | DD-10 |
| RE-10 | Decide D50 and D18 | DD-12 |
| RE-11 | Decide D27; consider second-person confirmation for destructive operations | DD-13 |
| RE-12 | One deletion design in Version 1.1; rewrite the deletion tests for it | DD-14, DD-15 |

---

## 14. Unresolved founder decisions and questions

| Item | Question | Status |
|---|---|---|
| D43 | Deletion strategy: (0), (1), (3), (5), (5p) or (6) | OPEN |
| D47 | Originals lock: indefinite, age or none | OPEN |
| D14 / Q-L3, Q-L4, Q-L5, Q-L8, Q-L9, Q-L10 | Deletion deadline; private retention; requester wording; phones, Neon history and computer backups; waiting for lock age; notification | OPEN |
| D46 | Witness location (affects deletion evidence) | OPEN |
| D18, D50 | Drives; whole-disk encryption | OPEN |
| D24 | Backup expiry mechanism and recovery point | OPEN |
| D27 | Second person or caretaker | OPEN |
| UQ-03 | Who reviews the deletion design | OPEN |
| Provider facts | PV-6, PV-8, PV-10, PV-A, PV-B, PV-C, PV-D, MD-8; internal retention at R2 and Neon | UNVERIFIED |

---

## 15. Overall assessment

**Material weaknesses identified; correction required.**

**Reasons:**
1. **V1.0's written deletion design depends on a credential that can destroy every bucket in the main account** (DD-01). Its lifted-lock window has no upper bound when the founder is unavailable (DD-02). The sources state both.
2. **R5's recommended deferral removes those hazards in Stage 1, but leaves no way to erase personal data when it is needed** (DD-03). Neither design can demonstrate completeness across logs, scratch copies, statement-closed copies and provider-internal retention (DD-04).
3. **Several protections are tool rules or human checks, not credential or provider limits** (DD-06, DD-11). Re-application after a restore differs between designs (DD-07).
4. **"Insufficient evidence" was considered.** Much is UNVERIFIED and nothing is tested (DD-05, DD-15). But the weaknesses above follow from the documented design.

**Positive observations (design intent only, untested):**
- the intent, then delay, then witness ordering;
- the "only the last status may be reported as complete" rule;
- markers instead of empty keys;
- the lock-first recovery rule;
- refusal to destroy the newest verified backup set;
- R5's explicit separation of legal permission, legal duty, technical readiness and founder acceptance;
- candid statements of what can't be promised.

No decision is approved by this review. UQ-03 remains OPEN.

---

## 16. Source references

| Ref | Location | Used for |
|---|---|---|
| V1.0 L2691 | §16.7 | No service holds a lock-changing credential |
| V1.0 L2718 | §16.8 | The commitment to delete personal data |
| V1.0 L2757–2946 | §16.12 | Procedure D; statuses; required and residual copies; what cannot be promised |
| V1.0 L3698–4071 | §17.10 | Lease; preflight P1 to P12; steps 1 to 10; abort and recovery; backup destruction; risks; credential table; computer compromise; restore rules |
| V1.0 L4136–4166 | §17.11 | MD-1 to MD-27 (NOT RUN) |
| V1.0 L5634, L5638–5676 | §25.3, §25.4 | Wrong object unresolved; manual deletion rationale; legal assumptions |
| V1.0 L5862–5945 | §26.2 | Deferred executor |
| R5 L190–216 | D43, D47 | Options; consequences; status OPEN |
| R5 L792–923 | §6.1 to §6.7 | Data held; exclusion; legal gates; deferral; incident; exclusion records |
| R5 §4.2 (b) | Compromise | Deletion-kind events repudiated |
| PROP DEL-1 to DEL-6; L1019–1031 | Proposal | Age-lock design; residual copies; risks |
| REV §2.3, H-5, H-6, H-7, H-11, H-12, M-1 to M-3, M-17, L-3, §7, §9 | Final review | Defects and recommendations |
| AUD R-02, R-04 to R-06, R-14, R-15, R-18, R-20, R-21, R-23 to R-25, R-35; C.3; C.4; C.6; L448 | Audit | Findings and options |
| SR1, SR2, SR3 | Earlier reviews | Section 11 |

---

*INVESTIGATION ONLY — NOT APPROVED. This is an AI-assisted preliminary review for founder-led examination. It is not an independent human security audit, provider verification or proof of security.*
