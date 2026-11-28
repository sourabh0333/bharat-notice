# Bharat Notice — Technical Architecture Audit, Version 1.0

| Field | Value |
|---|---|
| Document audited | `docs/TECHNICAL_ARCHITECTURE.md`, Version 1.0 (6,182 lines, about 926 KB) |
| Audit date | 21 November 2026 |
| Audit status | Advisory. This audit approves nothing and changes nothing. The founder decides |
| Files changed by this audit | None. This report is the only file created |

## How this audit was done, and its limits

**Independence.** This audit was produced by the same assistant that drafted Version 1.0 of the architecture. It is therefore not a third-party audit. To reduce that bias, the complete document was divided among seven separate reviewers who had no access to the drafting history or to the author's reasoning. Each read its part line by line, and between them they covered every line. An eighth check re-read current provider documentation. The findings below are theirs, weighed and merged here. Where a finding criticises the author's own design, it has been kept. The founder may still want a human reviewer for the security and legal questions.

**What was read.** All 27 sections. Provider pages read on 21 November 2026: Cloudflare (account API tokens, R2 tokens, bucket locks, S3 compatibility, Workers limits and pricing, Hyperdrive pricing, the Self-Serve Subscription Agreement), Neon (pricing, plans, history window), UptimeRobot (pricing, terms) and Sentry (pricing).

**What was not done.** Nothing was executed. No account, bucket, credential or deployment was created. No test or prototype in the architecture was run, by this audit or by anyone: the project folder holds the architecture document and a `graphify-out` folder, and no code, restore log or test output. Every statement about provider behaviour in this audit is either a quotation from a page read on the date above or is marked as not stated.

**Labels used.** *Documented*: a provider page says so. *Not stated*: looked for and not found. *Assumed*: the architecture relies on it without a source. *Untested*: no execution evidence exists.

---

## A. Executive verdict

**NOT APPROVED — MAJOR DESIGN ISSUES REMAIN.**

The verdict is narrower than it sounds, so it is explained in three parts.

1. **The core of the product is coherent.** The stack (Cloudflare Workers, Neon PostgreSQL, R2, an Android app, a web dashboard), the staged delivery, the publishing model with verification records and version history, and the honesty of the document about what is unproven are all sound enough to build on. Nothing in the audit suggests a different platform.

2. **The takedown register, recovery and permanent-deletion subsystem is not ready.** It contains design defects, not only open decisions and unrun tests:
   - One bad write to the register witness, by a software fault or with the API's own key, closes the public service permanently, and the design gives no way out (R-01).
   - The credential used for a manual deletion can destroy the originals, the backups and the status bucket in one session, and the only other copy of the files is on the same computer (R-02).
   - The service depends for its existence on one rarely used account, with no override and no defined way back (R-03).
   - The manual deletion procedure contains a deadlock and performs its irreversible database step before the checks that would catch a wrong target (R-05, R-06).
   - The reviewer of that procedure judged it not realistically safe for one person who performs it a few times a year (R-04).

3. **The operating load does not fit one person as specified.** By the document's own figures the daily work exceeds its three-hour budget before several duties are counted (R-11). The release gate is roughly one hundred test procedures, most of which cannot be run until software exists (R-13).

No critical security or recovery claim is proven. Every test is unrun. That alone would justify a conditional verdict. The design defects in point 2 are why the verdict is "not approved" instead.

**What would change the verdict.** The corrections in section F.1 are specific and limited. If they are made, the result would be a candidate for conditional approval, with the provider checks of section F.2 as the remaining conditions.

**Findings:** 3 Critical, 16 High, 22 Medium, 4 Low.

---

## B. Risk register

Section and line numbers refer to Version 1.0 of the architecture document.

### Critical

