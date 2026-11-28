# Bharat Notice — Security Review 1: Copy Path and Backup Security

> **INVESTIGATION ONLY — NOT APPROVED**
>
> This is an AI-assisted preliminary security review, prepared for founder-led review. It is **not** an independent human security audit, not a provider verification exercise, and not proof that any part of the system is secure. It changes no decision, approves nothing and authorises no test.

| Field | Value |
|---|---|
| Review | Security Review 1 — copy path and backup security |
| Status | Investigation only; NOT APPROVED |
| Reviewer arrangement | Founder-led review, with the AI assistant (Claude) as review assistant. Whether this arrangement satisfies the human security-review requirement is OPEN (UQ-03; see `UQ-03_HUMAN_SECURITY_REVIEWER_DECISION.md`) |
| Prepared | 24 November 2026, by the AI assistant |
| Revision | Clarification pass, 24 November 2026: wording of CPB-04, CPB-06 and CPB-10 clarified, with the matching wording in RC-4, RC-6, scenarios 3 and 10, CPB-01's impact row and a pointer in CPB-08. A further clarification on the same day stated who records the witness head in CPB-09, with a matching pointer in RC-7. No finding, severity, count or decision changed |
| Scope | The takedown-register copy path (database to witness), backup creation, backup access, backup integrity, backup deletion and recovery |
| Out of scope | General application security, publishing controls, legal questions, and provider behaviour not stated in the sources |

---

## 1. Purpose and review status

### 1.1 Purpose

To test whether the documented copy-path and backup design actually protects Bharat Notice's important data against:
- unauthorised access;
- accidental and malicious deletion;
- credential compromise;
- corruption;
- incomplete or inconsistent backups;
- backup overwrite;
- recovery from an outdated backup;
- a compromised Worker;
- founder error;
- loss of provider-account access;
- failure of the witness.

Each safeguard is examined against the failure it is meant to stop. A safeguard is **not** treated as effective merely because the architecture describes it.

### 1.2 Important framing

- **Nothing has been built, run or tested.** Version 1.0 says so ("Nothing in this document has been built or run" [V1.0 L139]), and so do Revision 5 and every test register.
- **This review compares the design with its own stated goals and with general security principles.** It can find weaknesses in the design and gaps in its documentation. It cannot confirm provider behaviour.
- **Two designs exist.**
  - **Version 1.0 (V1.0)** is the written architecture.
  - **Revision 5 (R5)** is a set of recommended but **OPEN** simplifications. Among them: deletion is deferred (SIM-1); there is one witness, possibly in the main account (D42 A, D46 a); and there is a single serialised copy order with epochs (SIM-2, SIM-3).

  Where they differ, both are assessed. **No R5 recommendation is treated as decided.**

### 1.3 Evidence labels

| Label | Meaning |
|---|---|
| **CONFIRMED** | Directly established by the source text quoted |
| **PARTIALLY ESTABLISHED** | Some evidence exists; important details are missing |
| **NOT ESTABLISHED** | The source does not demonstrate the claimed protection |
| **CONFLICT** | Source documents contradict one another |
| **UNVERIFIED** | Needs provider evidence, testing or other verification |

Every finding is also typed as one of:
- an **architectural weakness**: the design itself allows the failure;
- a **documentation gap**: the design may be adequate, but the sources don't establish it;
- an **unverified provider dependency**: the design is only as good as untested provider behaviour.

### 1.4 Abbreviations

| Abbreviation | Meaning |
|---|---|
| V1.0 | `TECHNICAL_ARCHITECTURE.md`, with line numbers given as L |
| AUD | The audit |
| PROP | The V1.1 correction proposal |
| REV | The V1.1 final review |
| R5 | `FOUNDER_DECISIONS_STAGE_1.md`, Revision 5 |
| REG | The founder decision register |

---

## 2. Source documents inspected

| File (in `docs/`) | SHA-256 (first 16 hex) | How it was inspected |
|---|---|---|
| `TECHNICAL_ARCHITECTURE.md` (Version 1.0; previously also called `TECHNICAL_ARCHITECTURE(9).md`) | `bef429bd051aa208` | Read directly: §7.6, §16.7, §17.4 to §17.8 in full. Read in full by a delegated read-only extraction, and spot-checked against the file: §16.12, §16.13, §17.9, §17.10, §20, §25.4 to §25.9 and §26.2 to §26.3 |
| `TECHNICAL_ARCHITECTURE_AUDIT_V1.0.md` | `d5f308aaeebb205d` | Read in full by delegated extraction. Findings R-01 to R-45 traced |
| `FOUNDER_DECISIONS_STAGE_1.md` (Revision 5) | `53486721a5cb3a75` | Read directly: §2, §4, §4.1, §4.2, D18, D24, D50 to D53, §6.5, §6.7, §9, §11 |
| `FOUNDER_DECISION_REGISTER_STAGE_1.md` | `1f72ebc0127d70c9` | Searched for the D18, D24, D42, D44, D46, D50 to D53 and D54 entries and the reviewer category |
| `TECHNICAL_ARCHITECTURE_V1.1_CORRECTION_PROPOSAL.md` | `179a2f0cea9de0c3` | Delegated extraction of the DEL, OPR, REG and DAT items. DEL-4 was read directly |
| `TECHNICAL_ARCHITECTURE_V1.1_FINAL_REVIEW.md` | `39d50f932fd2ba0b` | Read directly: H-12, H-13, M-3, the method note and §10. Other items through delegated extraction |

**Missing or not file-based:**
- **Founder Decision Brief:** no project file exists. It was prepared in conversation only and is not relied on.
- **UQ-04 brief, Revision 14:** not a file. It was used only for the context of the test classifications.

**Method note.** Three read-only extraction passes, run as subagents, returned exact quotations with line numbers for the long sections. The quotations this review relies on most were checked against the file: V1.0 L3933, L3951, L3956, L3968, L4003 and L4051; REV H-12, H-13 and M-3; PROP DEL-4. No file was modified.

---

## 3. Existing copy-path architecture

### 3.1 Data stores and where each lives

| Store | Holds | Location (V1.0) | Location if R5's recommendations are adopted | Protection named |
|---|---|---|---|---|
| PostgreSQL (Neon) | The authoritative application data, register events (copy A) and the operations journal | Neon | Same | Roles and privileges; immutability triggers; point-in-time history of 6 hours (Free) or 7 days (Launch) [V1.0 L3344] |
| Originals bucket (R2) | Original documents, by hash key | Main Cloudflare account | Same, holding only documents that pass the exclusion check (D43 5) | Indefinite bucket lock; create-only keys [V1.0 L3434–3435] |
| Register witness bucket (R2) | One write-once object per register event | **Separate witness account** (D46 c) [V1.0 L1025] | **Main account** (D46 a) [R5 §2 item 10] | Indefinite bucket lock; create-only writes |
| Backup bucket (R2) | Encrypted dump, manifest and register export for each set | Main account [V1.0 L3423, L3428] | Same, "with age locks by prefix (V-17)" [R5 §4] | Bucket lock of at least 30 days; lifecycle expiry; create-only namespace per run |
| Status bucket (R2) | Set descriptors and seals; a register checkpoint copy (V1.0) or rollback hint (R5) | Main account; **not locked**; writable by the API [V1.0 L3424, L3968] | Same ("rollback hint") [R5 §4] | None stated beyond "can keep closed, cannot open" |
| Founder's computer | Encrypted backup sets; a plain local folder of every original; the founder's tool | Founder's home | Same | Operating system; D50 (whole-disk encryption), OPEN |
| Removable drive(s) | Encrypted backup sets ("as encrypted files") | One drive (V1.0) | Two drives, one kept away from home, swapped monthly (D18 b, OPEN) | D50 OPEN |
| Offline mirror | A copy of the register, synced at backup runs; "evidence only" | Founder side | — | — |
| Second provider | A copy of backups | Stage 2 only (D18, V1.0) | Not in Stage 1 | — |

### 3.2 The register copy path, step by step

**V1.0** [V1.0 §16.13, L2999–3009]:
1. **Record:** one database transaction locks the register head, assigns the sequence number, computes the chain hash, inserts the event as "recorded" and writes an audit row. Public access is unchanged.
2. **Copy:** the API Worker writes the event object to the witness under its sequence number, create-only (`If-None-Match: *` through the S3 interface), "with a key that is limited to objects in the register bucket" [L2981].
3. **Read back:** the Worker reads the object and compares its SHA-256 with the event hash [L3000].
4. **Enforce:** a second database transaction checks the supplied hash and applies the change [L3001]. Copy comes before effect.
5. **Retry:** three attempts within the request, then the register worker every five minutes [A]. The dashboard shows "NOT IN FORCE" [L3009].

**R5 revision, recommended and OPEN** [R5 §4.1, C1 to C5]:
- **C1 Claim:** a short transaction reads the epoch, the copy flag and the lowest uncopied event's stored bytes. No lock is held afterwards.
- **C2 Write:** create-only `PutObject` to `epoch-e/seq-n`.
- **C3 Read back:** compare the bytes. A 412 with different bytes stops copying and raises an alarm.
- **C4 Mark:** a fresh transaction rechecks the epoch, the flag, the stored hash and that event n−1 is marked copied.
- **C5 Effect:** the takedown takes effect only after it is marked copied.

