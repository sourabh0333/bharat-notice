# Bharat Notice — Security Review 2: Register Integrity, Epoch Design and Compromise Recovery

> **INVESTIGATION ONLY — NOT APPROVED**

| Field | Value |
|---|---|
| Review | Security Review 2: takedown-register integrity, event authenticity, witness trust, epoch design, the compromised-Worker procedure, truncation and rollback, genesis and restart |
| Status | Investigation only; NOT APPROVED |
| Prepared | 24 November 2026, by the AI assistant (Claude), as review assistant to the founder |
| Related | Security Review 1 (`SECURITY_REVIEW_01_COPY_PATH_BACKUP.md`, clarified version): CPB-06, CPB-07, CPB-08, CPB-09 |

---

## 1. Review status and limitations

**What this review is not:**
- **AI-assisted and preliminary.** The founder is conducting the review, with Claude as an AI review assistant.
- **Not an independent human security audit.** Whether a founder-led review satisfies the human security-review requirement is **UQ-03, which remains OPEN**.
- **Not a statement that the architecture is secure.**
- **Not a check of real provider behaviour.** Nothing about Cloudflare, R2, Neon or any other provider has been tested. Every source records that no register test has been run: RD-1 to RD-16, SW-1 to SW-6 and T0 to T2 are all "NOT RUN" or "BLOCKED".
- **Not an approval.** No architecture decision is approved by it. None of the following is treated as approved:
  - Revision 5's C1 to C5 copy sequence;
  - the epoch design;
  - the compromise procedure;
  - genesis and restart;
  - D42, D44, D46 and R-POL;
  - any recovery or reconstruction approach.

**Evidence labels:**
- **CONFIRMED:** directly established by the source.
- **PARTIALLY ESTABLISHED:** some evidence; important details missing.
- **NOT ESTABLISHED:** the source doesn't show the protection.
- **CONFLICT:** the sources disagree.
- **UNVERIFIED:** needs provider testing or other verification.

**Finding types:**
- architectural weakness;
- documentation gap;
- unverified provider dependency;
- operational weakness.

**Four properties are kept distinct:**
- **integrity:** the bytes weren't altered;
- **authenticity:** an authorised person intended the event;
- **completeness:** no event is missing, especially at the end;
- **availability:** the register can be read and acted on.

**Abbreviations:**
- **V1.0:** `TECHNICAL_ARCHITECTURE.md`; line numbers are given as L.
- **R5:** `FOUNDER_DECISIONS_STAGE_1.md`, Revision 5. Its decisions are all **OPEN**.
- **AUD:** the audit.
- **PROP:** the correction proposal.
- **REV:** the final review.
- **SR1:** Security Review 1.

---

## 2. Source documents inspected and missing sources

| File (`docs/`) | SHA-256 (first 16 hex) | How inspected |
|---|---|---|
| `TECHNICAL_ARCHITECTURE.md` (V1.0) | `bef429bd051aa208` | Read directly: §16.13 L2970–3014 (copies, the witness, lifecycle), L3094–3170 (states, completeness proof, checkpoints, reconstruction, recovery, the unrecoverable case) and L3218–3250 (limits; protection of the register). The rest of §16.13 and §25.5 to §25.9 came from the read-only extraction prepared for SR1 |
| `FOUNDER_DECISIONS_STAGE_1.md` (R5) | `53486721a5cb3a75` | Read directly: §2 item 10; R-POL, D44, D42/D46 (L217–256); §4.1 (L395–427); §4.2 (L428–520); §5 (L538–685) |
| `TECHNICAL_ARCHITECTURE_V1.1_CORRECTION_PROPOSAL.md` | `179a2f0cea9de0c3` | REG-1 to REG-9 and related passages, through a read-only extraction of exact quotations (read in full by the subagent) |
| `TECHNICAL_ARCHITECTURE_V1.1_FINAL_REVIEW.md` | `39d50f932fd2ba0b` | Read in full by the subagent: §2.1, §2.2, C-1, C-2, H-1 to H-13, M-4, M-6 to M-8, M-13, M-15, M-16, §8, §9. H-13 was read directly for SR1 |
| `TECHNICAL_ARCHITECTURE_AUDIT_V1.0.md` | `d5f308aaeebb205d` | Read in full by the subagent: R-01, R-03, R-07, R-12, R-16, R-17, R-22, R-29, R-41; C.1, C.2, C.6; D44; F.1 |
| `FOUNDER_DECISION_REGISTER_STAGE_1.md` | `1f72ebc0127d70c9` | Used for decision status (all OPEN) |
| `SECURITY_REVIEW_01_COPY_PATH_BACKUP.md` (clarified) | as on disk | Read; CPB-06 to CPB-09 cross-checked |

**Missing:**
- **The Founder Decision Brief** is not a project file; it isn't used.
- **The word "genesis"** doesn't appear in V1.0, the audit, the proposal or the review. The genesis object exists only in R5's epoch design. **The epoch design itself has never been reviewed by the audit or the final review.** The review only proposed it, "To be evaluated, not assumed" (REV §9 L382).

---

## 3. Register architecture as documented

### 3.1 Version 1.0 (the written architecture)

- **Three copies** [L2971–2977]:
  - **A, the database:** "the only place sequence numbers are assigned… never proof of its own completeness".
  - **B, the witness:** an R2 bucket of write-once objects named by sequence number, under an indefinite lock, in a **separate witness account** (D46).
  - **C, an offline mirror:** "Evidence only… It is never a witness".
- **What makes a witness:** "Every event is written to it and read back before the event takes effect. Its provider refuses to change or remove what was written. It lies outside the database" [L2979].
- **Seven-stage lifecycle** [L2999–3003]: recorded, then copied (create-only, then read back), then enforced, reconciled, complete. The chain hash is computed at recording.
- **Five states** [L3100–3106]:
  - `RECOVERY_HOLD`;
  - `REGISTER_UNAVAILABLE`;
  - `REGISTER_CONFLICT`;
  - `REGISTER_INCOMPLETE`;
  - `REGISTER_COMPLETE`.

  "No person and no command assigns it."
- **A ten-condition completeness proof** [L3112–3126]. It includes **condition 1**, "The witness is original", tested by provider storage times against a checkpoint. It also includes **checkpoints** [L3131].
- **The unrecoverable case:** "the service stays closed. This document defines no third outcome" [~L3164]. A restart "is listed as decision D44, it is not proposed here".
- **Limits** [L3222–3230]:
  - limit 3: "The end of the witness cannot be cross-checked";
  - limit 4: "The holder of the accounts can replace the software";
  - limit 7: "The database cannot verify a witness".

### 3.2 Revision 5 (proposed simplifications, all OPEN)

