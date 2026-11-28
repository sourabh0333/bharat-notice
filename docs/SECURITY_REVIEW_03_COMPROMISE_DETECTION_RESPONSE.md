# Bharat Notice — Security Review 3: Compromise Detection and Response

> **INVESTIGATION ONLY — NOT APPROVED**

| Field | Value |
|---|---|
| Review | Security Review 3: how compromises are detected, contained and recovered from |
| Status | Investigation only; NOT APPROVED |
| Prepared | 24 November 2026, by the AI assistant (Claude), as review assistant to the founder |
| Related | Security Review 1 (copy path and backup), Security Review 2 (register integrity, epochs and compromise), UQ-03 decision document |

---

## 1. Review status and limitations

**What this review is not:**
- **AI-assisted and preliminary.** The founder is conducting the review, with Claude as an AI review assistant.
- **Not an independent human security audit.** UQ-03, the human security reviewer, remains **OPEN**.
- **Not a check of real provider behaviour.** No Cloudflare, R2, Neon or other provider behaviour has been tested.
- **Not proof of security.** A documented procedure isn't treated as safe because it is documented.
- **Not an approval.** It approves no decision, procedure or recommendation.

**Nothing assessed here has been run.** That includes:
- every compromise, rotation and recovery procedure;
- the timed rotation drill listed as a launch gate [R5 L625];
- RD, RR, SW, MD and CT tests;
- PV-7 and PV-8.

**Evidence labels:**
- **CONFIRMED:** stated by the source.
- **PARTIALLY ESTABLISHED:** some evidence; details missing.
- **NOT ESTABLISHED:** the source doesn't show the control.
- **CONFLICT:** the sources disagree.
- **UNVERIFIED:** needs provider evidence or testing.

**Finding types:**
- architectural weakness;
- documentation gap;
- operational weakness;
- unverified provider dependency.

**Abbreviations:**
- **V1.0:** `TECHNICAL_ARCHITECTURE.md`; line numbers are given as L.
- **R5:** `FOUNDER_DECISIONS_STAGE_1.md`, Revision 5. Its decisions are all **OPEN**.
- **AUD:** the audit.
- **PROP:** the correction proposal.
- **REV:** the final review.
- **SR1, SR2:** Security Reviews 1 and 2.

---

## 2. Source documents inspected

| File (`docs/`) | SHA-256 (first 16 hex) at review time | What was read |
|---|---|---|
| `TECHNICAL_ARCHITECTURE.md` (V1.0) | `bef429bd051aa208` | Searched for compromise, rotation, revocation and incident terms. Read directly: §16.1 (L2621–2640), §16.2 (L2641–2650), §14.3 guarantee table (L2120–2124), §16.7 (L2691), §16.8 data inventory (L2705) and breach duties (L2722), §16.13 switch row (L3066) and limits (L3222–3230), §17.5 (L3310), §17.6 (L3321), §17.9 (L3694), §17.10 (L3902, L3933, L4003, L4013, L4022), §20 failure rows (L4565–4572), risk register rows 24, 63, 91, 92, 93 (L4677, L4716, L4744–4746), §25.9 (L5811–5838, through earlier extraction) |
| `FOUNDER_DECISIONS_STAGE_1.md` (R5) | `53486721a5cb3a75` | Read directly: R-POL, D44, D42/D46 (L217–256); §4.1, §4.2 (b) and (c) (L395–520); §5.1 to §5.4 (L538–685); §5.5 caretaker closure (L686–735); §5.7 emergency list (L771–790) |
| `FOUNDER_DECISION_REGISTER_STAGE_1.md` | `1f72ebc0127d70c9` | Decision status (all OPEN) |
| `TECHNICAL_ARCHITECTURE_AUDIT_V1.0.md` | `d5f308aaeebb205d` | R-23, R-31, R-35, R-41, C.1, through the read-only extractions prepared for SR1 and SR2 |
| `TECHNICAL_ARCHITECTURE_V1.1_CORRECTION_PROPOSAL.md` | `179a2f0cea9de0c3` | REG-7, DAT-4, DOC-10 and the monthly duty (L847, verified directly), through the earlier extractions |
| `TECHNICAL_ARCHITECTURE_V1.1_FINAL_REVIEW.md` | `39d50f932fd2ba0b` | H-11, H-13 (read directly for SR1), M-16, §2.2 |
| `SECURITY_REVIEW_01_COPY_PATH_BACKUP.md` | as on disk | CPB-01, 03, 06, 07, 08, 09, 10 (clarified wording) |
| `SECURITY_REVIEW_02_REGISTER_INTEGRITY_EPOCH_COMPROMISE.md` | as on disk | RIE-01, 02, 05, 06, 10, 11, 13 (clarified wording) |
| `UQ-03_HUMAN_SECURITY_REVIEWER_DECISION.md` | `c0dc21521ff813c6` | The reviewer requirement; options A to C |

**Sources that couldn't be accessed:**
- **UQ-04 authorisation brief, Revision 14:** **not a project file.** It exists only in conversation, so it was not inspected as a file. This review relies on it only for the fact, stated in R5 §9, that provider tests including PV-7 and PV-8 are not run.
- **Founder Decision Brief:** not a project file; not used.

---

## 3. Existing compromise-response architecture

### 3.1 What the sources provide