**What the copy path relies on:**

| Property | Status | Evidence |
|---|---|---|
| Create-only refusal on the path used | **UNVERIFIED** | PV-1 and PV-16 NOT RUN. The path itself is unresolved (ISS-19) |
| Lock refuses overwrite and delete on the path used | **UNVERIFIED** | PV-2 NOT RUN. The binding path isn't documented [V1.0 L2767] |
| Read-after-write | **UNVERIFIED** | PV-3 NOT RUN |
| The database can confirm the copy happened | **NOT ESTABLISHED** | "The database cannot see the witness. That the copy exists is therefore asserted by the API Worker" [V1.0 L3031] |
| Fencing of stale writers | **Not provided, by design** | "It does **not** provide strict fencing" [R5 §4.1, Verdict] |
| Atomicity between the database and the witness | **Not provided** | "The copies are **not** transactionally atomic" [V1.0 L2991] |

### 3.3 The backup path, step by step

Source: V1.0 §17.8, ten steps, L3549–3558.

| Step | What happens | Where it runs | Credentials used |
|---|---|---|---|
| 1 | Take the operations lock on the computer and acquire the operation lease, which returns a fencing token naming the set's namespace | Founder's computer | `backup` database role |
| 2 | Pre-checks: client and server versions; that every table and sequence is readable | Founder's computer | `backup` role |
| 3 | `pg_dump` in custom format | Founder's computer | `backup` role (reads **everything**) [L3362] |
| 4–5 | List the archive; derive the manifest from it; hash the archive | Founder's computer | — |
| 6 | Check every manifest entry against R2 (metadata request and stored hash) | Founder's computer | Backup storage credential: read-only on originals [L3968] |
| 7 | Copy any absent stored copy to the second copy and verify sizes and hashes | Founder's computer, drive | As above |
| 8 | Encrypt the archive with the **public** key; hash it; prepare the descriptor | Founder's computer | Public key only |
| 9 | Register sync; upload the archive, manifest and register export to the backup bucket and the second copy; confirm sizes | Founder's computer, R2 | Read and **write** on the backup bucket; read-only witness key [L3968] |
| 10 | Write the descriptor; the release function in PostgreSQL issues the seal; write the seal and copy both to the status bucket | Founder's computer, Neon, R2 | `backup` role (lease functions); status-bucket write |

**Atomicity.** Creation isn't atomic. Validity depends on "a descriptor that says `complete: true` **and** a seal", issued by PostgreSQL to the current lease holder [L3528]. Partial sets are left unsealed and "never resumed" [L3763].

---

## 4. Backup access and permission analysis

### 4.1 Credential inventory

| Credential | Held by | Scope (as documented) | Can modify or delete originals? | Can modify or delete backups? | Can affect the witness? |
|---|---|---|---|---|---|
| Founder's main Cloudflare sign-in (dashboard) | Founder | The whole main account | **Yes:** can lift any lock rule [V1.0 L3237] | **Yes** | Under D46 (a): **yes, it can lift the witness lock**. Under D46 (c): expected not to; **not demonstrated** (PV-15) [L2981] |
| Deletion session credential (V1.0; removed under R5's deferral) | Founder's computer, for one session | "can... create and delete buckets, edit bucket configuration, and read and write objects, across the account" [L5782] | Yes | Yes: "could be used to delete every bucket in that account: originals, backups and status" [L3933] | Under D46 (a): yes |
| Deployment credential | Founder | "Not known" [L3972]; "allows the Worker to be replaced" [L4003] | Indirectly, through a replaced Worker's bindings | Indirectly | Indirectly: a replaced Worker holds the witness write key |
| Worker R2 binding to originals | Worker | The bucket; "would otherwise permit deletion" [L2767] | Blocked only by the lock | — | — |
| Witness write key | Worker secret | "limited to objects in the register bucket" [L2981]. "What that key could do if the lock were absent is not stated" [L3238] | — | — | **Writes any empty slot** [R5 §4.1] |
| Lock-check read-only credential | Worker secret | "can view bucket configuration and can also read objects in every bucket of the account" [L2691] | Read only | Reads the encrypted archives [L3906] | Reads (a separate witness-account read credential under D46 c) |
| Backup storage credential | Founder's computer (password manager) | Read-only on originals; **read and write on the backup bucket**; a read-only witness key; writes to the status bucket [L3968] | No | Create-only by intent. "An R2 token is scoped to buckets, not to a namespace" [L3968] | Reads |
| `backup` database role | Founder's password manager | `SELECT` on everything; four lease functions [L3358] | No | — | — |
| Migration role | Offline. **CONFLICT:** "the Owner's tool uses it routinely" [AUD R-23]; PROP DAT-4 adds an `owner_tool` role | Owner | Database only | — | Records events through the database |
| Backup private key | Password manager and two offline copies [L3415]. **CONFLICT** with "never placed on any cloud service" [AUD R-31] | Founder | — | Decrypts every backup | — |

### 4.2 Assessment against the principles

| Principle | Assessment |
|---|---|
| **Least privilege** | Partly met inside the database: the `backup` role is narrowly defined [L3358]. **Not met in storage.** R2 tokens can't be limited to a namespace [L3968]. The lock-check credential reads every object in the account [L2691]. The founder's sign-in, and any session credential, reach everything in the main account |
| **Separation of duties** | **Not available.** One person holds every role and credential: "Both sign-ins belong to one person, so this is a reduction of exposure and not independent security" [L2981]; "Separate accounts held by one person are not independent security" [L5838] |
| **Credential isolation** | The witness is isolated only under D46 (c), and that isolation is unproven (PV-15). **R5 recommends D46 (a)**, which places the witness in the main account [R5 §2 item 10] |
| **Independent backup protection** | The R2 backup bucket "sits in the same Cloudflare account as everything else" [L3428]. Independence rests entirely on the founder's computer and drive(s) |
| **Recovery independence** | Recovery needs the founder; their computer or a drive; the offline key; a Cloudflare account (new or existing); a Neon project; and, for any reopening, a provable witness [L3406]. Several of these share failure modes (section 8, scenario 12) |

---

## 5. Backup integrity analysis

| Mechanism | What it protects against | What it does **not** protect against | Status |
|---|---|---|---|
| Manifest derived from the dump [L3443] | A set whose file list doesn't match its dump; a missing or altered original (by hash) | A dump that is itself wrong or forged. The manifest inherits the archive's content, so a forged archive yields a matching manifest | Design CONFIRMED; behaviour UNVERIFIED (prototype P1 to P12 NOT RUN) |
| SHA-256 of archive, encrypted archive and manifest in the descriptor [L3556] | Truncation or corruption after creation; wrong pairing of manifest and archive (P8, case 8) | Substitution of a whole set together with its descriptor. Hashes are only as trustworthy as the descriptor holding them | CONFIRMED design. **Not authentication** |
| Seal issued by PostgreSQL [L3528] | A stale or failed run having its set accepted, **while the database exists** | **Database lost:** "a seal is only an unsigned object, and validity then rests on the content checks of section 17.8 and on the rule that every restore re-applies the register" [L4051] | CONFIRMED weakness (CPB-04) |
| Public-key encryption (`age` or GnuPG) [L3412] | Confidentiality of dumps against anyone without the private key | **Authenticity.** Anyone with the public key can produce a correctly encrypted archive. No signature is described | CONFIRMED. Authenticity NOT ESTABLISHED |
| Create-only per-run namespace [L3530] | One run altering another run's set | A new, forged namespace written by anyone with backup-bucket write access. Deletion or overwrite once the age lock has expired (REV M-3) | PARTIALLY ESTABLISHED; UNVERIFIED (PV-1, PV-B) |
| Bucket lock on the backup bucket (at least 30 days; age lock by prefix under R5) [L3423] | Deletion or overwrite of sets younger than the lock age, by service credentials | Anyone who can edit bucket configuration [L3237]. Sets older than the lock age: "The routine backup credential can blank every set older than 30 days by overwriting" [REV M-3] | PARTIALLY ESTABLISHED; age-lock semantics UNVERIFIED (PV-A) |
| Tombstone checks (deletion markers) [L3508] | Content put back under a deleted key | Not applicable while deletion is deferred (R5) | Design CONFIRMED |
| Restore verification (row counts; documents table; register re-application) [L3405–3406] | Truncated restores; resurrected taken-down content | Altered notice facts inside a forged but internally consistent archive (CPB-04) | UNVERIFIED (not run) |
| Monthly decrypt-and-list check [L3570] | Undetected loss of decryptability | — | **Proposed only [A]**. Not a commitment |
| Restore tests, levels 1 to 3, quarterly [L3606–3617] | Backups that "appear valid but cannot be restored" | — | NOT RUN. "A failed or skipped test means the service is treated as having no backup" [L3617] |
| Exclusion records (R5 §6.7) | An intentional exclusion being confused with a loss | A rollback that removes the record; the next backup then re-includes the file [R5 §6.7 Limits] | Proposed; BX-1 to BX-3 NOT RUN |
| Object versioning | — | — | **Not used.** "R2 keeps no earlier version" [L3916]; no per-object lock [L2767] |

**Duplicates and stale sets:**
- Duplicates are prevented by create-only writes and per-run namespaces (UNVERIFIED).
- Stale sets: a restore chooses "the latest sealed set from the journal" [L3530]. When the journal is lost, the source doesn't say how the latest *authentic* set is identified. That gap is CPB-04.

---

## 6. Backup deletion and destruction analysis

| Question | Answer from the sources | Status |
|---|---|---|
| Who can delete backup copies in R2? | Automatic lifecycle expiry [L3423]. The Owner, through expedited destruction (V1.0 with a lifted lock; PROP DEL-4 with an object-only credential); and the routine tool removing expired sets [R5 V-17] | CONFIRMED |
| Which credentials permit it? | Any credential that can edit the backup bucket's configuration (the founder's sign-in; any account-wide token). Possibly the routine backup credential, for sets older than the lock age (REV M-3; PV-B) | PARTIALLY ESTABLISHED; UNVERIFIED |
| Is deletion reversible? | **No.** "The objects are deleted, not replaced… R2 keeps no earlier version" [L3916] | CONFIRMED |
| Do originals and backups share deletion authority? | **Yes:** both are in the main account. The sign-in and any account-wide credential reach both [L3933] | CONFIRMED |
| Can an emergency or manual deletion affect protected data? | V1.0: yes. "On a compromised computer, during a session, it could be used to delete every bucket in that account" [L3933]; "A person can still type a different command. **Unresolved**" [L5634]. R5 defers deletion and removes break-glass (SIM-1), which removes routine use of the session credential, but **not** the founder's dashboard power | CONFIRMED |
| Can one compromised account delete all copies? | Main account: R2 originals, backups and status, plus the witness under D46 (a). It can't reach the founder's computer or the drives, **unless the compromise is of the founder's computer** (CPB-03) | CONFIRMED |
| Can the witness or status mechanism be manipulated to hide deletion? | The lock check detects lock-rule changes [L1033], but it runs in the same Worker and account. An attacker with account control can change the Worker [L3110]. Whether audit logs record R2 lock changes is "not stated" (V-9). The status bucket is unlocked and API-writable [L3424] | NOT ESTABLISHED that deletion would be detected after an account-level compromise |
| Destruction of restore points by mistake | "an intent that names the wrong sets, once approved and past its delay, destroys restore points for good" [L3926] | CONFIRMED |

