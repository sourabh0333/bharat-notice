# Bharat Notice — Security Review 6: User Privacy, Personal Data and Data Protection

> **INVESTIGATION ONLY — NOT APPROVED**

| Field | Value |
|---|---|
| Review | Security Review 6: how Bharat Notice collects, processes, stores, exposes, shares, retains and protects personal information |
| Status | Investigation only; NOT APPROVED |
| Prepared | 24 November 2026, by the AI assistant (Claude), as review assistant to the founder |
| Related | Security Reviews 1 to 5; UQ-03 decision document |

**Short answer.**
- **The core design is strongly minimising.**
  - No accounts in any proposed stage.
  - Bookmarks, reminders and preferences stay on the phone.
  - A "never collected" list rules out Aadhaar, bank details, passwords, OTPs, phone numbers, precise location and advertising identifiers.
  - In Stage 2, anonymous installations hold a random identifier, a hashed secret, a push token, a language and a list of public notice identifiers.
- **Personal data still exists in Stage 1,** and the documents do not handle it consistently:
  - reporters' and requesters' emails;
  - network addresses in platform logs;
  - error-tracker events;
  - admin identities.
- **What is missing before launch:**
  - a reconciled data inventory;
  - a retention rule for the mailbox;
  - a privacy incident process;
  - a user-rights process;
  - a privacy notice;
  - legal answers on applicability, children and installation data.

---

## 1. Review status and limitations

**What this review is not:**
- **AI-assisted and preliminary.** The founder is conducting the review, with Claude as an AI review assistant.
- **Not an independent human privacy or security audit.** UQ-03 remains **OPEN**.
- **Not legal advice.** It does not say whether any law applies, and does not declare Bharat Notice compliant or non-compliant. Legal questions are listed for qualified advice (section 19).
- **Not provider verification.** No provider behaviour has been verified by this review. Provider statements come from the source documents, which mark them [V] (documented), [P] (to be prototyped) or [T] (to be tested).
- **Not tested, and nothing is implemented.** The audit records that "The project folder contains no code" and that no test has been run [AUD L436]. The safeguards cited below are of different kinds, and none is implemented or independently verified:
  - **design requirements** stated in the architecture (for example "No installation record is created at first launch");
  - **provider statements** the sources mark [V], documented by the provider but not checked by this review or configured for this project;
  - **assumptions or proposed values** marked [A];
  - **items awaiting a prototype or test**, marked [P] or [T].

  A documented design requirement or provider capability is not evidence that the control has been built, configured or works.
- **Not an approval.** It approves nothing and changes no decision status.

**Three groups of people, kept apart.** "Personal data" in this project means three different things:
1. **App users (citizens):** people who use the Android app, or who email the service. This is the main subject of this review.
2. **People named in government documents:** officials, and private individuals in lists. Their data is handled by R5's exclusion policy and D43, examined in SR4. Here it is cross-referenced only where it reaches the same stores or providers.
3. **The founder, caretaker and any second reader:** admin identities and sign-in records.

**Two kinds of deletion, kept apart.**
- **Deletion of a user's own data** (for example "Delete my data from the server") is assessed here.
- **Deletion of government documents and notices** (procedure D, D43) was assessed in SR4 and is not re-examined.

**Evidence labels:**
- **CONFIRMED:** explicitly established by the sources.
- **PARTIALLY ESTABLISHED:** some details exist; important parts are missing.
- **NOT ESTABLISHED:** the sources do not establish the control.
- **CONFLICT:** the sources disagree.
- **UNVERIFIED:** provider or implementation behaviour needs testing or external confirmation.
- **INFERENCE — NOT TESTED:** a reasoned possibility that the sources don't establish.