| Element | Source | What it says |
|---|---|---|
| V1.0 failure table | L4571–4572 | "Compromised admin account \| Unusual audit entries \| — \| Remove from Access; review audit log; correct any changes; rotate secrets". "Secret leaked \| Secret scan or provider alert \| — \| Rotate immediately; review logs for misuse" |
| V1.0 provider-account row | L3694 | "Provider account locked or compromised \| Recovery codes; second copies of data outside that provider; rotate all secrets" |
| V1.0 credential theft | L2122 | Stolen `api` credential: "Mitigations are secret handling, alerts and the audit trail" |
| V1.0 excluded threats | L2123 | Migration credential and Neon administrative role: "These are used manually, kept offline, and can disable triggers. They are outside the threat model of running services" |
| V1.0 risk register | L4716, L4744–4746 | Risk 63 (computer compromised); risk 91 (both sign-ins taken: "**Severe**"; "One person holds both, so this is reduced and not removed"); risk 93 (forged witness events after main-account compromise) |
| V1.0 public-access switch | L3066 | "Only someone who can edit the Worker's secrets in the Cloudflare account: the Owner" |
| R5 compromise procedure | §4.2 (b), L450–457 | Close; redeploy from clean source; rotate every Worker secret, the deployment credential and every R2 credential; issue a new witness key; review events; new epoch; import or repudiate; unsigned repudiated list; reopen under §5.4 |
| R5 authenticity limits | L459–471 | "**Stage 1 cannot establish the authenticity of events recorded during the suspected window, other than the founder's own**" |
| R5 serving table | SV-9 (§5.3) | "Suspected compromise… \| Closed (R-POL i-c) \| … \| Owner only \| Alarm; locked witness objects; a database snapshot taken before repair; the Cloudflare audit log within its scope" |
| R5 RB-8 | L586 | "A compromised Worker, deployment credential or account administrator \| Possibly not \| No guarantee \| Anything can be served or closed" |
| R5 reopening | §5.4 condition 9, L683 | "After a compromise, every credential and key has been rotated… notices published or changed during the suspected window have been re-verified" |
| R5 caretaker | §5.5 | Close-only; "**BLOCKED as a safeguard**"; a compromised caretaker can close the service and misuse (e1) powers |
| R5 emergency list and switch | §5.7 | Both are Worker secrets, updated "Signed in to the Cloudflare account, or with the deployment credential from the founder's computer"; propagation "**not stated**" (PV-7) |
| R5 rotation drill | L625 | "A timed rotation drill is part of the launch gate [Rev H-13, M-16]" |

### 3.2 Who holds what (summary)

| Credential or access | Where | Effect if compromised (from the sources) |
|---|---|---|
| Founder's Cloudflare sign-in | Password manager; second factor | Everything in the main account (SR1 CPB-01). Under D46 (a), also the witness's lock and key |
| Deployment credential | Founder's computer [R5 §5.7] | "allows the Worker to be replaced; that is the loss of the account holder's power" [L4003]. Its scope is "Not known" (MD-8) [L3972] |
| Worker secrets (witness key, lock-check read credential, switch, emergency list) | Cloudflare account | Forge register events (SR2 RIE-01); read every bucket [L2691]; change serving |
| `api` database credential | Hyperdrive configuration in the Cloudflare account [L3332] | Insert verification records and call the publish function [L2122]; record register events |
| Migration role and Neon administrative role | Offline [L2123]; the founder's tool uses the migration role [AUD R-23] | Disable triggers; rewrite data, including the register table |
| `backup` role and backup storage credential | Password manager; founder's computer | Read all data; write or overwrite backup sets (SR1 CPB-02) |
| Password manager and email | Founder | **Confirmed credential concentration:** the password manager holds the founder's credentials, including the sign-ins and the backup credential [L3310; AUD R-31]. **Possible account-recovery exposure:** email may allow password-reset or recovery flows. **Full account takeover is not established.** It depends on where second factors and recovery codes are kept, and on provider recovery behaviour (UNVERIFIED; risk 91; CDR-05) |
| Caretaker identity (if appointed) | Cloudflare Access | Close the service; apply (e1) takedowns [R5 §5.5] |

---

## 4. Detection and alerting analysis

| Detection source | What it can reveal | Who sees it | Can the attacker suppress or manipulate it? | Status |
|---|---|---|---|---|
| Register check and lock check | Witness and database disagreement; lock-rule changes | Founder, through the dashboard and the uptime-monitor alarm address [L3321] | **Yes.** Both run inside the Worker [L3906]. An attacker who controls the Worker or its deployment can stop or falsify them. "No design can prevent the holder of the account" from replacing the software [L3110] | CONFIRMED weakness (SR1 CPB-10) |
| Database audit rows | "Unusual audit entries" [L4571] | Founder, by reviewing them | **Yes.** They are written by the Worker; R5 says they don't show an action was genuine "if the Worker or an administrator credential was compromised" [R5 §5.3 records table] | CONFIRMED weakness. **No review cadence is defined** |
| Cloudflare audit log | Account-level changes it records | Founder, if they look | It is outside the Worker. Whether it records secret changes or R2 lock changes is "**not stated**" (V-9) [R5 §5.3]. An account-level attacker's ability to alter it isn't stated. No alert from it is designed | UNVERIFIED; alerting NOT ESTABLISHED |
| Access sign-in records | Sign-ins by identity and time | Founder | "if available on the plan [P]" [R5 L459–469]. "A stolen session would still match" | UNVERIFIED |
| Secret scan or provider alert | Leaked secrets | Founder | Partly outside the system | V1.0 L4572; "A pre-commit secret scan is recommended. [A]" [L2691]. No provider alert is specified |
| External uptime monitor | Availability changes only | Founder "by email or on a phone" [L3902] | It can't see integrity. **Alerts travel to the founder's email or phone**, which a compromise of email or phone can intercept or delete (risk 91) | CONFIRMED limit |
| Mailbox and request logs | Takedown requests that later vanish (RB-3, RB-4) | Founder | Mailbox compromise defeats it | PARTIALLY ESTABLISHED |
| Founder's own memory and notes | The founder's own actions only | Founder | — | CONFIRMED as the only evidence of authenticity [R5 L459–469] |
| Periodic account review | New members, new tokens | Founder | — | **Not in V1.0 or R5.** PROP's monthly "review of members and credentials in each account" (PROP L847) and the quarterly witness-account check (V1.0 risk 92) exist, but R5 doesn't carry the monthly review |

**Assessment.**
- Most automatic signals are produced by components a capable attacker controls. The independent signals (Cloudflare audit log, Access records, mailbox) are not alerting, their coverage is UNVERIFIED, and they rely on the founder looking.
- The trigger R5 relies on is "a verifying event the database lacks" (R-POL). It fires only on forgeries that **don't** also write the database (SR2 RIE-10).

---

## 5. Containment and credential-rotation analysis

### 5.1 Who can close public serving, and can it be bypassed?