**Audit finding R-02** (account-wide deletion credential, with the second copy on the same computer):
- PROP removes the credential from routine use (DEL-2, DEL-5).
- REV H-12 found that break-glass "reintroduces account-wide power and is unbounded".
- R5 defers deletion and removes break-glass (SIM-1).

**Status: the routine deletion credential is resolved under R5, if R5 is adopted. The account-wide power of the main sign-in is not.** And R5's own D46 (a) recommendation places the witness inside that reach (CPB-01).

---

## 7. Recovery analysis

| Question | Documented answer | Tested? |
|---|---|---|
| How does recovery start? | The Owner closes the public-access switch (a Worker secret) before the restore [V1.0 L3691]. The restore tool takes a "recovery" lease [L3721] | No |
| Who can authorise it? | The Owner only. No second-person control exists, and none is possible with one person | — |
| How is the correct backup identified? | "the API finds the latest sealed set from the journal" [L3530]; the restore tool refuses sets without a matching descriptor, seal and file hashes [L3528]. **When the database is lost, the journal is lost**, and the seal is unsigned [L4051] | No |
| How is integrity checked first? | Descriptor hashes compared with the stored files "before anything is restored" [L3658]; P8's five rejection cases | No (P8 NOT RUN) |
| How are stale or compromised backups rejected? | Stale but authentic: by preferring the latest sealed set. Compromised: **NOT ESTABLISHED.** No authenticity check exists that a forger with backup-bucket write access couldn't satisfy (CPB-04) | No |
| Can recovery overwrite valid current data? | The documented restore targets a new project or branch [L3399]. Neon's instant restore "overwrites the branch in place and keeps the previous state as a backup branch" [L3690]. Effect on roles and passwords "not documented" [L3690] | No |
| What if the witness is unavailable? | `REGISTER_UNAVAILABLE`: "No import, no rebuild, no enforcement of new events" [L3103]. Nothing is served until the proof passes [L3406] | No |
| What if the witness is lost? | "nothing can prove the register, so the service stays closed for good, even if the database is intact; no override exists" [L2951]. R5: `BROKEN`, then D44 [R5 §4.2 c] | No |
| What if the founder loses provider-account access? | "If access to the account itself is lost, the provider's support is the only route" [L3885]. Recovery codes are kept offline [L3310]. What the provider does with an unused account, or after admin loss, is "not stated" [L5802] | No |
| Can recovery avoid the compromised credentials? | Under suspected compromise: "Rotate every Worker secret, the deployment credential and every R2 credential. Issue a new witness key" [R5 §4.2 b]. But under D46 (a) the witness is administered by the same main account, so rotation is done by whoever controls that account (REV H-13) | No |

**A documented procedure is not a tested one.** Every recovery path above is documented. **None** has been executed:
- "As of this version, none of it has been run" [L3650];
- "**It has not been run**" (manifest prototype) [L3619].

By V1.0's own rule, the system currently has **no backup** in the sense that matters [L3617].

---

## 8. Failure and attack scenario assessment