| ID | Severity | Section | Finding | Why it matters | Required resolution | Evidence required |
|---|---|---|---|---|---|---|
| R-01 | Critical | 16.13 (lines 3041, 3104, 3119, 3131–3138); risk 93; test SW-6 | A single object at or beyond the witness head that does not verify (a mis-serialised event, a too-high checkpoint, a forged or malformed write) produces `REGISTER_CONFLICT`, then `REGISTER_INCOMPLETE`. The head is "never supplied" by reconstruction, the object cannot be removed under an indefinite lock that no procedure lifts, and `REGISTER_INCOMPLETE` has no exit | One software bug in the API, or one write by anyone holding the API's witness key, closes the public service for good. The API Worker is the most exposed component and is given a permanent off-switch. The document rates this risk Low and tests only a well-formed forged event | Define what happens to non-verifying, gapped, pre-placed and flooded objects, and define an exit that does not depend on removing them. Re-rate risk 93. Add a rotation and compromise procedure for the witness key | Failure-injection results for a malformed head object, a bad checkpoint, a pre-placed future number and a flood of objects |
| R-02 | Critical | 17.10 (lines 3821, 3933, 4003); 7.6 (1034, 1037) | The session credential for a manual deletion can create and delete buckets, edit configuration and write objects across the whole main account. The second copy of the files is on the same computer that holds that credential. "Rebuilt from R2" as the recovery for a lost computer is circular in this case | One mistaken or compromised session reaches the originals, the backups and the status bucket at once. Nothing outside that one machine and that one account would remain | The founder chooses among the options in section C.3 (no lock on originals in Stage 1; prefix-scoped lock rules; dashboard-only changes; backups kept outside the credential's account; or the present design with its risk accepted) | PV-10 and PV-15 results; a prototype of prefix-scoped lock rules, which the provider documents |
| R-03 | Critical | 7.6 (1028–1029); 16.13 limit 2; 17.9 (3680, 3692); 25.5; 25.9 | The register witness, its Cloudflare account and that account's email sign-in are a permanent single point of failure with no override. If they are lost the service "stays closed" whether or not the database is intact. Decisions D42, D44 and D46 are unresolved, and the isolation that D46 relies on is not stated by the provider and is untested | A free, rarely used account decides whether the product exists. The provider's terms allow it to end a free account "at any time, with or without notice for any reason" (documented). There is no defined way to restart | Founder decisions on D42, D44 and D46. In particular, define now what a restart after an unrecoverable loss would be, so that the loss is not terminal | PV-15, PV-16, SW-4, SW-5 and SW-6 executed; a rehearsal of recovering the witness sign-in |

### High

| ID | Severity | Section | Finding | Why it matters | Required resolution | Evidence required |
|---|---|---|---|---|---|---|
| R-04 | High | 17.10 (3809–3938) | The manual deletion procedure has twelve preflight checks and ten steps, is performed a few times a year, and every check is made by a tool that does not exist yet and will be written by the person it is meant to check. The lock alarm is "expected" in every session, which trains the operator to ignore it | A written checklist does not prevent human error. Skill in a procedure used this rarely does not last. The largest hazard in the design is concentrated in its least practised activity | Reduce what the procedure has to protect against (section C.3), or accept the risk explicitly. Two staging rehearsals are not enough to rely on | Timed rehearsals by the founder; the tool's own tests |
| R-05 | High | 17.10 (3747, 3841); 16.12 step 3 | The database step, which tombstones and redacts irreversibly, runs before the storage session's checks of the target's key, hash and size | A wrong intent is discovered only after the irreversible part is done | Run the read-only target checks before the database step | Revised procedure; a test with a wrong target |
| R-06 | High | 17.10 (3844, 3747, 3757, 3733); 16.12 (2821) | Preflight check P11 requires a backup run "since the most recent upload", but the deletion holds the lease from the database step, so no backup can start, while uploads continue. The session then cannot start, and stop rule S9 halts publishing. Related: a storage step that can never pass has only a partial exit; "close" is undefined for a deletion; a deletion following an expired backup lease is undefined | The procedure can lock itself, with publishing stopped and no defined way out | Fix the ordering and define every exit | Revised procedure; tests of each sequence |
| R-07 | High | 16.13 (3029, 3088, 3123, 3129) | A real API fault, falsely marking an event as copied, cannot be told apart from the witness having lost its last events. The second is treated as permanent closure. The repair path for the first uses the database as the source for the witness, against the rule that the database is never proof | An API fault of an ordinary kind would be read as loss of the witness and close the service for good | One evidence rule and one stated outcome for this case | RD-16(a) rerun with the fault placed at "mark copied" |
| R-08 | High | 14.3 (2065–2066, 2104, 2115, 2132) | The `api` role may insert notice-version rows. Nothing stated prevents it inserting a row that is already in the published state: the triggers act before update and delete only, and the check constraint can be satisfied by the caller. The role tests omit this case | "The publish function is the only way to publish" is not established. A faulty or compromised API could publish unverified information, which is the central harm this product must avoid | Specify column-level insert privileges or a before-insert trigger that forces the draft state, and add the test | The role test suite run on Neon through Hyperdrive |
| R-09 | High | 14.4 (2194, 2160); 3 (205) | Every notice must be verified in Bengali, Hindi and English by one person, on the assumption, marked as an assumption, that the founder can verify all three. Stage 1 has no AI assistance and no second reader | A translation error has no check. A wrong deadline or eligibility rule in one language harms real people | The founder states reading and writing ability for each language before building; decision D36 is taken with that fact | A trial on real notices in all three languages, with an independent reader checking a sample |
| R-10 | High | 13 (1772); 14.8 (2373–2386); 14.1 (2013–2021) | Stage 1 has no automatic watching of sources. A corrigendum, cancellation or changed date can remain shown as current for up to seven days, longer in some classes. After the closing date there is one recheck and then none. A recheck is a click with no record of what was looked at | Stale government information is shown as verified. The exposure window is not stated as a risk for the founder to accept | State the longest undetected-change window for each category; record what a recheck examined; define handling after closing | A four-week log of changes that were found late |
| R-11 | High | 14.8 (2332–2345) | By the document's own numbers, publishing takes 90–140 minutes a day and rechecks 33–96, against 180 minutes available, before source watching, the next-day re-read, the daily manual backup, policy records, the inbox and alarms | An overloaded single reviewer approves rechecks without reading. The operating limits protect quality only if the work fits | Rebuild the time budget with every duty in it and lower the limits until it fits | Measured times over four weeks (decision D27) |
| R-12 | High | 7.6 (1028); 17.6 (3321); 17.9 (3696); 20 (4551–4563); 7.5 (994) | Public serving stops twenty minutes after the witness becomes unreadable, and stays stopped until the founder acts. Alerts go to one person. The uptime monitor that carries the alarms is listed as "recommended at public release" although the design depends on it | An expired key or a storage fault while the founder is asleep or travelling takes the whole service down. Users lose access to deadlines and corrections | State the outage for an absence of N days and decide D27 and D39 with it; mark the monitor as required | MD-19 executed; a drill of witness-key failure with the founder absent |
| R-13 | High | 17.8 (3650–3671); 17.11 (4074, 4081); 17.12 | The release gate is 78 failure-injection tests with about 190 variants, 16 provider items, 6 lease tests, 18 acceptance cases and a 12-step prototype, repeated "after any change". Several run for 24 hours, 7 days or 10 days, and they need four or five Cloudflare accounts | Not realistic for one person without a large test harness, which is itself unwritten and puts test switches into the production Worker | The founder sets a minimal launch gate (section F.3) and phases in the rest | Executed logs |
| R-14 | High | 17.8 (3570, 3610–3612, 3476, 3556) | Restore tests and the monthly decrypt check recreate plain dumps, a scratch database and a scratch bucket from backup sets that may hold deleted content. No clean-up or tracking is defined | Deleted content reappears in places the deletion statuses do not know about | Add clean-up and include these copies in the statuses | A listing after a restore test |
| R-15 | High | 17.8 (3345, 3423, 3530); 16.12 (2883, 2907) | Daily and monthly backup sets share one namespace under one age-based rule, so nothing distinguishes a monthly set from a daily one. Expiry on the founder's computer and on the drive is undefined. Stage 1 backups may be only weekly | "Gone within 30 days or 12 months" is unproven, so the date on which a deletion becomes "fully complete" is unreliable | Specify the mechanism that keeps and expires each class of set, in every place | The lifecycle configuration and a pruning test |
| R-16 | High | 23 (4798–4799); 25.5 (5683–5694); 23.3 (4937) | Option B1 of decision D42 is presented as two witnesses in two accounts. Its second witness would sit in the main account, within the documented reach of the deletion credential, at the same provider, written by the same Worker and held by the same person. The decision row omits this. D42 is listed as "decidable now" although its comparison assumes the untested isolation of D46 | The founder could read B1 as a second independent witness. It is account-level separation inside one provider | Say so in the decision row and the decision table. Run PV-15 and PV-16 before D42 is decided, or record a choice for both outcomes | PV-14, PV-15, PV-16 |
| R-17 | High | 25.9 (5812, 5836, 5844); 25.5 (5694, 5740); 27 (6109); 23.10 (5085); 16.13 (2976) | Several sentences still state isolation or survival as fact. One is wrong as written: "No Cloudflare credential or session of any kind reaches it", when the Worker holds a write key to it | The document's own criterion A12 forbids saying the register is protected before the tests pass. The change report claims this was done everywhere | Hedge or correct each sentence | A re-read |
| R-18 | High | 17.10 (3801, 4019); 17.12 (4233–4250) | No critical claim has execution evidence. Mechanism M3 and the value of the bucket lock against a faulty API rest on behaviour through the Workers binding that the provider does not state. The list of provider items that "come first" omits PV-4, PV-7 and PV-10, each of which can force a redesign | The design could be built on a provider behaviour that turns out not to exist | Run the short list in section F.2 before any design approval | The outputs, kept |
| R-19 | High | 8.3, 8.6, 8.7 (1078, 1122–1137); 15.4 (2465) | In Stage 1 the app syncs only when opened. A local reminder fires on the old date for a notice that was withdrawn or corrected, a deadline brought forward is missed, and offline copies of taken-down items persist. The limitation is stated in section 15.4 and not in section 8 | Users act on information the service already knows is wrong | State the limit in the product; decide on background refresh, a maximum offline age, and a server-issued sync cursor | A device test: bookmark, withdraw, do not open the app |

### Medium

| ID | Severity | Section | Finding | Why it matters | Required resolution | Evidence required |
|---|---|---|---|---|---|---|
| R-20 | Medium | 16.12 (2831–2874); 16.13 (3146) | Gaps in the deletion statuses: the "fully complete" check omits backups of the founder's computer and database branches; a restore puts content back into database history without new dates; overwriting a file with a marker on a disk or drive is not erasure; three kinds of copy are closed on a statement; one rule says a lost copy reaches status 9 and another says it never does; a recovery that suspends an intent leaves the deletion with no status; status 8 is a journal entry, not a register event; status 5 depends on a step that comes after status 6 | A deletion can be shown as fully complete while a copy exists | Close each gap; align the three texts | The deletion drill extended to these copies; MD-23 and RD-13(c) executed |
| R-21 | Medium | 16.13 (3017, 2965, 3239) | The redaction specification stores the hash of a field before redaction, with the position and length of the removed passage. A short, structured passage such as a 12-digit number can be recovered from that hash by trying every value. The hash sits in an indefinite, undeletable register and every backup | A redacted identity number could be reconstructed | A keyed hash, or list it as a residual copy; legal review | A demonstration that a redacted number cannot be recovered |
| R-22 | Medium | 16.13 condition 1 (3116, 3140) | The proof compares stored times with a checkpoint time whose clock is unspecified. An event supplied by reconstruction is always stored later and has no exemption. The case with no independent checkpoint is undefined | Clock skew, or a legitimate repair, could fail the proof with no way back | Specify the clock, a tolerance, the exemption and the empty case | Observed stored times; RD-7 through the full proof |
| R-23 | Medium | 16.1 (2629); 16.13 (3027, 3153) | The migration role is described as offline and never used by a running service, yet the Owner's tool uses it routinely to record events, close follow-ups and run drive syncs, and it can write the gate row | The most powerful database credential is in regular use on the founder's computer | Correct the description, or define a narrower role for the tool | A privilege test |
| R-24 | Medium | 17.10 (3859, 3852, 3906, 3860) | The session credential is checked as refused at one interface only; it stays alive through the cache purge after the lock is restored; a two-hour expiry sits beside a thirty-minute rule. The lock check compares lock rules only, so other configuration changes made with the credential, such as a public address, go unnoticed | A credential that should be dead may not be; a session can leave a change no check looks for | Delete the credential straight after the listing comparison; probe both interfaces; compare the whole bucket configuration | PV-8 and MD-15 executed for both interfaces |
| R-25 | Medium | 14.8 (2417–2422); 17.10 (3750, 3887, 3899) | The scope of the Owner's override is not defined for each stop rule. A deletion stuck because the witness is unreachable blocks backups without limit, which then triggers S7 while corrections continue without backup. Section 14.8 does not say that S8 applies in every deletion session | Stop rules can chain into a long halt | One table per rule: override, behaviour during a session, exit | The relevant MD and RD tests |
| R-26 | Medium | 14.5 (2223–2224); 14.8 S1 (2410) | In a correction, a language version whose text hash is unchanged keeps its "verified" status, even if its prose now contradicts changed facts. The "under correction" marker is optional, so a notice known to be wrong can stay displayed unmarked | Incorrect information remains public with a "verified" label | Require each language to be confirmed again on corrections to eligibility, conditions or lists; make the marker automatic for high-impact corrections | A test with a changed non-numeric condition |
| R-27 | Medium | 14.6 (2232); 13.6 (1895); 10 (1392, 1528) | Stage 2 features are listed as Stage 1 safeguards (disagreement flags between AI and rules; the "bot page"). "Report a problem" and the takedown form have no endpoint, owner or response time, and the Stage 1 public API is read-only | The Stage 1 safeguards are fewer than the text suggests, and the public has no defined way to report an error | Label by stage; specify the Stage 1 channel and its duty | — |
| R-28 | Medium | 7.3, 7.5, 8.9 (882, 968, 1166–1175) against 10.5 (1444) | Diagrams show the edge cache in front of the Worker, while the text says the Worker checks the public-access switch before returning a cached response | If built as drawn, cached taken-down content bypasses the checks. If built as written, every request invokes the Worker and reads the gate, which weakens the cost reasoning | Correct the diagrams and the cost reasoning | The provider's cache documentation; a prototype counting invocations |
| R-29 | Medium | 7.6 (1024, 1026); 9.3 (1363) | A takedown is called "automatic and immediate", but it is not in force while the witness cannot be written. The fallback is a Worker secret that only the Owner can change, in the Cloudflare account and not in the dashboard | A harmful notice stays public during a storage fault until the founder reaches the account | Reword; state the worst-case time to withhold | A timed drill |
| R-30 | Medium | 7.6 (1037); 17.8 (3345); 17.9; 17.1 (3304) | Every copy outside Cloudflare and Neon is on one computer, which also holds the deployment credential and the deletion sessions. The daily backup is a manual ten-step routine. Section 17.9 has no row for losing the computer or the drive. Whole-drive encryption is only recommended, and the local folder holds plain originals, including taken-down ones. Staging shares the main account, so a rehearsal credential reaches production | Loss or compromise of one laptop is a far larger event than the recovery tables show | Decide on an off-site copy (D18); simplify the routine; add the missing rows; separate staging | Backup acceptance test with a full restore; a month's run log |
| R-31 | Medium | 17.8 (3415); 17.5 (3310) | The backup key is "never placed on any cloud service" and also kept in the founder's password manager, which may sync to one. The password manager holds the backup credential and the sign-ins as well | A contradiction, and a single point of failure the document does not name | Resolve the statement; list the password manager as a dependency | — |
| R-32 | Medium | 17.8 (3596–3602, 3507, 3588, 3664) | The recovery objectives are targets that were never timed. Every backup downloads and re-hashes every stored file, under a three-hour lease cap. Acceptance case 11 cannot fail | The stated recovery times are not evidence; the backup will not scale as written | Time a recovery; hash by sample or monthly | A timed level-3 restore |
| R-33 | Medium | 17.11; 17.12 | Defects in the tests themselves: RD-3 and MD-20 expect opposite things of a cached copy; MD-19, MD-4(b), RR-2(viii), RR-11(b), MD-27(a) and acceptance case 11 cannot fail or only record; the "mandatory" list includes FN-15 and FN-13, which need Stage 2, so criterion A7 cannot be met; the six lease tests have no identifiers or status; PV-15 and SW-4 are one experiment listed twice, as are PV-8 and MD-15. Missing: multipart create-only, a change of network address mid-session, a restore while a lock is lifted, a user token at the verification address, the runbook-only path, repair of a wrongly replaced object | A long test list gives a false sense of coverage | Correct, merge and complete the list | — |
| R-34 | Medium | 23; 25.5; 25.9; 26; 27.8; 17.12 | Inconsistencies in the decision material: three different lists of conditions for approval; the gate for D46 is SW-4 in some places and SW-4 to SW-6 in others; D46 has options (a) to (d) in one place and W0 to W4 in another; risks 52, 59, 65, 80, 91 and 92 are rated "Low" for things the document calls untested or says cannot be estimated; section 26 still says the review "recommends one witness" (5971, 6024); D38 option (c) says "both copies are required"; D41 option (e) and risks 30 and 61 are out of date | The founder is asked to decide from material that disagrees with itself | Align them; use "Unknown" where no estimate exists | A re-read |
| R-35 | Medium | 17.10 (4003) | The 24-hour delay before a deletion is described as protection after theft of the migration credential. The thief can mark the intent urgent, which makes the delay one hour, and the same role owns the functions that enforce it | A delay is presented as a safeguard it cannot be against this attacker | State it as a delay, not a protection | — |
| R-36 | Medium | 5.5, 5.9, 5.17 (390, 484, 759–772); 18 (4325, 4364, 4417–4427) | The five-minute register check keeps the production database awake all the time. About US$19 of a monthly bill of about US$26 pays for that, not for traffic. Section 5.17 still compares simplicity using earlier, lower figures. A scheduled run on the Free plan has 10 ms of CPU and 50 subrequests (documented), so Workers Paid is probably needed as well | The largest running cost is caused by one design choice and is not put to the founder as such | Present the cadence and its cost as a decision; redo section 5.17 | CPU time and database hours measured in staging |
| R-37 | Medium | 5.16 (726, 745); 14.8 (4413) | The Bengali search test needs about 200 real notices, which at 40 a month arrive five months after launch, yet decisions D25 and D34 depend on it | The search quality decision cannot be made before launch as planned | Run it before launch on a prepared set | The results |
| R-38 | Medium | 1.2 (135); 17.12 (4240, 4248, 4258); 24 (5098, 5531); 16.12 (2822); 17.10 (3862) | The label [V], defined as "the documentation says so", is attached 18 times to things the documentation does not say. Section 24 dates every reference to 20 November although three rounds were read on 21 November. "R2 keeps no earlier version" is marked verified in the body and unverified in section 24.7, with no provider item. Prefix-scoped lock rules are treated as unknown, though the provider documents them (up to 1,000 rules, each with a prefix). Several client-library claims could not be confirmed by the reviewers | The evidence labels are the document's main safeguard against overclaiming | Add a "not stated" label; correct the date; fix the two statements; re-verify the listed claims | Dated captures of the pages |
| R-39 | Medium | 16.8 (2701); 16.12 (retention schedule); 16.13 (3239) | Requesters' email addresses and request references are kept, but the data inventory says the system "holds no data about any citizen", and the retention schedule omits them. The register is indefinite with no way to remove an entry | Personal data is held without a stated retention | Add it to the inventory and the schedule; legal review | — |
| R-40 | Medium | Whole document | The document is 926 KB. Permanent deletion is described in four places, 19 test identifiers are defined twice with different text, unverified provider behaviour is listed three times, and two numbered procedures use overlapping step numbers | The copies will drift. For one person, keeping this document correct is itself a recurring cost | One place for each thing; prefix the step numbers | — |
| R-41 | Medium | 25.9; PV-15; PV-16; SW-4 to SW-6 | The isolation tests, even if passed, do not cover the deployment credential against the witness account, later membership changes, tokens created afterwards, recovery by email or by provider support, or the production pair of accounts. The provider's policy on a second account and on inactivity cannot be shown by a script | Passing the tests could be read as more than it proves | Add the deployment credential, a re-run on the production accounts, and a periodic audit of members and tokens; obtain the provider's terms in writing | Those results |

### Low

| ID | Severity | Section | Finding | Why it matters | Required resolution | Evidence required |
|---|---|---|---|---|---|---|
| R-42 | Low | 16.13 (2949); 17.10 (3700, 3707, 3802); 14.3 (2055–2143); 24.7 (5508) | Narrative about versions 0.4 to 0.9 sits inside current sections and in places reads as the current design. "The review's list" cites a document that is not in the project | A reader has to work out what is current | Lead with the current design; move history to section 23 | — |
| R-43 | Low | Various | Small contradictions: "mirror" means two things in the authoritative table (1025, 1039); RD-8 still tests the witness "through the Worker" (4096); risk 53 says resuming is "a single command"; lease test 4 and FN-15 speak of "completion"; D45 is missing from the legal list; section 7.6 says section 25 records "why each choice is recommended"; `migrator` and "migration role" are both used; restore-access events are both "enforced" and "suspended" (3146); the hash is said to be "recorded inside" the object it is the hash of (3120) | Each is minor; together they erode trust in the text | Correct them | — |
| R-44 | Low | 24 | 22 reference rows are never cited; three pairs of rows have the same address; the copyright reference's title and address do not match | Housekeeping | Tidy | — |
| R-45 | Low | 9.2 (1328–1335); 16.5 (2669); 16.7 (2692); 13.7 (1945) | Nothing says admin routes are refused on the public hostname and on preview addresses; the component that parses a PDF in Stage 1 is not named; "rotated on a schedule" gives no schedule; the per-host daily count rises only when a request finishes (Stage 2) | Small gaps | Specify each | Negative requests against a deployment |

---

## C. Findings by audit area

### C.1 Area A — Register witness isolation (decision D46, arrangement "W2")

**1. Does W2 genuinely isolate the witness from the main account's deletion credential?** Not shown. *Documented:* the credential acts across the account it belongs to, and account tokens are "tied to the Cloudflare account itself". *Not stated:* that another account refuses such a token. The provider pages read for this audit were searched again for that sentence and it was not found. *Untested:* PV-15 and SW-4. The architecture says this itself in most places.

**2. Can a main-account token, user token, dashboard session or deployment credential affect the witness account?**
- Account token: expected not to. Untested.
- User token: the provider's wording says a token's policy names resources "such as specific accounts", which suggests a user token can cover several accounts. Safety then rests on the main user never becoming a member of the witness account. That is a standing rule for a person, and no test checks it.
- Dashboard session: expected not to under W2. Untested.
- Deployment credential: not tested against the witness account at all.
- Indirectly, every one of them can replace the Worker's code and so use the Worker's write key to the witness.

**3. Can the main Worker write forged events?** Yes, and the document acknowledges it. The key creates and reads objects, so its holder can read the head and append correctly chained events. Forged deletion intents are never carried out. Forged takedowns are enforced, because restricting events are applied in the safe direction, and they stay in the register permanently. The witness therefore proves "written by a holder of the key". It does not prove "decided by the Owner".

**4. Can a compromised main account or Worker undermine the witness?** Yes, more than the document says. A well-formed forged event closes the service until the founder runs a recovery. A malformed object at the head closes it for good (R-01). Flooding the bucket slows or defeats the proof, which reads every object. A number can be pre-placed so that the real event cannot be written. The key can be copied, and revoking it needs the rarely used witness sign-in; no rotation procedure is given.

**5. Are recovery, credentials and billing practical?** Workable and unproven. Stated as assumptions: an email address that does not depend on the main account, a quarterly check, recovery codes kept offline. Not stated by the provider: whether a second sign-in is permitted, whether adding R2 needs a payment method (the page speaks of a "checkout"), what happens to an unused account, and how a sole administrator recovers access. Missing from the design: the recovery chain of the second mailbox itself, whether both second factors sit on one phone, and whether both accounts share one payment card. The provider may end a free service "in our sole discretion" (documented).

**6. Meaningful protection, or another account to maintain?** Both. If PV-15 passes, W2 removes three things: a mistake or misuse of the session credential against the register bucket, a stolen main token or hijacked main session, and loss of the main account alone. It leaves: compromise of the founder's computer, password manager or phone; anything at the level of the provider; loss of the witness account; forged or poisoning writes through the Worker's key; and faults in the Worker. The threat it removes arises mainly during deletion sessions, which are expected to be rare, and the tool already refuses commands that name the register bucket. The upkeep is permanent. The gain is real and narrow.

**7. What remains because both accounts belong to one person and one provider?** One identity, the same devices, password manager, phone and payment method; pressure on the founder; incapacity; the witness sign-in typed on the same computer each quarter. At the provider: an R2-wide outage or fault in lock enforcement; a suspension that links the accounts by identity or card; an unknown policy on multiple accounts; recovery through support staff.

**Evidence needed before W2 can be accepted.**
1. The request and response for every operation of PV-15, with an account token, with a user token and from the dashboard session.
2. The list of accounts the main sign-in can see, and whether a user token of that sign-in can be made to name the witness account.
3. The same operations attempted with the deployment credential.
4. PV-16 outputs: status 412 on an existing name; refusal of overwrite and delete under the lock; refusal of the key on the lock and on another bucket; what the key can do without a lock; the cost of signing in a Worker; what the sign-up and checkout require.
5. SW-5 and SW-6 logs, with SW-6 extended to malformed objects.
6. The provider's written terms, or a reply from support, on a second account and on inactivity.
7. A repeat of items 1 to 3 on the production pair of accounts, and a periodic audit of members and tokens afterwards.

Passing these shows that the credentials tried were refused, between those accounts, on that day. It is not a guarantee, and W2 should be described accordingly even after they pass.

### C.2 Area B — Register durability and decision D42

**The witness and mirror distinction is drawn correctly.** A witness is a copy every event waits for; a mirror is not. A mirror that events do not wait for cannot prove it holds the last events. The offline mirror is correctly described as evidence only. One label is self-contradictory: "non-blocking synchronous mirror".

**Can an event disappear with one witness?** Yes, in stated and unstated ways.
- Restore from an older backup, procedure followed: prevented by design, if the witness is intact. Untested.
- Roll-back in place without closing the switch: not prevented. Detected in about seven minutes, with content served meanwhile.
- The witness's last events removed, and the database rolled back as well: neither prevented nor detected. The document states this as limit 3.
- Bucket replaced or refilled: detected by two proof conditions that rest on an untested assumption about stored times (R-22).
- Faulty API: see R-07 and R-01.

**Is B1 a genuinely independent second witness?** No. It is separation by account within one provider, one person and one Worker. Its added bucket would be in the main account, within the documented reach of the deletion credential, and reached through a binding whose behaviour the provider does not state. One Worker holds every write path under every option, so a serialisation fault or a forged write reaches all witnesses alike. "Rebuilt from the other" is also not reconciled with an indefinite lock.

**Comparison.** No option is recommended here.

| Criterion | A: one witness | B1: two Cloudflare accounts | B2: two storage providers | C: one witness and a non-blocking mirror |
|---|---|---|---|---|
| Data durability: can an event disappear? | Yes: removal of the last events with a database roll-back is undetected. One copy | Last events are cross-checked. Both copies are at one provider | Last events are cross-checked across providers | The mirror may lack the last events, which are the ones in doubt |
| Account compromise | Main: forged or poisoning writes. Witness account: events removed or the witness lost | A main-account attacker can destroy the added copy and write to the other | As B1, with one copy out of Cloudflare's reach. The Worker still holds both keys | As A |
| Provider outage | An R2 outage longer than 20 minutes stops serving | The same, since both are at R2 | Serving continues on one; takedowns stall more often | As A |
| Availability | Lowest: one bucket decides | Better against a fault in one account only | Best for serving; worst for takedown latency | As A |
| Recovery after loss of the database | Designed for. Untested | Yes | Yes | As A |
| Recovery after loss of an account | Main account: only if D46 isolation holds. Witness account: none | Either one, not both | Either provider | None |
| Additional recurring cost | None expected. Whether a payment method is needed is not stated | None beyond A | A third provider account. None expected at this size | As B1 or B2 |
| Operational burden | Lowest | Rules for two witnesses, more tests, section 16.13 rewritten | Highest, plus a yearly retention task and a less clearly documented interface | Most of B, plus watching mirror lag |
| Failure domains still shared | Provider, person, devices, Worker | The same four; one copy within the deletion credential's reach | Person, devices, Worker | As A |
| Evidence needed | PV-1 to PV-3, PV-15, PV-16; SW-1 to SW-6 | Also PV-14, the deferred tests, a rewritten 16.13 | The same, against the chosen provider | Rules and tests for a mirror, not yet written |

**Is D42 left unresolved?** Yes, in every place it is characterised. Option A is nonetheless structurally favoured: it is the baseline the main sections describe, sections 25.6 and 25.7 call the alternative "deferred", and section 26 still says the review "recommends one witness". The founder should read the comparison knowing that.

**Is the register proportionate?** The reviewer of section 16 identified a minimum that preserves the essential requirement, "a known takedown or deletion must not silently reappear after a database restore":
1. Copy before effect, to one write-once witness named by sequence number, with read-back.
2. Every restored or rebuilt deployment starts closed, and reopens only after events beyond the database's head have been imported and the restricting ones enforced.
3. A periodic comparison of heads that closes the service when the witness is ahead.
4. The hash chain.

What the rest buys: checkpoints and two proof conditions detect a truncated or refilled witness; the 20-minute gate covers one double fault (an unprocedural roll-back during a witness outage); reconstruction repairs one lost object; the five states aid diagnosis; the emergency list gives an urgent takedown during an outage and is cheap. Existing takedowns stay in force during a witness outage, so the 20-minute closure trades a total outage for every user against that one double fault. That trade is decision D39 and is the founder's.

### C.3 Area C — Manual permanent deletion

**Sequences found.**

*Data deleted unintentionally.*
- A wrong intent: the database step destroys before the target is checked (R-05). Not acknowledged as an ordering problem.
- The Owner sets the tool aside and types a provider command. Acknowledged. Not acknowledged: "restored from the second copy" has no procedure and would need a second lock lift and an overwriting write, which the design otherwise forbids.
- The computer is compromised during a session (R-02). Partly acknowledged.
- A faulty API while the lock is lifted. Acknowledged; the refusal of uploads is enforced by that same API.
- A configuration change other than the lock, made with the session credential (R-24). Not acknowledged.

*A lock left lifted.*
- The Owner is unavailable after lifting it. Acknowledged; there is no upper bound.
- The credential is restricted to the founder's network address and the address changes mid-session, so the restore is refused. No test.
- The restore is recorded on reading the configuration back, while how soon enforcement begins is unknown. The procedure has no probe write.
- The database is restored while the lock is lifted; the journal entry and the refusal of uploads vanish. Acknowledged; no test.
- The alarm is not received, or is ignored because it is expected in every session.

*A backup preserving content that should be gone.*
- The P11 deadlock (R-06).
- Earlier backup sets, locked for at least 30 days. Acknowledged.
- The disconnected drive and backups of the founder's computer (R-20).
- Restore tests (R-14).

*A deletion reported complete too early.*
- "Cache verified" rests on checks from two networks, and for an urgent intent the delay equals the cache lifetime.
- Status 5 depends on the credential being refused at one interface only.
- See also R-15 and R-20.

*An ambiguous state after a failure.*
- The database step is done and the storage preflight can never pass (R-06).
- A marker is written, the phase event is not recorded, and the database is then restored. No test.
- The witness becomes unreachable after the markers are written. Acknowledged.

**Is it realistically safe for one person?** The reviewer's judgement is no. The procedure is honest that it is a human control. It nevertheless puts the largest hazard in the design, an account-wide destructive credential together with an unlocked bucket, into a ten-step sequence performed a few times a year, with every check made by software the same person has still to write: the tool, the database functions and journal, the Worker's lock check, the dashboard warning, the API's refusal of uploads, the storage inventory, the fallback runbook and the test harness.

**The root cause.** The lock on the originals bucket creates the need for the session credential, the lock check, the Worker's read-everything credential and 27 tests. Whether that lock is even enforced on the path the API uses is not stated by the provider (PV-2).

**Options for the founder.** Each is an option, not a decision.

| Option | What it removes | What it costs |
|---|---|---|
| 1. No lock on the originals bucket in Stage 1: create-only uploads, no delete path in the API, the second copy, a hash check at every backup. Deletion becomes one conditional replacement with a credential limited to objects in that bucket | The account-wide credential, the lifted window, the lock check, most of the MD tests | The provider no longer refuses a delete by a faulty or compromised Worker. Tampering is detected, not prevented. The files are public government documents, which bears on how much that matters |
| 2. Prefix-scoped lock rules. The provider documents up to 1,000 rules, each with a prefix | The exposure of every other file while one is deleted | The same account-wide credential. A lifted configuration generated for each deletion |
| 3. An age-based lock | Lifting for older objects | Recent objects wait; legal timing may not allow it |
| 4. Changes made in the provider's dashboard only | The token and its lifecycle | The tool's checks and the conditional write |
| 5. Takedown only in Stage 1, with permanent deletion deferred pending the legal answer; or not storing originals likely to need deletion | The whole procedure, for now | May not meet a legal duty. Needs the legal review first |
| 6. Keep the design, and keep the backups outside the credential's account | The worst case of R-02 | Another account to manage |

### C.4 Area D — Deletion lifecycle and residual copies

**Are the five situations distinguished?** Yes. Statuses 8, 9, 10, 11 and "closed with an untreated copy" are separate, and only the last numbered status may be reported as complete.

**Do transitions, functions, events, displays and backups agree?** Mostly. Disagreements are collected in R-20.

| Item | How it is tracked | Who or what closes it | Can "fully complete" be shown while the copy exists? |
|---|---|---|---|
| 1. Disconnected drive | Follow-up, due in seven days | The tool reads the marker on the drive | No |
| 2. Lost drive | Final status, never complete | — | No |
| 2. Destroyed drive | Follow-up closed on the Owner's statement, labelled so | The Owner | Yes, on a statement the tool cannot check |
| 3. Database branches | Follow-up, due in one day | The Owner's statement, unless the tool can list branches | **Yes** |
| 4. Database history | Residual, ended by elapsed time | Time. Physical removal is not documented by the provider | Yes, in principle |
| 5. Daily and monthly sets | Residual; the tool checks bucket, local copy and drive | The tool | Depends on R-15: the expiry mechanism is unspecified |
| 6. Backups of the founder's computer | Statement, or "expiry of that backup" | The Owner | **Yes.** Absent from the final check |
| 7. Expedited destruction | Its own intent and follow-up | Bucket listing | No |
| 8. Restore from an older backup | Deletion repeated only where the storage marker exists; otherwise the intent is suspended and the targets withheld | The recovery procedure | **Yes.** The restored content re-enters database history with no new date, and restore tests leave copies (R-14) |

**Other ways deletion could be reported complete wrongly.** Overwriting a file with a marker on a disk or flash drive is not erasure of the medium, and the section on what cannot be promised does not say so. A requester may be told "deleted" at statuses 9 and 10 while encrypted backups hold the content for up to twelve months; the exact wording for each status is not fixed.

**Legal.** No legal duty is invented. Timings are marked as assumptions and left to the legal review. Two personal-data points need that review: R-21 and R-39.

### C.5 Area E — Solo-founder operational feasibility

**Recurring responsibilities, as the document defines them.**

| When | Task | Specialist knowledge | Constant availability | Easy to forget |
|---|---|---|---|---|
| Daily | Watch the named sources for new notices and corrigenda (no time budgeted) | No | No | Yes |
| Daily | Enter, translate and verify up to two notices in three languages (90–140 minutes) | Three languages at notice grade | No | No |
| Daily | 11 to 16 rechecks at the ceiling of 80 open notices (33–96 minutes); closing-date rechecks fall on fixed days, weekends included | No | Partly | Yes |
| Daily | Re-read yesterday's high-impact notices | No | No | Yes |
| Daily | Read the takedown, correction and problem inbox | No | Yes | No |
| Daily | Manual ten-step backup on any day data changed; copy each upload to the local folder | Moderate | No | Yes |
| Daily | Check dashboards for two Cloudflare accounts, Neon and the monitors | No | Yes | No |
| Any time | Act on register and lock alarms within 15 to 20 minutes | Yes | **Yes** | — |
| Any time | Corrections and withdrawals within 24 hours; personal-data takedown the same day; other takedowns within two working days | No | **Yes** | — |
| Weekly | At least one backup; drive copy and register sync; reconcile storage with the database | Moderate | No | Yes |
| Monthly | Decrypt-and-list check with the offline key; usage and billing review; inventory of accounts and second factors | Moderate | No | Yes |
| Quarterly | Full level-3 restore; sign-in check on the witness account | Yes | No | Very |
| Six-monthly | Rotate the backup password | Moderate | No | Yes |
| Yearly | Domain renewal; review of unpublished originals; policy record for each source domain; SDK and target-API upgrades | Partly legal judgement | No | Yes |
| After any tool change | Repeat the prototype, the acceptance test and the failure-injection matrix | Yes | No | Likely skipped |
| Emergency | Restore a lock first; emergency withhold list; database restore; full register recovery (4–8 hours, or days) | Yes | Yes | — |
| Account recovery | Main: new account, redeploy, re-upload, new witness key. Witness: its own sign-in; if lost, the service is closed | Yes | Yes | — |
| Permanent deletion | Staging rehearsal; intent and 24-hour delay; database step; 12 preflight checks and a 10-step session with a second device (30 minutes uninterrupted) | Yes | Yes | — |
| After a deletion | Drive and branch follow-ups; track the status for up to twelve months | Moderate | No | Yes |

**Workload.** 123 to 236 minutes a day against 180 available, by the document's own figures, before corrections, takedowns and the unbudgeted duties. An absence of more than three days trips a stop rule, and clearing 80 rechecks afterwards takes four to eight hours.

**Tasks needing specialist knowledge.** Notice-grade Bengali, Hindi and English; PostgreSQL roles, triggers and restores; cloud token scopes and bucket configuration; copyright terms for each source.

**Tasks needing constant availability.** Alarm response within 20 minutes; same-day takedown; lock restoration. A solo founder cannot provide these. The design is honest that nothing repairs itself, and it should be equally plain that this means outages.

**Single points of failure.** The founder; the witness account and its email; the password manager; the founder's computer; the backup key; the main Cloudflare account (API, DNS, originals, backups, admin sign-in); the five-minute trigger; the payment card.

**Disproportionate for an early MVP.** The lock-lifting deletion design (C.3); the full register machinery beyond the minimum in C.2; the release gate (R-13); a five-minute check that accounts for about 70% of the monthly bill (R-36); a document of this size (R-40).

**Simpler alternatives that keep the essential safety requirement.** Options only.
- The register: build the four-part minimum in C.2 first. Add checkpoints and the gate later if wanted.
- The register check: run it hourly, or when an event occurs, so that the database can sleep. This saves roughly US$13–17 a month and widens the window for detecting a roll-back made outside the procedure.
- Loss of the witness: define the restart policy of decision D44 now, so that the loss is not the end of the service.
- Deletion: one of options 1 to 5 in C.3.
- The removable drive: keep only encrypted dumps on it. That removes the seven-day follow-up and the lost-drive status.
- Backups: build the manifest by querying the database after the dump, or by restoring into a local scratch database, instead of parsing the archive. Check existence and size on every run and hash by sample.
- Alerts: add a second contact to the monitor, or appoint the caretaker of decision D27.
- The launch gate: section F.3.

### C.6 Area F — Provider assumptions and test readiness

**Provider facts re-checked for this audit (21 November 2026).**

| Claim in the architecture | Result |
|---|---|
| A token of one Cloudflare account cannot act on another | **Not stated.** Closest: account tokens are "tied to the Cloudflare account itself" |
| The object read-and-write permission cannot delete objects or change bucket configuration | **Not stated.** It "allows the ability to read, write, and list objects in specific buckets". Delete is mentioned only for the admin permission. It is supported only through the S3 interface (documented) |
| A bucket lock blocks overwrite and delete | Documented for S3 requests (status 409) and for the dashboard. **Not stated** for a Workers binding |
| Conditional create-only writes | Documented for the S3 interface: `If-None-Match` and `If-Match` on PutObject are "evaluated atomically against the committed bucket state" |
| Lock rules can be scoped by prefix | Documented: "up to 1,000 rules", each with a prefix. The architecture treats this as unknown |
| Workers Free: 10 ms CPU, including for a scheduled run; 50 subrequests; 5 scheduled triggers per account; 100,000 requests a day | Documented, as the architecture says |
| Hyperdrive is included in the Free plan | Documented, with 100,000 queries a day |
| Neon Free: 100 CU-hours a month for each project; history of up to 6 hours | Documented, as the architecture says. Whether the free plan may be used commercially is not stated |
| UptimeRobot Free: 50 monitors, 5-minute interval, commercial use allowed | Documented, as the architecture says. Two reviewers recalled otherwise; the pages read today confirm the architecture. The terms also require "only having a single account" |
| Sentry free plan | Documented: one user, 5,000 errors |
| A person may hold several Cloudflare accounts | **Not stated** either way. The provider may end a free service "in our sole discretion", and nothing is said about inactivity |

**Does every critical claim have a test, and would the test prove it?**

| Critical claim | Tests | Would they prove it? |
|---|---|---|
| A create-only write is refused when the object exists | PV-1, PV-16, RD-8, SP-5, MD-6 | Partly. Which interface uploads use is undecided, and completing a multipart upload has no test |
| A bucket lock refuses overwrite and delete | PV-2, PV-6, PV-16, SP-5 | Yes if run. PV-2 gives no number of trials |
| A main-account token cannot reach the witness account | PV-15, SW-4 | Partly (R-41) |
| A lifted lock is detected and the founder is told | SW-3, MD-2, MD-19, MD-27, PV-9, PV-12 | Partly. They show delivery on the day, not that anyone acts |
| A deleted credential stops working | PV-8, MD-14, MD-15 | Partly. Step 9 itself checks one interface |
| The lease has one holder | PV-4, lease tests 1–2, MD-7 | Mostly. Takeover and resume under concurrency are untested |
| A stale process cannot change stored objects | FN-3 to FN-6, FN-10, SP-1, SP-5, SP-7, SP-9 | For backups, yes, given the first two rows. For deletion, no: by the document's own statement there is no fencing |
| A takedown in force is never served after a restore | RD-4, RD-13, RD-15, RR-6 | **No.** RD-4 allows up to seven minutes, and RR-11(b) is an undetected loss recorded as a limit |
| The cache does not serve withdrawn content | MD-20, PV-11, RD-3, RD-9 | Partly. RD-3 and MD-20 disagree; two vantage points only |
| A deletion is never reported complete too early | MD-22 to MD-25 | Partly (R-15, R-20) |
| A rollback does not revert Worker secrets | PV-7, RD-10 | Partly. The provider does not document it, and one reviewer thought the opposite result the likelier |

Test statuses are in section E. Test defects are in R-33.

### C.7 Cross-document consistency

**Clean.** Nothing is marked approved. D42 is "unresolved" and D46 "open" wherever they are characterised. Section 23, the status register in 23.3, section 27.5 and section 1.4 agree, and the readiness lists cover D1 to D46 exactly once. Every referenced section number has a heading. No reference points to a step, check, status, condition, limit, rule, mechanism, case or criterion that does not exist. No test identifier is undefined, and the four stated test ranges match the rows. All numeric thresholds agree everywhere they appear (retention, history window, cache lifetimes, delays, the 20-minute gate, check intervals, session limits). No executor, second witness, second provider or extra database role is presented as current outside the historical sections. Table structure, code fences and both architecture diagrams are intact.

**Not clean.** R-17, R-34, R-38, R-40, R-42, R-43 and R-44. The most important for a reader are: the remaining unhedged isolation statements; the three differing lists of approval conditions; the 19 test identifiers defined twice; the misuse of the "verified" label; and section 26's text that still "recommends one witness".

### C.8 Additional risks

These fall outside the six named areas.

- **Incorrect government information published:** R-08, R-09, R-10, R-26. These concern the product's central promise and deserve the founder's attention at least as much as the deletion design.
- **Public misinformation through the app:** R-19.
- **Unmanageable operational burden:** R-11, R-13, R-40.
- **Unnecessary cost:** R-36.
- **No way for the public to report an error in Stage 1:** R-27.
- **Search quality cannot be judged before launch:** R-37.

---

## D. Technical decision register

Every decision below is open. Where the audit gives a recommendation, it is advice. The founder decides.

**D42 — How many register witnesses.**
- *Options:* A, one witness; B1, two in two Cloudflare accounts; B2, two at two providers; C, one witness and a non-blocking mirror.
- *Advantages, disadvantages, cost, complexity, risks:* the table in C.2.
- *Recommendation:* none, as instructed. Two points for the founder: B1 is not an independent second witness (R-16), and the comparison rests on D46, which is untested. Decide D44 with it.

**D46 — Where the witness is kept.**
- *Options:* (a) main account; (b) second account, same sign-in; (c) second account, separate sign-in; (d) second provider.
- *Advantages:* (c) is expected to remove the deletion credential's reach and let the service survive loss of the main account. (d) is independent of the provider.
- *Disadvantages:* (c) is unproven, adds an account that is easy to neglect, and becomes a new way for the service to close. (d) costs the most to build.
- *Cost:* none expected for (c); a payment method may be required.
- *Complexity:* four more credentials, a second inventory, a quarterly check.
- *Risks:* C.1.
- *Recommendation:* do not decide until PV-15 and PV-16 have been run. If option 1 of C.3 is chosen, the main reason for D46 goes away, because no account-wide credential would exist.

**D44 — Whether and how the service may restart after an unrecoverable loss of the register.**
- *Options:* (a) never; (b) restart with newly collected content only.
- *Advantages of (a):* no content ever reappears unproven. *Of (b):* the product survives.
- *Disadvantages of (a):* one lost account or one bad write ends the service. *Of (b):* a policy has to be written and explained to users.
- *Cost and complexity:* low for both.
- *Recommendation:* define (b) now, as a documented policy, even if the founder then chooses (a). Today the document proposes (a) without the founder having weighed (b).

**D39 — Whether public serving stops when the register cannot be checked.**
- *Options:* (a) stop after 20 minutes; (b) keep serving and alert.
- *Advantages of (a):* covers a roll-back that coincides with a witness outage. *Of (b):* no outage from a storage fault; existing takedowns stay in force either way.
- *Disadvantages of (a):* total outage for all users until the founder acts. *Of (b):* a bounded exposure in a double fault.
- *Recommendation:* decide against written outage scenarios, including the founder being unreachable for a day. The audit does not choose.

**D43, and a question the audit adds — how permanent deletion is done, and whether the originals bucket is locked in Stage 1.**
- *Options:* the present manual procedure; or options 1 to 6 in C.3.
- *Recommendation:* take this decision before D46 and before any work on the procedure. Option 1 or option 5 would remove most of the risk and most of the tests. Which is acceptable depends on the legal review.

**D38 — Copy before effect.**
- *Options:* (a) effect waits for the witness; (b) effect first.
- *Recommendation:* (a) is sound in principle. Its cost is R-29: a takedown waits during a storage fault. State that cost in the product documentation.

**D29 — Retention, takedown and deletion policy.**
- *Open points raised by the audit:* R-14, R-15, R-20, R-21, R-39, and whether plain originals are kept on the removable drive.
- *Recommendation:* settle after the legal review.

**D14 — Legal review.**
- *Scope to add:* how soon deletion must follow takedown; what a requester must be told at each status; a lost drive; recoverable redaction hashes (R-21); requesters' own data (R-39); collection terms for each source.
- *Recommendation:* do it before the deletion design is finalised. Several design choices wait on its answers.

**D27 — Operating limits, a caretaker, and who acts when the founder cannot.**
- *Options:* the proposed limits; lower limits; a second contact for alarms; a caretaker.
- *Recommendation:* rebuild the time budget first (R-11). A second contact for alarms costs almost nothing.

**D36 — Three languages before publication.**
- *Options:* (a) all three verified; (b) an exception.
- *Recommendation:* decide after the founder's language ability is stated and tried (R-09).

**D12 — Paid plans.** Neon's paid plan is needed for production by the document's own arithmetic, and Workers Paid probably is as well (R-36). *Recommendation:* budget for both and decide the check cadence with the cost in view.

**D18 — Second copy of backups.** *Options:* local only; a second provider from Stage 2; from Stage 1. *Recommendation:* weigh R-30. All off-provider copies on one laptop is a real exposure.

**D35 — Monitoring.** The design depends on an external monitor to carry alarms (R-12). *Recommendation:* treat it as required, not optional.

**D24, D37, D40 — Recovery objectives, the operation lease, and fencing for backups.** Sound on paper. *Recommendation:* approve only with a timed restore (R-32) and PV-4.

**D41, D45 — A second provider; automating deletion.** Both depend on the decisions above. *Recommendation:* leave open.

**New decisions the audit asks the founder to take.**
- The minimal launch gate (section F.3).
- The cadence of the register check, with its cost (R-36).
- Whether Stage 1 builds the minimum register of C.2 or the full design.

---

## E. Test readiness report

**No test or prototype has been executed. There are no entries with the status EXECUTED — PASSED or EXECUTED — FAILED.** The project folder contains no code, no restore log and no test output, and the architecture document says throughout that nothing has been run.

*NOT RUN* means the item could be run now, given accounts and the founder's authorisation. *BLOCKED* means it cannot be run until something that does not yet exist has been built or decided.

| Family | Identifiers | Count | Status | What must happen before it can be considered passed |
|---|---|---|---|---|
| Provider verification | PV-1 to PV-13, PV-15, PV-16 | 15 | **NOT RUN** | Test accounts created with the founder's authorisation (PV-15 and PV-16 need two under separate sign-ins); short scripts run; raw requests and responses, status codes and times kept |
| Provider verification | PV-14 | 1 | **NOT APPLICABLE** to the baseline | Applies only if the founder chooses option B1, B2 or C of D42 |
| Register durability | RD-1 to RD-16 | 16 | **BLOCKED** | The API, the register functions and the witness must exist; then database state, bucket listings and polling logs for each row |
| Single witness and witness account | SW-1 to SW-6 | 6 | **BLOCKED** (SW-4 could be run with PV-15) | As above, and two accounts |
| Fencing | FN-1 to FN-6, FN-10 to FN-12, FN-17 | 10 | **BLOCKED** | The backup tool, the lease functions and the journal must exist |
| Fencing | FN-13, FN-15 | 2 | **NOT APPLICABLE** to Stage 1 | They need Stage 2 components. They are listed as mandatory in error (R-33) |
| Manual deletion | MD-1 to MD-27 | 27 | **BLOCKED** | The founder's tool, the Worker's lock check, the dashboard warning and the storage inventory must exist. MD-10 needs a further account. MD-19 runs for 24 hours and MD-22 for ten days |
| Register recovery | RR-1 to RR-6, RR-8 to RR-11 | 10 | **BLOCKED** | The recovery tool must exist |
| Stale process | SP-1, SP-2, SP-4, SP-5, SP-7, SP-9, SP-11 | 7 | **BLOCKED** | As for fencing |
| Lease tests (section 17.10) | Six, unnumbered | 6 | **BLOCKED** (the first two could be run with PV-4) | Identifiers and a status column; a stated number of repetitions |
| Backup acceptance test (section 17.8) | Cases 1 to 18 | 18 | **BLOCKED** | The backup and restore tools must exist. Case 18 imports the whole of section 17.11 |
| Manifest prototype (section 17.8) | Twelve steps | 1 | **NOT RUN** | Needs PostgreSQL tools and a fixture. It proves the parser on a placeholder schema, not on Neon |
| Restore test levels 1 to 3 | — | 3 | **BLOCKED** | Backups must exist |
| Section 16.12 tests | 1 to 3 | 3 | **BLOCKED** | A deployment |
| Database role tests and first prototype (section 14.3) | — | 2 | **NOT RUN** | A Neon project and the roles script. Add the insert case of R-08 |
| Bengali search test (section 5.16) | Steps 1 and 2 | 2 | **BLOCKED** as written | It needs about 200 real notices (R-37) |
| App device checks (sections 8 and 15) | Reminder after reboot; build without Firebase; reminder after a date change | 3 | **BLOCKED** | An app build |
| Stage 2 tests | OCR benchmark; push acceptance test; per-host lease tests; deferred tests of section 26.4 (29 rows); S2-1 and S2-2 | — | **NOT APPLICABLE** to Stage 1 | — |
| Four-week operating measurement (section 14.8) | — | 1 | **BLOCKED** | Real operation |
| Acceptance criteria | A1 to A12 | 12 | **None met** | The document says so |

**Totals for Stage 1.** About 100 named procedures with roughly 190 variants. 15 provider items and 3 others could be run now. The rest are blocked on software that has not been written.

**Evidence standard the audit recommends for "passed".** A dated log that names the account, gives the commands, and holds the provider's raw responses and status codes, hashed listings before and after, the database state, and, for alarms, a time-stamped record of the notification arriving. A statement in a document is not evidence.

---

## F. Minimum required corrections

### F.1 Before architecture approval

1. Define an exit from a witness that holds an object which does not verify, and re-rate that risk (R-01).
2. Decide how permanent deletion is done in Stage 1, and whether the originals bucket is locked, from the options in C.3 (R-02, R-04).
3. Decide D42, D44 and D46 together, with D44's restart policy written down first (R-03, R-16).
4. Correct the manual procedure's ordering and its deadlock, and define every exit (R-05, R-06), unless item 2 removes the procedure.
5. Give one rule for "marked as copied but absent from the witness" (R-07).
6. Specify how an insert of an already-published version row is prevented (R-08).
7. State the founder's ability in each language, and decide D36 (R-09).
8. State the longest window in which a changed notice can go unnoticed in Stage 1, for the founder to accept or reduce (R-10).
9. Rebuild the daily time budget and set limits that fit it (R-11).
10. Decide D39 and D27 against written outage scenarios, and mark the monitor as required (R-12).
11. Set a minimal launch gate (R-13).
12. Remove or hedge the remaining statements that the witness is isolated or will survive (R-17).

### F.2 Before implementation

1. Run the provider checks that can overturn the design: PV-1, PV-2, PV-4, PV-5, PV-7, PV-8, PV-10, and, if D46 stands, PV-15 and PV-16. Keep the outputs.
2. Obtain answers to the legal questions, or record the assumption being built on (D14).
3. Specify the backup expiry mechanism in every place a set is kept (R-15), and the clean-up after a restore test (R-14).
4. Close the gaps in the deletion statuses (R-20) and fix the redaction hash (R-21).
5. Specify the clock and tolerance in the proof (R-22), the Owner tool's database role (R-23), and credential clean-up (R-24).
6. Correct the cache diagrams and the cost reasoning (R-28, R-36).
7. Correct the test list (R-33) and align the decision material (R-34, R-38).
8. Add requesters' data to the inventory and the retention schedule (R-39).
9. State the Stage 1 limits of the app's offline copy and reminders, and decide the mitigations (R-19).

### F.3 Tests before public launch

A minimal gate, proposed for the founder to accept or change:

1. Every provider check in F.2, passed with evidence.
2. A full level-3 restore, timed.
3. The register drills: a takedown made after the last backup survives a restore (acceptance case 14); a takedown waits when the witness cannot be written (case 15); an incomplete register keeps the service closed (case 16).
4. The deletion drill (case 9), extended to every copy in C.4.
5. The lease tests, with a stated number of repetitions.
6. The role tests of section 14.3, including the insert case.
7. If the manual procedure is kept: one complete rehearsal by the founder, and the tests for a lock left lifted, a wrong target, an expired credential and a lost connection (MD-1, MD-2, MD-4, MD-14, MD-16, MD-17).
8. An end-to-end alarm test: a fault raised on staging reaches the founder's phone, with the time recorded.
9. A device test of the app's behaviour after a withdrawal and a changed date.
10. A trial of verification in three languages on real notices, with an independent check of a sample.

### F.4 Can safely wait

- The rest of the failure-injection matrix, phased in after launch.
- A second witness or a second provider, unless the founder chooses one under D42.
- Automated deletion (D45).
- Checkpoints and the stored-time conditions of the proof, if the minimum register is built first.
- Tidying of references and historical narrative (R-42, R-44).
- All Stage 2 components.

---

## G. Final recommendation

**1. Is Version 1.0 technically coherent?**
In its core, yes: the stack, the staging, the publishing model and the document's candour about what is unproven hold together, and the consistency check found the Stage 1 description free of contradictions on its main lines. In the register, recovery and deletion subsystem, no. It contains a failure with no exit (R-01), a procedure that can lock itself (R-06), an irreversible step placed before its checks (R-05), and a case the design cannot classify (R-07).

**2. Is the architecture unnecessarily complicated for a solo developer?**
Yes, in three places. The lock-lifting deletion design generates an account-wide credential, a detection system and 27 tests in order to protect public documents from a faulty API. The register carries more machinery than the essential requirement needs. The release gate cannot be met by one person. The rest is proportionate.

**3. Are its critical security and recovery claims proven?**
No. Not one has execution evidence. Several rest on provider behaviour that the provider does not state: cross-account token isolation, the bucket lock and create-only writes through a Workers binding, and the behaviour of secrets on rollback.

**4. Can database schema design begin?**
Not for the architecture as a whole. The tables for the register, the lease and journal, the deletion statuses and the follow-ups depend on decisions and corrections in F.1, and designing them now would mean designing them twice. Schema work for the publishing core (notices, versions, verification records, language versions, audit) does not depend on those decisions and could begin if the founder authorises it, with the correction for R-08 included. That is the founder's call, and the brief for this audit reserves it.

**5. What is the single most important next action?**
Decide what Stage 1 must do when the register cannot be proven, and how much of the deletion and register machinery Stage 1 keeps. In practice that is one working session on decisions D44, D42, D46 and the deletion options of C.3, taken together and informed by the first provider checks. Most of the Critical and High findings, most of the test burden and a large part of the running cost follow from those choices.

---

*End of audit. This report approves nothing. It records findings for the founder's review. No test is recorded as passed, and no file other than this report was created or changed.*