| Mechanism | Who | Bypassed by a compromised Worker or deployment? |
|---|---|---|
| Public-access switch (a Worker secret) | Owner only [L3066] | **Yes.** The Worker code decides whether to honour it. An attacker with deployment access can deploy code that ignores it. A secret change is a new deployment whose propagation is "not stated" [R5 §5.7] |
| Register gate (database row) | Computed by the register check | **Yes.** It is read and enforced by the Worker |
| Caretaker-closure flag (database) | Caretaker or Owner | **Yes.** It is read by the Worker. The caretaker mechanism is also "**BLOCKED as a safeguard**" [R5 §5.5] |
| Emergency withhold list (a Worker secret) | Owner | **Yes**, as for the switch. "the public-access switch is also a secret, with the same propagation path, so it may fail the same way" [R5 §5.7 item 7] |
| Removing the Worker's route, the Worker itself or DNS | Owner, in the dashboard | **Not documented** as a containment step in any source read |

**Consequence.** Every documented closure mechanism is enforced by the Worker. Against a Worker or deployment compromise there's no documented stop that doesn't depend on the attacker's code, other than retaking the account and redeploying (CDR-02).

### 5.2 Rotation order and scope

| Source | Order and scope |
|---|---|
| V1.0 L4571 | "Remove from Access; review audit log; correct any changes; rotate secrets" |
| V1.0 L3694 | "rotate all secrets" |
| REV H-13 | "redeploy from clean source; rotate every Worker secret and the deployment credential; then issue the new witness key" |
| R5 §4.2 (b) L452 | "Redeploy the Worker from clean source. Rotate every Worker secret, the deployment credential and every R2 credential. Issue a new witness key" |

**Not covered by any listed order:**
- **The founder's Cloudflare sign-in:** password, second factor and active sessions.
- **User and account API tokens, and account members, created by the attacker.**
- **Access identities and policies, and V1.0's "Documented break-glass: a second identity provider configured in advance"** [L4570].
- **Neon roles:** the `api` credential in Hyperdrive, the migration role, the Neon administrative role and the `backup` role.
- **The password manager and email account.**

**Order risk.**
- R5 redeploys **before** rotating the deployment credential. An attacker who still holds it, or any account access, can redeploy again afterwards.
- Under D46 (a), "any main-account administrator, including an attacker, can rotate" the witness key [REV H-13].

**Revocation timing:**
- "how quickly the deletion of an ordinary token takes effect" isn't stated [L4013];
- temporary-credential limits "are not stated" [L4022];
- PV-8 is not run.

**Secret rollback:** "Whether rolling the Worker back… brings back that version's secret values is not documented" (V1.0 limit 8; PV-7). A rollback might restore an old witness key or switch value.

**Can the attacker keep access after rotation?** It is not established that they can't. Persistence through new tokens, members, other Workers, routes, triggers, Hyperdrive configurations or Access policies isn't addressed (CDR-03, CDR-04).

### 5.3 Can the compromised component keep writing during containment?

- Copying is disabled in the database [R5 L451], but **the witness key works independently of that flag** until it is revoked, and revocation timing is unverified.
- A compromised Worker also holds the `api` database path. "Copying is disabled" is enforced by C1 in **the Worker's own code** [R5 §4.1].

So the attacker can continue writing until the Worker is replaced and the credentials are revoked.

---

## 6. Compromise-window and event-authenticity analysis

- **Window start:** "Review each event after the last event the Owner can confirm as genuine" [R5 L453]. Earlier backups help "Only if the window's start is known; **it often is not**" [R5 L469] (SR2 RIE-05).
- **Evidence retention:**
  - Cloudflare IP and platform logs: "3–7 days" [L2705];
  - Workers Logs: "Used for investigation" [L3321], retention not stated in the sections read;
  - Cloudflare audit log: 18 months (V1.0 and the provider page), but its coverage of R2 locks and secrets is UNVERIFIED (V-9).

  **No procedure exports or preserves logs at the start of an incident.** SV-9 lists "the Cloudflare audit log within its scope" as evidence but gives no preservation step (CDR-07).
- **Trusted events:** only those before the confirmed point, and the founder's own [R5 L471].
- **Genuine versus forged:** not distinguishable by the system (SR2 RIE-01, RIE-02). The rule is "keep tightening, reject loosening" [R5 L471–474].
- **Uncertain takedowns** stay in force. **Uncertain reversals** are repudiated. A forged reversal that **already took effect** has exposed content that can't be recalled from phones or caches [V1.0 limit 6].
- **Repudiated-events list:** "unsigned in Stage 1… only as trustworthy as the founder's tool and the migration role" [R5 L456, L625] (SR2 RIE-06).
- **Personal-data breach duties:** V1.0 records "breach intimation to affected users without delay and a detailed report to the Board within seventy-two hours" as obligations of the data-protection rules [L2722]. **No compromise procedure links to them** (CDR-11).

---

## 7. Reopening and recovery analysis

- **Conditions:** R5 §5.4 conditions 1 to 10. After a compromise, condition 9 requires "every credential and key has been rotated", window events handled by the rule, and window notices re-verified [L683].
- **Missing from the conditions:**
  - a check that the attacker left no persistence (new tokens, members, Workers, routes, triggers, DNS, Access policies, Hyperdrive configurations);
  - a check that rotation took effect (revocation confirmed);
  - a check that the clean redeployment is the version serving everywhere (PV-7).
- **Who decides:** the Owner alone (SV-9: "Owner only").
- **If the founder can't complete the response:**
  - the service stays closed if closure took effect (fail-closed);
  - nobody else can rotate, redeploy or reopen;
  - the caretaker can only close, and that path is **BLOCKED as a safeguard** and enforced by the possibly compromised Worker [R5 §5.5];
  - if the attacker keeps the service open with modified code, **nobody can stop it** (CDR-08).

  V1.0 risk 20 "Single-person dependency | **High** | High" (from the SR1 extraction) applies.

---

## 8. Attack and failure scenario assessment

"Detect" means a documented mechanism, not a guarantee. All safeguards are untested.