| # | Scenario | Preconditions | What the attacker or failure can do | Safeguards that should prevent it | Established? | If they fail | Residual risk |
|---|---|---|---|---|---|---|---|
| 1 | **Backup credential stolen** | Theft of the backup storage credential and/or the `backup` DB password (from the password manager or the founder's computer) | <ul><li>Read the whole database (`backup` role) [L3362];</li><li>write new namespaces to the backup bucket;</li><li>overwrite or delete sets older than the lock age (REV M-3; PV-B);</li><li>write false descriptors to the unlocked status bucket</li></ul> | Create-only namespaces; age lock; seal from PostgreSQL; rotation every six months [L3375] | PARTIALLY ESTABLISHED. Overwrite of older sets is acknowledged by REV M-3. No detection of a stolen backup credential is described | Older R2 sets destroyed; forged sets planted (CPB-04); a full database read; dumps are encrypted, but the `backup` role reads live data directly | **High.** Recovery then rests on the drives (D18 b, OPEN) |
| 2 | **Worker compromised** | Malicious code deployed, or a vulnerability exploited | <ul><li>Write anything into any empty witness slot [R5 §4.1];</li><li>forge a genesis object [R5 §4.2];</li><li>read every object in the account with the lock-check credential [L2691];</li><li>write the status bucket;</li><li>serve wrong content;</li><li>mark events copied without copying [L3031]</li></ul> | Lock on the witness (prevents alteration); C3 read-back; compromise procedure §4.2 (b); "keep tightening, reject loosening" | PARTIALLY ESTABLISHED. "Stage 1 cannot establish the authenticity of events recorded during the suspected window" [R5 §4.2 b]. The repudiated-events list is unsigned | Forged takedowns withhold genuine notices; forged loosenings are repudiated only if noticed; detection depends on the founder | **High** (CPB-07) |
| 3 | **Cloudflare main account compromised** | A stolen sign-in or session, or an account-wide token | Lift every lock; delete the originals, backup and status buckets [L3933]; under D46 (a), delete the witness; replace the Worker [L3110] | 2FA [L3310]; lock check (detection only, and in the attacker's reach); D46 (c) isolation (unproven) | **NOT ESTABLISHED** that any R2 copy survives. The lock check can be disabled by the same attacker | All R2 data lost. Under D46 (a), witness lost: `BROKEN` and forced closure; any restart depends on the OPEN D44 and its eventual approved procedure. Data recovery from the drives and the computer only | **Critical** (CPB-01) |
| 4 | **Backup copy incomplete** | Interrupted run; missing object; privilege gap | Leave a partial set | Seal only on complete success; descriptor `complete: false`; never resume [L3528, L3763]; pre-check of privileges [L3550] | Design CONFIRMED; behaviour UNVERIFIED | A partial set is used only if the checks are wrong | **Low** if implemented as written |
| 5 | **Backup corrupted** | A media fault or tampering after creation | Make a set unusable | Descriptor hashes; size and hash checks; `verify-set --deep`; quarterly restore tests | CONFIRMED design; NOT RUN | An undetected bad set is found at restore time; fall back to an older set | **Medium**, because the monthly decrypt check is only proposed and the tests haven't run |
| 6 | **Founder deletes the wrong objects** | The founder's sign-in or tool | Under V1.0, a deletion session can destroy anything; "A person can still type a different command" [L5634]; "an intent that names the wrong sets... destroys restore points for good" [L3926]. A wrong dashboard click can delete a bucket [L5813, W4] | Delays (24 h or 1 h) [L2820]; the tool refuses to destroy the newest sealed set [L3918]; locks | PARTIALLY ESTABLISHED. The dashboard has no guard beyond locks the founder can lift | Irreversible loss in R2; recovery from the drives | **Medium** (High under V1.0's deletion sessions) |
| 7 | **Malicious actor deletes backup objects** | Account-level access, or a backup credential once the lock age has expired | Delete or blank the R2 sets | Lock (removable by the account holder); lifecycle; drives | PARTIALLY ESTABLISHED | R2 backups gone; recovery from the drives (up to a month old off-site under D18 b) | **High** (CPB-01, CPB-02) |
| 8 | **Witness or status mechanism unavailable** | Provider outage, suspension or lost access | Stop takedowns taking effect; close public serving (after 20 min in V1.0; D39 in R5) [L1028] | Emergency withhold list; D39; caretaker closure (untested) | CONFIRMED as designed fail-closed behaviour | Extended public outage; takedowns depend on the founder (SV-3) | **Medium** (availability, by design) |
| 9 | **Witness holds incorrect or malicious information** | A compromised Worker or witness key; a faulty writer | Forged events in empty slots; spoiled slots; the copying halt | C3 read-back and 412 detection; epoch restart; repudiation list; "A valid hash chain is not proof of authenticity" [R5 §4.2 b] | PARTIALLY ESTABLISHED. Detection only. Forged events stay in the write-once witness "for ever" [REV H-13] | Wrongly withheld notices; recovery workload; possibly `BROKEN` | **High** (CPB-07) |
| 10 | **Founder loses account access** | Lost 2FA device, compromised email, provider suspension | Lose control of the main and/or witness account | Recovery codes offline [L3310]; quarterly sign-in checks [A]; a separate mailbox for the witness account [L5832] | PARTIALLY ESTABLISHED. "provider's support is the only route" [L3885]. The witness sign-in recovery rehearsal (AUD R-03, R-41) is not carried into R5 | Under D46 (a), losing the main account loses the witness: forced closure (`BROKEN`); any restart depends on the OPEN D44 | **High** (CPB-06, CPB-14) |
| 11 | **Backup appears valid but can't be restored** | Tool, version or key problems; Neon-specific restore entries [L3402] | A restore fails when needed | Level-3 restore before release and quarterly [L3614–3615]; monthly decrypt check (proposed) | **NOT ESTABLISHED.** None run | No restorable backup; "treated as having no backup" [L3617] | **High until tested** (CPB-05) |
| 12 | **Same failure hits original and backup** | Main-account compromise or loss (originals and R2 backups together); founder's-computer loss or compromise (local originals, local backups, credentials); home loss (computer and on-site drive) | Destroy several copies at once | D18 (b): two drives, one off-site (OPEN); D46 (c) (unproven); Stage 2 second provider | **NOT ESTABLISHED** for Stage 1 as written in V1.0 (one drive, location unstated). PARTIALLY under R5 D18 (b) | Under V1.0, a computer-plus-account compromise leaves only the drive, if it isn't connected. Under R5, the off-site drive, up to a month old | **High** (CPB-01, CPB-03) |

---

## 9. Existing audit findings — resolution check

Statuses reflect the quoted source text only. "Resolved" means resolved on paper; nothing is tested.

| Audit finding (severity) | Concern | V1.0 | PROP | REV | R5 (OPEN recommendations) | Resolution status in this review |
|---|---|---|---|---|---|---|
| **R-02** (Critical) | Account-wide deletion credential; second copy on the same computer | The issue as found | Removed from routine use (DEL-2, DEL-5); break-glass optional | H-12: break-glass "reintroduces account-wide power and is unbounded"; "Abandon" | Deletion deferred; break-glass removed (SIM-1) | **Partly resolved.** The routine credential is gone under R5. **The same-computer half remains** (CPB-03), and the main sign-in's account-wide power remains (CPB-01) |
| **R-04** (High) | Complex manual deletion, done rarely, tool not built | As found | Shortened (DEL-2, DEL-3) | Partly; H-7 | Deferred | **Deferred, not resolved.** Returns if deletion is built (R5 §6.5 item 4) |
| **R-05** (High) | Database step before storage checks | As found | Reordered (DEL-3) | H-6: status model not re-sequenced | Deferred; H-6 fix to apply if built | **Deferred** |
| **R-06** (High) | Backup and deletion ordering (P11 deadlock) | As found | P11 removed; exits defined | H-5: a 409 leaves the lease "held for ever, so S9 blocks backups" | Deferred | **Deferred. REV H-5 defect unresolved** if deletion is built |
| **R-25** (Medium) | A stuck deletion blocks backups | As found | Phase events queued | H-5 | Not mentioned | **Deferred** |
| **R-14** (High) | Restore tests leave plain scratch copies | As found | DEL-4: delete scratch copies and log them | Not mentioned | **Not found** | **Unresolved in R5.** PROP's fix isn't carried into R5 (CPB-15) |
| **R-15** (High) | Daily and monthly sets indistinguishable; drive expiry undefined | As found | DEL-4: `weekly/` and `monthly/` prefixes; the tool rotates the drives | M-3: self-contained sets; overwrite risk | "age locks by prefix (V-17)"; "the tool removing expired sets" | **Partly resolved; CONFLICT** across the three texts (CPB-12) |
| **R-20** (Medium) | Residual copies; overwriting media isn't erasure | As found | DEL-4 | H-6 | Residual locations listed (§6.5); D50 OPEN | **Partly resolved.** Residual copies are acknowledged, not reduced |
| **R-01** (Critical) | One bad write closes the service for good; witness key compromise | As found | REG-2, REG-7 | H-2, C-1, C-2, H-13 | SIM-3 epochs; §4.2 (b) compromise procedure; unproven | **Partly resolved on paper. Unproven**; needs a human review (R5 §2 item 5) |
| **R-07** (High) | An API fault is indistinguishable from witness truncation | As found | REG-3 | H-1 | Exit narrowed; V-9 unverified | **Partly resolved** (CPB-08) |
| **Limit 3** (no ID) | Truncation plus a matching rollback is undetectable | Stated as a limit | Widened by up to a week | Not addressed | RB-4: "Cannot be detected; no guarantee"; wider than V1.0 | **Unresolved, and worsened by the simplification** (CPB-09) |
| **R-16** (High) | The "second witness" isn't independent | As found | Hedged | H-7 | Stated | **Resolved as documentation** |
| **R-17** (High) | Isolation stated as fact | As found | Hedged | H-1 | Hedged for D46 (a) | **Resolved as documentation**; isolation itself unproven (PV-15) |
| **R-03** (Critical) | Witness account and sign-in are a permanent single point of failure | As found | REG-6 restart; sign-in rehearsal if D46 (c) | M-15, M-4 | D44 (b1) restart recommended (OPEN); sign-in recovery not mentioned | **Partly resolved.** A restart path exists on paper (OPEN). Under D46 (a) the single point of failure moves into the main account (CPB-06) |
| **R-41** (Medium) | Isolation tests miss the deployment credential, membership changes and recovery | As found | DOC-10, if D46 (c) | Run PV-15 and PV-16 unconditionally | "Yes, under D46 (a)": tests only if D46 (c) | **Unresolved under R5** (CPB-14) |
| **R-30** (Medium) | All off-provider copies on one computer | As found | OPR-8: two drives, one off-site; DAT-1 rows | Kept; M-3 caveat | D18 (b) recommended, **OPEN** | **Unresolved until D18 is decided** (CPB-03) |
| **R-31** (Medium) | Backup key both "never in cloud" and in the password manager | As found | DAT-6: offline only | Kept | D53 OPEN; password-manager single point of failure not carried | **Unresolved; CONFLICT stands** (CPB-13) |
| **R-12** (High) | A witness outage closes the service; alerts go to one person | As found | OPR-4; D39 | H-8 | D39 (OPEN); closure mechanism BLOCKED | **Partly resolved** (availability by design) |

---

## 10. New security findings

### Summary table

| ID | Title | Severity | Evidence status | Type |
|---|---|---|---|---|
| CPB-01 | One main-account compromise or mistake can destroy every R2 copy, and the witness under D46 (a) | **Critical** | CONFIRMED (isolation under D46 c: UNVERIFIED) | Architectural weakness |
| CPB-02 | The routine backup credential can overwrite or delete R2 sets older than the lock age | **High** | PARTIALLY ESTABLISHED; UNVERIFIED (PV-B) | Architectural weakness |
| CPB-03 | The founder's computer is the convergence point for credentials, the second copy and coordination | **High** | CONFIRMED | Architectural weakness |
| CPB-04 | Backup authenticity isn't established when the database is lost (unsigned seal; encryption without signature) | **High** | NOT ESTABLISHED | Architectural weakness |
| CPB-05 | No backup or restore has ever been run; recovery is unproven end to end | **High** | UNVERIFIED | Verification gap |
| CPB-06 | Witness loss forces closure under the current proposed rules; any restart depends on the OPEN D44; under D46 (a) the witness shares the main account's fate | **High** | CONFIRMED | Architectural weakness and an OPEN decision |
| CPB-07 | A compromised Worker can forge register events and read every object in the account | **High** | CONFIRMED | Architectural weakness, acknowledged |
| CPB-08 | The copy is asserted by the Worker; the database can't verify it | **Medium** | CONFIRMED | Architectural weakness |
| CPB-09 | Truncation plus a matching rollback is undetectable, and the window is widened by R5 | **Medium** | CONFIRMED | Architectural weakness, acknowledged |
| CPB-10 | Lock protection is detection-only and runs inside the attacker's reach | **Medium** | CONFIRMED | Architectural weakness |
| CPB-11 | The unlocked, API-writable status bucket holds set descriptors and seals | **Medium** | PARTIALLY ESTABLISHED | Architectural weakness |
| CPB-12 | Backup retention and expiry are defined inconsistently, and expiry depends on unverified provider rules | **Medium** | CONFLICT; UNVERIFIED (PV-C, PV-D) | Documentation gap |
| CPB-13 | Backup private key location is contradictory, and its loss destroys all backups | **Medium** | CONFLICT | Documentation gap |
| CPB-14 | Account-access recovery isn't defined or rehearsed under R5's recommendation | **Medium** | NOT ESTABLISHED | Documentation gap |
| CPB-15 | Withheld personal-data documents persist in every backup location; scratch-copy clean-up isn't carried into R5 | **Medium** | CONFIRMED | Architectural weakness and documentation gap |
| CPB-16 | Recovery-point protection depends on manual founder discipline | **Medium** | CONFIRMED | Operational weakness |
| CPB-17 | In-place restore and restore authorisation are under-specified | **Low** | PARTIALLY ESTABLISHED | Documentation gap |
| CPB-18 | R5 miscounts V1.0's backup acceptance cases | **Informational** | CONFLICT | Documentation gap |

**Count by severity:** Critical 1; High 6; Medium 9; Low 1; Informational 1.

---

### CPB-01 — One main-account compromise or mistake can destroy every R2 copy, and the witness under D46 (a)

| Field | Content |
|---|---|
| Severity | **Critical** |
| Architecture | V1.0 §17.8 (L3423, L3428), §17.10 (L3933), §16.13 (L3237), §25.9 (L5809, W0); R5 §2 item 10 |
| Audit | R-02, R-03, R-16 |
| Evidence | CONFIRMED. "On a compromised computer, during a session, it could be used to delete every bucket in that account: originals, backups and status" [L3933]. "The lock can be lifted only by someone who can edit the bucket's configuration, a permission that covers the whole of the account" [L3237]. "The R2 backup bucket sits in the same Cloudflare account as everything else" [L3428]. W0: "The session credential, or a hijacked session of the main sign-in, can lift the witness's lock or delete its bucket" [L5809]. R5 recommends "One witness, kept in the main account (D42 A, D46 a)" [R5 §2 item 10] |
| Failure scenario | An attacker obtains the founder's main sign-in or session, or the founder errs in the dashboard. They lift the lock rules and delete the originals, backup, status and (under D46 a) witness buckets |
| Security impact | Every R2 copy is lost at once. Under D46 (a) the witness goes too, so the register "cannot be proven" and the service is forced into closure (`BROKEN`). Any restart depends on the OPEN D44 (CPB-06). Originals survive only in the founder's local folder |
| Existing safeguard | Bucket locks; 2FA; the lock check; R5 deferral removing routine session credentials |
| Why insufficient | Locks are "a control against accident and faulty code, not against the account holder" [L3212]. The lock check runs in the same account and Worker the attacker controls. Deferral removes the session credential but **not** the dashboard sign-in's power. D46 (c) isolation is unproven (PV-15) and is not R5's recommendation |
| Recommendation | A founder decision on D46 made **with this scenario stated**: (a) accepts that one account compromise ends the witness; (c) moves it out, pending PV-15. Treat the off-account copies (computer and drives) as the only survivors of this scenario, and decide D18 with that in mind (CPB-03). Consider keeping the backup bucket's content off the main account entirely (AUD C.3 option 6) |
| Changes a founder decision? | It affects the **OPEN** recommendations for D46 and D42, and possibly D18. No DECIDED decision changes |

### CPB-02 — The routine backup credential can overwrite or delete R2 sets older than the lock age

| Field | Content |
|---|---|
| Severity | **High** |
| Architecture | V1.0 §17.10 (L3968); §17.8 (L3423); R5 V-17 |
| Audit or review | AUD R-15; REV M-3 |
| Evidence | PARTIALLY ESTABLISHED; UNVERIFIED. The credential has "read and write on the backup bucket… An R2 token is scoped to buckets, not to a namespace" [L3968]. REV M-3: "The routine backup credential can blank every set older than 30 days by overwriting, whether or not it can delete". R5 V-17 relies on "the tool removing expired sets", which requires a removal-capable routine credential |
| Failure scenario | The backup credential, kept on the founder's computer, is stolen or misused. Every set older than the age lock is blanked or deleted |
| Security impact | Only roughly the newest 30 days of R2 sets survive. Monthly sets, the long-term restore points, are destroyed |
| Existing safeguard | Age lock; create-only intent; the drives |
| Why insufficient | "Create-only" is a property of the tool, not of the credential. The age lock protects young sets only. Whether an object-level credential can delete is UNVERIFIED (PV-B) |
| Recommendation | State the overwrite risk unconditionally (as REV M-3 asks). Separate the expiry duty from the routine write credential, or rely on provider lifecycle only if PV-C and PV-D pass. Treat the off-site drive as the protection for long-term sets |
| Changes a founder decision? | It bears on the OPEN D24 and D18. No DECIDED decision |

### CPB-03 — The founder's computer is the convergence point for credentials, the second copy and coordination

| Field | Content |
|---|---|
| Severity | **High** |
| Architecture | V1.0 §17.8 (L3345, L3368, L3425, L3436); §17.10 (L3951, L3956, L4003); R5 D18, D50 |
| Audit | R-02 (second half), R-30 |
| Evidence | CONFIRMED. Dumps run "from the founder's computer"; the `backup` credential is in the password manager; the second copy is "The founder's computer and a removable drive"; "Every uploaded original is also kept in a folder on the founder's computer"; M4 coordination rests on "The operating system of that one computer [A][T]"; "The drive is attached to one computer" [L3956]; a computer compromise during a session "can destroy anything in the account's storage" [L4003] |
| Failure scenario | Malware on the founder's computer reads the password manager, takes the `backup` role password, the backup storage credential and the deployment credential, and deletes or encrypts the local backups and any attached drive. A fire or theft at home removes the computer and any on-site drive |
| Security impact | The "independent location for backups" [L3428] and the attacker's foothold are the same machine. Combined with CPB-01 (the account reachable from the same machine's credentials), all copies can fall to one compromise |
| Existing safeguard | Encryption of dumps; D18 (b): two drives, one off-site (OPEN); D50 whole-disk encryption (OPEN) |
| Why insufficient | V1.0 defines one drive with no stated location. D18 (b) is OPEN, and its off-site copy "can be up to a month old" [R5 D18]. Whole-disk encryption protects a lost device, not a running compromised one |
| Recommendation | Decide D18 (the off-site drive, kept disconnected). Decide D50. Record a "computer compromised" recovery row (PROP DAT-1) in the architecture. Consider whether the backup storage credential should be held only during runs |
| Changes a founder decision? | It affects the OPEN D18, D50 and D53 |