**Abbreviations:**
- **V1.0:** `TECHNICAL_ARCHITECTURE.md` (the founder's `TECHNICAL_ARCHITECTURE(9).md`); line numbers are given as L.
- **R5:** `FOUNDER_DECISIONS_STAGE_1.md`, Revision 5.
- **FDR:** `FOUNDER_DECISION_REGISTER_STAGE_1.md`.
- **AUD:** `TECHNICAL_ARCHITECTURE_AUDIT_V1.0.md`.
- **PROP:** `TECHNICAL_ARCHITECTURE_V1.1_CORRECTION_PROPOSAL.md`.
- **REV:** `TECHNICAL_ARCHITECTURE_V1.1_FINAL_REVIEW.md`.
- **SR1 to SR5:** Security Reviews 1 to 5.

**Stages.**
- **Stage 1** is the launch scope.
- **Stage 2** adds push, anonymous installations, automated collection and optional AI.
- **"Deferred"** means in neither stage, for example accounts (D6).

Each item is labelled with its stage.

---

## 2. Source documents inspected

| Document | Parts read for this review |
|---|---|
| V1.0 | Requirements R3, R4, R10 (L203–210); §5 identity and AI options (L589–700); §7 stage scope (L946); §8.4–8.11 (identity, local storage, offline, notifications, Play constraints, FCM token); §10.3, §10.5–10.10 (search, bookmarks, housekeeping, errors, logging, anonymous installations); §11 citizen tables (L1610, L1652); §15 in full (notifications, consent, lifecycle, stage summary); §16.1–16.3, §16.7, §16.8, §16.10; §16.12 (request log, retention schedule, "what cannot be promised"); §17.6 and §17.8 (monitoring, backup role and encryption); §20 incident table; §22 risk register (L4660); §23 decisions and status register (L4752–4942) |
| R5 | §6.1–6.7 (data held, exclusion, legal gates, Q-L1 to Q-L10, deferral, exclusion failure, backup exclusion); §8.1 working copies; caretaker and serving rows (L640, L692–696); roles (L117–118) |
| FDR | Decision rows (L67–85); UQ rows (L387–398); legal questions (L410–419); source issues ISS-01 to ISS-12 (L465–476); closing statement (L512) |
| AUD | R-21, R-27, R-39; test table (L436–459); §C personal-data points (L259) |
| PROP | PUB-6 (L531–537); DAT-7 (L576); monitoring (L888–891); "no new provider" (L126) |
| REV | H-10 (L286); M-13 (L309); Stage 1 scope (L394) |
| SR1 to SR5 | Findings on personal data, backups, logs, credentials, breach obligations and offline copies (section 16) |

**Method.**
- **Delegated extraction.** Two read-only extraction passes were delegated to sub-agents.
- **Direct reading.** The reviewer read V1.0 §8.4–8.5, §10.5–10.10, §15.5 and §16.8–16.10 directly.
- **Spot-checks.** Every quotation below was spot-checked against the source by line number.
- **Files left unmodified.** No source document was modified (the check is recorded in section 21).

---

## 3. Personal-data inventory

**Inventory by stage, assembled by this review from the sources.** No single source inventory covers all of it (PRIV-01).

| Data | Group | Stage | Where | Retention stated | Source |
|---|---|---|---|---|---|
| Network (IP) address in request logs | Users | 1 | Cloudflare logs | "3–7 days" [V] | V1.0 L2705, L1575 |
| Request route, status, duration, request ID | Users (behavioural) | 1 | Workers Logs | 3 days (Free) or 7 days (Paid) [V] | V1.0 L1476 |
| Error events | Users (possibly) | 1, at public release | Sentry | **Not stated** | V1.0 L802, L1478; R5 L803 |
| Uptime-monitor records | Possibly | 1 | UptimeRobot | **Not stated** | R5 L803; PROP L888 |
| Problem, takedown and correction reports: "the requester's email address and what they say" | Users and requesters | 1 | "Mailbox; database request records; backup sets" | **Not decided** (Q-L6; PROP DAT-7 proposes "2 years after the request is closed" [A]) | R5 L799; PROP L576 |
| Bookmarks, reminders, interests, category and language choices, inbox | Users | 1 | **Device only** | "User-controlled" | V1.0 L2706 |
| Downloaded originals and cached notices | Public content (may include third-party data in documents) | 1 | Device | User-controlled | V1.0 L1113–1115 |
| Admin identities in audit rows | Admins | 1 | Database; backup sets | Audit log "kept indefinitely" | V1.0 L1479; R5 L801 |
| Cloudflare Access sign-in records | Admins | 1 | Cloudflare | "if available on the plan [P]" | R5 L465 |
| Installation ID, secret hash, language, created and last-seen dates | Users | 2 | Database | Until deleted by the user, 12 months without contact (D22), etc. | V1.0 L1570 |
| FCM push token (tracked-notice alerts) | Users | 2 | Database; Google FCM | Until invalid, stale (270 days at the latest), replaced, or opted out | V1.0 L1572, L1560 |
| FCM token and category-topic subscriptions (category alerts) | Users | 2 | Device and **Google's FCM service** only | Until opt-out or FCM expiry | V1.0 L2711, L2613 |
| Tracked notice identifiers | Users | 2 | Database and device | Until untracked; "a proposed 90 days after the notice closes" | V1.0 L1573 |
| Outbox rows referring to an installation | Users | 2 | Database | "A proposed 30 days after reaching a final state" | V1.0 L1574 |
| Installation deletion list (identifiers and dates) | Users | 2 | Register; backup exports | Register kept "Indefinitely" | V1.0 L1578, L2893, L2930, L3557 |
| Google account ID, email, name | Users | **Deferred** (D6) | Server | "Until account deletion" | V1.0 L2712 |

**"Never collected"** [V1.0 L2716]: "Aadhaar or other government identifiers, bank or payment details, passwords, OTPs, phone number (in either stage), precise location, contacts, advertising identifier, date of birth, caste or income data." R10: "Never collect Aadhaar numbers, bank credentials, passwords or OTPs" [V1.0 L210]. Schema: "There are no columns for Aadhaar numbers, bank details, passwords or OTPs anywhere in the schema (R10)" [V1.0 L1652]. PAN is not named; it falls under "other government identifiers".

**Personal data of other people inside government documents** [V1.0 L2718; R5 §6.1–6.2] is outside the user inventory and is covered by SR4.

---

## 4. Data collection and minimisation

**What the sources establish (CONFIRMED, as design):**
- **Login is never required.** R3: "Login is optional; browsing works without registration"; "Login is never required for any feature" [V1.0 L203]. "Login is never required for anything, in any stage" [V1.0 L1100].
- **Accounts are deferred.** "Optional account creation for cross-device synchronisation: **not included; deferred**" [V1.0 L1098]. D6 is **Open** [V1.0 L4881]. "Phone-number and OTP sign-in are not proposed in any stage" [V1.0 L1100].
- **No installation at first launch.** "No installation record is created at first launch" [V1.0 L1104]. Stage 1 has "no Firebase project… no installations and no push" [V1.0 L946].
- **No portal capture.** "The app never asks for, stores or transmits Aadhaar numbers, bank details, passwords or OTPs, and it never embeds government portals in a way that could capture what the user types into them" [V1.0 L1107].
- **Eligibility stays on the device.** "Eligibility filtering happens on the device against preferences that stay on the device" [V1.0 L2716].
- **No analytics SDK.** "No third-party analytics or advertising SDK in the MVP" [V1.0 L2720]. D19 recommends "(b) aggregate server-side counts only", and is **Open** [V1.0 L4776, L4894].

**Where minimisation is incomplete:**
- **The email channel.** Reporters may send "sensitive personal data they were not asked for" [PROP L535]. Nothing limits what arrives (PRIV-02).
- **Error events.** Their content is not specified (PRIV-03).
- **The inventory statement.** V1.0 states the server holds "no data about any citizen apart from short-lived request logs" [V1.0 L2701, L946]. The audit found this wrong for requesters (AUD R-39; PRIV-01).

**Assessment.** Data actively collected from users is genuinely minimal. The gaps are in data that arrives **incidentally**: emails, logs and error reports.

---

## 5. Account and authentication privacy

**Citizens.**
- **No citizen account exists in Stage 1 or Stage 2** (deferred, D6 Open). There is therefore no citizen password, recovery flow, email or phone login, or session.
- **Stage 2 installation credential:**
  - It is a bearer token `bn1.<id>.<secret>`. The secret is held on the server "SHA-256 hash only", and the token is "never logged and never sent in a URL" [V1.0 L1490–1497].
  - It is stored with `expo-secure-store` and excluded from Android Auto Backup by default: "This default must not be switched off" [V1.0 L1501].
  - "All failures return the same `401` response, so a caller cannot learn whether an ID exists" [V1.0 L1511].
  - There is "no endpoint that takes an installation ID as a parameter" and "no endpoint that lists installations or reveals whether one exists" [V1.0 L1540–1542].
  - "There is no remote sign-out for an anonymous installation; the record ages out" [V1.0 L1586].
- **Deferred accounts.** If added, "the addition is Google sign-in" [V1.0 L1100], storing "Google account identifier, email, name" [V1.0 L2712]. Its privacy design is not specified beyond that. "Reads of sensitive screens (user data, if any) are audited once accounts exist" [V1.0 L2735].

**Admins.**
- **Cloudflare Access** protects the admin hostname: "Only allow-listed email addresses can pass" [V1.0 L1334].
- **Sessions** are "short-lived and bound to the identity provider's multi-factor authentication" [V1.0 L2638].
- **The caretaker** signs in "through Cloudflare Access with the caretaker's own identity" [R5 L696]. Whether a second factor is required for the caretaker is **UQ-05, OPEN** [FDR L391].
- **Credential concentration.** Admin account takeover is examined in SR3 (CDR-05: credential concentration in the password manager and email).

**Can someone browse without an account?** Yes, by design [V1.0 L1088–1092]. **UNVERIFIED** until built.

**Do APIs or logs expose account information?** There are no citizen accounts. "Logs never contain tokens, push tokens or request bodies from users" [V1.0 L1477]. However, the installation ID "may appear in database keys and, shortened, in logs" [V1.0 L1492].

---

## 6. User activity and behavioural data

| Activity | Where it is held | Source | Status |
|---|---|---|---|
| Saved notices, bookmarks, reminders | Device only in Stage 1. "The server is not told which notices a user has saved" | V1.0 L1449 | CONFIRMED (design) |
| Stage 2 tracked notices | Server, against an anonymous installation | V1.0 L1450 | CONFIRMED (design) |
| In-app inbox | Device. "The server never keeps a per-user inbox" | V1.0 L2459 | CONFIRMED (design) |
| Offline search | Device: "Offline search runs against the local database" | V1.0 L1125 | CONFIRMED (design) |
| Online search queries and viewed notices | Pass through the public API; logs record "route, status, duration" | V1.0 L1440, L1476 | **Whether query text or notice identifiers appear in Workers Logs, Cloudflare platform logs or Sentry events is NOT ESTABLISHED.** Logging of query strings: NOT ESTABLISHED |
| Network address | Cloudflare logs, 3–7 days | V1.0 L2705 | CONFIRMED (stated); provider behaviour [V] not checked here |
| App analytics | None; D19 Open | V1.0 L2720, L4776 | CONFIRMED (design) |
| Device identifiers | Advertising identifier never collected; the FCM token is the only device-linked identifier (Stage 2) | V1.0 L2716, L2708 | CONFIRMED (design) |
| Location | "precise location" never collected | V1.0 L2716 | Coarse location: NOT ESTABLISHED (not mentioned). Inference: an IP address implies approximate location |
| Category interests (Stage 2) | FCM topics "one per category and language", held at Google | V1.0 L1132, L2613 | CONFIRMED (design); what Google retains: UNVERIFIED |

**Can activity reveal sensitive interests?** INFERENCE — NOT TESTED:
- Searches or viewed notices for welfare, disability, caste-category, widow-pension or minority scholarships could reveal a person's circumstances.
- In Stage 1, that link to an individual exists only through the network address in platform logs, which is short-lived.
- On the device, bookmarks and reminders reveal the same interests to anyone using the phone (section 11; PRIV-04).

V1.0's treatment of topics as "only information that is already public" [V1.0 L2499] concerns the topic's content. It does not consider what a subscription reveals about the subscriber (PRIV-11).

---

## 7. Storage locations and access boundaries

| Location | Personal data that may exist | Who can access | Documented controls | Gaps |
|---|---|---|---|---|
| Neon PostgreSQL | Stage 1: requester records (R5 L799; CONFLICT with V1.0, PRIV-01), admin identities in audit rows. Stage 2: installation tables | `api` role; `backup` role sees "Everything, including, from Stage 2, installation secret hashes and push tokens" [V1.0 L3362]; migration role; Neon administrative role; anyone with a restored copy or branch [V1.0 L2634] | Roles and privileges (§14.3); processor role has no privilege on citizen tables [V1.0 L2632]; query scoping by installation [V1.0 L1541] | Logging of direct database, branch or restored-copy reads: NOT ESTABLISHED (PRIV-10). Location Singapore under D5 (a), "revisit after legal advice", Open [V1.0 L4762, L4880] |
| Cloudflare Workers | Transient request data; logs | Founder (account) | "Logs never contain tokens, push tokens or request bodies from users" [V1.0 L1477] | Query strings and route detail: NOT ESTABLISHED |
| Cloudflare R2 | Documents (third-party data, SR4); backup sets, which contain requester records and, in Stage 2, installation data [V1.0 L3412] | Founder; backup credentials | Backups encrypted before upload [V1.0 L3412] | Retention of user data in backups: see PRIV-06 |
| Cloudflare Queues / outbox | Stage 2 outbox rows referring to installations | `api` role | Retention proposed 30 days [V1.0 L1574] | Whether outbox rows are removed when a user deletes their installation: NOT ESTABLISHED |
| Firebase Cloud Messaging | Stage 2 tokens; topic subscriptions | Google | Payload "never contains anything about the recipient" [V1.0 L2517] | Google-side retention: UNVERIFIED |
| Local Android storage | Bookmarks, reminders, inbox, preferences, cached notices, downloaded originals | Anyone using the unlocked phone | App-private storage [V1.0 L1115]; secure storage for credentials. "cached notice content is public information and is not encrypted" [V1.0 L2697] | Encryption of bookmarks and preferences: NOT ESTABLISHED; Android Auto Backup of local data: "to be tested [T]" [V1.0 L1106] |
| Admin dashboard | Aggregate counts only for installations [V1.0 L1543]; request records (if in the database) | Owner, Editor, Verifier, Viewer [V1.0 L1341–1344]; caretaker [R5 L696] | Access; roles; audit of actions | Which roles see requester records: NOT ESTABLISHED |
| Mailbox ("report a problem"; contact address) | Reporters' emails and messages, including unsolicited sensitive data | Founder; caretaker "can log the request" [R5 L640] | — | Provider "NOT FOUND"; retention Q-L6 OPEN; access rule NOT ESTABLISHED (PRIV-02) |
| Logs and error reports | IP (Cloudflare); routes (Workers Logs); error events (Sentry); uptime records | Founder; providers | Workers Logs 3/7 days [V] | Sentry and UptimeRobot scope and retention: NOT ESTABLISHED (PRIV-03) |
| Backup copies | Database dumps with requester records; Stage 2 installation data; register export with installation deletion list [V1.0 L3557] | Founder; backup key holder | Encryption; deletion list re-applied after restore [V1.0 L1578] | Retention conflicts (SR1 CPB-12); drives on the founder's computer (SR4 DD-12) |
| AI provider (Stage 2) | Documents, which may contain third-party personal data [V1.0 L2938]; not app-user data [V1.0 L606] | Provider | Pre-screen before sending [V1.0 L1712] | Free-tier use "to improve Google products and may be read by human reviewers" [V1.0 L599]; D7 (b) during development (PRIV-11) |
| Founder's computer and drives | Working copies (R5 §8.1); backup sets; mailbox client copies (inference) | Founder | D50 whole-disk encryption: OPEN [FDR L83] | SR1 CPB-03; SR4 DD-12 |

**Rule observed:** a control is not assumed because a provider offers it. For example, Cloudflare Access sign-in records exist "if available on the plan [P]" [R5 L465]. That is UNVERIFIED.

---

## 8. Third-party data sharing

| Third party | Data that may leave direct control | Purpose stated? | Scope stated? | Retention stated? | Access stated? |
|---|---|---|---|---|---|
| Cloudflare (Workers, R2, Access, logs) | IP addresses, routes, admin sign-ins, backup sets | Yes (hosting, abuse prevention) | Partly | Logs 3–7 days [V]; Access records [P] | No |
| Neon (Singapore under D5 (a)) | Requester records; Stage 2 installation data | Yes | Partly | Point-in-time history (V-11, R5 L1201): UNVERIFIED | No. Cross-border position: legal question (D5, D14) |
| Google FCM (Stage 2) | Tokens; topic subscriptions (categories, language) | Yes | Yes for payloads [V1.0 L2517] | No (Google's own) | No |
| Sentry (error tracking) | Error events; content NOT ESTABLISHED | Yes | **No** | **No** | No |
| UptimeRobot | Monitor records | Yes | No | No | No |
| Mailbox provider | Reporters' emails | Yes | No | No (Q-L6) | No. **Provider not named** [PROP L535, L576] |
| Google Play | Data safety form; the developer's public name and address [V1.0 L1237, L1241] | Yes | — | — | — |
| AI provider (Stage 2, optional) | Notice documents; never app-user data [V1.0 L606] | Yes | Yes | AI run records 12 months [V1.0 L2924]; provider side per tier [V1.0 L599] | Free tier: may be read by human reviewers [V1.0 L599] |
| Expo | "Optional (builds are local)" [V1.0 L995] | — | Not stated | — | — |

**Contradiction:** PROP L126: "None is a new provider, service or account". REV M-13: this "contradicts the staging account and the mailbox provider" [REV L309].

**Assessment.** The sources name every main provider, but give **no processor list** with purpose, data scope, location, retention and access for each one (PRIV-11).

---

## 9. User rights and privacy operations

| Operation | Stage 1 | Stage 2 | Source | Status |
|---|---|---|---|---|
| Access to one's data | Not specified for requester emails | Not specified for installation data. Inference: data is on the device or derivable from it | — | NOT ESTABLISHED |
| Correction | Not specified | Not applicable to anonymous records | — | NOT ESTABLISHED |
| Export | Not specified | Not specified | — | NOT ESTABLISHED |
| Account deletion | No accounts | No accounts | V1.0 L1098 | Not applicable |
| Deleting server-side data | Requester data: no process; DAT-7 proposes deletion after a stated period [PROP L576] | "Delete my data from the server" deletes the installation, push token and tracked list "normally within the same request" [V1.0 L1519] | V1.0 L1519; PROP L576 | Stage 2: PARTIALLY ESTABLISHED (copies remain, PRIV-06). Stage 1: NOT ESTABLISHED |
| Withdrawing consent | Notification permission; each feature has its own switch | Switching tracked-notice alerts off deletes the installation | V1.0 L2474 | CONFIRMED (design) |
| Privacy complaints and grievances | V1.0 lists "published contact details for data questions, a grievance process" as legal obligations | Same | V1.0 L2722 | Process: NOT ESTABLISHED |
| Users who cannot access their data | Inference: no accounts, so this mostly doesn't arise. An anonymous installation "cannot restore data for one" person [V1.0 L1589] | Lost phone: no remote sign-out [V1.0 L1586] | V1.0 L1586–1589 | CONFIRMED limitation |

**Distinction from SR4.** SR4 examined deletion of government documents and their copies. Here, deleting a user's data affects different stores: the installation tables, the push token, FCM, outbox rows, logs, the mailbox and backups. **Deleting an installation does not delete every copy** (PRIV-06).

---

## 10. Data retention and lifecycle

| Data | Documented rule | Status |
|---|---|---|
| Request logs with network address | "Automatically after 3–7 days" [V1.0 L1575] | CONFIRMED (stated); [V] provider behaviour |
| Workers Logs | 3 days (Free), 7 days (Paid) [V1.0 L1476] | CONFIRMED (stated) |
| Sentry events | — | **NOT ESTABLISHED** |
| Uptime monitor | — | **NOT ESTABLISHED** |
| Cloudflare Access records | "if available on the plan [P]" [R5 L465] | UNVERIFIED |
| Mailbox and requester records | Q-L6, OPEN; PROP DAT-7 proposes 2 years after closing [A] | **NOT ESTABLISHED** (decision pending). "Whether it is needed before launch is unsettled (ISS-03)" [FDR L415] |
| Audit log (admin identities) | "kept indefinitely"; "not pruned" [V1.0 L1479, L2736] | CONFIRMED |
| Installation records | User deletion; 12 months without contact; 30 days if never activated; 30 days after revocation [V1.0 L1548–1550] | CONFIRMED (design); D22 Open |
| Previous secret hash | 24 hours [V1.0 L1571] | CONFIRMED (design) |
| Push tokens | Invalid, replaced, stale (270 days at the latest), opt-out, installation deleted [V1.0 L1572, L1560] | CONFIRMED (design) |
| Tracked notices | Until untracked; 90 days after closing (proposed) [V1.0 L1573] | CONFIRMED (design) |
| Outbox rows | 30 days after a final state (proposed) [V1.0 L1574] | CONFIRMED (design); behaviour on user deletion NOT ESTABLISHED |
| Installation deletion list | Register "Indefinitely" [V1.0 L2930] | CONFIRMED |
| Backups | V1.0: "30 daily and 12 monthly" [V1.0 L2928]. R5 changes the backup design (D24, D18). SR1 CPB-12: retention "defined inconsistently" | CONFLICT (SR1 CPB-12) |
| Device copies | "User-controlled" [V1.0 L2706] | CONFIRMED |
| Temporary working files (founder's computer) | R5 §8.1 working-copy rules (document intake); mailbox client copies: NOT ESTABLISHED | PARTIALLY ESTABLISHED |
| Inactive accounts | No accounts | Not applicable |

**Can personal information remain after deletion?** Yes, the sources say so:
- "A deleted installation can remain inside encrypted backups until they expire. The privacy notice must say so" [V1.0 L1578].
- More broadly: "This policy does not promise that deleted information disappears at once from every backup" [V1.0 L2886].

---

## 11. Notification privacy

**Stage 1: local reminders only.** Stage 1 has no push [V1.0 L946].
- Reminder text "names the notice, gives the date as last verified, and says 'confirm on the official site'" [V1.0 L2394].
- Inference: the notice's name may reveal an interest (for example a disability scholarship) on a lock screen.
- **Lock-screen visibility, notification-channel visibility settings, and any option to hide reminder content: NOT ESTABLISHED.**

**Stage 2: push.**
- **Payload.** "A push message carries only a short title, a short body and the notice identifier" [V1.0 L2451]. "It never contains anything about the recipient" [V1.0 L2517].
- **Topics.** "Topics carry only information that is already public… Any installed copy of the app can subscribe to any topic" [V1.0 L2499].
- **Category choices.** These "are stored on the device and are not sent to the API" [V1.0 L2503].
- **Google holds the token and subscriptions.** "Google's FCM service holds the registration token and topic subscriptions for any phone that uses a Stage 2 push feature. This is disclosed in the privacy notice" [V1.0 L2613]. The privacy notice does not yet exist (PRIV-12).
- **Token linked to one installation.** "A push token belongs to at most one installation. If a token is registered by a second installation… it is moved to the newer one" [V1.0 L1544].
- **Device change.** "Without an account, a reinstall or a new phone starts fresh on the server side" [V1.0 L1106]. Inference: a phone passed to someone else, without a reinstall or reset, keeps the installation and its tracked list. The new holder then receives those alerts until the record ages out [V1.0 L1586] (PRIV-13).
- **Automatic token creation.** Whether a token exists before any opt-in is **D26, Open** [V1.0 L2711, L4901].
- **Time-to-live.** "a time-to-live of at most 24 hours" [V1.0 L2541].
- **FCM credential.** "A leaked FCM credential would let an attacker message every user" [V1.0 L2499].

**Whether notification data is retained by Google:** UNVERIFIED.

---

## 12. Admin access and insider risks

**Roles.**
- Owner, Editor, Verifier, Viewer: "Viewer | Read-only access, including audit logs" [V1.0 L1341–1344].
- The Owner "Holds the Cloudflare account credentials and the Worker secrets" [R5 L117].
- **At launch every role is the founder.** A caretaker and a paid second reader are possible additions (D27, D36 OPEN). "A paid second reader (D36) is not a system user" [R5 L118].

**Citizen data in the dashboard.**
- "Admin screens show aggregate counts only. No admin screen displays an individual installation's tracked notices" [V1.0 L1543].
- No export function for citizen data is documented. Export: NOT ESTABLISHED as either present or forbidden.

**Paths outside the dashboard.** The dashboard's role restrictions don't govern these paths. Their documented scope differs:
- **The `backup` role.** "`SELECT` on all of the above and no write privilege on any table" [V1.0 L2088]. What it can see: "Everything, including, from Stage 2, installation secret hashes and push tokens"; "every dump is encrypted" [V1.0 L3362]. Read access to all tables is documented.
- **The migration role.** It owns all tables and functions; its "credential is kept offline and is never given to a running service" [V1.0 L2057].
- **The Neon administrative role.** "These are used manually, kept offline, and can disable triggers. They are outside the threat model of running services" [V1.0 L2123]. Inference: both roles can read citizen tables. Their exact read scope is not stated.
- **Restored copies and branches.** "occasional analysis by the developer is done against a restored copy or a branch, not with a standing credential" [V1.0 L2634]. Who may create them, how long they exist and how access is controlled: NOT ESTABLISHED.
- **Backup files.** Encrypted before upload [V1.0 L3412]. Readable by whoever holds the decryption key and the files (inference).
- **The mailbox.** Access rules: NOT ESTABLISHED (PRIV-02).

**Logging of access.** "Reads of sensitive screens (user data, if any) are audited once accounts exist" [V1.0 L2735]. There are no accounts, so that read-audit rule does not apply to requester records or installations. Whether reads through any of the paths above are logged, by Bharat Notice or by a provider, is **NOT ESTABLISHED**. That does not mean they are unlogged; the sources don't say (PRIV-10).

**Compromise.**
- V1.0 §20: "Compromised admin account | Unusual audit entries | — | Remove from Access; review audit log; correct any changes; rotate secrets" [V1.0 L4571]. This concerns changes, not data exposure (PRIV-08; SR3).
- A compromised founder email or password manager exposes the mailbox (SR3 CDR-05).

**Second reader and caretaker confidentiality.** A second reader reads originals [R5 L1154], which may contain third-party personal data. The caretaker "can log the request" [R5 L640], so may see requester emails. **No confidentiality rule for either: NOT ESTABLISHED.**

---

## 13. Children and vulnerable users

**What the sources establish:**
- "Part of the audience (scholarship and admission seekers) is under eighteen" [V1.0 L2722].
- V1.0 lists, among obligations under the Digital Personal Data Protection Rules, "verifiable parental consent for children's personal data" [V1.0 L2722].
- V1.0 says what that "requires in practice, need[s] legal advice before launch (D14)" [V1.0 L2722].
- D14's scope includes "data-protection duties including minors" [V1.0 L4771].
- **Age** is neither collected nor inferred. Date of birth is "Never collected" [V1.0 L2716].
- **Student information** (roll numbers, marks) is not collected from users. It appears only in government documents, which R5's exclusion policy keeps out of storage where their purpose is to list individuals [R5 L810].

**What is not established:**
- an age gate or age assurance;
- any special handling for minors;
- any rule for emails from minors in the mailbox;
- any rule for minors' data in logs.

This review states no legal conclusion about whether any rule applies (section 19, PRIV-09).

---

## 14. Privacy incident and breach response

**What exists:**
- **Legal statement only.** V1.0 lists "breach intimation to affected users without delay and a detailed report to the Board within seventy-two hours" as a legal obligation [V1.0 L2722]. It describes no procedure.
- **Exclusion failures.** R5 §6.6 covers personal data found in stored documents: "The procedure contains; it does not undo" [R5 L880]. Whether anyone must be notified is Q-L10, OPEN [R5 L852].
- **Compromise procedure.** SR3 CDR-11 found that it "doesn't link to personal-data breach obligations".
- **V1.0 §20** has rows for a compromised admin account and a leaked secret [V1.0 L4571–4572]. They cover restoring integrity, not assessing or notifying exposure.

**What is not established:**
- **Detection** of unauthorised access to the mailbox, Sentry, backups or (Stage 2) installation tables.
- **Evidence** available after such access.
- **Isolating** affected data.
- **Provider incidents:** handling a provider's incident notice.
- **Users:** notifying affected users, especially when there are no accounts and the only contact data is reporters' emails.
- **People:** responsibilities and response times.

See PRIV-08.

---

## 15. Attack and failure scenario assessment

**Number of scenarios: 27.** Scenarios 1 to 20 are required by the task. Scenarios 21 to 27 are additional scenarios the sources reveal. "Unprotected" means not covered by any documented control. No control is implemented.

| # | Scenario and what could happen | Data affected; who | Documented safeguards | What remains unprotected | Evidence | Sources | Related |
|---|---|---|---|---|---|---|---|
| 1 | A user account is accessed by an unauthorised person | No citizen accounts (D6 deferred). Stage 2 installation control if the device is held; admin account: SR3 | Installation secret in Keystore-backed storage; uniform 401 [V1.0 L1501, L1511] | Unlocked phone: "It does not protect data on an unlocked phone" [V1.0 L1589] | CONFIRMED (no accounts); limitation CONFIRMED | V1.0 L1098, L1586–1589 | PRIV-04, PRIV-13; SR3 CDR-05 |
| 2 | A database query exposes another user's data | Stage 2 installation data; Stage 1 requester records | Every citizen query scoped by installation ID; cross-installation tests planned [V1.0 L1541] | Requester records: no stated access scoping. Tests not run | PARTIALLY ESTABLISHED; UNVERIFIED | V1.0 L1538–1544; R5 L799 | PRIV-01, PRIV-10 |
| 3 | An API response returns non-public information | Requester records, installation data | Public endpoints "return only published data"; no write endpoint in Stage 1 [V1.0 L2644]; errors never expose stack traces or SQL [V1.0 L1470] | Not tested | PARTIALLY ESTABLISHED; UNVERIFIED | V1.0 L2644, L1470 | PRIV-14 |
| 4 | Search history reveals sensitive interests | Search terms; users | Offline search local [V1.0 L1125]; no analytics SDK | Online query text in logs or Sentry: NOT ESTABLISHED; linkable to IP for 3–7 days | NOT ESTABLISHED; INFERENCE — NOT TESTED | V1.0 L1476, L2705, L2720 | PRIV-03 |
| 5 | Bookmarks reveal employment, education or welfare interests | Bookmarks; users and their households | Device only; never sent in Stage 1 [V1.0 L1449] | Readable by anyone with the unlocked phone; encryption NOT ESTABLISHED; Android backup [T]. Stage 2 tracked notices on the server | CONFIRMED (device only); UNVERIFIED (backup) | V1.0 L1106, L1449, L1589 | PRIV-04 |
| 6 | Notification content exposes private information on a lock screen | Reminder text naming the notice; push titles | Reminder text names notice and date [V1.0 L2394]; push carries public text only [V1.0 L2517] | Lock-screen visibility: NOT ESTABLISHED | NOT ESTABLISHED | V1.0 L2394, L2517 | PRIV-04 |
| 7 | A notification token remains linked to a former user | Stage 2 token and tracked list | One token per installation; ageing out after 12 months; FCM unregistration [V1.0 L1544–1561] | Phone passed on without reinstall: alerts continue; no remote sign-out | CONFIRMED limitation; INFERENCE (continued alerts) | V1.0 L1586 | PRIV-13 |
| 8 | An administrator exports user data without a legitimate need | Requester records; mailbox; Stage 2 tables via database or backups | Aggregate-only screens [V1.0 L1543]; `backup` role read-only [V1.0 L2088] | Whether database, backup or mailbox reads are logged: NOT ESTABLISHED. No export rule | NOT ESTABLISHED | V1.0 L1543, L2088, L2634, L3362 | PRIV-10 |
| 9 | A support or error report containing personal information is exposed | Reporters' emails; error events | — | Mailbox provider, access and retention not defined; Sentry content not defined | NOT ESTABLISHED | PROP L535, L576; R5 L799, L803 | PRIV-02, PRIV-03 |
| 10 | Logs retain personal information longer than intended | IP, routes, error events | Workers Logs 3/7 days; Cloudflare logs 3–7 days [V] | Sentry, UptimeRobot, Access records: not defined | PARTIALLY ESTABLISHED | V1.0 L1476, L2705; R5 L465, L803 | PRIV-03; SR3 CDR-07; SR4 DD-04 |
| 11 | A backup contains deleted user information | Stage 2 installation data; requester records | Deletion list re-applied after restore; disclosure in privacy notice [V1.0 L1578] | Retention of backups inconsistent; requester records have no deletion list | PARTIALLY ESTABLISHED; CONFLICT | V1.0 L1578, L2928; SR1 CPB-12 | PRIV-06 |
| 12 | A user deletes their data but it remains elsewhere | Installation, token, tracked list | "Delete my data from the server" [V1.0 L1519] | Backups; shortened ID in logs; deletion list kept indefinitely; outbox rows (NOT ESTABLISHED). The token is deleted from the Bharat Notice database with the installation [V1.0 L1519]. What Google retains after that, or after FCM unregistration, is UNVERIFIED | PARTIALLY ESTABLISHED | V1.0 L1492, L1519, L1559–1562, L1578, L2930 | PRIV-06 |
| 13 | A third-party provider retains information beyond the intended period | Logs, errors, emails, FCM, Neon history | Cloudflare log periods stated [V] | Sentry, mailbox, Google, Neon history: not defined | NOT ESTABLISHED; UNVERIFIED | R5 L803; V1.0 L2613 | PRIV-11 |
| 14 | User information is sent to an AI provider unnecessarily | App-user data: no documented path. Third-party data in documents (Stage 2) | "What AI is never used for… Processing any personal data of users" [V1.0 L606]; pre-screen [V1.0 L1712]; R5: no online extraction service without legal assessment [R5 L1144] | Stage 2: documents reach AI "before a person has seen it" [V1.0 L2938]; free-tier use [V1.0 L599] | CONFIRMED (no user-data path); PARTIALLY ESTABLISHED (documents) | V1.0 L599, L606, L2938 | PRIV-11; SR4 DD-04 |
| 15 | A compromised admin account exposes multiple users' information | Mailbox (founder email); requester records; Stage 2 tables if the backup credential and key are also obtained (inference) | Access with MFA; aggregate-only screens | Mailbox exposure (SR3 CDR-05); no privacy breach procedure | PARTIALLY ESTABLISHED | V1.0 L2638, L1543, L3362 | PRIV-02, PRIV-08; SR3 CDR-05 |
| 16 | An attacker enumerates accounts through login or recovery | No citizen login or recovery. Installation endpoints: uniform 401, no lookup endpoint | [V1.0 L1511, L1542] | Deferred accounts would need their own design | CONFIRMED (design) | V1.0 L1511, L1542 | — |
| 17 | A user receives another user's reminder or notification | Stage 1 reminders are local; Stage 2 tracked alerts per installation | Token moved to newer installation [V1.0 L1544] | Phone passed on (scenario 7) | INFERENCE — NOT TESTED | V1.0 L1544, L1586 | PRIV-13 |
| 18 | A device shared by family members exposes saved information | Bookmarks, reminders, inbox, downloaded originals | None beyond Android's own lock | No app lock; not encrypted (cached content); accepted consequence [V1.0 L1589] | CONFIRMED limitation | V1.0 L1586–1589, L2697 | PRIV-04 |
| 19 | A minor's information is collected without a defined safeguarding process | Minors' emails; on-device data; Stage 2 installations | Minimisation; no age data [V1.0 L2716] | No age handling; legal requirements unknown | NOT ESTABLISHED | V1.0 L2722, L4771 | PRIV-09 |
| 20 | A privacy incident occurs but is not detected or answered in time | Any | Legal obligations listed only [V1.0 L2722] | No detection or response procedure | NOT ESTABLISHED | V1.0 L2722, L4571; SR3 CDR-11 | PRIV-08 |
| 21 | A reporter emails sensitive personal data (their own or another's) that then persists | Email content; reporters, possibly minors | DAT-7 proposed period [A]; Q-L6 | Mailbox, database and backups; no minimisation guidance to reporters | NOT ESTABLISHED | PROP L535, L576; R5 L799 | PRIV-02 |
| 22 | Platform logs link a network address to the notices a person viewed | IP and route; users | Short retention [V] | Route content: NOT ESTABLISHED; investigation use [V1.0 L3318] | PARTIALLY ESTABLISHED | V1.0 L1476, L2705, L3318 | PRIV-03 |
| 23 | Google learns users' category interests through topic subscriptions (Stage 2) | Topics per category and language | Disclosure in privacy notice [V1.0 L2613] | No assessment of what subscriptions reveal | INFERENCE — NOT TESTED | V1.0 L1132, L2499, L2613 | PRIV-11 |
| 24 | A leaked FCM credential is used to send messages to every user (Stage 2) | All subscribed users | Treated as sensitive [V1.0 L2499] | Phishing-style messages under Bharat Notice's name; no user-notification procedure | CONFIRMED (risk stated) | V1.0 L2499 | PRIV-08; SR5 NIP-04 |
| 25 | A restored database copy or developer branch holds citizen data outside normal controls | All database personal data | Encrypted dumps [V1.0 L3412]; "not with a standing credential" [V1.0 L2634] | Lifetime, access control, logging and deletion of branches and restored copies: NOT ESTABLISHED | NOT ESTABLISHED | V1.0 L2634, L3412 | PRIV-10 |
| 26 | Android Auto Backup copies local bookmarks to Google | Bookmarks and preferences | Credential excluded from backup [V1.0 L1501] | Local database behaviour "to be tested [T]" | UNVERIFIED | V1.0 L1106, L1501 | PRIV-04 |
| 27 | A caretaker or second reader sees personal data without a confidentiality rule | Requester emails; documents with third-party data | Own Access identity for caretaker [R5 L696] | No confidentiality or access rule | NOT ESTABLISHED | R5 L118, L640, L696, L1154 | PRIV-10 |

---

## 16. Cross-reference to Security Reviews 1–5

These findings are referenced, not changed.

| Earlier finding | Relevance to user privacy |
|---|---|
| SR1 CPB-03 (the founder's computer is the convergence point) | The mailbox client, backups and working copies converge there (PRIV-02, PRIV-10) |
| SR1 CPB-12 (backup retention defined inconsistently) | How long deleted user data persists in backups cannot be stated (PRIV-06) |
| SR1 CPB-15 (withheld personal-data documents persist in every backup location) | Third-party data; same backup stores as requester records |
| SR3 CDR-05 (credentials concentrated in the password manager and email) | Email compromise exposes the reports mailbox (PRIV-02) |
| SR3 CDR-07 (no step preserves logs; retention short or unverified) | Little evidence would remain after a privacy incident (PRIV-08) |
| SR3 CDR-11 (no link to personal-data breach obligations) | Same gap, here for user data (PRIV-08) |
| SR4 DD-03 (no deletion capability under deferral) | Document deletion; distinct from deleting user data (section 9) |
| SR4 DD-04 (logs, error reports and monitoring outside the deletion target) | Same stores hold user data (PRIV-03, PRIV-06) |
| SR4 DD-12 (deletion on drives isn't erasure; D50 undecided) | Applies to backup copies holding user data |
| SR5 NIP-09 (offline copies can't be recalled while offline) | The same device copies are a privacy store (PRIV-04) |
| SR5 NIP-15 (report channel has no response target) | The same mailbox is the main Stage 1 store of user data (PRIV-02) |
| AUD R-21 (a short number's hash can be recovered) | A register entry may carry a redacted short-number hash (Q-L7) |
| AUD R-39 (requesters' data held without retention) | PRIV-01, PRIV-02 |

---

## 17. New findings and severity summary

**Summary:** 14 findings (PRIV-01 to PRIV-14). Critical 0, High 0, Medium 11, Low 2, Informational 1. Scenarios: 27.

| ID | Title | Severity | Evidence | Suggested classification for the founder (not a launch-gate decision) |
|---|---|---|---|---|
| PRIV-01 | The data inventory says Stage 1 holds no citizen data, but requester emails and other personal data exist; the request log's location is contradictory | Medium | CONFLICT | Candidate launch blocker |
| PRIV-02 | The reports mailbox is the main Stage 1 store of identifiable user data, with no provider, retention, access or minimisation rule | Medium | NOT ESTABLISHED | Candidate launch blocker; needs legal input (Q-L6) |
| PRIV-03 | Logs, error tracking and monitoring may hold behavioural data and addresses; content and retention are undefined for Sentry and UptimeRobot | Medium | PARTIALLY ESTABLISHED; UNVERIFIED | Candidate launch blocker; needs provider confirmation |
| PRIV-04 | On-device data and reminders can reveal sensitive interests on shared or unlocked phones; lock-screen handling is undefined | Medium | CONFIRMED (limitation); NOT ESTABLISHED (lock screen); UNVERIFIED (Auto Backup) | Can be addressed before or soon after launch |
| PRIV-05 | Whether Stage 2 installation data is personal data is contradictory | Medium | CONFLICT | Stage 2; needs legal input |
| PRIV-06 | Deleting a user's data doesn't reach backups, logs or the deletion list; what Google retains after token deletion or unregistration is unverified; backup retention is inconsistent | Medium | PARTIALLY ESTABLISHED; CONFLICT | Stage 2 (installations); Stage 1 for requester records |
| PRIV-07 | No process for users' access, correction, deletion or complaints about their own data | Medium | NOT ESTABLISHED | Candidate launch blocker; needs legal input |
| PRIV-08 | No privacy incident or breach response procedure | Medium | NOT ESTABLISHED | Candidate launch blocker; needs legal input |
| PRIV-09 | No safeguarding approach for minors, although part of the audience is under 18 | Medium | NOT ESTABLISHED | Needs legal input before launch (D14) |
| PRIV-10 | Access to user data outside the dashboard has no documented logging, and partly undocumented scope; no confidentiality rule for caretaker or second reader | Medium | PARTIALLY ESTABLISHED | Can be deferred in part; rules before any second person |
| PRIV-11 | No processor list with purpose, scope, location, retention and access for each third party | Medium | PARTIALLY ESTABLISHED | Candidate launch blocker for Stage 1 providers; Stage 2 for FCM and AI |
| PRIV-12 | No privacy notice exists, although Play requires one and several statements depend on it | Low | NOT ESTABLISHED | Launch prerequisite (provider requirement [V]) |
| PRIV-13 | A Stage 2 installation stays linked to a phone that changes hands | Low | CONFIRMED (limitation); INFERENCE (effect) | Stage 2 |
| PRIV-14 | No privacy control has been implemented or tested | Informational | CONFIRMED | — |

**Severity notes.**
- **No High rating.** User data actively collected is minimal by design, and no source shows a large store of sensitive user data. Most findings concern incidental data (emails, logs), missing procedures and contradictions.
- **This is not a judgement on legal exposure,** which needs advice (section 19).
- **How severity would rise:** if accounts are added (D6), or if the mailbox proves to receive sensitive data at volume.

### PRIV-01 — The data inventory says Stage 1 holds no citizen data, but requester emails and other personal data exist; the request log's location is contradictory

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / CONFLICT / Documentation gap |
| Sources | V1.0 L2701: "In Stage 1 the server holds no data about any citizen apart from short-lived request logs"; also L946, L1484, L2599. R5 L799: the row "Takedown, correction and problem reports" says "Yes: the requester's email address and what they say", held in "Mailbox; database request records; backup sets". AUD R-39 [AUD L103]: "the data inventory says the system 'holds no data about any citizen', and the retention schedule omits them". PROP DAT-7 (3) [PROP L576]: those statements "are corrected". V1.0 L2874, L2997: the request is "in the contact mailbox or the operator's note. It is outside the system". V1.0 L802: Sentry at public release |
| Scenarios | 2, 9, 21 |
| Impact | Personal data is held without being inventoried. Retention, access and breach planning start from a wrong premise |
| Existing safeguards | R5 §6.1's table lists the classes [R5 L792–804] |
| Why insufficient | **CONFLICT:** V1.0 places the request log "outside the system", while R5 lists "database request records". R5 hands app-user data back to V1.0 ("As Version 1.0 defines it", R5 L802), and V1.0's definition is the one the audit found wrong |
| Recommendation | Produce one data inventory covering all three groups (users, people in documents, admins), every store, provider, purpose and retention. Decide whether request records are held in the database or only in the mailbox |
| Related | D14 (OPEN); AUD R-39; PROP DAT-7 |

### PRIV-02 — The reports mailbox is the main Stage 1 store of identifiable user data, with no provider, retention, access or minimisation rule

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / NOT ESTABLISHED / Operational weakness |
| Sources | PROP L531 (email link with notice identifier prefilled); PROP L535 ("messages in which reporters send sensitive personal data they were not asked for"); PROP L576 (DAT-7: "deleted after a stated period [A: 2 years…]"; mailbox "listed with its provider, retention and privacy notice"); R5 L824, L848 (Q-L6); FDR L415 (Q-L6 OPEN; ISS-03); R5 L640 (caretaker "can log the request"); REV L309 (mailbox provider) |
| Scenarios | 9, 15, 19, 21, 27 |
| Impact | Reporters' identities and anything they write (possibly about health, family circumstances, or minors) persist in a mailbox, the database and backups. A founder email compromise exposes all of it |
| Existing safeguards | DAT-7 proposal (not adopted); Access protects the dashboard |
| Why insufficient | The provider isn't named; retention is OPEN and possibly not gated for launch (ISS-03); no rule on who may read it; no guidance to reporters on what not to send |
| Recommendation | Choose the mailbox provider and record it. Set a retention period subject to Q-L6. Add a line in the app asking reporters not to include personal documents or identity numbers. Restrict mailbox access to the founder, and to the caretaker only if appointed, with their own sign-in. Include it in the incident procedure (PRIV-08) |
| Related | D14, D27 (OPEN); Q-L6 (OPEN); SR3 CDR-05; SR5 NIP-15 |

### PRIV-03 — Logs, error tracking and monitoring may hold behavioural data and addresses; content and retention are undefined for Sentry and UptimeRobot

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / PARTIALLY ESTABLISHED; UNVERIFIED / Unverified provider dependency |
| Sources | V1.0 L1476 (log fields); L1477 (no tokens or bodies); L1478 and L802 (Sentry); L2705 and L1575 (IP, 3–7 days); L3318 (request logs "Used for investigation"); R5 L803 ("Possibly: addresses, identifiers or request content captured by Worker logs, Sentry or the uptime monitor [A]… retention as each provider sets it [not checked here]") |
| Scenarios | 4, 9, 10, 13, 22 |
| Impact | Search terms or viewed notices, linked to an address, could reveal sensitive interests. Error events could carry request detail to a third party for an unknown period |
| Existing safeguards | No tokens or request bodies in logs; short Cloudflare retention [V] |
| Why insufficient | Whether query strings and notice routes are logged, and what Sentry receives and keeps, are NOT ESTABLISHED. V1.0's log field list (L1476) omits the IP address that L1575 and L2705 say request logs contain. Inference: this is a difference between Workers Logs and platform logs, not stated |
| Recommendation | State, per log or error service, the fields captured (excluding query strings and IP where not needed), the retention, and who can read it. Confirm provider defaults before launch. Prefer not sending request URLs or user IPs to the error tracker |
| Related | D35 (Open, V1.0 L4910); SR3 CDR-07; SR4 DD-04 |

### PRIV-04 — On-device data and reminders can reveal sensitive interests on shared or unlocked phones; lock-screen handling is undefined

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / CONFIRMED (limitation); NOT ESTABLISHED (lock screen); UNVERIFIED (Auto Backup) / Architectural weakness |
| Sources | V1.0 L1586 ("Whoever holds the phone can see saved notices, which are public information"); L1589 ("It does not protect data on an unlocked phone. These are accepted consequences…"); L2394 (reminders name the notice); L2697 (cached content not encrypted); L1106 (Android backup "to be tested [T]"); L1113 (bookmarks in `expo-sqlite`) |
| Scenarios | 5, 6, 18, 26 |
| Impact | The notices are public, but the fact that a particular person saved a widow-pension or disability scheme is not. A family member, or anyone glancing at a lock screen, may learn it |
| Existing safeguards | Data stays on the device; credentials in secure storage |
| Why insufficient | V1.0 treats saved notices as "public information" and does not consider what saving them reveals. Lock-screen visibility is not addressed. Encryption of bookmarks and backup behaviour are not established |
| Recommendation | Default reminder notifications to hide content on a secure lock screen (Android's private visibility), with an option to show it. Consider an optional app lock later. Test Auto Backup of the local database and decide whether to exclude it |
| Related | D51 (OPEN); SR5 NIP-09 |

### PRIV-05 — Whether Stage 2 installation data is personal data is contradictory

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / CONFLICT / Documentation gap |
| Sources | V1.0 L684: "The server must know which devices track a notice… No personal data is involved". V1.0 L2722: "whether an installation identifier and push token count as personal data… need legal advice before launch (D14)". V1.0 L1430 (push tokens stored as received) |
| Scenarios | 7, 12, 23 |
| Impact | If L684's premise is used in design, protections and notices for installation data may be skipped |
| Existing safeguards | A strong anonymous design (section 5) |
| Why insufficient | The legal status is unresolved, and one statement pre-empts it |
| Recommendation | Treat installation data, tokens and network addresses as personal data for design purposes until advice says otherwise. Correct L684 in Version 1.1 |
| Related | D14, D22 (Open, V1.0 L4897) |

### PRIV-06 — Deleting a user's data doesn't reach backups, logs or the deletion list; what Google retains after token deletion or unregistration is unverified; backup retention is inconsistent

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / PARTIALLY ESTABLISHED; CONFLICT (backup retention); UNVERIFIED (Google-side retention) / Architectural weakness |
| Sources | V1.0 L1519 ("Delete my data from the server"… deleted "normally within the same request"); L1559–1562 (token deleted when FCM reports it unregistered; on uninstall "FCM later reports the token as unregistered and it is deleted"); L2474 ("Switching category alerts off unsubscribes the phone from all topics"); L1578 ("A deleted installation can remain inside encrypted backups until they expire. The privacy notice must say so"); L1492 (shortened ID in logs); L2930 (register "Indefinitely"); L2928 (backups "30 daily and 12 monthly"); L1574 (outbox rows); SR1 CPB-12 (retention inconsistent); R5 L799 (requester records in "backup sets") |
| Scenarios | 11, 12, 13 |
| Impact | A user who presses "delete" may assume the data is gone. Copies remain in backups for up to the longest backup retention, which is not consistently defined. The deletion list keeps the identifier indefinitely. Requester records have no deletion path at all. Whether Google keeps any token or topic data after deletion or unregistration is not known |
| Existing safeguards | Deletion list re-applied after restore; disclosure planned in the privacy notice. Three distinct token steps are documented (design, untested): **(a)** the token is deleted from the Bharat Notice database with the installation [L1519]; **(b)** the app unsubscribes from category topics when alerts are switched off [L2474]; **(c)** tokens that FCM reports as unregistered are deleted from the database [L1559–1562] |
| Why insufficient | The user-facing wording does not say what remains. Outbox rows on user deletion: NOT ESTABLISHED. Steps (a) to (c) act on the Bharat Notice database and on the app's subscriptions; no source states what Google retains after deletion, unsubscription or unregistration. That is **UNVERIFIED**: neither retention nor deletion at Google is established. Backup retention: CONFLICT |
| Recommendation | Word the action as "Delete my data from the server; copies in backups are removed within N days". Set N from the reconciled backup retention. Add requester records to a deletion schedule (DAT-7). State what Google keeps after unsubscribing, once confirmed |
| Related | D22, D24, D18 (OPEN); SR1 CPB-12; SR4 DD-04 |

### PRIV-07 — No process for users' access, correction, deletion or complaints about their own data

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / NOT ESTABLISHED / Operational weakness |
| Sources | V1.0 L2722 (obligations include "published contact details for data questions, a grievance process"); V1.0 L1589 ("It does not identify a person, so it cannot restore data for one"); R5 L847 (Q-L5: what a requester must be told, for takedowns); V1.0 L1895 (public contact address) |
| Scenarios | 12, 21 |
| Impact | A reporter who wants their email deleted, or a user who wants to know what is held, has no defined route or response |
| Existing safeguards | The contact address; "Delete my data from the server" (Stage 2) |
| Why insufficient | No owner, response time, identity check (for email requests) or record of requests about users' own data. R5's requester procedure concerns content takedowns, not users' own data |
| Recommendation | Write a one-page procedure: where requests come in, how the requester is identified (reply from the same address), what is searched (mailbox, request records, backups), the response time, and how the request is recorded. Subject to legal advice |
| Related | D14 (OPEN); Q-L5, Q-L6 (OPEN) |

### PRIV-08 — No privacy incident or breach response procedure

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / NOT ESTABLISHED / Operational weakness |
| Sources | V1.0 L2722 ("breach intimation to affected users without delay and a detailed report to the Board within seventy-two hours", listed as a legal obligation); V1.0 L4571–4572 (§20 rows on integrity); R5 §6.6 (exclusion failures only) and Q-L10; SR3 CDR-11; V1.0 L2499 (FCM credential) |
| Scenarios | 15, 20, 24 |
| Impact | Exposure of the mailbox, error events, backups or (Stage 2) installation data might go unnoticed. If noticed, nobody has a defined way to assess, contain, notify or record it |
| Existing safeguards | Compromise rows in §20; SR3's recommended legal-assessment step (not adopted) |
| Why insufficient | No detection signals, assessment steps, notification route, timings or evidence preservation are defined for personal-data exposure |
| Recommendation | A short procedure for a solo founder: (1) what counts as a privacy incident; (2) first hour: contain and preserve evidence; (3) assess what data and whose; (4) consult the adviser on notification (timings per legal advice); (5) record. Include provider incident notices as an input |
| Related | D14 (OPEN); Q-L10 (OPEN); SR3 CDR-07, CDR-11 |

### PRIV-09 — No safeguarding approach for minors, although part of the audience is under 18

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / NOT ESTABLISHED / Documentation gap |
| Sources | V1.0 L2722 ("Part of the audience… is under eighteen"; "verifiable parental consent for children's personal data"; "need legal advice before launch (D14)"); V1.0 L4771 (D14 scope "including minors"); V1.0 L2716 (date of birth never collected) |
| Scenarios | 19, 21 |
| Impact | Minors may email the service, or (Stage 2) create installations, without any defined handling |
| Existing safeguards | Minimisation; no age data |
| Why insufficient | What, if anything, is required is unknown, and nothing is designed in either direction |
| Recommendation | Ask counsel specifically how the anonymous design and the reports mailbox are treated for under-18 users (section 19). Meanwhile, collect nothing that would require age verification |
| Related | D14 (OPEN) |

### PRIV-10 — Access to user data outside the dashboard has no documented logging, and partly undocumented scope; no confidentiality rule for caretaker or second reader

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / CONFIRMED (dashboard restrictions and `backup` role privileges, as design); NOT ESTABLISHED (logging of reads on every path; scope of restored copies, branches and mailbox access) / Operational weakness |
| Sources | V1.0 L1543 (aggregate-only screens); L2735 (read-audit "once accounts exist"); L2088 (`backup` role `SELECT` on all tables, no write); L3362 (backup role sees "Everything"; dumps encrypted); L2057 (migration role owns all objects; credential offline); L2123 (migration and Neon administrative roles "used manually, kept offline"); L2634 (analysis on a restored copy or branch); L3412 (dump encryption); R5 L118, L640, L696, L1154 |
| Scenarios | 8, 15, 25, 27 |
| Impact | If reads through the database, backup or mailbox paths are not logged, misuse could leave no trace. The sources don't say either way. Branches and restored copies may outlive their purpose |
| Existing safeguards | Dashboard roles and aggregate-only screens; the `backup` role is read-only; migration and administrative credentials kept offline; encrypted dumps |
| Why insufficient | Logging of reads on these paths, and the access scope of restored copies, branches and the mailbox, are NOT ESTABLISHED. There is no rule for deleting branches and restored copies, and no confidentiality undertaking for a caretaker or second reader |
| Recommendation | Find out what each provider records about database, branch and backup access, and record the result. Keep a simple log of each use of the backup and migration credentials and each branch or restore, with its purpose and deletion date. Before appointing a caretaker or reader, give them a written confidentiality and data-handling rule |
| Related | D27, D36 (OPEN); UQ-05, UQ-07 (OPEN); SR3 CDR-06 |

### PRIV-11 — No processor list with purpose, scope, location, retention and access for each third party

| Field | Content |
|---|---|
| Severity / Evidence / Type | Medium / PARTIALLY ESTABLISHED / Documentation gap |
| Sources | Section 8 table; V1.0 L4762 (D5: Neon Singapore, "revisit after legal advice"); L2613 (FCM); L599, L606, L2938 (AI); L4764 (D7: free tier during development); R5 L1144; PROP L126 versus REV L309 (M-13) |
| Scenarios | 13, 14, 23 |
| Impact | Data leaves direct control without a recorded basis, retention or location, including possible cross-border storage |
| Existing safeguards | Providers named; AI excluded from user data; R5 bars online extraction without legal assessment |
| Why insufficient | Purpose, scope, location and retention are not recorded for each processor. What topic subscriptions reveal to Google is not considered. D7's free-tier recommendation sends documents to a provider that may use them and may have humans read them [V1.0 L599]; this is a Stage 2 matter |
| Recommendation | Keep one table: provider, data, purpose, location, retention, access, and how to delete. Use it as the basis of the privacy notice and the Play Data safety form. Reconsider D7 (b) for documents that might contain personal data |
| Related | D5, D7, D26, D35 (Open, V1.0 §23.3); D14 (OPEN); SR4 DD-04 |

### PRIV-12 — No privacy notice exists, although Play requires one and several statements depend on it

| Field | Content |
|---|---|
| Severity / Evidence / Type | Low / NOT ESTABLISHED / Documentation gap |
| Sources | V1.0 L1237 ("Data safety form and a privacy policy are mandatory even if no data is collected [V][PLAY-7]"); L3285 (static page on Workers); L1578, L2613 (statements the notice "must" contain); V1.0 L204 (R4: "no public website at MVP"); V1.0 L4771 (D14 scope includes "privacy policy") |
| Scenarios | 11, 12, 23 |
| Impact | Disclosures that the design relies on (backup retention, FCM) have nowhere to live |
| Existing safeguards | Planned static page |
| Why insufficient | No text exists. Inference: R4 ("no public website") needs reconciling with a public privacy page, though a single static page is likely compatible |
| Recommendation | Draft the notice from the processor table (PRIV-11) and inventory (PRIV-01), in the three languages, for legal review |
| Related | D14 (OPEN) |

### PRIV-13 — A Stage 2 installation stays linked to a phone that changes hands

| Field | Content |
|---|---|
| Severity / Evidence / Type | Low / CONFIRMED (limitation); INFERENCE — NOT TESTED (effect) / Architectural weakness |
| Sources | V1.0 L1586 ("There is no remote sign-out for an anonymous installation; the record ages out"); L1548 (12 months without contact); L1544 |
| Scenarios | 7, 17 |
| Impact | Inference: a new holder of the phone receives alerts for notices the previous user tracked, revealing their interests |
| Existing safeguards | Ageing out; in-app delete; FCM unregistration on uninstall |
| Why insufficient | Effective only if the previous user acts, or after long periods |
| Recommendation | Show the tracked list and "Delete my data from the server" prominently in settings. Mention it in help text about passing on a phone |
| Related | D22 (Open) |

### PRIV-14 — No privacy control has been implemented or tested

| Field | Content |
|---|---|
| Severity / Evidence / Type | Informational / CONFIRMED / Documentation gap |
| Sources | AUD L436, L458–459; V1.0 L1541 (cross-installation tests planned); V1.0 L1106 ([T]) |
| Scenarios | All |
| Recommendation | Before launch, test: no query strings or IPs reach the error tracker; public endpoints return only published data; reminder lock-screen behaviour; Auto Backup. Before Stage 2: cross-installation access; deletion end to end |
| Related | SR5 NIP-18 |

---

## 18. Recommended corrections

These are recommendations for the founder's consideration. None is approved. The classifications are suggestions, not launch-gate decisions.

**Candidates to settle before launch (Stage 1):**
1. **One data inventory** covering users, people in documents and admins, with each store's location and retention. Resolve where request records live (PRIV-01).
2. **Mailbox rules:** provider, retention (subject to Q-L6), access, and a line asking reporters not to send identity documents (PRIV-02).
3. **Log and error-tracker settings:** no query strings, request bodies or IPs sent to Sentry; retention recorded; provider defaults confirmed (PRIV-03).
4. **A one-page privacy incident procedure** (PRIV-08) and a one-page user-request procedure (PRIV-07).
5. **A processor table** (PRIV-11), and from it **a privacy notice** for legal review (PRIV-12).
6. **Reminder notifications hidden on secure lock screens by default** (PRIV-04).

**Can be deferred (Stage 2, or until a second person exists):**
7. Treat installation data as personal data; correct V1.0 L684 (PRIV-05).
8. Make deletion wording honest about backups; specify outbox handling on deletion (PRIV-06).
9. Settings visibility for the tracked list and deletion (PRIV-13).
10. Confidentiality rules before appointing a caretaker or reader; logging of privileged database and backup access (PRIV-10).
11. Reconsider the AI free tier for documents (PRIV-11).

**Require legal or provider confirmation:**
- applicability and timing of data-protection rules;
- children's data (PRIV-09);
- requester retention (Q-L6);
- cross-border storage (D5);
- breach notification (Q-L10 and user data);
- Sentry, Google FCM and mailbox provider retention.

**Keep doing:** no accounts, device-only personal data, the never-collected list, no analytics SDK.

---

## 19. Unresolved founder decisions and legal questions

**Stage 1 register decisions (all OPEN [FDR L512]):**
- D14 (legal review);
- D43 and D47 (document deletion and locking);
- D27 (caretaker);
- D36 (second reader);
- D18 and D24 (backups);
- D49 (takedown targets);
- D50 (disk encryption);
- UQ-01 (exclusion policy), UQ-05 (caretaker second factor), UQ-07 (who the caretaker is).

**V1.0 decisions bearing on privacy** (shown as "Open" in V1.0 §23.3, and not in the Stage 1 register):
- D5 (database location) [L4880];
- D6 (optional accounts) [L4881];
- D7 (AI assistance) [L4882];
- D19 (usage analytics) [L4894];
- D22 (installation design and parameters) [L4897];
- D26 (FCM automatic initialisation) [L4901];
- D35 (monitoring services) [L4910].

**Legal questions already registered (all OPEN [FDR L410–419]):**
- **Launch minimum:** Q-L1 to Q-L5 and Q-L10.
- **Conditional:** Q-L6 (requester and reporter retention), Q-L7, Q-L8 (copies on phones, in Neon history and on the founder's computer), Q-L9.
- **Unsettled:** ISS-03 records that whether Q-L6 to Q-L8 must be answered before launch "is unsettled" [FDR L467].

**Further questions for qualified legal advice.** These are questions only; no answer is implied.
1. Do India's data-protection law and rules apply to Bharat Notice as designed, and from when?
2. Are network addresses, an anonymous installation identifier, an FCM token and tracked-notice identifiers personal data (V1.0 L2722)?
3. What, if anything, must be done for users who may be under 18, given that no age is collected and no account exists?
4. What notice, consent and grievance arrangements are required, and in which languages?
5. Is storage of requester data in Singapore (Neon, D5) or with foreign providers (Sentry, Google, the mailbox provider) subject to conditions?
6. How long may reporters' emails and messages be kept (Q-L6)?
7. What must be done, and within what time, if user data held by the service or a provider is exposed?
8. Does disclosing backup retention in the privacy notice suffice for deleted installation data?

**Founder questions:**
1. Where will request records live: the mailbox only, or also the database (PRIV-01)?
2. Which mailbox provider will you use, and who may read it (PRIV-02)?
3. Will Sentry be used at launch, and with what data settings (PRIV-03)?
4. Should reminders hide their content on a locked phone by default (PRIV-04)?

---

## 20. Overall assessment

**Material weaknesses identified; correction required.**

**Reasons:**
1. **The minimising design is a real strength.** No accounts, device-only personal data and a never-collected list mean the service holds little about its users.
2. **The documents disagree about what personal data exists in Stage 1** (PRIV-01, CONFLICT). The data that does exist (reporters' emails, logs, error events) has no settled retention, access rule or provider record (PRIV-02, PRIV-03, PRIV-11).
3. **There is no privacy incident procedure, no user-rights procedure and no privacy notice** (PRIV-07, PRIV-08, PRIV-12). The legal questions on applicability, children and installation data are unanswered (PRIV-09, D14).
4. **On-device data and reminders can reveal sensitive interests** to others on the same phone (PRIV-04).
5. **"Insufficient evidence" was considered.** Nothing is built or tested (PRIV-14). But the weaknesses above follow from what the documents say and omit, not from missing test evidence.

No severity is High, because user data actively collected is minimal. The weaknesses are not all of one kind, and some cannot be resolved by the founder alone:
- **Likely addressable through documentation and operational procedures:**
  - the data inventory (PRIV-01);
  - mailbox rules (PRIV-02);
  - the user-request and incident procedures (PRIV-07, PRIV-08);
  - the processor table and the draft privacy notice (PRIV-11, PRIV-12);
  - access records and confidentiality rules (PRIV-10).
- **Require provider confirmation or configuration, and in some cases implementation work:**
  - what Sentry, the uptime monitor, Cloudflare and the mailbox provider capture and keep (PRIV-03);
  - what Google retains after token deletion or unregistration (PRIV-06);
  - provider logging of database and backup access (PRIV-10);
  - lock-screen behaviour and Android Auto Backup, which must be built and tested in the app (PRIV-04).
- **Require legal advice or architecture decisions:**
  - whether and how data-protection rules apply;
  - children's data (PRIV-09);
  - the status of installation data (PRIV-05);
  - requester retention (Q-L6);
  - cross-border storage (D5);
  - breach notification (PRIV-08);
  - backup retention and deletion design (PRIV-06; D18, D24).

  Answers here may require changes to the design.

No decision is approved by this review. UQ-03 remains OPEN.

---

## 21. Source references

| Ref | Location | Used for |
|---|---|---|
| V1.0 L203–210 | §3 | R3 (optional login), R4 (no public website), R10 (never collect identifiers) |
| V1.0 L589–700 | §5 | AI free-tier terms (L599); AI never processes users' data (L606, L621); identity options (L684, L694, L696) |
| V1.0 L802, L946, L995 | §6–7 | Sentry and UptimeRobot (D35); Stage 1 scope; Expo |
| V1.0 L1082–1147 | §8.4–8.8 | Identity, local storage, offline, notifications |
| V1.0 L1232–1347 | §8.10–9 | Play requirements; FCM token; admin roles |
| V1.0 L1420–1600 | §10.3–10.10 | Search, bookmarks, housekeeping, errors, logging, anonymous installations, retention table |
| V1.0 L1610, L1652 | §11 | Citizen tables (Stage 2); no sensitive identifiers |
| V1.0 L1712, L2938 | §12, §16.12 | AI pre-screen; documents reach AI before a person |
| V1.0 L2394, L2428–2616 | §14.8, §15 | Reminders; push; consent; lifecycle; stage summary |
| V1.0 L2632–2638, L2697–2737 | §16.1–16.10 | Roles; Access; device storage; data inventory; never-collected list; analytics; data-protection statement; audit logs |
| V1.0 L2874, L2886, L2893, L2924–2930, L2997 | §16.12–16.13 | Request log outside the system; what cannot be promised; deletion list; retention schedule |
| V1.0 L3285, L3318, L3362, L3412, L3557 | §17 | Privacy page; request logs; backup role; encryption; register export |
| V1.0 L4571–4572, L4660 | §20, §22 | Incident rows; data-protection risk |
| V1.0 L4752–4910 | §23 | D5, D6, D7, D14, D19, D22, D26, D35 options and status |
| R5 L117–118, L465, L640, L692–696 | §2, §5 | Roles; Access records; caretaker |
| R5 L792–893 | §6.1–6.6 | Data held; exclusion; legal gates; Q-L1 to Q-L10; deferral; exclusion failure |
| R5 L1144, L1154 | §8.1 | No online extraction without legal assessment; second reader |
| FDR L67–85, L387–419, L465–476, L512 | Register | Decision, UQ and legal-question status (all OPEN); ISS-01 to ISS-12 |
| AUD L103, L259, L436–459 | Audit | R-39; personal-data points; tests not run |
| PROP L126, L531–537, L576, L888–891 | Proposal | "No new provider"; PUB-6; DAT-7; monitoring |
| REV L286, L309, L394 | Final review | H-10; M-13; Stage 1 scope |
| SR1, SR3, SR4, SR5 | Earlier reviews | Section 16 |

**File-state check for this review:**
- **Before writing:** SHA-256 hashes of all 23 project files were recorded.
- **After writing:** the only difference is this new file.
- **Not created:** no code, scripts, tests, configuration, resources, credentials, deployments, payments or Git commits.

---

INVESTIGATION ONLY — NOT APPROVED. This is an AI-assisted preliminary review for founder-led examination. It is not an independent human privacy or security audit, legal advice, provider verification or proof of security.