| # | Scenario | Evidence that could reveal it, and who detects it | Can the attacker suppress detection? | Immediate stop, and who can close | Can the attacker keep writing? | Rotation and residual access | Window, authenticity, uncertain events | Before reopening | If the founder can't respond |
|---|---|---|---|---|---|---|---|---|---|
| 1 | **Compromised API Worker** | Register or lock check (inside the Worker); verifying events the database lacks; unusual audit rows; outside complaints. Founder | **Yes**, for Worker-run checks and audit rows | Owner: switch, redeploy. All closure mechanisms are Worker-enforced (§5.1) | Yes, until replaced and the key is revoked (timing UNVERIFIED) | R5 order (§5.2); gaps in scope | Window often unknown; tightening kept, loosening repudiated; exposure from forged loosenings irreversible | §5.4 plus condition 9; no persistence sweep | Attacker-run Worker keeps serving (CDR-08) |
| 2 | **Compromised deployment credential** | Unexpected deployments in the Cloudflare audit log (coverage UNVERIFIED); changed behaviour | Possibly: it can deploy code that hides changes | Owner must revoke the credential **before** redeploying; R5's order is the reverse (CDR-03) | Yes: it can redeploy at will | The credential's scope "Not known" (MD-8) [L3972] | As 1 | As 1 | As 1 |
| 3 | **Compromised Cloudflare main account** | Cloudflare audit log, if checked; notification emails (if email isn't also compromised) | Yes: the attacker controls the Worker, secrets, checks and possibly account settings | Retake the account (provider support: "the only route" [L3885]); no documented independent stop | Yes. Under D46 (a), also to the witness: it can lift its lock or delete it (SR1 CPB-01) | Sign-in, sessions, tokens and members aren't in R5's rotation list | RB-8 "No guarantee" | No persistence sweep defined | Service in the attacker's control |
| 4 | **Stolen or exposed R2 credential** | Witness key: verifying events the database lacks (R-POL); lock-check credential: none (read only); backup credential: none documented | Reads are silent | Revoke the credential (timing UNVERIFIED, PV-8); closure if forged events appear | Until revoked | Covered by "every R2 credential" | Witness key: forged events stay in the witness for ever [REV H-13] | §5.4 | Read-only theft goes unnoticed; forged witness events close the service, which stays closed |
| 5 | **Compromised Neon or database credentials** | `api`: "alerts and the audit trail" [L2122]. **Migration role and Neon administrative role:** V1.0 places both "outside the threat model of running services" [L2123]. The migration role is also documented as the Owner's tool [L3027; AUD R-23], so it is in routine use. The Neon administrative role is documented as used "only to run the roles script and to prepare a restore" [L2628], with no comparable conflict. Register discrepancies may show (`BROKEN` if a copied event is missing from the witness) | Both roles "can disable triggers" [L2123]. Rewriting rows, including audit rows, is an **inference** from that and from the roles' privileges, not a documented test | Not defined for the Neon roles | Yes, until the password is rotated | **The Neon roles aren't in R5's rotation list** | Register: witness-backed. Non-register data (notice facts, verification records): no detection control found in the sections read (**NOT ESTABLISHED**). Provider-side records are UNVERIFIED | Not defined | Tampering may persist undetected (CDR-06) |
| 6 | **Compromised founder computer** | None specific. Deletion-intent alerts [L4003] don't apply while deletion is deferred | Yes: it holds the tools, the deployment credential and possibly the password manager | The founder must work from another device (not documented) | Through every credential held there | All credentials on that computer: not enumerated in R5 | Founder-held heads and notes may themselves be tampered with (SR1 CPB-03) | Not defined | Severe (risk 63, risk 91) |
| 7 | **Compromised password manager or email** | Unexpected recovery emails; missing alerts; unfamiliar sign-ins | **Possibly.** Email compromise may permit deleting or filtering alert emails [L3902]; phone alerts may use another channel (not stated) | Regain control of the affected account; contain wherever stored credentials work. **No procedure exists** | **Possibly.** A password-manager compromise exposes stored credentials; email compromise may permit account recovery. The actual extent depends on second factors and recovery arrangements (CDR-05) | Any rotation would need to cover the email and the password manager. **No procedure is documented**, and this review sets no order (CDR-03) | Windows for any account the attacker could reach are suspect | Not defined | **Potentially severe** (V1.0 rates risk 91's impact "**Severe**"). How far control is lost depends on second factors and recovery channels |
| 8 | **Suspected but unconfirmed compromise** | "other signs" [R5 L450]; founder judgment | — | SV-9 closes on suspicion (Owner) | — | Full rotation required to reopen (condition 9) | Classification rests on judgment (SR2 RIE-13) | §5.4 | Service stays closed. **No criteria** define "suspected" (CDR-09) |
| 9 | **Compromise undetected for an extended period** | Outside complaints; mailbox reconciliation; RB-4 and RB-8 | Yes | — | Yes, throughout | — | Window unbounded; forged loosenings already caused exposure; personal-data breach duties may apply [L2722] | — | Exposure continues |
| 10 | **Discovered after forged events were accepted** | As 1 | — | SV-9 close | — | As 1 | Tightenings kept (genuine notices withheld until reviewed); loosenings repudiated; content already exposed can't be recalled [V1.0 limit 6]; window notices re-verified | Condition 9 | The service stays closed until the founder returns |

---

## 9. Cross-reference to Security Reviews 01 and 02

| Earlier finding | What this review adds | Does the documented response address it? | Conflict |
|---|---|---|---|
| **CPB-01** Shared main account | Containment needs retaking the account; no independent stop (CDR-02); rotation omits account-level access (CDR-03) | **No.** The response presumes the Owner keeps control of the account | — |
| **CPB-03** Founder computer is the convergence point | Scenario 6: no procedure for responding from a clean device; credentials on the computer aren't enumerated | **No** | — |
| **CPB-06** Witness loss and D44 | Under D46 (a), an account attacker can force `BROKEN` | Partly (fail-closed) | — |
| **CPB-07** Compromised Worker forges events | Closure, the gate and the caretaker flag are all Worker-enforced (CDR-02) | Partly: the procedure exists; enforcement depends on retaking the Worker | — |
| **CPB-08** Worker asserts the copy | Detection signals originate in the Worker (CDR-01) | No | — |
| **CPB-09** Truncation plus rollback | Scenario 9: an extended undetected compromise | No | — |
| **CPB-10** Founder-side checks aren't an independent boundary | Applies to every founder-side detection recommendation here | — | — |
| **RIE-01** Authenticity anchored in the Worker key | Rotation can't restore authenticity for past events | No (acknowledged) | — |
| **RIE-02** Genesis unauthenticated | A post-compromise genesis is "written under the new key" [R5 L454]. It is trustworthy only if the attacker truly lost access (CDR-03, CDR-04) | Partly | — |
| **RIE-05** Window unbounded | Adds evidence retention and preservation (CDR-07) and breach duties (CDR-11) | No | — |
| **RIE-06** Repudiated list unsigned | — | No (signing deferred) | — |
| **RIE-10** A forgery with its database row isn't flagged | Adds that no alerting watches account-level events either (CDR-01) | No | — |
| **RIE-11** D44 restart trust | — | — | — |
| **RIE-13** Fault versus compromise is judgment | Adds that "suspected compromise" from non-register signals is undefined (CDR-09) | No | — |

**Source conflicts found:**
- **V1.0 and R5 response procedures differ** (§5.2 table). There is no single runbook. V1.0 lists "Runbooks in `docs` for… secret rotation" [L4635], but none exists yet (CDR-12).
- **V1.0's threat-model scope** places the migration and Neon administrative roles "outside the threat model of running services" and describes the migration credential as "never used by a running service" [L2123, L2629]. V1.0 also calls "the migration role, which is the Owner's tool" [L3027], and AUD R-23 found the tool "uses it routinely" (CDR-06, claim 1).

**Inconsistencies with SR1 or SR2:** none found.

---

## 10. New security findings and severity summary

| ID | Title | Severity | Evidence | Type |
|---|---|---|---|---|
| CDR-01 | Detection relies on Worker-run checks and Worker-written audit rows; no alerting on account-level events | **High** | CONFIRMED (Worker-run); NOT ESTABLISHED (account-level alerting) | Architectural weakness / operational weakness |
| CDR-02 | Every documented closure mechanism is enforced by the Worker; there's no independent stop | **High** | CONFIRMED | Architectural weakness |
| CDR-03 | The rotation order and scope are incomplete, and R5 redeploys before revoking the deployment credential | **High** | PARTIALLY ESTABLISHED | Documentation gap / architectural weakness |
| CDR-04 | The reopening conditions include no check for attacker persistence or effective revocation | **High** | NOT ESTABLISHED | Documentation gap |
| CDR-05 | Credentials are concentrated in the password manager and email; their compromise may enable alert suppression and account-recovery takeover | **High** | CONFIRMED (concentration); UNVERIFIED (recovery takeover) | Architectural weakness |
| CDR-06 | V1.0 says the migration role is offline and outside the threat model, yet the audit found the Owner's tool uses it routinely; detection of non-register data tampering is not established | **Medium** | CONFLICT (threat-model scope versus routine use); NOT ESTABLISHED (detection of non-register tampering) | Architectural weakness / documentation gap |
| CDR-07 | No step preserves logs and evidence at the start of an incident; retention is short or unverified | **Medium** | PARTIALLY ESTABLISHED | Documentation gap |
| CDR-08 | The response depends on one person; if the founder can't act, an attacker-held Worker keeps serving | **High** | CONFIRMED | Operational weakness |
| CDR-09 | No criteria for declaring a suspected compromise from non-register signals | **Medium** | NOT ESTABLISHED | Documentation gap |
| CDR-10 | The effectiveness of revocation and secret rotation is unverified (PV-8, PV-7, secret rollback) | **Medium** | UNVERIFIED | Unverified provider dependency |
| CDR-11 | The compromise response doesn't link to personal-data breach obligations | **Medium** | CONFIRMED (the gap) | Documentation gap |
| CDR-12 | V1.0 and R5 describe different response procedures; no runbook exists | **Low** | CONFLICT | Documentation gap |
| CDR-13 | No compromise, rotation or recovery procedure has been exercised | **Informational** | CONFIRMED | Documentation gap |

**Count:** 13 findings: Critical 0; High 6; Medium 5; Low 1; Informational 1.

---

### CDR-01 — Detection relies on Worker-run checks and Worker-written audit rows; no alerting on account-level events

| Field | Content |
|---|---|
| Severity / Evidence / Type | High / CONFIRMED (Worker-run checks); NOT ESTABLISHED (account-level alerting) / Architectural and operational weakness |
| Sources | V1.0 L4571: detection of a compromised admin is "Unusual audit entries". V1.0 L3906: the lock check is run by "The API's scheduled trigger". R5 §5.3 records table: audit rows don't show genuineness "if the Worker or an administrator credential was compromised"; the Cloudflare audit log's coverage of secrets and R2 locks is "**not stated**" (V-9). R5 L586 (RB-8): "Possibly not" detected |
| Scenario | An attacker with Worker or account control records consistent events, disables or falsifies the checks, and makes account changes that nobody is alerted to |
| Impact | The compromise isn't detected, or is detected late (scenario 9) |
| Existing safeguard | Founder review; external uptime monitor (availability only) |
| Why insufficient | No defined review cadence. No alert on token creation, member changes, deployments or secret changes. Independent signals are UNVERIFIED |
| Recommendation (further design) | Define a founder-side review of the Cloudflare audit log, account members, tokens and deployments at a fixed cadence, and investigate whether the provider can send account-change notifications (UNVERIFIED). Subject to SR1 CPB-10: founder-side checks aren't an independent boundary |
| Related | D46, R-POL (OPEN); V-9 |

### CDR-02 — Every documented closure mechanism is enforced by the Worker; there's no independent stop

| Field | Content |
|---|---|
| Severity / Evidence / Type | High / CONFIRMED / Architectural weakness |
| Sources | V1.0 L3066: switch "Only someone who can edit the Worker's secrets". R5 §5.5: the caretaker flag is "read together with the register gate" by the Worker. R5 §5.7 item 7: "the public-access switch is also a secret, with the same propagation path, so it may fail the same way". V1.0 L3110: the account holder "could deploy different software" |
| Scenario | The attacker deploys a Worker that ignores the switch, the gate and the caretaker flag |
| Impact | The Owner can't close public serving until the account and deployment are retaken |
| Existing safeguard | Retaking the account; redeploying |
| Why insufficient | Retaking may be slow ("provider's support is the only route" [L3885]). No documented step disables the route, the Worker or DNS as an emergency stop |
| Recommendation | Document an emergency stop that doesn't depend on Worker code (for example disabling the route or the Worker in the dashboard), and state its own dependency on account access. **Its provider behaviour is UNVERIFIED** |
| Related | D55, D27 (OPEN) |

### CDR-03 — The rotation order and scope are incomplete, and R5 redeploys before revoking the deployment credential

| Field | Content |
|---|---|
| Severity / Evidence / Type | High / PARTIALLY ESTABLISHED / Documentation gap and architectural weakness |
| Sources | R5 L452: "Redeploy the Worker from clean source. Rotate every Worker secret, the deployment credential and every R2 credential. Issue a new witness key". V1.0 L4571, L3694. REV H-13: under D46 (a) "any main-account administrator, including an attacker, can rotate". V1.0 L4570: "Documented break-glass: a second identity provider configured in advance" |
| Scenario | The attacker keeps the deployment credential or an API token and redeploys after the Owner's clean deployment. Or they keep a session, a member account, an Access identity or a Neon role |
| Impact | Containment fails silently. A post-compromise genesis is written while the attacker still has access (SR2 RIE-02) |
| Existing safeguard | The listed rotation steps |
| Why insufficient | They omit the sign-in and sessions, user and account tokens, members, Access identities and policies (including the break-glass identity provider), Neon roles, the password manager and email. The order puts redeployment before revocation |
| Recommendation | **A recommendation for further design, not an executable runbook and not an approved procedure.** A rotation procedure would need to be designed, reviewed and drilled. Considerations it should address, without fixing a final sequence:<ul><li>**Scope:** cover every item listed under "Why insufficient", not only Worker and R2 credentials.</li><li>**Recover control of the recovery channels first** (email, password manager, sign-in second factors), working from a device believed to be clean.</li><li>**Don't lock yourself out.** Revoking the deployment credential, or the only working sign-in, **before** a verified replacement deployment path and secure recovery access exist could leave the founder unable to redeploy or reach the account at all. Where appropriate, a replacement credential should be created and **confirmed to work** before the old one is revoked.</li><li>**Then revoke and confirm refusal.** Once a replacement works, revoke the old credential, and confirm it is refused (revocation timing is UNVERIFIED, CDR-10), so the attacker can't redeploy after the Owner's clean deployment.</li><li>**Issue the new witness key** only after the attacker's access is believed removed (SR2 RIE-02).</li></ul>The ordering of these steps is for the founder and the human security review (UQ-03) to decide |
| Related | D46 (OPEN); UQ-03 |

### CDR-04 — The reopening conditions include no check for attacker persistence or effective revocation

| Field | Content |
|---|---|
| Severity / Evidence / Type | High / NOT ESTABLISHED / Documentation gap |
| Sources | R5 §5.4 condition 9 [L683]: "every credential and key has been rotated". PROP L847: "a review of members and credentials in each account" (not carried into R5) |
| Scenario | The attacker created an extra API token, member, Worker, cron trigger, route or Hyperdrive configuration. The service reopens |
| Impact | Re-compromise after reopening |
| Existing safeguard | None specific |
| Recommendation | Add to the reopening conditions: an inventory of tokens, members, Workers, routes, triggers, DNS, Access policies and Hyperdrive configurations, compared with a known-good list; confirmed refusal of every revoked credential; and confirmation that the clean version is serving |
| Related | — |

### CDR-05 — Credentials are concentrated in the password manager and email; their compromise may enable alert suppression and account-recovery takeover

| Field | Content |
|---|---|
| Severity / Evidence / Type | High / CONFIRMED (credential concentration; alert route); UNVERIFIED (account-recovery takeover) / Architectural weakness |
| Sources | V1.0 L3310: "a password manager for the founder's own credentials, with two-factor authentication on every provider account and recovery codes stored offline". AUD R-31: the password manager "holds the backup credential and the sign-ins as well"; the password-manager single point of failure isn't carried into R5 (SR1 CPB-13). V1.0 L3902: the monitor "notifies the founder by email or on a phone". V1.0 L4744 (risk 91): "The founder's computer, password manager or phone is compromised, and both sign-ins are taken \| Low \| **Severe**… One person holds both, so this is reduced and not removed". V1.0 L5832: the witness-account email "must not depend on a domain whose DNS or mail is handled in the main account… [A]" |
| What is established and what isn't | <ul><li>**CONFIRMED: credential concentration.** The password manager is documented to hold the founder's credentials, including the sign-ins and the backup credential. Alerts are documented to reach the founder by email or phone.</li><li>**Not established: that either compromise gives access to every account.** A password manager compromise exposes stored passwords and credentials. Whether it also yields second factors depends on where those are kept, which is not stated. An email compromise could allow password-reset or account-recovery flows. Whether a provider's recovery flow can be completed without the second factor or recovery codes is provider behaviour, **UNVERIFIED**.</li><li>**Alert suppression is possible but not certain.** An attacker with email access could delete or filter alert emails. Alerts sent "on a phone" may use a different channel. Whether they do isn't stated.</li></ul> |
| Scenario | An attacker obtains the password manager or the email account. They use stored credentials directly where no further factor is needed, and attempt account recovery through email where one is. They may delete alert emails |
| Impact | Possible takeover of several accounts and delayed detection. The extent depends on second factors and recovery channels |
| Existing safeguard | Two-factor authentication on every provider account; offline recovery codes [L3310]; a separate witness-account email and sign-in (under D46 c only) [L5832] |
| Remaining role of these safeguards, and why they may be insufficient | Second factors, offline recovery codes and separate recovery channels are what stand between a password-manager or email compromise and full account takeover. **Their effectiveness is not assumed here:** where the second factors are kept, whether provider recovery can bypass them, and whether recovery codes are stored apart from the password manager are not established. Under R5's D46 (a) there is no separate witness account. No response procedure exists for this scenario |
| Recommendation | Document an email and password-manager compromise procedure. Record where second factors and recovery codes are kept, and confirm they're separate from the password manager. Consider an alert channel that doesn't depend on the same email. Decide D53. The severity reflects V1.0's own "Severe" impact rating for risk 91 and the confirmed concentration |
| Related | D46, D53 (OPEN) |

### CDR-06 — V1.0 says the migration role is offline and outside the threat model, yet the audit found the Owner's tool uses it routinely; detection of non-register data tampering is not established

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / two separate claims, classified separately (below) / Architectural weakness and documentation gap |
| Claim 1: the threat-model exclusion conflicts with how the migration role is used — **CONFLICT** | V1.0 L2123: the migration credential and Neon administrative role "are used manually, kept offline, and can disable triggers. They are outside the threat model of running services". V1.0 L2629: the migration role's "Credential kept offline; never used by a running service". Against this, V1.0 L3027 calls "the migration role, which is the Owner's tool", and AUD R-23 found that "the Owner's tool uses it routinely". The conflict is inside V1.0 and was identified by the audit. **It concerns the migration role only.** The Neon administrative role shares the threat-model exclusion. It is documented as used "only to run the roles script and to prepare a restore" [L2628], and no source found documents routine use of it. PROP DAT-4 proposes a separate `owner_tool` role. *The first version of this finding also cited R5 L586's "account administrator" as part of this conflict. That was inaccurate: RB-8 concerns a Cloudflare account administrator, not the Neon roles, so it is no longer cited here.* |
| Claim 2: tampering with non-register data is not detected — **NOT ESTABLISHED** (a missing control, not a conflict) | No detection control for changes made through the migration or Neon administrative role to non-register data (published facts, verification records) was found in the sections read. V1.0 L2122 names "alerts and the audit trail" for theft of the **`api`** credential only, and these roles "can disable triggers" [L2123]. This is a missing or unshown control, not a source conflict. Whether any provider-side record would reveal such changes is **UNVERIFIED** |
| Scenario | A stolen migration or Neon administrative credential disables triggers and alters published facts or verification records |
| Impact | Altered public information with no witness-backed detection (the register covers takedowns, not notice content) |
| Existing safeguard | Offline storage; immutable-row triggers (removable by this role) |
| Recommendation | Bring the database administrative roles into the compromise procedure and rotation list. Consider periodic integrity checks of published content against backups (subject to SR1 CPB-04) |
| Related | — |

### CDR-07 — No step preserves logs and evidence at the start of an incident; retention is short or unverified

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / PARTIALLY ESTABLISHED / Documentation gap |
| Sources | V1.0 L2705: platform logs "3–7 days". R5 SV-9 evidence: "the Cloudflare audit log within its scope". Audit-log coverage unverified (V-9) |
| Impact | The window can't be reconstructed once logs expire (worsens SR2 RIE-05) |
| Recommendation | Add an incident step: export and hash the available logs (audit log, Access, Workers Logs, Neon) before any rotation or redeployment. Store the export outside the main account and the Worker.<br>**Limits:**<ul><li>**Hashing an export establishes its integrity only from the moment it is hashed.** It shows the export hasn't changed since. It doesn't prove that the export is **complete**, or that the provider's original records are **authentic**: whatever the provider returned, or an attacker had already altered or removed, is what gets hashed.</li><li>As SR1 warns (CPB-03, CPB-10), keeping the export on the founder's computer is **not an independent security boundary**. A compromise of that computer can reach the export and its hash</li></ul> |
| Related | — |

### CDR-08 — The response depends on one person; if the founder can't act, an attacker-held Worker keeps serving

| Field | Content |
|---|---|
| Severity / Evidence / Type | High / CONFIRMED / Operational weakness |
| Sources | R5 SV-9: "Owner only". R5 §5.5: the caretaker is close-only and "**BLOCKED as a safeguard**". V1.0 L3902: "If the founder does not see or cannot act on an alarm, nobody else does, unless decision D27 appoints someone" |
| Scenario | A compromise while the founder is unavailable |
| Impact | Unbounded exposure; no containment |
| Existing safeguard | Fail-closed behaviour (but enforced by the Worker, CDR-02) |
| Recommendation | Decide D27 with this scenario in view. Consider whether any second person could hold a narrowly scoped emergency-stop ability (a founder decision) |
| Related | D27 (OPEN) |

### CDR-09 — No criteria for declaring a suspected compromise from non-register signals

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / NOT ESTABLISHED / Documentation gap |
| Sources | R5 L450: "or other signs". R5 L553, L587: the founder decides. SR2 RIE-13 |
| Impact | Inconsistent responses: under-reaction (no rotation) or repeated closures |
| Recommendation | List concrete triggers (unexpected deployment, token, member or secret change; unknown sign-in; an unexplained alarm) and the default action for each |
| Related | R-POL (OPEN) |

### CDR-10 — The effectiveness of revocation and secret rotation is unverified

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / UNVERIFIED / Unverified provider dependency |
| Sources | V1.0 L4013: how quickly "the deletion of an ordinary token takes effect" isn't stated. L4022: temporary-credential limits "not stated". V1.0 limit 8: secret rollback "not documented". R5 §5.7: propagation "not stated" (PV-7). PV-8 NOT RUN |
| Impact | A window after rotation in which old credentials still work; a rollback that brings back old secrets |
| Recommendation | Keep PV-7 and PV-8 as conditions for relying on rotation. Add "confirm refusal" steps (CDR-04) |
| Related | UQ-04 (OPEN) |

### CDR-11 — The compromise response doesn't link to personal-data breach obligations

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / CONFIRMED (the gap) / Documentation gap |
| Sources | V1.0 L2722: obligations include "breach intimation to affected users without delay and a detailed report to the Board within seventy-two hours"; "need legal advice before launch (D14)". R5 §4.2 (b) has no such step |
| Scenario | A forged loosening exposes a taken-down personal-data notice |
| Impact | Possible legal non-compliance |
| Recommendation | Add a legal-assessment step to the compromise procedure. The legal content belongs to D14 (OPEN). **This review makes no legal conclusion** |
| Related | D14 (OPEN) |

### CDR-12 — V1.0 and R5 describe different response procedures; no runbook exists

| Field | Content |
|---|---|
| Severity / Evidence / Type | Low / CONFLICT / Documentation gap |
| Sources | V1.0 L4571 versus R5 §4.2 (b). V1.0 L4635: "Runbooks in `docs` for deploy, rollback, restore, secret rotation" (planned) |
| Recommendation | One consolidated compromise runbook in Version 1.1 |

### CDR-13 — No compromise, rotation or recovery procedure has been exercised

| Field | Content |
|---|---|
| Severity / Evidence / Type | Informational / CONFIRMED / Documentation gap |
| Sources | R5 L625: "A timed rotation drill is part of the launch gate". V1.0 §17.11: tests "none has been run". R5 §5.5: CT-1 to CT-6 not run |
| Recommendation | Keep the rotation drill as a launch gate. Include CDR-03's full order in it. Include the procedures in the human review (UQ-03) |

---

## 11. Recommended corrections

Recommendations only. None is approved or implemented.

| # | Recommendation | Findings |
|---|---|---|
| RD-1 | Design (not yet a runbook) one rotation procedure covering email, password manager, Cloudflare sign-in and sessions, tokens, members, Access identities (including the break-glass identity provider), deployment credential, Neon roles, Worker secrets and witness key. Replacements are confirmed to work before old credentials are revoked, where appropriate, and revocation is confirmed at each step | CDR-03, CDR-10 |
| RD-2 | A persistence sweep and revocation confirmation added to the reopening conditions | CDR-04 |
| RD-3 | An emergency stop that doesn't depend on Worker code, documented with its own dependencies | CDR-02 |
| RD-4 | A defined cadence for founder review of account-level evidence; investigate provider notifications (UNVERIFIED) | CDR-01 |
| RD-5 | An incident step that preserves logs, kept outside the main account and Worker | CDR-07 |
| RD-6 | Concrete suspected-compromise triggers, with a default action for each | CDR-09 |
| RD-7 | An email and password-manager compromise procedure, and an alert channel independent of that email | CDR-05 |
| RD-8 | Neon administrative and migration roles brought into the threat model and the rotation list | CDR-06 |
| RD-9 | A legal-assessment step for personal-data exposure (content under D14) | CDR-11 |
| RD-10 | One consolidated compromise runbook | CDR-12 |
| RD-11 | Decide D27 with the founder-unavailable compromise in view | CDR-08 |
| RD-12 | The rotation drill extended to the full order; all procedures included in the human review | CDR-13 |

---

## 12. Unresolved founder decisions and questions

| Item | Question | Status |
|---|---|---|
| D46 | Accept that under (a) an account attacker can rotate the witness key and reach the witness (CDR-03)? | OPEN |
| D27 | Should anyone besides the founder hold any emergency ability (CDR-08)? | OPEN |
| D53 | Where the backup key is kept; the password manager as a single point of failure (CDR-05) | OPEN |
| D14 | Breach obligations after a compromise (CDR-11) | OPEN |
| R-POL | Closure triggers, and their extension to non-register signals (CDR-09) | OPEN |
| D55 | Closure behaviour when the gate can't be read | OPEN |
| D42, D44 | Witness count; restart after loss | OPEN |
| UQ-03 | Who reviews the compromise procedures | OPEN |
| UQ-04 | Provider tests PV-7 and PV-8 (rotation and revocation timing) | OPEN; tests CONDITIONAL |
| New | Should an emergency stop independent of the Worker be designed (CDR-02)? | OPEN |

---

## 13. Overall assessment

**Material weaknesses identified; correction required.**

**Reasons:**
1. **The documented detection and closure mechanisms are mostly run or enforced by the Worker** (CDR-01, CDR-02). The sources themselves state that the account holder can replace the Worker (V1.0 L3110), and that a compromise "Possibly not" detected carries "No guarantee" (R5 RB-8).
2. **The rotation procedure is incomplete in scope and order** (CDR-03). The reopening conditions don't verify that the attacker is gone (CDR-04).
3. **The response rests on one person** (CDR-08), and the channels that would alert that person can themselves be compromised (CDR-05).
4. **"Insufficient evidence" was considered.** Much remains UNVERIFIED (CDR-10), and nothing has been exercised (CDR-13). But the weaknesses above follow from the documented design, regardless of provider behaviour.

**Positive observations (design intent only, untested):**
- fail-closed serving on a detected compromise (SV-9);
- an explicit compromise procedure with a sensible rotation-before-genesis rule;
- the conservative "keep tightening, reject loosening" default;
- re-verification of window notices;
- candid statements of what can't be established;
- a rotation drill as a launch gate.

This review approves no decision. UQ-03 remains OPEN.

---

## 14. Source references

| Ref | Location | Used for |
|---|---|---|
| V1.0 L2120–2124 | §14.3 guarantee table | `api` theft; migration and administrative roles outside the threat model |
| V1.0 L2621–2650 | §16.1, §16.2 | Access; roles; short admin sessions |
| V1.0 L2691 | §16.7 | Worker secrets; lock-check credential reach; secret scan recommended |
| V1.0 L2705, L2722 | §16.8 | Log retention; breach obligations |
| V1.0 L3066 | §16.13 | Switch holder |
| V1.0 L3110, L3222–3230 | §16.13 | Account holder replaces software; limits 4, 6, 7, 8 |
| V1.0 L3310 | §17.5 | Password manager; two-factor; offline recovery codes |
| V1.0 L3321, L3902 | §17.6, §17.10 | Alarm routes; founder only |
| V1.0 L3694 | §17.9 | Provider account compromised |
| V1.0 L3885, L3906, L3933, L4003, L4013, L4022 | §17.10 | Support only route; lock check; session credential; computer compromised; revocation timing |
| V1.0 L4565–4572, L4635 | §20, §21 | Failure rows; planned runbooks |
| V1.0 L4677, L4716, L4744–4746 | Risk register | Risks 24, 63, 91, 92, 93 |
| R5 L217–256 | R-POL, D44, D42/D46 | Decision context |
| R5 L395–520 | §4.1, §4.2 | Copy path; compromise procedure; authenticity limits; epochs |
| R5 L538–685 | §5.1 to §5.4 | Rules; RB-8; repudiated list; serving; reopening |
| R5 L686–790 | §5.5, §5.7 | Caretaker; emergency list and switch |
| PROP L847 | Operations | Monthly review of members and credentials |
| REV H-13, M-16 | Final review | Rotation order; who may rotate |
| AUD R-23, R-31 | Audit | Migration role use; password manager |
| SR1, SR2 | Earlier reviews | Cross-references in section 9 |
| UQ-03 document | Decision preparation | Reviewer status |

---

*INVESTIGATION ONLY — NOT APPROVED. This is an AI-assisted preliminary review for founder-led examination. It is not an independent human security audit or a provider verification, and it does not prove security. Only the new review document was created. No code, scripts, configuration, accounts, resources, credentials, deployments, tests, payments, database changes or Git commits were created.*