### CPB-04 — Backup authenticity isn't established when the database is lost

| Field | Content |
|---|---|
| Severity | **High** |
| Architecture | V1.0 §17.8 (L3412–3414, L3528, L3530); §17.10 (L4051) |
| Audit | None found (new) |
| Evidence | NOT ESTABLISHED. "if the database is lost, a seal is only an unsigned object, and validity then rests on the content checks of section 17.8 and on the rule that every restore re-applies the register" [L4051]. Encryption is public-key: "A machine that holds only the public key can create backups" [L3414]. No signature over descriptors or archives is described anywhere in the sections read |
| Failure scenario | An attacker with backup-bucket write access (a stolen backup credential, CPB-02) or access to a drive places a new namespace. It holds a doctored dump (altered notice facts, altered verification records) encrypted with the public key, a manifest derived from it, a descriptor and a "seal". After a Neon loss, the founder restores the newest-looking set |
| Security impact | Manipulated published facts are restored and served after register re-application. Register re-application stops taken-down content coming back, but it doesn't detect altered facts. The manifest check passes, because it is derived from the same forged archive |
| Existing safeguard | Descriptor hashes; create-only namespaces; register re-application; the restore tool's checks |
| Why insufficient | Hashes prove internal consistency, not origin. The journal that issues seals is the very thing that is lost |
| Recommendation | **For further design only; not an approved architecture decision. Nothing here has been implemented or tested.**<ul><li>**Encryption is not authenticity.** Encrypting a backup with the public key keeps it confidential. It doesn't prove that the backup, or its manifest, was made by the founder's genuine backup run: anyone holding the public key can produce a correctly encrypted archive.</li><li>**A dedicated signing key could be considered.** It would be a digital-signing key used only to sign each set's descriptor (which carries the hashes of the archive, the encrypted archive and the manifest). It would be **separate from the backup-encryption key pair**.</li><li>**The private signing key would need protection separate from the backup storage and from the ordinary backup credentials.** If it sat on the same machine, in the same password-manager entry or in the same bucket as the backups or the backup storage credential, one compromise could forge both the set and its signature.</li><li>**The public verification key must remain available during recovery**, including after loss of the database, the main Cloudflare account or the founder's computer. That means copies in places that survive those losses.</li><li>**Procedures would need to be designed** for loss of the signing key, its compromise (including how sets signed by a compromised key are treated), its rotation (and how older sets stay verifiable), and its recovery.</li><li>**Alternative: an independently maintained off-band record of each sealed set's descriptor hash**, which the restore tool must match. It verifies only if it is kept apart from the backups. **It must not be stored only alongside the backup it is meant to verify** (for example, only in the same bucket, on the same drive or in the same set), because whoever can replace the backup could then replace the record too.</li></ul>Which approach, if any, is adopted is a founder decision for the correction pass |
| Changes a founder decision? | No existing decision. It would be a **new design decision** for the correction pass |