- **Witness placement:** one witness, **in the main account** (D42 A, D46 a) [R5 §2 item 10, L152]. This "reverses Version 1.0's recommendation".
- **Copy path:** C1 claim, C2 create-only write, C3 read-back, C4 conditional mark, C5 effect [R5 §4.1].
  - "**best-effort single-writer coordination**… It does **not** provide strict fencing" [R5 L426].
  - "A compromised Worker holds the witness key and can write anything into any empty slot" [R5 L422].
- **Epochs (SIM-3):** keys `epoch-e/seq-n`. Each new epoch begins with a genesis object written by the Worker, which seals the previous epoch at its last valid event `L` [R5 L430–437].
- **Four states:** `COMPLETE`, `BEHIND`, `UNAVAILABLE`, `BROKEN` [R5 §5.1].
- **Recovery is founder-led and closed (R-POL i-c).** Public serving closes whenever the witness holds a verifying event the database lacks [R5 L222–228].
- **The proof drops condition 1 and the checkpoint chain.** It compares instead with heads recorded by the founder's tool at backup runs [R5 L621].
- **Compromise procedure** [R5 §4.2 (b), L450–457]:
  - close;
  - redeploy;
  - rotate everything;
  - review events;
  - start a new epoch;
  - "keep tightening, reject loosening";
  - keep an **unsigned** repudiated-events list.
- **Unrecoverable loss:** `BROKEN`, then D44. The recommended option is (b1), restart with newly collected content only, which is **OPEN** [R5 L231–242].

### 3.3 Conflicts between V1.0 and R5 (recorded, not reconciled)

| # | Topic | V1.0 | R5 | Why it matters |
|---|---|---|---|---|
| X1 | Witness location | Separate witness account (D46 c) [L2976, L2981] | Main account (D46 a) [R5 L152, L255] | Under (a), one account compromise reaches the witness's lock (RIE-04; SR1 CPB-01) |
| X2 | Proof condition 1 and checkpoints | Kept: "an empty or refilled bucket presented as a witness does not pass the proof (condition 1 below)" [~L3110] | Dropped [R5 L621; PROP REG-9 L325] | Removes the stated defence against a rebuilt or refilled witness (RIE-04) |
| X3 | State model | Five `REGISTER_*` states | Four states (`COMPLETE`, `BEHIND`, `UNAVAILABLE`, `BROKEN`) | Two vocabularies for the same safety logic (RIE-12) |
| X4 | Unrecoverable loss | "no third outcome"; restart not proposed | D44 (b1) recommended (OPEN) | Which outcome applies is undecided (SR1 CPB-06) |
| X5 | Outage window and gate read | Serving stops 20 minutes after the last proof; the last gate value is kept up to 20 minutes | H = 24 hours (D39, OPEN); fail closed if the gate can't be read (D55 a, OPEN) | Different exposure windows (RIE-12) |
| X6 | Slot faults | Hash-pinned reconstruction; conflicts are never settled by newest or majority | Spoiled slots are sealed in an old epoch and copying continues in a new one | A new mechanism with no external review (RIE-02, RIE-07) |

---

## 4. Epoch design analysis