### CPB-05 — No backup or restore has ever been run

| Field | Content |
|---|---|
| Severity | **High** (verification gap) |
| Architecture | V1.0 §17.8 (L3338, L3394, L3619, L3650, L3617); R5 §9 V-10, V-11 |
| Evidence | UNVERIFIED. "No backup has been taken and no restore has been performed" [L3338]; "A failed or skipped test means the service is treated as having no backup until the test passes" [L3617] |
| Failure scenario | A real incident occurs before the level-3 restore has passed. Tool, version or Neon restore problems surface for the first time |
| Security impact | Recovery fails or overruns the RTO. Untested restores can also silently drop grants and triggers (V1.0 restore step 7 warns of this) |
| Existing safeguard | Release gate: level 3 before public release; quarterly thereafter [L3614–3615] |
| Why insufficient | The gate is correct but not yet met. The monthly decrypt check is only "(proposed) [A]" [L3570] |
| Recommendation | Keep the release gate. Make the monthly decrypt-and-list check a commitment, not a proposal. Add BX-1 to BX-3 to the acceptance run |
| Changes a founder decision? | No |

### CPB-06 — Witness loss forces closure under the current proposed rules; any restart depends on the OPEN D44; under D46 (a) the witness shares the main account's fate

| Field | Content |
|---|---|
| Severity | **High** |
| Architecture | V1.0 §16.13 (L2951, L3242), §17.9 (L3680, L3692), L5835; R5 §4.2 (c), D44 |
| Audit | R-03 (Critical) |
| Evidence | CONFIRMED that witness loss forces closure under the proposed rules. Version 1.0's rule: "nothing can prove the register, so the service stays closed for good, even if the database is intact; no override exists" [L2951]. R5's proposed rule: "Permanently lost… `BROKEN`, closed. Completeness cannot be proven", with D44 as the route onward [R5 §4.2 c]. Under D46 (a) the witness is "lost with the main account" [R5 D42 consequences]. **Whether and how the service could restart is not established:** it depends on D44, which is OPEN, and on a recovery procedure not yet approved |
| Failure scenario | The main account is suspended, lost or compromised (CPB-01, CPB-14) |
| Security impact | The public service is forced into closure (`BROKEN`). **Permanent closure is not an established outcome.** It would follow only if D44 provides no restart, as Version 1.0's original rule does. If D44 adopts a restart such as (b1), service could resume only under that decision's eventual approved procedure. Even then, the restart can't guarantee that every past takedown is honoured: "When every surviving record of an item or event has been lost, a complete historical inventory cannot be reconstructed" [R5 §4.2 c] |
| Existing safeguard | The D44 restart options (OPEN; none approved); the proposed withheld inventory built from a union of sources |
| Why insufficient | Closure is certain under the proposed rules; recovery isn't defined until D44 is decided and its procedure approved. Under D46 (a), witness survival is tied to the same account as everything else |
| Recommendation | Decide D42, D44 and D46 together (as AUD and REV M-4 ask), with the consequence of main-account loss written into the decision record. D44 stays OPEN until then |
| Changes a founder decision? | It affects the OPEN D42, D44 and D46 |

### CPB-07 — A compromised Worker can forge register events and read every object in the account

| Field | Content |
|---|---|
| Severity | **High** |
| Architecture | R5 §4.1 ("What the restriction does not remove"), §4.2 (b); V1.0 §16.7 (L2691), §17.10 (L3906) |
| Audit or review | R-01; REV H-13, C-1 |
| Evidence | CONFIRMED. "A compromised Worker holds the witness key and can write anything into any empty slot" [R5 §4.1]. "The genesis object is written by the Worker. A compromised key can forge it" [R5 §4.2]. The lock-check credential "can also read objects in every bucket of the account" [L2691]; "accepted here as the price of detection" [L3906]. The repudiated-events list "is unsigned in Stage 1" [R5 §4.2 b] |
| Failure scenario | A compromised Worker writes forged takedowns, or forged reversals of takedowns, into empty slots. It reads withheld originals and encrypted backups |
| Security impact | Forged events persist in the write-once witness. Genuine notices are withheld. Forged loosenings take effect until noticed. Withheld documents in the originals bucket (unencrypted) can be read. The Worker binding already reads originals to serve them, so this exposure isn't new to the lock-check credential |
| Existing safeguard | The "keep tightening, reject loosening" rule; the compromise procedure; the epoch restart |
| Why insufficient | Detection depends on the founder noticing. Authenticity "cannot" be established for the window. The list is unsigned |
| Recommendation | The human security review of the epoch design and the compromise procedure (R5 §9). Consider signing the repudiated list (REV H-13). Consider narrowing the lock-check credential if a narrower read permission is documented (UNVERIFIED) |
| Changes a founder decision? | No DECIDED decision. It is linked to UQ-03 |

### CPB-08 — The copy is asserted by the Worker; the database can't verify it

| Field | Content |
|---|---|
| Severity | **Medium** |
| Architecture | V1.0 §16.13 (L3031, L3146); R5 §5.1 |
| Audit | R-07 |
| Evidence | CONFIRMED. "The database cannot see the witness. That the copy exists is therefore asserted by the API Worker"; the database "cannot check that the read took place" [L3031] |
| Failure scenario | A faulty or compromised API marks events copied that never reached the witness. It is indistinguishable from witness truncation |
| Security impact | False assurance that takedowns are protected. Ends in `BROKEN` when discovered |
| Existing safeguard | The periodic register check (lists the witness); R5's narrowed exit |
| Why insufficient | Detection runs in the same Worker. The exit depends on V-9 (UNVERIFIED) or tool-recorded heads |
| Recommendation | Have the founder's tool, which is outside the Worker, verify witness contents against the database at each backup run (it already holds a read-only witness key [L3968]), and record the result in the backup set. The limits stated under CPB-10 apply: this reduces dependence on the Worker but isn't independent of the founder's computer |
| Changes a founder decision? | No |

### CPB-09 — Truncation plus a matching rollback is undetectable, and the window is widened by R5

| Field | Content |
|---|---|
| Severity | **Medium** |
| Architecture | V1.0 limit 3; R5 RB-4 and the checkpoint removal |
| Audit | Limit 3 (AUD C.2) |
| Evidence | CONFIRMED. "Without checkpoints, a truncation of the witness after the last backup run, together with a matching rollback, is not detected (RB-4). That is a consequence of this plan's design, which goes further than Version 1.0's limit 3" [R5] |
| Failure scenario | An account-level attacker removes the latest witness events and rolls the database back to match |
| Security impact | Takedowns made since the last backup run silently cease to exist |
| Existing safeguard | Tool-recorded heads at backup runs |
| Why insufficient | The gap equals the backup interval (about 3 days under D24 b; longer if a run is missed) |
| Recommendation | Record the witness head off-account more often than backups (for example at each publishing session), or accept the residual risk explicitly under the OPEN D24. No D24 decision is made here.<br>**Who records it:** the **founder's tool, not the API Worker**. Worker-written evidence isn't independent of the Worker (PROP L286; REV H-1). The record should be kept **outside the Worker and outside the main Cloudflare account**.<br>**Limits:** this reduces reliance on the Worker's own assertions. If the tool and the record are on the same founder computer, it is **not an independent security boundary**: a compromise of that computer can reach both (CPB-03, CPB-10) |
| Changes a founder decision? | It bears on the OPEN D24 |

### CPB-10 — Lock protection is detection-only and runs inside the attacker's reach

| Field | Content |
|---|---|
| Severity | **Medium** |
| Architecture | V1.0 §7.6 (L1033), §16.13 (L3237), §25 (L5599) |
| Evidence | CONFIRMED. "Detection only: nothing repairs a lock automatically" [L1033]; "The scheduled lock check detects a change to the rule; it does not prevent one" [L3237]; lock configuration "replaced as a whole by one request… neither the command-line tool nor the REST interface shows any condition, version or expected-state check" [L5599] |
| Failure scenario | Lock rules are removed by an account-level actor, who also alters the Worker or its schedule |
| Security impact | No alarm, or a delayed one. Alarms reach only the founder [L3902] |
| Existing safeguard | The scheduled lock check; the uptime-monitor alarm address |
| Why insufficient | The check and the alarm path depend on the Worker in the same account |
| Recommendation | Consider a check outside the Worker: the founder's tool reads the witness and the lock rules at each backup run with its own read credential, and the result is recorded in the set. Decide whether audit logs (V-9) are relied on.<br>**Limits of this measure:**<ul><li>It **may reduce dependence on the Worker's own assertions** (CPB-08) and on a check that runs inside the Worker.</li><li>If the tool runs on the **same founder computer** that holds the other credentials, it is **not independent of a compromise of that computer** (CPB-03).</li><li>It **does not solve the shared-account or shared-credential risks** (CPB-01). Someone controlling the main account, or the credentials on that computer, can still change locks and data.</li><li>It is **a detection aid, not an independent security boundary**, and should not be described as one</li></ul> |
| Changes a founder decision? | No |

### CPB-11 — The unlocked, API-writable status bucket holds set descriptors and seals

| Field | Content |
|---|---|
| Severity | **Medium** |
| Architecture | V1.0 §17.8 (L3424, L3530, L3560), §17.10 (L3968); R5 §4 |
| Evidence | PARTIALLY ESTABLISHED. "The API can read and write it… a wrong entry here can keep the service closed and cannot open it" [L3424]; the backup credential "writes descriptors and seals to the status bucket, which is not locked" [L3968] |
| Failure scenario | A compromised Worker or backup credential writes false descriptors or deletes status objects |
| Security impact | The dashboard shows a wrong backup status; stop rule S7 is misled; the service may be kept closed (denial of service) |
| Existing safeguard | Validity is defined by the journal while the database exists |
| Why insufficient | When the database is lost, the status bucket is one of the few places the descriptors survive, and it is unlocked |
| Recommendation | Never treat status-bucket objects as evidence of validity (consistent with R5 SIM-6). Keep the authoritative copy of each descriptor hash off-account (CPB-04) |
| Changes a founder decision? | No |

### CPB-12 — Backup retention and expiry are defined inconsistently

| Field | Content |
|---|---|
| Severity | **Medium** |
| Architecture | V1.0 L3345, L3423; PROP DEL-4; R5 §4, V-17, D24 |
| Audit or review | R-15; REV M-3 |
| Evidence | CONFLICT; UNVERIFIED. V1.0: "30 daily and 12 monthly copies", with one lock of at least 30 days and a lifecycle rule. PROP DEL-4: `weekly/` and `monthly/` prefixes, with "Whether lifecycle rules take a prefix is not stated". R5: "age locks by prefix (V-17)"; "Yes, with the tool removing expired sets". R5 D24 (b): a backup after each publishing day, not daily |
| Failure scenario | Long-term sets expire with the short-term rule, or the tool's manual expiry deletes the wrong sets |
| Security impact | Loss of restore points; and a removal-capable routine credential (CPB-02) |
| Existing safeguard | The tool refuses to remove the newest sealed set [L3918] |
| Why insufficient | Three texts specify three mechanisms. PV-C and PV-D are NOT RUN |
| Recommendation | One retention specification in Version 1.1 per location (R2, both drives), after PV-C and PV-D or with tool expiry and a separate credential |
| Changes a founder decision? | It bears on the OPEN D24 |

### CPB-13 — The backup private key location is contradictory, and its loss destroys all backups

| Field | Content |
|---|---|
| Severity | **Medium** |
| Architecture | V1.0 L3415, L3695; R5 D53 |
| Audit | R-31 |
| Evidence | CONFLICT. "The private key is kept in the founder's password manager and in two offline copies. It is never placed on any cloud service" [L3415]; the audit notes the password manager "may sync to one" [AUD R-31]. "Backup private key lost: No recovery of existing backups" [L3695]. D53 is OPEN |
| Failure scenario | A password-manager compromise exposes the key, and therefore every dump. Or loss of all copies makes every backup useless |
| Security impact | Loss of confidentiality of all backups, or loss of all backups |
| Existing safeguard | Two offline copies (locations not stated) |
| Why insufficient | The contradiction is unresolved. Where the offline copies are kept is not stated |
| Recommendation | Decide D53 (PROP DAT-6: offline only, two places, neither with the off-site drive). List the password manager as a single point of failure |
| Changes a founder decision? | It affects the OPEN D53 |

### CPB-14 — Account-access recovery isn't defined or rehearsed under R5's recommendation

| Field | Content |
|---|---|
| Severity | **Medium** |
| Architecture | V1.0 L3310, L3885, L5802, L5832; R5 V-8 |
| Audit | R-03, R-41; AUD C.1 (mailbox recovery chain, second factors on one phone, shared payment card) |
| Evidence | NOT ESTABLISHED. "If access to the account itself is lost, the provider's support is the only route" [L3885]. "What happens to an account that is not used, and what recovery exists if the only administrator… loses access" is not stated [L5802]. The witness sign-in recovery rehearsal (PROP DOC-10) applies only "If D46 option (c) is kept" |
| Failure scenario | The founder's 2FA device and email are lost or compromised together |
| Security impact | Under D46 (a), loss of the main account means loss of the witness and of every R2 copy (CPB-01, CPB-06) |
| Existing safeguard | Offline recovery codes; quarterly sign-in checks [A] |
| Why insufficient | No documented recovery chain for the mailbox, the 2FA devices or the payment method |
| Recommendation | Document the recovery chain (mailbox, second factors, payment card) and rehearse recovery on the staging account (Decision 2 keeps that account) |
| Changes a founder decision? | No. It would add a task for the staging account |

### CPB-15 — Withheld personal-data documents persist in every backup location; scratch-copy clean-up isn't carried into R5

| Field | Content |
|---|---|
| Severity | **Medium** |
| Architecture | R5 §6.5, §6.7, D50; V1.0 §17.8 |
| Audit | R-14, R-20 |
| Evidence | CONFIRMED. Under deferral, a withheld document remains in "every new encrypted backup set, on R2 and on both drives, for as long as the document is held"; the founder's local folder; Neon history; computer backups [R5 §6.5]. PROP DEL-4's clean-up of scratch databases, buckets and plain dumps after restore tests (R-14) was **not found** in R5 |
| Failure scenario | A restore test leaves a plain dump or scratch bucket holding a withheld personal-data document. A drive is lost |
| Security impact | Personal data is exposed outside the protected stores. This has legal implications (D14) |
| Existing safeguard | Dump encryption; D50 (OPEN) |
| Why insufficient | Plain scratch copies aren't encrypted. The local originals folder is plain [PROP DEL-4 table] |
| Recommendation | Carry PROP DEL-4's scratch clean-up into the correction pass. Decide D50 |
| Changes a founder decision? | It affects the OPEN D50 |

### CPB-16 — Recovery-point protection depends on manual founder discipline

| Field | Content |
|---|---|
| Severity | **Medium** |
| Architecture | V1.0 L3602, L4679 (risk 26); R5 D24 |
| Evidence | CONFIRMED. On losing Cloudflare: "Files not yet in the second copy are missing: none while backups are manual, provided the local folder was kept up to date at each upload" [L3602]. "Stage 1 backups depend on the founder running them by hand" (risk 26). D24 (b): "a missed run is noticed only through stop rule S7" |
| Failure scenario | The founder skips runs or forgets the local folder during a busy week |
| Security impact | A larger data loss than the stated RPO; unrecoverable originals |
| Existing safeguard | Stop rule S7 at 4 days [A]; reminders |
| Why insufficient | Detection is after the fact. One person |
| Recommendation | Make the local-folder copy part of the upload procedure in the founder's tool, not a separate step |
| Changes a founder decision? | It bears on the OPEN D24 |

### CPB-17 — In-place restore and restore authorisation are under-specified