| Question | What the sources establish | Status |
|---|---|---|
| How an epoch begins | "always started by the Owner, never automatically. The genesis object is create-only and read back. The database switch to the new epoch is conditional on the head the Owner saw" [R5 4.2 (d), L503] | Described; untested |
| Who writes the genesis | "The Worker writes the genesis object, create-only, and reads it back" [R5 L445]. The "Owner starts" step is a procedural rule. **Nothing in the genesis object proves the Owner started it** | CONFIRMED that the Worker writes it; authenticity NOT ESTABLISHED |
| Can a compromised key forge a genesis? | "The genesis object is written by the Worker. A compromised key can forge it, which is why (b) rotates the key first" [R5 L519] | CONFIRMED |
| How an epoch ends | Sealed at its last valid contiguous event `L`, recorded in the next genesis [R5 L430–435] | Described |
| Can an old Worker write after a transition? | Yes. "Stale requests from before the change carry the old epoch in their key. If they land, they land in a sealed epoch, where they are listed for the founder's review and never used automatically" [R5 L417–418]. V-20: no bound on when a sent R2 request lands [R5 L1210] | CONFIRMED (detected, not prevented) |
| Can a stale writer affect the **active** epoch? | "It can fill an empty slot `n` in the epoch it read at C1… **The case is detected, not prevented**… It does stop new takedowns" [R5 §4.1]. That holds inside the active epoch, before any transition | CONFIRMED |
| Strict fencing? | **No.** "A PostgreSQL lock therefore cannot fence R2" [R5 §4.1]; the review: "R2 checks no PostgreSQL lease or fencing token" [REV L77] | CONFIRMED absence |
| Does an epoch number alone stop stale writers? | **No.** The epoch is part of the object key the *writer* chooses. R2 checks nothing about it. A stale or malicious writer can write under any prefix (RIE-03) | CONFIRMED by inference from the documented key scheme; no source states otherwise |
| Races between the transition and database transactions | C4 rechecks the epoch and the copy flag in a fresh transaction under the head-row lock [R5 L406]. Step 3 disables copying before the genesis write [R5 L445]. **The ordering inside the database is serialised by the row lock (design inference). Writes already sent to R2 are not** | PARTIALLY ESTABLISHED |
| Interrupted transition | The genesis is written to the witness (step 3) **before** the database records the new epoch (step 4) [R5 L445–446]. If step 4 fails, the witness shows epoch e+1 and the database names e. R5 says that pattern is treated "as a rollback (`BEHIND`)" [R5 L518]. **No procedure is given to complete or abandon an interrupted transition** | NOT ESTABLISHED (RIE-07) |
| Telling a legitimate restart from an attacker's restart | Not possible from witness data. Both are genesis objects written with the witness key. Only the founder's own knowledge separates them (R5's authenticity table: "The founder's own memory and notes") [R5 L459–469] | NOT ESTABLISHED (RIE-02) |
| Objects under future epoch prefixes | **Not addressed.** The check finds "the newest epoch by listing the witness" [R5 L518, L556; §5.4 condition 1]. Junk at future *slots* was raised in the earlier renumbering design (REV f4 L95, M-8 L304; AUD C.1 L133). No source addresses future *epoch prefixes* or a pre-placed `genesis` | NOT ESTABLISHED (RIE-03) |
| Review status | "This is a candidate design and needs a human security review" [R5 L147]; "No staging test has been run" [R5 L520]; the review: "To be evaluated, not assumed" [REV L382] | — |

**Assessment.** Epochs solve a real problem from the earlier design: renumbering, and stale writes into renumbered slots (REV C-2). But they move the trust question into the genesis object. Their protection against stale writers is **detection and sealing, not fencing**.

---

## 5. Compromise procedure analysis

Source: R5 §4.2 (b) [L450–457], the authenticity table [L459–469], the consequence statement [L471]; R5 §5.2 RB-8 [L586] and the repudiated list [L625]; §5.4 condition 9 [L683].

| Step or question | What the design states | Gap between the written procedure and what can be enforced |
|---|---|---|
| **Detection** | Triggers: "an unknown verifying event, a deletion-kind event while deletion is deferred, or other signs" [R5 L450]. RB-8: "A compromised Worker, deployment credential or account administrator \| Possibly not [detected] \| No guarantee" [R5 L586] | Detection relies on signals an attacker who controls the Worker can avoid producing: it can write matching events to the database and the witness. The register check itself runs in the Worker (RIE-10) |
| **What stops immediately** | "Public serving closes (R-POL i-c). The Owner sets the incident flag. Copying is disabled" [R5 L451] | The closure is carried out by the same Worker and account the attacker may control (V1.0 limit 4: "The holder of the accounts can replace the software" [L3225]) |
| **Can existing credentials still be used?** | Redeploy from clean source; rotate "every Worker secret, the deployment credential and every R2 credential. Issue a new witness key" [R5 L452] | The order matters (REV H-13: "rotating only the witness key hands the new key to the attacker's code"), and R5 adopts it. **Revocation timing is not documented** (PV-8, CONDITIONAL). **Under D46 (a), "any main-account administrator, including an attacker, can rotate" (REV H-13).** If the attacker holds account-level access, rotation doesn't remove it |
| **Can the attacker write more events during the response?** | Until revocation takes effect, yes. Copying is disabled in the database, but the witness key is independent of that flag | UNVERIFIED (PV-8: revocation delay "not documented") |
| **Identifying the compromise window** | "Review each event after the last event the Owner can confirm as genuine" [R5 L453]. Earlier backups help "Only if the window's start is known; **it often is not**" [R5 L469] | No mechanism bounds the window (RIE-05) |
| **Trusting events in the window** | "**Stage 1 cannot establish the authenticity of events recorded during the suspected window, other than the founder's own**" [R5 L471]. "A valid hash chain is not proof of authenticity" [R5 L453] | CONFIRMED limit (RIE-01, RIE-05) |
| **Deciding what is genuine** | "keep tightening and reject loosening": unconfirmed takedowns stay; unconfirmed reversals are repudiated; deletion-kind events are repudiated [R5 L471–474] | A **safe-direction default, not a way to tell genuine from forged.** Forged tightenings persist and withhold genuine notices. Genuine loosenings are repudiated until redone. A forged loosening that **took effect before detection** has already exposed content (RIE-05) |
| **Repudiated-events list** | "kept in the database, in backup sets and in the offline mirror… unsigned in Stage 1" [R5 L456]; "only as trustworthy as the founder's tool and the migration role" [R5 L625]. The new genesis "names the repudiated events" [R5 L454] | Not tamper-evident. Two records (database list and genesis) with no stated rule on which prevails (RIE-06) |
| **Reopening** | §5.4: all ten conditions, including condition 9 (rotation; window events handled; window notices re-verified) [R5 L683] | Depends on the founder's judgment of the window |

---

## 6. Witness integrity and authenticity analysis

| Property | What protects it | What doesn't | Status |
|---|---|---|---|
| **Integrity of written events** | Create-only write plus bucket lock (G2: "a witness slot, once written, cannot be overwritten or deleted through the tested path while the lock rule is in place" [R5 L604]); the hash chain; read-back | Anyone who can edit the bucket's configuration can lift the lock [V1.0 L3237]; under D46 (a) that is any main-account administrator. Provider refusal on the chosen path is UNVERIFIED (PV-1, PV-2, PV-16; D54 BLOCKED) | PARTIALLY ESTABLISHED; UNVERIFIED |
| **Authenticity** | Only possession of the witness key. "The witness proves only 'written by a key holder'" [R5 L627]; "It does not prove 'decided by the Owner'" [AUD C.1 L131] | No per-event Owner authentication. The key is a Worker secret, so whoever controls the Worker or its deployment controls authenticity | **NOT ESTABLISHED** (RIE-01) |
| **Completeness below the head** | Sequence numbers with no holes (V1.0 condition 4); hash-pinned reconstruction | — | Design CONFIRMED; untested |
| **Completeness at the end** | Tool-recorded heads at backup runs (R5); V1.0 also had checkpoints and storage times | RB-4: "Cannot be detected; no guarantee" [R5 L582]; widened by dropping checkpoints [R5 L627] | CONFIRMED gap (SR1 CPB-09) |
| **Originality (not a rebuilt bucket)** | V1.0 condition 1, based on storage times, which itself rests on "an assumption [A][T]" and R-22 | **Removed in R5** (X2) | CONFLICT; NOT ESTABLISHED under R5 (RIE-04) |
| **Database agrees with witness** | C4 marking; checks; `BROKEN` when they disagree | "The database cannot see the witness… asserted by the API Worker" [V1.0 L3031]. A false "copied" claim is detected only later, by a Worker-run check | CONFIRMED weakness (SR1 CPB-08) |
| **A forged event becoming accepted** | R-POL (i-c): a verifying event the database lacks closes the service, and the founder classifies it [R5 L553, L587] | An event forged by the Worker **together with** its database row isn't "lacked" by the database, so this trigger doesn't fire. It becomes part of the accepted register unless the founder notices it | NOT ESTABLISHED (RIE-10) |
| **Availability** | Closure is designed fail-safe | A key holder can close the service at will. R-POL notes "A key holder can force a closure, which they could already do" [R5 L224] | By design |

---

## 7. Attack and failure scenario assessment

"Established" refers to what the sources show. Every safeguard is untested.

| # | Scenario | Preconditions | What can happen | Safeguards | Established? | Residual risk |
|---|---|---|---|---|---|---|
| 1 | Compromised Worker writes a **false takedown** | Worker or deployment control | A forged takedown is recorded in the database and copied; a genuine notice is withheld | Tightening is "the safe error"; the founder reviews | CONFIRMED that it is withheld; detection NOT ESTABLISHED | **Medium:** a wrongful withholding; reversible but hard to spot (RIE-05, RIE-10) |
| 2 | Compromised Worker writes a **false reversal (loosening)** | As above | A taken-down notice (possibly personal data) is served again | Repudiation of unconfirmed loosenings, **after** detection; condition 9 | Prevention NOT ESTABLISHED; RB-8 "No guarantee" | **High:** exposure lasts until detection (RIE-05, RIE-10) |
| 3 | Stolen witness key writes forged events into **unused positions** | The key alone, without database access | Verifying events the database lacks: BEHIND or SV-9, closure | R-POL (i-c) closes; founder classifies | CONFIRMED detection-by-closure | **Medium:** denial of service; forged objects stay in the witness for ever [REV H-13] |
| 4 | Attacker **forges a genesis object** | The witness key | Seals an epoch at an attacker-chosen `L`; names "repudiated" events; or pre-places the next genesis | Rotation before genesis in procedure (b) [R5 L519]; founder review | NOT ESTABLISHED | **High** (RIE-02, RIE-03) |
| 5 | Old Worker keeps writing after an epoch transition | A stale instance; V-20 unbounded | Objects land in the sealed epoch | Listed for review; never used [R5 L417–418, L505–507] | CONFIRMED (detected) | **Low to Medium:** review burden |
| 6 | Two Workers write concurrently during an epoch change | A race around steps 3 and 4 | Duplicate attempts; a 412 with equal bytes counts as written; differing bytes stop copying | C3 comparison; C4 recheck under row lock; copy flag off before genesis | PARTIALLY ESTABLISHED | **Medium:** availability. The interrupted-transition gap is RIE-07 |
| 7 | Stale request marks an event copied after the epoch moved | — | — | C4 rechecks "the active epoch is still `e`" in a fresh transaction [R5 L406] | CONFIRMED design | **Low** if implemented as written |
| 8 | Witness truncated and database rolled back to match | Account-level control (lock lift) | Takedowns after the last tool-recorded head vanish silently | Tool-recorded heads; rollback hint; warm-instance memory | CONFIRMED undetectable (RB-4) | **Medium to High** (SR1 CPB-09). The window is roughly the backup interval |
| 9 | Database lost, witness survives | — | Events are imported from the witness after the proof | Proof; founder import; new epoch | Design CONFIRMED; untested | **Medium:** an event forged in the witness is imported unless the founder catches it (RIE-01) |
| 10 | Witness lost, database survives | Bucket or account loss | `BROKEN`; forced closure; D44 | Fail-closed | CONFIRMED closure; restart OPEN | **High** (SR1 CPB-06) |
| 11 | Both database and witness lost | Main account plus Neon, or D46 (a) and Neon loss | Only backups, drives, mailbox and the emergency list remain | D44 withheld inventory (union of sources) | Reconstruction is admitted to be incomplete: "a complete historical inventory cannot be reconstructed" [R5 L499] | **High** (RIE-11) |
| 12 | Compromise detected, start unknown | — | The window extends back to the last event the founder can confirm | "it often is not" known [R5 L469] | CONFIRMED limit | **High** (RIE-05) |
| 13 | Repudiated-events list modified or forged | Database or migration role access, or a backup or drive | A forged event is re-accepted, or a genuine one is repudiated | None: unsigned; signing deferred to Stage 2 [R5 L625] | NOT ESTABLISHED | **Medium** (RIE-06) |
| 14 | Recovery reopens while historical takedowns remain uncertain | Under D44 (b1) or (b2) | (b2) "A document taken down before the loss could reappear"; (b1) re-scanned or re-identified documents aren't recognised [R5 L238] | (b1) withholds by identifier and hash | CONFIRMED residual; D44 OPEN | **Medium to High** (RIE-11) |
| 15 | Malicious or faulty recovery builds a valid-looking new register with incomplete history | Founder-tool or Worker compromise during D44 restart; or error | The new witness epoch 1 "records the withheld inventory" [R5 L481], written with a Worker key; omissions aren't detectable afterwards | Inclusion rule ("resolved by inclusion") [R5 L497–498] | NOT ESTABLISHED: nothing authenticates the inventory | **High** (RIE-11) |
| 16 | **Additional:** refilled or replacement witness bucket under D46 (a) | Main-account administrator | A bucket with chosen objects, locked and presented as the witness | V1.0 condition 1, removed in R5 | CONFLICT (X2) | **High** (RIE-04) |
| 17 | **Additional:** objects pre-placed under a future epoch prefix | The witness key | Confuses "newest epoch"; blocks the Owner's genesis (412 with different bytes) | None stated | NOT ESTABLISHED | **Medium** (RIE-03) |

---

## 8. New security findings and severity summary

### Summary

| ID | Title | Severity | Evidence | Type |
|---|---|---|---|---|
| RIE-01 | Register authenticity rests on one Worker-held key; the hash chain proves order, not authority | **High** | CONFIRMED | Architectural weakness |
| RIE-02 | Genesis objects aren't authenticated, yet they define epoch boundaries and explain chain breaks | **High** | CONFIRMED | Architectural weakness |
| RIE-03 | No handling defined for objects under future epoch prefixes or a pre-placed genesis | **Medium** | NOT ESTABLISHED | Documentation gap / architectural weakness |
| RIE-04 | R5 drops the defence against a rebuilt or refilled witness while moving the witness into the main account | **High** | CONFLICT | Architectural weakness |
| RIE-05 | The compromise window can't be bounded, and "keep tightening, reject loosening" doesn't separate genuine from forged | **High** | CONFIRMED | Architectural weakness |
| RIE-06 | The repudiated-events list is unsigned and has two unreconciled records | **Medium** | CONFIRMED | Architectural weakness / documentation gap |
| RIE-07 | An interrupted epoch transition has no completion or abort procedure | **Medium** | NOT ESTABLISHED | Documentation gap |
| RIE-08 | No strict fencing: a stale writer can still disturb the active epoch | **Medium** | CONFIRMED | Architectural weakness |
| RIE-09 | Every copy-path guarantee depends on unverified provider behaviour on an unchosen path | **Medium** | UNVERIFIED | Unverified provider dependency |
| RIE-10 | Compromise detection isn't established, and a forged event written with its database row isn't flagged | **High** | CONFIRMED (RB-8) | Architectural weakness |
| RIE-11 | D44 restart and the withheld inventory have no trust anchor, and repeat the same design | **Medium** | PARTIALLY ESTABLISHED | Architectural weakness |
| RIE-12 | V1.0 and R5 use different state models and exposure windows | **Low** | CONFLICT | Documentation gap |
| RIE-13 | Telling a writer fault from a compromise rests on the founder's judgment, with no defined evidence criteria | **Medium** | CONFIRMED | Operational weakness |
| RIE-14 | The epoch design has not received the required human security review and has not been tested | **Informational** | CONFIRMED | Documentation gap |

**Count:** 14 findings: Critical 0; High 5; Medium 7; Low 1; Informational 1.

---

### RIE-01 — Register authenticity rests on one Worker-held key; the hash chain proves order, not authority

| Field | Content |
|---|---|
| Severity / Evidence / Type | High / CONFIRMED / Architectural weakness |
| Sources | R5 L627: "The witness proves only 'written by a key holder' [V1.0 §16.13]". R5 L453: "**A valid hash chain is not proof of authenticity**… it shows only that someone holding the key wrote the events in that order". AUD C.1 L131: "It does not prove 'decided by the Owner'". REV §2.2 L103: "Is a valid hash chain enough to authorise automatic imports? No." |
| Scenario | Whoever controls the Worker, its deployment or (under D46 a) the main account writes events that are integrity-perfect and chain-valid |
| Impact | Integrity checks pass on forged content. Authenticity of any event other than the founder's own can't be shown (scenarios 1, 2, 9) |
| Existing safeguard | R-POL (i-c) closure; founder review; no automatic import |
| Why insufficient | The trust anchor (the key) lives in the system being checked. R5 drops automatic import, which removes REV C-1's worst path, but nothing authenticates the events that *are* imported or accepted |
| Recommendation (further design) | Consider Owner-authenticated events for at least loosening and genesis events: a MAC or signature with an Owner key the Worker never holds. REV H-11 proposes this for deletion events, and H-13 for the repudiated list. Key management would need design (compare SR1 CPB-04) |
| Related | R-POL, D46 (OPEN); UQ-03; SR1 CPB-07 |

### RIE-02 — Genesis objects aren't authenticated, yet they define epoch boundaries and explain chain breaks

| Field | Content |
|---|---|
| Severity / Evidence / Type | High / CONFIRMED / Architectural weakness |
| Sources | R5 L445: "The Worker writes the genesis object". R5 L519: "A compromised key can forge it". R5 §5.4 condition 2 [L676]: "The chain verifies… or the breaks are explained by genesis objects". The genesis records `L`, the uncopied events and "the hash of the repudiated-events list" [R5 L430–435] |
| Scenario | A key holder writes a genesis that seals an epoch early (excluding genuine later events) or late, or names chosen "repudiated" events. Proof condition 2 then treats the resulting breaks as explained |
| Impact | The epoch mechanism can be used to make a manipulated register pass the reopening conditions. A legitimate restart and an attacker's restart are indistinguishable in the witness (section 4) |
| Existing safeguard | Procedure (b) rotates the key before writing a genesis; "always started by the Owner"; the founder reviews |
| Why insufficient | "Started by the Owner" is a procedural rule the witness can't check. Rotation helps only if the compromise was detected first |
| Recommendation | Owner authentication of genesis objects (as RIE-01), or an off-account founder record of every legitimate genesis hash, kept apart from the witness and the Worker. Recovery would accept only listed genesis objects. Include this in the human review of SIM-3 |
| Related | SIM-3 (candidate); UQ-03 |

### RIE-03 — No handling defined for objects under future epoch prefixes or a pre-placed genesis

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / NOT ESTABLISHED / Documentation gap and architectural weakness |
| Sources | The check finds "the newest epoch by listing the witness" [R5 L518, L556]; §5.4 condition 1 [L675]. The genesis write is "create-only" [R5 L503]. Future-slot junk was raised for the old design: REV f4 L95; M-8 L304 ("junk at future slots loops"); AUD C.1 L133 ("A number can be pre-placed so that the real event cannot be written"). **No source addresses future epoch prefixes** |
| Scenario | A key holder writes `epoch-(e+1)/genesis`, or `epoch-(e+9)/…`, in advance |
| Impact | The Owner's legitimate genesis write gets a 412 with different bytes (behaviour not defined). The newest-epoch logic may point at an attacker's epoch, causing closure or confusion. Mostly availability, but possibly misdirection of recovery |
| Existing safeguard | None stated for this case. Non-verifying objects in the *active* epoch raise an alarm [R5 L554] |
| Why insufficient | The epoch number is part of a key the writer chooses. R2 enforces nothing about it |
| Recommendation | Define the handling: for example, the Owner chooses an unused epoch identifier recorded off-account, and any object under an unexpected prefix is an alarm and never "newest". Add it to the T2 failure-injection list (pre-placed genesis; future-prefix flood) |
| Related | SIM-3; REV M-8 |

### RIE-04 — R5 drops the defence against a rebuilt or refilled witness while moving the witness into the main account

| Field | Content |
|---|---|
| Severity / Evidence / Type | High / CONFLICT / Architectural weakness |
| Sources | V1.0: the design ensures "that an empty or refilled bucket presented as a witness does not pass the proof (condition 1 below)" [~L3110]; condition 1 "The witness is original… The provider reports when each object was stored" [L3116]. AUD C.2 L160: "Bucket replaced or refilled: detected by two proof conditions that rest on an untested assumption about stored times (R-22)". R5 L621: "the completeness proof drops condition 1 (stored times) and the checkpoint chain"; PROP REG-9 L325. R5 L250: under D46 (a), an administrator "can lift the witness lock and alter or delete the witness" |
| Scenario | Under D46 (a), an account administrator (attacker or mistake) creates a new bucket, fills it with chosen objects (a subset, or added events), locks it, and points the Worker at it. V1.0 limit 4 already admits the account holder can repoint the Worker [L3225] |
| Impact | R5's conditions (§5.4) test chain, heads and agreement, not originality. Whether a particular replacement passes depends on what it contains and on the evidence available to the remaining checks:<ul><li>**(1) A replacement that reproduces the history represented by the founder tool's recorded heads**, and the events the database marks copied, with the original bytes. R5's remaining conditions (chain verification, the database head at or above the witness and tool-recorded heads, and identical bytes for every event the database marks copied [R5 §5.4 conditions 2 to 4]) contain no test that would tell it from the original. Such a replacement could pass. If the database has also been rolled back to match, takedowns recorded after the last tool-recorded head can be silently omitted. This is the same outcome as RB-4, reached by substitution rather than by lifting the original bucket's lock.</li><li>**(2) A replacement containing additional or altered events beyond those recorded heads.** An altered event at or below a recorded head would be expected to fail the chain or head comparison, provided the tool records the head's hash as well as its number. R5 §5.4 condition 3 states only numbers; R5 L621 says condition 7 "compares instead against the heads the founder's tool recorded". Whether the hash is compared is not stated. An added event the database lacks would be expected to trigger `BEHIND` and closure (R-POL i-c), **unless** the database is altered to match, which a compromised Worker or deployment could do (RIE-10).</li></ul>So not every rebuilt or refilled bucket would pass. But R5 removes the one check (originality) that V1.0 relied on to reject a faithful or matching substitute. The weakness stands even though its exact exploitability hasn't been provider-tested |
| Existing safeguard | Tool-recorded heads at backup runs (condition 3); the rollback hint; the founder's knowledge |
| Why insufficient | The heads constrain only up to the last backup run. V1.0's own originality test was itself unverified (R-22, [A][T]). R5 removes it without a replacement |
| Recommendation | Record this as an explicit consequence of choosing D46 (a) with the reduced proof. Or restore an originality check (for example a founder-held, off-account record of the witness bucket's identity and creation details, cf. PV-13 part A) before relying on the reduced proof |
| Related | D46, D42 (OPEN); PV-13 part A, PV-15; SR1 CPB-01, CPB-09 |

### RIE-05 — The compromise window can't be bounded, and "keep tightening, reject loosening" doesn't separate genuine from forged

| Field | Content |
|---|---|
| Severity / Evidence / Type | High / CONFIRMED / Architectural weakness |
| Sources | R5 L469: earlier evidence helps "Only if the window's start is known; **it often is not**". R5 L471: "Stage 1 cannot establish the authenticity of events recorded during the suspected window, other than the founder's own". R5 L472–474: the tightening-and-loosening rule. "**Reopening is therefore possible without proving authenticity**" [R5 §4.2 b] |
| Scenario | A long-undetected compromise writes forged takedowns (withholding genuine notices) and forged reversals (exposing taken-down content) |
| Impact | Forged reversals cause exposure **before** detection. That can't be undone (phones, caches). After detection, every unconfirmed loosening since the last confirmed event is repudiated, including genuine ones. Every forged tightening persists until the founder reviews it |
| Existing safeguard | The rule; re-verification of window notices (condition 9); mailbox reconciliation |
| Why insufficient | A safe-direction default, not discrimination. The window boundary is the founder's estimate |
| Recommendation | Out-of-band confirmation records for loosening events (for example a founder-held log of each reversal, outside the Worker and account), so that the window and the genuine loosenings can be bounded. Combine with RIE-01 |
| Related | R-POL; UQ-03; SR1 CPB-07 |

### RIE-06 — The repudiated-events list is unsigned and has two unreconciled records

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / CONFIRMED / Architectural weakness and documentation gap |
| Sources | R5 L456: "kept in the database, in backup sets and in the offline mirror… The list is unsigned in Stage 1". R5 L625: signing "is **deferred to Stage 2**… Until then the list is only as trustworthy as the founder's tool and the migration role". R5 L454: the genesis "names the repudiated events". R5 L435: the genesis records "the hash of the repudiated-events list". REV H-13 recommends signing |
| Scenario | Someone with migration-role or database access, or access to a backup or drive, edits the list (scenario 13) |
| Impact | A repudiated forgery is reintroduced at a later recovery, or a genuine event is repudiated |
| Existing safeguard | The genesis records the list's hash (in the witness, locked) |
| Why insufficient | The genesis is itself unauthenticated (RIE-02). No rule says which record prevails when the list and the genesis hash disagree |
| Recommendation | Specify that the hash recorded in the genesis (or an off-account founder record) is authoritative and checked at every recovery. Reconsider deferring signing to Stage 2 |
| Related | R5 §5.2; REV H-13 |

### RIE-07 — An interrupted epoch transition has no completion or abort procedure

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / NOT ESTABLISHED / Documentation gap |
| Sources | R5 L445–447: step 3 writes the genesis; step 4 records `e+1` in one transaction "conditioned on the head the Owner saw"; step 5 re-enables copying. R5 L518: a database naming an older epoch than the witness is treated "as a rollback (`BEHIND`)" |
| Scenario | Step 4 fails (a connection loss, or a head change since the Owner looked) after the genesis is written |
| Impact | The state can't be told apart from a restore-to-before-epoch-change. Serving closes, and the founder must improvise. Repeating step 3 for the same epoch fails create-only, and using `e+2` leaves an orphan genesis |
| Existing safeguard | Closure; founder judgment |
| Why insufficient | No defined procedure |
| Recommendation | Define the transition as resumable: re-read the genesis, and complete step 4 if the bytes match the Owner's intent, otherwise treat it as an incident. Add a T2 test for interruption between steps 3 and 4 |
| Related | SIM-3 |

### RIE-08 — No strict fencing: a stale writer can still disturb the active epoch

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / CONFIRMED / Architectural weakness |
| Sources | R5 L426: "It does **not** provide strict fencing: a stale writer can still affect the active epoch by filling an empty slot". R5 §4.1: "**The case is detected, not prevented.** … It does stop new takedowns". R5 L1210 V-20: delayed request arrival not bounded. REV L77 |
| Scenario | A Worker sends C2 and stalls. The database's bytes for `n` change after a restore and before the epoch change. The stale bytes land first |
| Impact | Copying halts; new takedowns can't take effect until an epoch change (availability; SV-10) |
| Existing safeguard | The operating restriction (a new epoch after any restore or detected rollback) [R5 L415–418]; C3 detection |
| Why insufficient | It depends on the founder following the procedure [R5 L424], and on detecting the rollback (RB-4 isn't detected) |
| Recommendation | Accept it explicitly as an availability limit, or make an epoch change automatic on any detected restore (a design decision) |
| Related | R5 §4.1 Verdict; human review |

### RIE-09 — Every copy-path guarantee depends on unverified provider behaviour on an unchosen path

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / UNVERIFIED / Unverified provider dependency |
| Sources | R5 L602: "These hold only if V-1 to V-3 pass and the build is correct". R5 L426: the claim "is made only under the restriction above, and only if V-1 to V-3 hold". R5 §4.1: "If V-1 to V-3 fail on every path, none of this holds (D54)". V1.0 L2985–2986: create-only and lock refusal "to be observed (item PV-16)" |
| Scenario | Create-only or lock refusal behaves differently on the path chosen (binding or S3) |
| Impact | G1 and G2 fail. Slots could be overwritten; the witness loses its meaning |
| Existing safeguard | Build prerequisites V-1 to V-3; D54 BLOCKED |
| Why insufficient | PV-1, PV-2 and PV-16 are CONDITIONAL (UQ-04). The path is unresolved (ISS-19) |
| Recommendation | No change. Keep D54 BLOCKED until the tests pass |
| Related | D54; UQ-04 |

### RIE-10 — Compromise detection isn't established, and a forged event written with its database row isn't flagged

| Field | Content |
|---|---|
| Severity / Evidence / Type | High / CONFIRMED / Architectural weakness |
| Sources | R5 L586 (RB-8): "A compromised Worker, deployment credential or account administrator \| Possibly not \| No guarantee \| Anything can be served or closed". R5 L223: in normal operation the witness never holds a verifying event the database lacks "except after a database rollback or a forgery". V1.0 L3031 and limit 7: "Stage 5 trusts the caller's statement" |
| Scenario | A compromised Worker records a forged event normally: database row, copy, enforcement |
| Impact | No `BEHIND` trigger fires, because the database doesn't lack it. The register is internally consistent and wrong. Detection depends on the founder noticing an unfamiliar event or an outside complaint |
| Existing safeguard | Audit rows (written by the same Worker); Cloudflare access logs (scope unverified); the founder |
| Why insufficient | Every automatic signal is produced by the component that may be compromised |
| Recommendation | A founder-side, periodic review of new register events against the founder's own action log (outside the Worker). With the caveat from SR1's clarified CPB-10: this is not independent of a compromise of the founder's computer and isn't an independent security boundary |
| Related | SR1 CPB-07, CPB-08, CPB-10 |

### RIE-11 — D44 restart and the withheld inventory have no trust anchor, and repeat the same design

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / PARTIALLY ESTABLISHED / Architectural weakness |
| Sources | R5 L481: under D44 (b1) the Owner creates a new witness; "Epoch 1 of the new witness records the **withheld inventory**". R5 L496–499: union and inclusion rules; "a complete historical inventory cannot be reconstructed". R5 L238: (b1) risk "**Low, not nil**"; (b2) "could reappear". PROP L303: "This does not prove the old register complete, and says so". D44 is **OPEN** |
| Scenario | The inventory is compiled from sources that may themselves be compromised or rolled back (RB-4), then written by a Worker key into a new witness of the same design (scenario 15) |
| Impact | The restart creates a fresh register whose epoch 1 is trusted by construction, with no way to show later what the inventory omitted. It doesn't create a new trust boundary. It repeats the single-key, single-account design |
| Existing safeguard | Inclusion rule; withholding by identifier and content hash |
| Why insufficient | Nothing authenticates or independently retains the inventory |
| Recommendation | Conditional on the OPEN D44 (and D42 and D46). **None of these is selected or approved here.** If D44 (b) is chosen:<ul><li>keep a founder-held copy and hash of the inventory **outside the Worker and outside the main Cloudflare account**;</li><li>record the inventory's sources and their state;</li><li>consider whether the restarted design should differ (for example D46 c).</li></ul>**Limits:** storing the copy and hash only on the same founder computer does **not** protect them against a compromise of that computer (SR1 CPB-03). The measure reduces reliance on the Worker and the main account. It is **not an independent security boundary** |
| Related | D44, D42, D46 (OPEN); SR1 CPB-06 |

### RIE-12 — V1.0 and R5 use different state models and exposure windows

| Field | Content |
|---|---|
| Severity / Evidence / Type | Low / CONFLICT / Documentation gap |
| Sources | V1.0's five `REGISTER_*` states [L3100–3106] versus R5's four [R5 §5.1]. 20 minutes [V1.0] versus H = 24 hours (D39) [R5 SV-2]. Last gate value kept up to 20 minutes [V1.0] versus fail closed (D55 a) [R5 L559] |
| Impact | An implementation or test plan could follow the wrong model |
| Recommendation | Version 1.1 should state one model, once (the review's request for consolidation, R5 §11 item 7) |
| Related | D39, D55 (OPEN) |

### RIE-13 — Telling a writer fault from a compromise rests on the founder's judgment, with no defined evidence criteria

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / CONFIRMED / Operational weakness |
| Sources | R5 L552: "The finding that the cause was a writer fault rests on the founder's investigation [unproven]". R5 L587 (RB-9): "the founder decides". R5 L553: "The founder determines whether it is a rollback… or a compromise" |
| Scenario | The founder classifies a forgery as a writer fault, or a rollback, and follows procedure (a) or the planned recovery instead of (b) |
| Impact | Key rotation is skipped, and forged events may be imported |
| Existing safeguard | None beyond judgment |
| Recommendation | Define minimum evidence for each classification; default to the compromise procedure when in doubt |
| Related | R-POL; UQ-03 |

### RIE-14 — The epoch design has not received the required human security review and has not been tested

| Field | Content |
|---|---|
| Severity / Evidence / Type | Informational / CONFIRMED / Documentation gap |
| Sources | R5 L147: "needs a human security review". R5 L520: "No staging test has been run". REV L382: "To be evaluated, not assumed". The word "genesis" appears in no document other than R5 |
| Recommendation | Include SIM-3 in the human review required by R5 §9 and §11 item 5 (UQ-03) |

---

## 9. Cross-reference to Security Review 1

| SR1 finding | Overlap with this review | Does this review add a new issue? | Inconsistency? |
|---|---|---|---|
| **CPB-06** Witness loss forces closure; restart depends on D44 | Scenarios 10 and 11; RIE-11 | **Yes.** RIE-11 adds that a D44 restart has no trust anchor and repeats the same design | None |
| **CPB-07** Compromised Worker forges events and reads every object | RIE-01, RIE-05, RIE-10 | **Yes.** It adds the authenticity anchor (RIE-01), the window problem (RIE-05), and that forged events written with their database row trigger nothing (RIE-10) | None |
| **CPB-08** The copy is asserted by the Worker | §6 (database agrees with the witness); RIE-10 | No new issue beyond its use in RIE-10 | None |
| **CPB-09** Truncation plus matching rollback is undetectable | Scenario 8 | **Partly.** RIE-04 adds the refilled-bucket variant made possible by dropping condition 1 | See note below |
| CPB-01 (Critical) Shared main account | RIE-04 (D46 a) | Adds the register-integrity side; CPB-01 covered destruction | None |
| CPB-10 Lock protection is detection-only; founder-side check limits | RIE-10's recommendation inherits CPB-10's caveat | No | None |

**Possible clarification to SR1, reported here and not applied:**
- **What CPB-09 says:** its recommendation, "Record the witness head off-account more often than backups", doesn't say **who** records the head.
- **Why it matters:** if the Worker records it, R5 and REV H-1 hold that Worker-written evidence isn't independent ("The object is written by the API, so it proves nothing about completeness", PROP L286).
- **Suggested clarification:** the recording should be founder-side. Even then, the CPB-10 caveat applies.
- **Status:** this clarification was later applied to SR1's CPB-09, at the founder's request. SR1's severity, evidence and other findings are unchanged.

---

## 10. Existing audit findings and their resolution status

Based on the source text quoted. "Resolved" never means tested.

| Audit finding | Concern | PROP | REV | R5 (OPEN) | Status in this review |
|---|---|---|---|---|---|
| **R-01** (Critical) | One bad or pre-placed object ends the service; no key rotation or compromise procedure | REG-2 voiding/renumbering; REG-7 rotation | C-1, C-2, H-2, H-13: defects | SIM-3 epochs replace voiding; §4.2 (b) compromise procedure; rotation order adopted | **Partly resolved on paper.** A bad slot no longer ends the service (spoiled slot → epoch). But pre-placed objects under future epochs (RIE-03) and genesis forgery (RIE-02) are new, unreviewed variants. **Unproven** |
| **R-07** (High) | An API fault is indistinguishable from witness truncation | REG-3: one rule and an exit | H-1 | `BROKEN`; exit through the audit log (V-9, unverified) or tool heads, otherwise D44 [R5 L555] | **Partly resolved** (a defined outcome; no means to distinguish) |
| **Limit 3** (AUD C.2) | Truncation plus matching rollback | Widened (REG-1 L171) | Not addressed | RB-4 "no guarantee"; widened [R5 L627] | **Unresolved; worsened** (SR1 CPB-09) |
| **C.2 L160** "Bucket replaced or refilled" | Detected only by stored-time conditions | Condition 1 dropped (REG-9) | — | Dropped [R5 L621] | **Regressed** (RIE-04) |
| **C.1 L131** "does not prove 'decided by the Owner'" | Authenticity | Acknowledged (PROP L1021) | §2.2 "No" | Acknowledged [R5 L627] | **Unresolved** (RIE-01) |
| **R-16** (High) | The second witness isn't independent | Hedged (REG-8) | H-7 | Stated [R5 L251] | **Resolved as documentation** |
| **R-17** (High) | Isolation stated as fact | Hedged | H-1 | Hedged | **Resolved as documentation** |
| **R-22** (Medium) | Stored-time clock unspecified | Condition removed | — | Condition removed | **Closed by removal**, which creates RIE-04 |
| **R-03** (Critical) | The witness account is a permanent single point of failure | REG-6 restart | M-15, M-4 | D44 (b1) recommended, OPEN | **Partly resolved** (restart defined, OPEN); RIE-11 |
| **R-29** (Medium) | "Automatic and immediate" overstated | — | — | Takedown waits for copy (G1) | Not re-examined here |

---

## 11. Recommended corrections

Recommendations only. None is approved or implemented.

| # | Recommendation | Findings | Kind |
|---|---|---|---|
| RR-1 | Design Owner authentication for genesis and loosening events (a MAC or signature with an Owner key the Worker never holds), including key handling as in SR1 CPB-04 | RIE-01, RIE-02, RIE-05 | Design (correction pass) |
| RR-2 | Keep an off-account, founder-held record of every legitimate genesis hash, epoch identifier and repudiated-list hash. Recovery accepts only recorded ones | RIE-02, RIE-03, RIE-06 | Design |
| RR-3 | Define the handling of objects under unexpected or future epoch prefixes, and of a pre-placed genesis. Add these to T2 failure injection | RIE-03 | Design and test plan |
| RR-4 | State the loss of the originality check (condition 1) as an explicit consequence of D46 (a) with the reduced proof, or restore an equivalent | RIE-04 | Founder decision (D46) or design |
| RR-5 | Make the epoch transition resumable, with a defined completion and abort path. Add an interruption test | RIE-07 | Design and test plan |
| RR-6 | Define minimum evidence for classifying a writer fault, a rollback or a compromise; default to the compromise procedure when in doubt | RIE-13 | Procedure |
| RR-7 | A founder-side periodic review of new register events against the founder's own action record (subject to SR1 CPB-10's limits) | RIE-10, RIE-05 | Procedure |
| RR-8 | Specify which record of repudiated events is authoritative. Reconsider deferring signing to Stage 2 | RIE-06 | Design, founder decision |
| RR-9 | If D44 (b) is chosen: an off-account copy and hash of the withheld inventory and its sources, and a deliberate choice of whether the restarted design differs | RIE-11 | Founder decision (D44) |
| RR-10 | Consolidate one state model and one set of windows in Version 1.1 | RIE-12 | Documentation |
| RR-11 | Submit SIM-3, the compromise procedure and these findings to the human security review | RIE-14, all | Process (UQ-03) |

---

## 12. Unresolved founder decisions and questions

| Item | Question | Status |
|---|---|---|
| D46 | Accept that under (a) the witness's lock, the Worker and the reduced proof all sit within one account's control (RIE-04)? | OPEN |
| D42 | One witness, or a second witness or mirror? | OPEN |
| D44 | Never restart, (b1) or (b2)? And should a restart use a different trust arrangement (RIE-11)? | OPEN |
| R-POL | (i-c), (i-o) or Mode R? | OPEN |
| SIM-3 | Adopt epochs, given that genesis is unauthenticated (RIE-02) and future prefixes are unhandled (RIE-03)? | OPEN (candidate) |
| Repudiated list | Sign it in Stage 1, or accept it unsigned (RIE-06)? | OPEN |
| Owner-authenticated events | Introduce an Owner key for genesis and loosening events (RIE-01)? | OPEN; new |
| D54 | Fallback if V-1 to V-3 fail | BLOCKED |
| UQ-03 | Who reviews the register design? | OPEN |
| Provider facts | PV-1, PV-2, PV-16 (paths); PV-8 (revocation delay); V-9 (audit logs); V-20 (late arrival) | UNVERIFIED |

---

## 13. Overall assessment

**Material weaknesses identified; correction required.**

**Reasons:**
1. **The sources themselves establish that authenticity is anchored only in a Worker-held key.** The witness proves "written by a key holder" (RIE-01). Epoch boundaries depend on genesis objects written with the same key (RIE-02). These are design properties; testing can't remove them.
2. **Revision 5's recommended combination weakens a protection Version 1.0 relied on.** Dropping the originality check while moving the witness into the main account (RIE-04) creates a CONFLICT that should be decided explicitly, not inherited silently.
3. **The compromise procedure is honest about its limits.** "Stage 1 cannot establish the authenticity of events recorded during the suspected window" (R5 L471). But those limits mean a compromise can't be bounded or reversed reliably (RIE-05, RIE-10). Detection isn't established (RB-8).
4. **"Insufficient evidence" was considered.** Much remains UNVERIFIED (RIE-09), and nothing has been tested. But the weaknesses above exist even if every provider behaviour is as documented.
5. **Positive observations (design intent only, untested):**
   - copy before effect;
   - create-only slots with read-back;
   - fail-closed serving;
   - no automatic import (R-POL i-c);
   - conditional marking (C4);
   - sealing rather than reusing spoiled slots;
   - the explicit RB-1 to RB-9 classification;
   - the candid statement of what can't be established.

**This review doesn't prove anything secure.** It approves no decision or recommendation. UQ-03 remains OPEN.

---

*INVESTIGATION ONLY — NOT APPROVED. AI-assisted preliminary review for founder-led examination. Only the two security review documents were modified in this clarification pass. No application code, scripts, configuration, migrations, accounts, resources, credentials, deployments, tests, payments, database changes or Git commits were created.*