| Field | Content |
|---|---|
| Severity | **Low** |
| Architecture | V1.0 §17.9 (L3690, L3691); §17.8 restore steps |
| Evidence | PARTIALLY ESTABLISHED. Neon's instant restore "overwrites the branch in place"; the effect on roles and passwords is "not documented" [L3690]. Starting a restore needs only the Owner closing the switch |
| Failure scenario | An in-place restore is used under pressure without first branching, and roles or passwords change unexpectedly |
| Security impact | Loss of the current valid state (mitigated by Neon's backup branch, UNVERIFIED); access disruption |
| Existing safeguard | Case 17 of the acceptance test; "create a branch from the earlier moment first" [L3690] |
| Why insufficient | It is advice, not a required step |
| Recommendation | Make "branch first" a mandatory step in the restore runbook |
| Changes a founder decision? | No |

### CPB-18 — R5 miscounts V1.0's backup acceptance cases

| Field | Content |
|---|---|
| Severity | **Informational** |
| Evidence | CONFLICT. R5 §6.7: "Version 1.0's twelve backup acceptance cases do not cover exclusions". V1.0 lists **18** acceptance cases (17 mandatory) [L3652–3671]. The **twelve** are the prototype steps P1 to P12 [L3635–3646] |
| Impact | A risk of mis-scoping the correction pass |
| Recommendation | Correct the reference in the next revision of R5 or Version 1.1 |
| Changes a founder decision? | No |

---

## 11. Recommended corrections and founder decisions

These are recommendations only; none is implemented. "OPEN" decisions remain OPEN.

| # | Recommendation | Findings | Kind | Affects |
|---|---|---|---|---|
| RC-1 | Decide D46 with the main-account-compromise and main-account-loss consequences written into the decision record. Decide D42 and D44 together with it | CPB-01, CPB-06 | Founder decision | OPEN D42, D44, D46 |
| RC-2 | Decide D18 with an off-site, normally disconnected drive. Treat it as the only copy that survives CPB-01 combined with CPB-03 | CPB-01, CPB-02, CPB-03 | Founder decision | OPEN D18 |
| RC-3 | Decide D50 (whole-disk encryption) and D53 (key kept offline only), and resolve the R-31 contradiction | CPB-03, CPB-13, CPB-15 | Founder decision | OPEN D50, D53 |
| RC-4 | Design backup-set authenticity, as distinct from encryption. Options for further design (not decided, not implemented): a dedicated signing key, separate from the encryption key and protected apart from the backups and the backup credentials, with the public verification key kept available for recovery and procedures for loss, compromise, rotation and recovery; or an independently maintained off-band record of each sealed descriptor hash, never stored only alongside the backup it verifies. The restore tool would require a match (CPB-04) | CPB-04, CPB-11 | Design correction (new) | Correction pass |
| RC-5 | Separate the removal of expired sets from the routine write credential, or prove the lifecycle and lock interaction (PV-C, PV-D). State the M-3 overwrite risk unconditionally | CPB-02, CPB-12 | Design correction | D24 (OPEN); PV-C and PV-D (CONDITIONAL under UQ-04) |
| RC-6 | Consider having the founder's tool verify the witness against the database, and read lock rules, at each backup run, outside the Worker. Record the results in the set. This may reduce dependence on Worker assertions. It is not independent of a compromise of the founder's computer, doesn't address the shared-account or shared-credential risks, and is not an independent security boundary (CPB-10) | CPB-08, CPB-10 | Design correction | Correction pass |
| RC-7 | Record the witness head off-account more often than backups, or accept the RB-4 window explicitly with D24. The recording is made by the founder's tool, not the Worker, and kept outside the Worker and the main account; it isn't an independent boundary if it sits on the founder's computer (CPB-09) | CPB-09 | Founder decision or design | OPEN D24 |
| RC-8 | Make the monthly decrypt-and-list check a commitment. Keep the level-3 restore release gate. Add BX-1 to BX-3 | CPB-05 | Procedure | None |
| RC-9 | Carry PROP DEL-4's scratch-copy clean-up and the "branch first" restore step into the correction pass | CPB-15, CPB-17 | Documentation | None |
| RC-10 | Document and rehearse account-access recovery (mailbox, second factors, payment card) on the staging account | CPB-14 | Procedure | UQ-04 (staging account kept, Decision 2) |
| RC-11 | Fold the local originals copy into the upload procedure of the founder's tool | CPB-16 | Design | None |
| RC-12 | Correct R5 §6.7's "twelve acceptance cases" | CPB-18 | Documentation | None |
| RC-13 | Submit the copy path, the epoch design and the compromise procedure to the human security review required by R5 §9 and §11 item 5 | CPB-07, CPB-08 | Process | UQ-03 (OPEN) |

---

## 12. Unresolved questions

1. **D46:** do you accept that, under option (a), one main-account compromise or loss ends the witness and every R2 copy (CPB-01, CPB-06)? (OPEN)
2. **D18:** will one drive be kept off-site and normally disconnected, and how old may it be? (OPEN)
3. **Backup authenticity:** should backup sets be signed, or their descriptor hashes recorded off-band (CPB-04)? (OPEN; new)
4. **Retention:** which single mechanism keeps and expires daily or weekly and monthly sets in R2 and on each drive, and which credential performs expiry (CPB-12, CPB-02)? (OPEN)
5. **D53:** where exactly are the two offline copies of the backup private key kept, and is the key removed from the password manager (CPB-13)? (OPEN)
6. **Account recovery:** what is the recovery chain for the Cloudflare sign-in: mailbox, second factors, payment card (CPB-14)? (OPEN)
7. **RB-4 window:** is a truncation-and-rollback window equal to the backup interval acceptable (CPB-09)? (OPEN)
8. **Provider behaviour, all UNVERIFIED:**
   - whether an object-level credential can delete or overwrite after the age lock expires (PV-B);
   - whether lifecycle and lock rules work by prefix and interact as documented (PV-C, PV-D);
   - whether lock refusal holds on the binding and S3 paths (PV-1, PV-2, PV-16);
   - whether audit logs record lock changes (V-9);
   - whether cross-account isolation holds (PV-15).
9. **Human review:** who reviews these findings, and is a founder-led review accepted for this scope (UQ-03)? (OPEN)

---

## 13. Overall assessment

**Material weaknesses identified; correction required.**

**Reasons:**
1. **Several weaknesses are established by the sources themselves, not inferred.**
   - The main account holds every R2 copy, and the founder's sign-in can lift any lock (CPB-01). This is stated in V1.0 at L3933, L3237 and L3428.
   - R5's own recommendation (D46 a) adds the witness to that reach.
   - The founder's computer combines credentials, the second copy and coordination (CPB-03).
   - Backup authenticity rests on an unsigned seal once the database is lost (CPB-04; V1.0 L4051).
   - A compromised Worker can forge register events (CPB-07; R5 §4.1).

   These are design properties. Testing would not remove them.
2. **The design honestly documents most of these limits.** That is a strength of the documentation, not a mitigation. Several mitigations depend on OPEN founder decisions (D18, D42, D44, D46, D50, D53, D24).
3. **"Insufficient evidence" was considered and not chosen as the headline.** Much of the design is also UNVERIFIED: no backup, restore or provider test has run (CPB-05). But the weaknesses above exist **even if** every provider behaviour turns out as documented. The unverified items are an **additional** reason that the backup design must not be relied on yet. By V1.0's own rule, the system has no backup until the level-3 restore passes [L3617].
4. **Positive observations, reasoned from documentation only:**
   - the narrowly defined `backup` database role;
   - the manifest derived from the dump;
   - sealing only on full success;
   - create-only per-run namespaces;
   - the copy-before-effect rule;
   - fail-closed serving;
   - explicit release gates.

   These are sound in principle. None is tested.

---

## 14. Source references

| Ref | Location | Used for |
|---|---|---|
| V1.0 L139 | Document status | Nothing built or run |
| V1.0 §7.6 L1016–1041 | Authoritative Stage 1 summary | Witness, lock rules, credentials, backups |
| V1.0 §16.7 L2691 | Secrets | Lock-check credential reach; witness key |
| V1.0 §16.12 L2767–2827 | Deletion procedure | Lock lifting; delays; residual copies |
| V1.0 §16.13 L2951–3248 | Register | Copy path; read-back; Worker assertion; recovery; limits |
| V1.0 §17.5 L3310 | Secrets management | 2FA; offline recovery codes |
| V1.0 §17.8 L3336–3671 | Backup strategy | Every backup and restore point cited |
| V1.0 §17.9 L3673–3697 | Disaster recovery | Account loss; key loss; founder unavailability |
| V1.0 §17.10 L3698–4071 | Coordination | Lease; credential table (L3968); session credential (L3933); M4 (L3951, L3956); computer loss (L4003); unsigned seal (L4051) |
| V1.0 §25.9 L5780–5844 | D46 analysis | W0 to W4; one person, not independent |
| AUD L55–105 | R-01 to R-41 | Section 9 |
| PROP DEL-2 to DEL-5, OPR-8, DAT-1, DAT-4, DAT-6, REG-2 to REG-9, DOC-10 | Correction proposal | Section 9 |
| REV H-1, H-2, H-5 to H-8, H-12, H-13, M-3, M-4, M-15, C-1, C-2 | Final review | Sections 5, 6, 9 |
| R5 §2 item 10; §4; §4.1; §4.2 (b), (c); D18; D24; D50 to D53; §6.5; §6.7; §9 V-8, V-9, V-10, V-11, V-17 | Revision 5 | Throughout |

---

*End of review. INVESTIGATION ONLY — NOT APPROVED. This is an AI-assisted preliminary review for founder-led examination. It is not an independent human security audit, not a provider verification and not proof of security. Only the two security review documents were modified in this clarification pass. No application code, scripts, configuration, migrations, accounts, resources, credentials, deployments, tests, payments, database changes or Git commits were created.*
