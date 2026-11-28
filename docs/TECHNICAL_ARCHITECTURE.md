# Bharat Notice — Technical Architecture

## 1. Document purpose and status

| Field | Value |
|---|---|
| Document | `docs/TECHNICAL_ARCHITECTURE.md` |
| Status | **PROPOSAL — awaiting founder approval. Nothing in this document is an approved decision.** |
| Version | 1.0 (focused security, operational and consistency review after ninth founder review; for a further review). The number is a version number, not an approval |
| Date | 21 November 2026 (versions 0.1 to 0.6: 20 November 2026) |
| Scope | Technology evaluation and system architecture for the MVP (West Bengal launch) |
| Out of scope | Database schema, API contract, UI design, implementation plan, application code |

This document evaluates the preliminary technology stack, proposes an architecture for the MVP, and lists the decisions the founder must make before implementation starts.

### 1.1 Revision history

| Version | Date | Summary |
|---|---|---|
| 0.1 | 20 November 2026 | Initial architecture proposal |
| 0.2 | 20 November 2026 | Founder review corrections (listed below) |
| 0.3 | 20 November 2026 | Five remaining technical corrections and a full consistency audit (listed below) |
| 0.4 | 20 November 2026 | Five review findings on retention and deletion, the backup procedure, Stage 1 workload, category verification and decision status (listed below) |
| 0.5 | 20 November 2026 | Four remaining findings: three-language publication, race-safe coordination of backups and deletions, a durable independent register, and a testable manifest procedure (listed below) |
| 0.6 | 20 November 2026 | Two critical findings: fail-safe durability of the takedown and deletion register, and fencing of stale processes away from external storage; with a failure-injection test matrix (listed below) |
| 0.7 | 21 November 2026 | Two remaining safety gaps: recovery from an incomplete register without an override, and the stale-process exception for external writes; with twenty-two further acceptance tests (listed below) |
| 0.8 | 21 November 2026 | A focused review of the stale-executor problem, of the independent register and of Stage 1 complexity, added as section 25 (listed below) |
| 0.9 | 21 November 2026 | Correction and consolidation: one authoritative Stage 1 description, a strengthened manual deletion procedure, decision D42 made explicit and marked unresolved, a provider verification register, and a change report in section 27 (listed below) |
| 1.0 | 21 November 2026 | Four review areas: protecting the register witness from the deletion credential, decision D42 reassessed, the statuses of a permanent deletion, and a further review of the manual procedure (listed below). Not an approval |

Changes in version 1.0:

| Review area | Change | Main sections |
|---|---|---|
| 1. The register witness | The reach of the deletion credential was checked against the provider's documentation. The witness is proposed in a separate Cloudflare account under a separate sign-in (new decision D46). Its isolation is expected, is not stated in the documentation, and is untested; the document does not claim that the register is protected | 25.9, 16.13, 17.10, 7.6 |
| 2. Decision D42 | Options A, B1, B2 and C compared on seven questions, with a founder decision table. Still unresolved; the author's earlier advice is withdrawn | 25.5, 23 |
| 3. Completion of a deletion | Named statuses; the rule for releasing the operation lease; the rule for calling a deletion fully complete; the handling of a disconnected or lost drive | 16.12, 17.10 |
| 4. The manual procedure | Reviewed against its tests and provider items; a table maps each part to its tests; six tests and two provider items added | 17.10, 17.11, 17.12 |
| Registers | Decision D46; risks 90 to 95; criterion A12; a change report | 22, 23, 24, 27 |

Changes in version 0.9:

| Task | Change | Main sections |
|---|---|---|
| 1. Manual deletion procedure | Storage inventory, preflight checks, abort conditions, a lock-first recovery rule, a table of failures while a lock is lifted, detection and alerting, cache purging and the check of public addresses, separate safeguards for destroying backup sets, and thirteen named failure tests | 17.10, 16.12, 17.11 |
| 2. The single-witness decision | One witness, two witnesses and one witness with a synchronous mirror are compared; decision D42 is rewritten with consequences and acceptance criteria and is marked unresolved. No option is selected | 25.5, 16.13, 23 |
| 3. Consolidation | The main sections now describe one Stage 1 design. The executor and the second witness, with their tests, are moved to a section for deferred and historical designs | 7.6, 16.12, 16.13, 17.10, 17.11, 26, and the sections listed in 27.2 |
| 4. Provider verification | Each item has its expected behaviour, the evidence that counts, the meaning of a failure and whether it is safe in staging. All are marked NOT RUN | 17.12, 24 |
| 5. Consistency and risk | Risk register, acceptance criteria and test checklist updated; a change report added | 22, 23, 17.11, 17.12, 27 |

Section numbers in the tables for earlier versions, below, are those of the version concerned. In version 0.9 parts of section 25 moved to sections 7.6, 17.10, 17.11, 17.12 and 26.

Changes in version 0.8:

| Review objective | Change | Main sections |
|---|---|---|
| 1. The stale executor | Five ways of carrying out the storage steps of a deletion are compared. None fences the lock change at R2 itself, and the document now says so. For Stage 1 the recommendation is to have no executor: the Owner carries out those steps by hand | 25.3, 25.4, 17.10 |
| 2. The independent register | Two witnesses, one witness and cheaper records are compared. One witness meets the essential requirement and is recommended for Stage 1; its two limits are stated and the choice is put to the founder | 25.5, 16.13 |
| 3. Operational complexity | Withholding and permanent deletion are separated. The deletion executor, the second witness and the second storage provider are deferred to Stage 2. The legal and policy assumptions are listed | 25.4, 25.6, 25.7, 25.8 |
| Decisions, criteria and tests | Recommendations on D41, D42 and D43 changed; D45 added; D14 and D27 extended. Acceptance criteria before implementation, a prototype and test plan, and the provider claims still to be verified are set out | 25.9 to 25.14, 22, 23 |
| Notes in earlier sections | Sections 16.12, 16.13, 17.10 and 17.11 keep the version 0.7 design and now say where section 25 recommends otherwise | 16.12, 16.13, 17.10, 17.11 |

Changes in version 0.7:

| Review finding | Change | Main sections |
|---|---|---|
| 1. Incomplete-register recovery | The "gap acknowledged" override is removed: no decision by the Owner opens a service whose register is not proven complete. Five recovery states are defined, and completeness is a ten-condition proof on a witness, never the highest sequence number and never the database's word. Because one independent copy cannot support that proof once it is lost, a second synchronous witness at another provider is proposed. If every witness is lost, the service stays closed; that case and its procedure are stated | 16.13, 17.8, 17.9 |
| 2. Stale-process external writes | The exception admitted in version 0.6 is analysed. Destructive operations in cloud storage move from the founder's tool to a deletion executor: a separate Worker that alone holds the credentials, acts only on a recorded and witnessed intent, replaces objects conditionally, and runs under a lease longer than the documented maximum duration of its invocation; that the platform enforces that maximum is untested. Permissions are set out for every component. One action, a lock lifted by a stale executor run, is not refused by the destination and is stated as a limitation | 17.10, 16.12, 14.3 |
| 3. Second storage provider | Where a provider documents no create-only write, that protection is not claimed. The second copy of documents is treated as a backup that is never an authority, and a stale upload there is described as detected, not prevented | 17.10, 17.8, 23 |
| 4. Tests | Twenty-two mandatory tests are added, RR-1 to RR-11 and SP-1 to SP-11; the earlier rows that the new design affects are revised and none is removed. None has been run | 17.11 |
| Consistency | Two additions to Stage 1 are proposed and flagged wherever Stage 1 was described as needing two providers and one deployable. Decisions D42 to D44 and risks 71 to 78 are added; D18, D38, D40 and D41 are reworded | 4, 5, 6, 7, 9.3, 10.7, 14.3, 14.8, 16.12, 17.1, 17.4, 18, 20, 21, 22, 23, 24 |

Changes in version 0.6:

| Review finding | Change | Main sections |
|---|---|---|
| 1. Register durability | The order of writes is reversed: an event is recorded, copied to the independent register and read back, and only then enforced. The design is that a takedown in force always has its independent copy, which closes the gap that version 0.5 acknowledged; it is untested. The seven-stage lifecycle, ten failure cases, the conditions for a complete register, the fail-closed rule and the behaviour while the register is unreachable are defined. The cost, that a takedown can wait during an R2 failure, is stated and put to the founder, with an emergency withhold list for urgent cases | 16.13, 16.12, 14.3, 14.8, 17.9 |
| 2. Fencing | A fencing token is issued with the lease and checked by PostgreSQL. Because R2 and the second copies cannot check it, each external operation is protected by something the destination enforces (own namespaces, create-only writes, keys that are never vacated) or by excluding the stale process (one operations computer, proof that an abandoned backup has ended). A backup set is valid only with a seal issued by PostgreSQL. Where a provider documents no create-only write, that is stated as a limit | 17.10, 16.12, 17.8 |
| 3. Tests | A matrix of thirty-three mandatory failure-injection and concurrency tests, each with its initial state, the failure injected, the expected behaviour, database state and storage state, the pass condition and the real services it needs. None has been run | 17.11, 17.8 |
| Consistency | The recovery hold is now a Worker secret that only the Owner can change, not an object the API can write. A permanent deletion leaves an empty marker under the key, and the tombstone check expects it. Stop rule S8 applies after 15 minutes. The recommendation on D38 changed; decisions D39 to D41 and risks 59 to 70 were added. Deletions of installation data move to a separate sequence, and a redaction made during a permanent deletion is recorded so that a restore can repeat it | 9.3, 10.5, 10.7, 10.10, 11.1, 14.4, 14.7, 20, 22, 23, 24 |

Changes in version 0.5:

| Review finding | Change | Main sections |
|---|---|---|
| 1. Three-language publication gap | Source verification and language verification now have separate statuses. A notice is published only when its Bengali, Hindi and English versions are each verified, which conforms to R5. Publishing in fewer languages is described as an exception to R5 that only the founder can approve, and is not adopted. Structured facts, item-by-item lists, a reference text and a consistency check keep the three versions to the same facts. A withheld language version falls back to verified facts and another verified language, never to an unverified translation | 14.4, 3, 14.2, 14.3, 14.7, 14.8 |
| 2. Race-safe backup and deletion coordination | The check-then-write markers are replaced by an operation lease and journal in PostgreSQL, acquired by one conditional update. Ownership, renewal, release, expiry, crash recovery and the resume-or-restart decision are defined. Advisory locks and object markers are assessed and not used | 17.10, 16.12, 17.8 |
| 3. Durable, independent register | Every takedown or deletion event is written to an independent copy at the time it happens, not at the next backup. Write order, partial failure, retry, duplicate prevention, consistency checks, identification of the latest register and a recovery hold with a fail-safe rule are defined. The copies are stated not to be transactionally atomic | 16.13, 16.12, 17.8, 17.9 |
| 4. Testable manifest procedure | The exact PostgreSQL commands, the manifest fields, the per-status object checks and the failure handling are specified, with each documented behaviour distinguished from what is still untested. None of the commands has been executed. A reproducible prototype test with a fixed fixture is defined as a gate | 17.8 |
| Consistency | Operating limits recomputed for three languages; Cron Trigger allowance corrected to per account; the `backup` role's single exception stated; the cost of keeping the production database awake for the register retry counted; decisions D36 to D38 and risks 49 to 58 added | 14.8, 17.4, 14.3, 16.1, 18.4, 18.7, 22, 23 |

Changes in version 0.4:

| Review finding | Change | Main sections |
|---|---|---|
| 1. Storage retention, deletion and takedown | New policy defining what "immutable" means and its limits; four procedures (correction, public takedown, permanent deletion, historical retention); how each applies to R2 objects, database records, local copies, temporary files, removable drives and existing backups; a retention schedule; a statement of what cannot be promised | 16.12, 4, 5.8, 13.6, 14.3, 14.5, 17.8 |
| 2. Database and document backup procedure | A ten-step backup run with a manifest derived from the dump archive itself, so that it depends on no provider snapshot feature; exported snapshots and Neon branches documented as optional and untested; completion and restore verification; a twelve-case acceptance test that gates production reliance | 17.8 |
| 3. Stage 1 workload and safe operating limits | Initial publishing limits, priority order, recheck cadences, display states for stale, closed, withdrawn, corrected and taken-down notices, automatic behaviour when the founder is unavailable, and stop rules. All numbers are labelled as assumptions to be measured | 14.8, 9.3, 10.7, 15.4, 19.1, 21.2 |
| 4. Category-specific verification | A verification matrix for eight categories; five field statuses, so that a blank field never counts as verified or as not applicable; publication conditions enforced by the publish function; handling of incomplete notices | 14.7, 14.2, 14.3 |
| 5. Decisions versus founder approval | A decision-status statement; status lines on the requirements, principles, evaluation and stack sections; a decision ID on every technology row; nine new decisions (D27 to D35); a register classifying all thirty-five decisions and marking those that should wait for a prototype | 1.4, 3, 4, 5, 6, 23, 23.3 |

Changes in version 0.3:

| Review item | Change | Main sections |
|---|---|---|
| 1. Backup database role | The undefined `readonly` role is replaced by a dedicated `backup` role with exact privileges, credential handling, a definition of a complete dump and a reasoned restore procedure checked against PostgreSQL and Neon documentation | 17.8, 16.1, 14.3 |
| 2. Expo and FCM topic subscriptions | Token retrieval and topic subscription separated; direct support in `expo-notifications` confirmed from its reference, changelog and source; build configuration, automatic token creation and a real-device acceptance test documented | 8.11, 5.14, 15.7 |
| 3. Per-host collection concurrency | A shared per-host lease in PostgreSQL, a single fetch gateway and a run lease, with expiry, crash recovery and tests | 13.7, 13.6 |
| 4. Backup consistency | Write order, backup order, a manifest, detection of missing or incomplete file copies, and three restore-test levels; a database-only restore is not reported as a system restore | 17.8 |
| 5. Notification-stage consistency | Stage 1 reminders and inbox shown to need no Firebase, token or server record; category alerts and tracked-notice alerts separated throughout; a stage summary table added | 15.8, 8.7, 8.9, 10.10, 15.5, 15.7, 7.2, 7.3 |
| Audit | Contradictions found and resolved are listed in section 23.2 | 23.2 |

Changes in version 0.2:

| Review item | Change | Main sections |
|---|---|---|
| A. Database enforcement of publishing rules | Replaced the incorrect "database constraint" claim with a layered strategy (privileges, one controlled function, immutability triggers, valid constraints, API authorisation) and a table of which layer guarantees what | 14.3, 11.3, 16.1 |
| B. Anonymous installation identity | New design covering credential generation, storage, validation, hashing, rotation, revocation, abuse limits, isolation, cleanup, push-token lifecycle, retention, and lost-phone and reinstall behaviour | 10.10, 8.4 |
| C. Early implementation complexity | Architecture divided into Stage 1 (core functional MVP) and Stage 2 (automation), with the infrastructure each needs. Stage 1 needs no Google Cloud, Firebase, AI or OCR | 7.5, 21.3, and stage labels throughout |
| D. Optional login | Stated what the initial public release includes; account creation identified as a deferred feature that is never mandatory | 8.4, 5.15 |
| E. Notification security and lifecycle | New section on subscriptions, authorisation, invalid tokens, duplicates, retries, opt-out and inbox recovery; push stated as not guaranteed | 15.7 |
| F. Official source collection | New collection policy: per-domain records, reuse levels, rate limits, identification, access-denied handling, manual fallback, takedown | 13.6 |
| G. Backup and recovery | Concrete frequency, retention, encryption, second copy, RPO and RTO, restore testing and provider-outage behaviour | 17.8, 17.9 |
| H. Cost analysis | Restructured into one-time, fixed and usage-dependent costs; database compute corrected; taxes and currency charges added; development and public-launch scenarios | 18 |
| I. Bengali search and OCR | Limitations made explicit; a Bengali search test and an OCR benchmark defined; no OCR engine selected until the benchmark is done | 5.12, 5.16, 12.4 |

No decision changed status in any revision. Every decision in section 23 remains open. Recommendations that changed between versions are marked where they occur and summarised in sections 23.1, 23.2 and 23.4 to 23.10.

### 1.2 Evidence labels

Claims about third-party services are tagged so that facts and guesses are not mixed:

| Label | Meaning |
|---|---|
| **[V]** | Verified against the provider's own documentation or pricing page on 20 November 2026. The reference number points to section 24. |
| **[A]** | Assumption or engineering judgement. Reasonable, but not proven for this project. |
| **[T]** | Must be tested with a prototype or real data before the decision is relied upon. |

Prices and free-tier limits change often. Every figure in this document was checked on the date above and must be re-checked before money is committed. Version 0.2 added no new external research. Version 0.3 added two checks made on the same date: PostgreSQL and Neon documentation on `pg_dump`, `pg_restore` and roles, and Expo and Firebase documentation and source on tokens and topic subscriptions. Version 0.4 added one further round of checks on the same date: PostgreSQL documentation on exported snapshots and on reading an archive with `pg_restore`; Neon documentation on session limits, branches and the history window; Cloudflare documentation on R2 bucket locks, deletion and cache purging; and Backblaze documentation on deletion and object lock. Version 0.5 added one more round on the same date: PostgreSQL documentation on concurrent updates, advisory locks, the `COPY` text format, and the options of `pg_dump` and `pg_restore`; and Cloudflare documentation on R2 consistency, conditional writes, checksums, custom metadata and Cron Triggers. Version 0.6 added a further round on the same date: Cloudflare documentation on R2 conditional writes, bucket locks, durability, temporary credentials and versioning, and on Worker secrets and deployments; Backblaze B2 documentation on uploads, file versions and application keys; and Google Cloud documentation on Cloud Run task timeouts and on cancelling an execution. Version 0.7 added a round on 21 November 2026: Cloudflare documentation on Worker duration limits, Cron Triggers, bucket-lock configuration, token permissions, conditional writes and customer-provided encryption keys; and Backblaze B2 documentation on file versions, Object Lock, application keys, uploads and transaction pricing. Version 0.8 added a round on the same date: Cloudflare documentation on Durable Objects, Queues, the Wrangler commands for R2, the REST interface for bucket locks and account creation; and Neon documentation on operations and restores. Version 0.9 added a round on the same date: Cloudflare documentation on R2 API token permissions, on the expiry, verification and rolling of API tokens, on the Wrangler commands for R2 buckets, locks and objects, on the fields returned for a bucket, on cache purging and the Workers cache, and on Cron Triggers. Version 1.0 added a round on the same date: Cloudflare documentation on account and user API tokens, on R2 token permissions, on account members and two-factor sign-in, on creating further accounts, on R2's S3 address, on adding R2 to an account, on using R2 from Workers, and on adding a lock rule in the dashboard. No PostgreSQL tools were available where this document was written, so no command in it has been executed. In every version, material that depends on untested behaviour is labelled [A] or [T]. A [V] label means that the documentation or source says so; it does not mean the behaviour has been observed in this project. Nothing in this document has been built or run.

### 1.3 Stage labels

| Label | Meaning |
|---|---|
| **Stage 1** | Core functional MVP: manual creation, verification and publishing; public read API; Android app with local bookmarks, reminders and offline access |
| **Stage 2** | Automation and operational improvements: source monitoring, PDF processing, OCR, AI assistance, change detection, push notifications, health monitoring |
| **Deferred** | Designed for, not scheduled, and not required by either stage |

Section 7.5 defines the stages and the infrastructure each one needs.

### 1.4 Decision status

**Nothing in this document has been approved by the founder.** The table below states the status of each kind of content, so that a proposal cannot be mistaken for a decision.

| Kind of content | Where | Status | Who decides |
|---|---|---|---|
| Product requirements R1–R11 | Section 3 | **Stated by the founder** in the project brief. This document must conform to them and does not change them | The founder; already stated |
| Architecture principles 1–11 | Section 4 | **Proposed.** They can be reviewed and approved on their own, separately from any tool or vendor (decision D31) | The founder |
| Technology, vendor, provider, database and hosting choices | Sections 5 and 6 | **Proposed. None is approved.** The words "keep", "recommended" and "final recommendation" in those sections express the author's recommendation and nothing more | The founder, decision by decision (section 23) |
| Designs and procedures: publishing enforcement, installation identity, collection policy, backups, retention and takedown, verification requirements, operating limits | Sections 7 to 17 | **Proposed** | The founder |
| Numerical limits, periods and thresholds | Throughout | **Initial assumptions**, labelled [A], to be validated by measurement | The founder, after measurement |
| Decisions D1 to D46 | Section 23 | **Open.** D42 is also marked **unresolved**: approval of the Stage 1 design depends on it | The founder |
| Decisions that should not be taken until a prototype or test has been run | Section 23.3 | **Open, waiting on a test** | The founder, after the test |
| Any exception to a stated requirement (at present only the language exception described in section 14.4) | Section 23, decision D36 | **Not adopted.** Described so that the founder can decide | The founder only |
| The Stage 1 baseline for the register and for permanent deletion | Sections 7.6, 16.12, 16.13 and 17.10 to 17.12 | **Proposed.** From version 0.9 these sections describe one design: one register witness, and permanent deletion carried out by hand. From version 1.0 the witness is described in a separate Cloudflare account (decision D46, open). Decision D42 is **unresolved** and decisions D43 and D46 are open; none is approved. Section 25 holds the analysis behind them, and section 26 the designs that are deferred or superseded | The founder |

A later version will mark a decision as approved only after the founder has said so explicitly, with the date. Until then no decision, requirement, principle or technology choice carries any status other than "stated by the founder", "proposed" or "open". Approving the principles in section 4 does not approve any technology, and approving one technology does not approve another.

**Repository state.** When version 0.1 was written the project directory was empty: no source code, no configuration, no earlier documentation and no Git repository. At versions 0.2 to 1.0 the `docs` folder contains only this document. No decision is assumed to have been approved.

---

## 2. Project context

Bharat Notice is an independent Government Opportunity Intelligence Platform for India. It collects opportunities published by government bodies (recruitment, schemes, scholarships, admissions, tenders, benefits and similar notices), explains them in plain language in Bengali, Hindi and English, and helps citizens track deadlines and changes.

The first release covers West Bengal, plus central-government opportunities that West Bengal residents can use.

Bharat Notice is **not** a government service. Every notice it shows must identify the original government source and link to it. This is a product principle, and it is also a Google Play policy requirement for apps that present government information (see section 16.9).

The product consists of:

- An Android application for citizens.
- A web admin dashboard for the operator (initially the founder).
- A backend API and database.
- A pipeline that monitors official sources, collects pages and documents, extracts text (with OCR for scans), and drafts structured data, summaries and translations with AI assistance.
- A human verification and publishing workflow.
- Change monitoring for notices that have already been published.
- Bookmarks, opportunity tracking, deadline reminders and notifications.

This is the complete product. It is delivered in two stages (section 7.5). Stage 1 is a working product without the pipeline, AI or push; Stage 2 adds them.

---

## 3. Product requirements

**Status: stated by the founder.** These requirements come from the founder's project brief. The architecture treats them as fixed constraints and does not change them. The right-hand column is this document's reading of what each one implies; that reading is a proposal.

| # | Requirement | Architectural consequence |
|---|---|---|
| R1 | Launch geography is West Bengal | Source registry is scoped by jurisdiction; the data model must allow other states later without redesign |
| R2 | All major categories of government opportunity | A generic notice model with category-specific structured fields, not one table per category |
| R3 | Login is optional; browsing works without registration | The public read API is unauthenticated; bookmarks and reminders work on-device without an account. Login is never required for any feature. When optional account creation is released is an open decision (D6); this document proposes deferring it |
| R4 | Launch platforms are Android and a web admin dashboard | No iOS build and no public website at MVP; neither is blocked by the design |
| R5 | Bengali, Hindi and English | Per-language content records for every notice; UI strings localised; fonts and search must handle Bengali and Devanagari scripts. A notice is published only when its Bengali, Hindi and English versions have each been verified (section 14.4). Publishing in fewer languages would be an exception to this requirement and is not proposed; it could be made only by the founder (decision D36) |
| R6 | Accuracy and source verification beat publishing volume | Nothing reaches citizens without passing a verification state machine |
| R7 | High-impact information requires human review | AI output is always a draft; publishing is a human-only action enforced by the backend, not by convention |
| R8 | Preserve notice versions and correction history | Append-only notice versions; original files stored immutably |
| R9 | Never silently overwrite important historical information | Updates create a new version with a recorded reason; old versions remain readable |
| R10 | Never collect Aadhaar numbers, bank credentials, passwords or OTPs | No such fields exist anywhere; the app never proxies government-portal logins or applications |
| R11 | Git commits stay under the developer's manual control | No tool, script or pipeline in this architecture commits or pushes automatically |

---

## 4. Architecture principles

**Status: proposed, not approved.** These principles are offered for the founder's review. They can be approved, changed or rejected on their own, without approving any technology, vendor or provider named elsewhere in this document (decision D31).

1. **Source first.** Every published fact must be traceable to a stored copy of the original government page or file and to its official URL. Where a copy may not be kept, because of the source's terms or because the document contains sensitive personal data, the fact must be traceable to a recorded reference instead: the content hash, the official URL and the time it was viewed (section 14.7).
2. **Human in the loop by construction.** The automated pipeline can create drafts and raise flags. Only an authenticated human can publish. The database role used by automated components has no privilege to publish; section 14.3 states exactly what the database enforces and what the API enforces.
3. **Append, do not overwrite.** Original files, notice versions and audit records are immutable to every running service. Corrections add records. Immutability is a control against accidental loss and silent rewriting; it is not a promise that nothing can ever be removed. Public access can be withdrawn, and content can be permanently deleted when the law or the safety of individuals requires it, through a separate, manual and recorded procedure (section 16.12).
4. **Few moving parts, introduced in stages.** The target is two server-side deployables, one database and one object store. Stage 1 has one main deployable and needs two providers. A new component is added only when a concrete requirement cannot be met without it. Version 0.7 proposed two such additions to Stage 1: a small second Worker, the deletion executor, and one storage bucket at a third provider for a second register witness. From version 0.9 neither is part of the Stage 1 baseline. Both are described in section 26 as deferred, and whether Stage 1 has a second witness is decision D42, which is unresolved. Version 1.0 proposes one addition, for a stated safety reason: the register witness is kept in a second Cloudflare account, so that the credential used for a permanent deletion is not expected to reach it (section 25.9, decision D46). It adds an account and no provider.
5. **Boring where it matters.** PostgreSQL is the system of record and also the job queue, the search index and the notification outbox at MVP scale.
6. **Offline-tolerant client.** A citizen with a weak connection must still be able to read saved notices and receive deadline reminders.
7. **Collect almost no personal data.** Reading, bookmarking and reminders need no identity at all. An anonymous installation credential is created only when a user asks for push alerts on a tracked notice. Anything more is optional and minimal.
8. **Cost follows usage.** Prefer scale-to-zero services with usable free tiers, and know in advance which limit will be hit first and what it will cost.
9. **Replaceable edges.** The AI provider, OCR engine, push provider and processor host sit behind narrow interfaces so they can be swapped without touching the core.
10. **Polite and permitted collection.** Sources are fetched slowly, identified honestly and never placed under load. Access controls are never bypassed, and reuse follows a recorded policy for each domain (section 13.6). The platform depends on these sites continuing to work.
11. **Automation is optional.** The product must remain usable when AI, OCR automation or automated collection is unavailable. Manual entry and manual upload are always a complete path.

---

## 5. Technology evaluation

**Status of this section: evaluation and recommendation only.** Every "verdict", "recommended" and "final recommendation" below is the author's advice to the founder. None is a decision, and no technology, vendor or provider named here is approved (section 1.4).

The preliminary stack was evaluated component by component against current documentation. This evaluation does not accept the preliminary stack unchanged. Each subsection gives the recommendation, the reasoning, the alternatives, advantages and disadvantages, cost, limitations and a final recommendation.

### 5.1 Summary of findings

| Component | Proposed | Verdict | Recommended |
|---|---|---|---|
| Android | React Native + Expo + TypeScript | **Keep** | Same, with development builds (not Expo Go) |
| Admin dashboard | React + Vite | **Keep** | Same, served as static assets by the API Worker |
| Backend | Cloudflare Workers + Hono | **Keep, narrowed** | API only; no collection or document processing on Workers |
| Database | Neon PostgreSQL | **Keep, with cautions** | Neon in Singapore; no India region exists; free plan fails closed at its compute cap |
| ORM | Prisma | **Replacement proposed (founder to decide, D2)** | Drizzle ORM; Prisma is mid-transition to v8 |
| DB connectivity | Cloudflare Hyperdrive | **Keep** | Two configurations: cached for public reads, uncached for admin |
| Document storage | Cloudflare R2 | **Keep** | Content-addressed keys + bucket lock (R2 has no versioning) |
| Background processing | Cloudflare Queues + Cron | **Simplify** | PostgreSQL job table and outbox (Stage 2); Cron Triggers for housekeeping and dispatch; no Queues at MVP |
| Processing environment | *(not specified)* | **Gap** | Python container on Google Cloud Run Jobs, Mumbai (Stage 2) |
| PDF processing | PyMuPDF | **Replacement proposed (founder to decide, D4)** | `pypdfium2` (Stage 2); PyMuPDF is AGPL / commercial |
| OCR | Tesseract | **Candidate, not confirmed** | OCR interface; engines selected only after the benchmark in section 12.4 (Stage 2) |
| AI assistance | Gemini API, optional | **Keep as optional** | Gemini behind a provider interface; drafts only (Stage 2) |
| Push notifications | Firebase Cloud Messaging | **Keep** | FCM HTTP v1 called directly; topics for broadcasts (Stage 2) |
| Admin authentication | *(not specified)* | **Gap** | Cloudflare Access + role table (Stage 1) |
| Citizen identity | *(not specified)* | **Gap** | None in Stage 1; anonymous installation credential in Stage 2; optional Google sign-in deferred |
| Search | *(not specified)* | **Gap** | PostgreSQL full-text + trigram, subject to the Bengali search test in section 5.16 (Stage 1) |

The three most consequential findings are: the stack had no place to run PyMuPDF and Tesseract (5.10); PyMuPDF's licence is unsuitable by default for a closed-source hosted service (5.11); and a job queue service is unnecessary once the processor exists (5.9).

Not everything in the table is needed at the start. Section 7.5 divides the work into two stages; Stage 1 uses only the rows for Android, the dashboard, the backend, the database, data access, Hyperdrive, R2, admin authentication and search, with one Cron Trigger, for housekeeping, the register worker and the lock check, from the background-processing row.

---

### 5.2 Android — React Native + Expo + TypeScript

**Recommended:** React Native with Expo and TypeScript. **Verdict on the proposal: keep.**

**Why.** One language (TypeScript) across the app, the dashboard and the API lets a solo developer share types and validation, and Expo removes most native build configuration. The app is content-centred (lists, detail pages, saved items, notifications), which React Native handles well.

**Verified facts.**

- Current Expo SDK is 58 (15 October 2026) with React Native 0.88; it targets Android API 36 and supports Android 7 and later. [V][EXPO-1]
- The New Architecture is always on and cannot be disabled. [V][EXPO-2]
- Expo Go is described by Expo as a limited playground; remote push notifications on Android do not work in it. A **development build** is required from the first day. [V][EXPO-3][EXPO-4]
- Google Play requires new apps and updates to target Android 16 (API 36). SDK 58 meets this. [V][PLAY-4]
- Expo's free plan includes 15 Android cloud builds per month in a low-priority queue. [V][EXPO-5]
- Android release builds can be produced locally with Gradle on Windows at no cost. `eas build --local` does not support Windows. [V][EXPO-6][EXPO-7]
- Over-the-air updates on the free plan are limited to 1,000 monthly active users; the next plan is US$19 per month. [V][EXPO-5]

**Alternatives considered.**

| Alternative | Assessment |
|---|---|
| Native Kotlin + Jetpack Compose | Smallest app, best performance on low-end phones, best access to Android features. Requires a second language and shares no code with the dashboard or API. |
| Flutter | Mature and fast. Dart shares nothing with the rest of the stack. |
| Progressive web app / Trusted Web Activity | Cheapest to build. Weak offline storage guarantees and weak scheduled local notifications on Android; lower perceived trust. Not suitable for a reminders product. |

**Advantages.** Shared language and types. Large ecosystem. Managed native configuration through config plugins. Maintained libraries for SQLite, secure storage, notifications and localisation.

**Disadvantages.** Larger install size and slower cold start than a native app, which matters on low-memory phones common among the target users. [T] Expo SDK upgrades arrive about three times a year and Google Play's target API rule forces at least one upgrade a year. Some behaviour (background work, alarms) depends on device manufacturer battery policies that no cross-platform layer can fix. [A]

**Cost.** US$0 for tooling if builds are made locally or stay within 15 cloud builds per month. US$25 one-time Google Play registration. [V][PLAY-1]

**Limitations.** New personal Play developer accounts must run a closed test with at least 12 testers opted in for 14 continuous days before applying for production access. [V][PLAY-2] This is a schedule constraint, not a technical one, and it should be planned for early.

**Final recommendation.** Keep React Native + Expo. Use development builds, local Gradle builds for releases, and measure cold start and install size on a low-end device before feature work is far advanced.

---

### 5.3 Admin dashboard — React + Vite

**Recommended:** React + Vite single-page application. **Verdict on the proposal: keep.**

**Why.** The dashboard is an internal tool used by one to a few people on desktop browsers. It needs no search-engine visibility and no server rendering. A static single-page app is the simplest thing that works, and it shares types with the API.

**Verified facts.** Cloudflare recommends Workers static assets over Pages for new projects; static asset requests are free and unlimited; single-page-app routing is a configuration option. [V][CF-23][CF-24]

**Alternatives.** Next.js or another full-stack framework (server rendering is unnecessary here and adds deployment complexity). Admin frameworks such as React-admin or Refine (faster CRUD screens; less control over the review screen, which is the heart of the product). [A] Low-code tools such as Retool or Appsmith (fast start; recurring cost or self-hosting; awkward for side-by-side document review). [A]

**Advantages.** Simple build and deploy. No server component of its own. Same language as everything else.

**Disadvantages.** Every screen is hand-built. The side-by-side verification view (PDF page next to editable fields) is real front-end work.

**Cost.** US$0.

**Final recommendation.** Keep React + Vite. Build plain CRUD screens quickly with a component library and spend the design effort on the verification screen.

---

### 5.4 Backend API — Cloudflare Workers + Hono

**Recommended:** Cloudflare Workers with Hono and TypeScript. **Verdict on the proposal: keep.**

**Why.** The API is a read-heavy, request/response service with no long-running work. Workers has no servers to patch, scales to zero, and Hono lets the API share TypeScript types and validation schemas with the Android app and the admin dashboard.

**Verified facts.**

- Free plan: 100,000 requests per day and **10 ms of CPU time per invocation**. [V][CF-1]
- Paid plan: US$5 per month minimum, 10 million requests and 30 million CPU-milliseconds included; CPU limit 30 s by default, up to 5 minutes. [V][CF-2]
- Memory is 128 MB per isolate on both plans. [V][CF-1]
- Subrequests: 50 per request on Free, 10,000 by default on Paid. [V][CF-1]
- Worker size: 64 MiB uncompressed on both plans; the old 3 MB compressed limit on Free was removed on 4 September 2026. [V][CF-36]
- Cron Triggers: 5 per account on Free, 1,000 on Paid. A cron invocation on Free also gets only 10 ms CPU. [V][CF-1][CF-3]
- Request body limit is 100 MB (it follows the zone plan). [V][CF-1]

**Alternatives considered.**

| Alternative | Why not recommended for the MVP |
|---|---|
| Node.js (Hono, Fastify or NestJS) on a VPS | Works, but adds server patching, TLS, process supervision and a single point of failure. See 5.17. |
| Python FastAPI on Cloud Run | One language for API and processor, but loses type sharing with the two TypeScript clients, and has cold starts on scale-to-zero. |
| Supabase auto-generated API | Fast to start, but versioning, verification and audit rules would live in database policies and triggers, which are harder to test and review. |
| Firebase / Firestore | Document database is a poor fit for relational, versioned, filterable notice data. |

**Advantages.** No server operations. Global edge with Indian points of presence. Generous free tier for requests. First-class bindings for R2, Hyperdrive, Cron and rate limiting. Preview and staging environments cost nothing extra.

**Disadvantages.** It is not Node.js: it runs in a V8 isolate with a Node compatibility layer, so some npm packages fail. No native binaries, so no PDF rendering or OCR (see 5.10). The 10 ms CPU limit on Free is tight for any request that verifies a JWT, runs an ORM and serialises a large JSON list.

**Cost.** US$0 during development. **Assume US$5 per month for production.** [A] The Free plan may be enough for the Stage 1 public read API if responses are cached; that is to be measured. [T] The Stage 2 notification dispatcher (cron) signs a service-account token and makes many subrequests, which is unlikely to fit in 10 ms and 50 subrequests. [T]

**Limitations.** Outbound requests leave from Cloudflare addresses. No documented way to pin the egress country was found; placement settings affect latency only, and dedicated egress addresses are an Enterprise add-on. [V][CF-33][CF-34] This matters for source collection and is the main reason collection does **not** run on Workers (see 5.10).

**Final recommendation.** Use Workers + Hono for the API only. Develop on the Free plan, measure CPU time per route early, and budget for the Paid plan in production.

---

### 5.5 Database — Neon PostgreSQL

**Recommended:** PostgreSQL on Neon. **Verdict on the proposal: keep, with two cautions (region and the free-plan compute cap).**

**Why.** The data is relational and versioned, needs transactions, and benefits from PostgreSQL full-text search, trigram matching and `SELECT … FOR UPDATE SKIP LOCKED` for a job queue. Neon is managed, scales to zero, offers database branches for staging, and Cloudflare documents the Neon + Hyperdrive combination.

**Verified facts.**

- Free plan: 100 compute-unit hours per project per month, 1 GB storage per project, 10 branches, 5 GB egress, 6-hour restore window. [V][NEON-1][NEON-2]
- On Free, compute suspends after 5 minutes idle and this cannot be turned off. Resume takes "a few hundred milliseconds". [V][NEON-4]
- **When the Free compute allowance runs out, compute is suspended until the next billing period and connections fail.** When storage is full, writes fail. Data is not deleted. [V][NEON-2]
- Launch plan: usage-based with no monthly minimum; US$0.106 per CU-hour, US$0.35 per GB-month, restore window up to 7 days (charged per GB of history). [V][NEON-1]
- Regions are AWS only. **There is no India region. Singapore (`ap-southeast-1`) is the nearest.** [V][NEON-3]
- `pg_trgm`, `unaccent` and `vector` are available. `pg_search` is not. [V][NEON-6]
- Neon is now part of Databricks; its terms allow pricing changes. [V][NEON-1]

**What the compute cap means.** Assuming the smallest compute size is 0.25 CU [A], 100 CU-hours is about 400 hours of active database time per month, out of roughly 730 hours. If the database is kept awake more than about 55 % of the time, the Free plan stops serving before the month ends. That would be a production outage. Because the database stays awake for five minutes after every query, a public service with even occasional uncached requests through the day is awake most of the day and will cross that line (section 18.4). The Free plan is therefore suitable for development and staging, not for a public service. Two design measures still reduce cost on the paid plan: public reads are cached at the edge so the database can sleep (section 10.5), and in Stage 2 the processor works in batches instead of polling continuously (section 12).

**Alternatives considered.**

| Alternative | Assessment |
|---|---|
| Supabase | Has a Mumbai region and bundles auth and storage. Free projects pause after one week of inactivity, are limited to 500 MB, and have no automatic backups; Pro is US$25 per month. [V][SUPA-1][SUPA-2] A reasonable second choice if keeping data in India becomes a requirement. |
| PostgreSQL on a VPS | Cheapest at steady load and can be hosted in India, but backups, upgrades, monitoring and failover become the founder's job. |
| Cloudflare D1 (SQLite) | Simplest on Workers, but the Python processor cannot connect to it directly, and it lacks PostgreSQL's text-search and locking features. |
| Firestore / MongoDB | Rejected: non-relational. |

**Advantages.** Real PostgreSQL. Scale-to-zero. Branching gives a cheap staging database. Point-in-time restore. No lock-in beyond standard `pg_dump`.

**Disadvantages.** No India region, so each uncached query crosses to Singapore. Cold start after idle adds a few hundred milliseconds. The Free plan fails closed at its cap. Corporate ownership changed recently, so pricing stability is uncertain.

**Cost.** US$0 for development and staging. On Launch, a 0.25 CU compute that never sleeps costs about 0.25 × 730 × 0.106 ≈ **US$19 per month**. For a small public service the realistic range is US$6–20 per month, and about US$19 once the five-minute register worker of section 16.13 is running (section 18.4). [A] Version 0.1 described this as "a few dollars"; that was too optimistic. Storage at 5 GB would add about US$1.75.

**Limitations.** Session-level features (`LISTEN/NOTIFY`, session advisory locks, SQL-level `PREPARE`) do not work through the pooler or Hyperdrive. [V][NEON-5][CF-16] Migrations and `pg_dump` must use the direct connection string. [V][NEON-5]

**Final recommendation.** Use Neon in Singapore. Develop on Free, add usage alerts, and move production to Launch **before** public release so that ordinary traffic cannot suspend the database. Whether personal data must stay in India is an open decision (section 23, D5).

---

### 5.6 Data access layer — Prisma versus Drizzle

**Recommended:** Drizzle ORM (stable 0.45 line) with the `pg` driver. **Verdict on the proposal: replace Prisma, subject to founder approval.**

**Why this needs a decision now.** Both libraries are in the middle of a major-version transition, and the facts are less comfortable than the proposal assumed:

- **Prisma.** The latest stable release is 7.10.1, but the npm `latest` tag now points to an **8.0.0 release candidate**, so a plain `npm install prisma` installs pre-release software. [V][ORM-1] The v8 candidate does not yet support `$extends`, atomic increments or most nested writes. [V][ORM-2] Cloudflare's own Prisma + Hyperdrive guide has already been rewritten for the v8 flow. [V][CF-15] Prisma 7 is Rust-free and works on Workers through a driver adapter, but it must be pinned explicitly. [V][ORM-3][ORM-4]
- **Drizzle.** The stable line is 0.45.x; 1.0 is at release-candidate stage. [V][ORM-5] Cloudflare documents Drizzle with `node-postgres` over Hyperdrive as a supported path (Postgres.js with Drizzle over Hyperdrive is not supported). [V][CF-14]

**Reasons to prefer Drizzle here.**

1. This project needs hand-written SQL in several places: full-text and trigram search, `SKIP LOCKED` job claims, append-only version inserts. Drizzle is SQL-first and makes that natural.
2. The Python processor reads and writes the same database with plain SQL. Drizzle Kit generates plain SQL migration files that can be reviewed by eye and are the single source of truth for both languages.
3. There is no code-generation step and a smaller runtime, which helps with the 10 ms CPU limit. [A] No vendor-neutral bundle-size comparison was found; published comparisons are from third-party blogs. [A]
4. Adopting Prisma today means either pinning v7 and migrating to v8 within its support window, or building on a release candidate.

**Alternatives considered.** Prisma 7 (pinned): better documentation and a friendlier query API for a developer new to SQL; acceptable if the founder already knows Prisma well. Kysely: an excellent typed query builder, but it has no schema or migration tooling of its own. Raw `pg`: maximum control, no type safety.

**Disadvantages of Drizzle.** Pre-1.0 versioning means occasional breaking changes; the 1.0 release will require a small migration. Relational query ergonomics are weaker than Prisma's. Fewer tutorials.

**Cost.** Both are free and open source.

**Final recommendation.** Drizzle ORM + `pg` + Drizzle Kit, with every generated migration reviewed and applied manually by the developer. If the founder prefers Prisma, pin `prisma@7` and do not adopt v8 until it is generally available. This is decision D2 in section 23.

---

### 5.7 Database connectivity — Cloudflare Hyperdrive

**Recommended:** Hyperdrive. **Verdict on the proposal: keep.**

**Verified facts.**

- Available on the Free plan with 100,000 queries per day; unlimited on Paid at no extra charge. [V][CF-10]
- Neon is a supported origin. Hyperdrive should be given Neon's **direct** (non-pooled) connection string and a dedicated database role. [V][CF-12]
- Neon's own documentation now names Hyperdrive as the recommended way to connect from Workers, ahead of its serverless driver. [V][NEON-7]
- **Query caching is on by default** (60-second maximum age). [V][CF-13]
- Free plan allows about 20 origin connections; Paid about 100. [V][CF-11]

**Why.** Workers cannot hold a connection pool between requests. Hyperdrive keeps warm connections close to the database and removes most of the connection-setup latency to Singapore.

**Alternative.** Neon's serverless driver over HTTP. It needs no Hyperdrive configuration, but each query is a separate HTTPS round trip and interactive transactions need WebSockets.

**Important limitation.** Default query caching is dangerous for admin and verification screens, where a reviewer must always see the current state. The design uses **two Hyperdrive configurations**: one with caching for the public read API and one with caching disabled for admin and write paths. Whether Hyperdrive's cache is worth using at all, compared with caching whole HTTP responses at the edge, is to be measured. [T]

**Cost.** US$0.

**Final recommendation.** Keep Hyperdrive, with caching disabled on anything that feeds a human decision.

---

### 5.8 Document storage — Cloudflare R2

**Recommended:** R2. **Verdict on the proposal: keep.**

**Verified facts.**

- US$0.015 per GB-month; no egress charge; free tier of 10 GB, 1 million Class A and 10 million Class B operations per month. [V][CF-17]
- S3-compatible API, usable from Python with `boto3`. [V][CF-21]
- **Object versioning is not supported.** [V][CF-18]
- **Bucket locks** (retention by age, until a date, or indefinite, per prefix) are supported. [V][CF-19]
- Buckets are private by default; public access is through a custom domain. [V][CF-22]

**Why.** Original government files are the evidence behind every published notice. They must be cheap to keep for years and free to serve to phones. Zero egress cost matters when citizens download PDFs.

**How the missing versioning is handled.** Objects are written under a key derived from the SHA-256 hash of their content and are never overwritten. A changed source file has a different hash and therefore a different key. A bucket lock on the originals prefix makes R2 refuse deletion. This gives stronger protection against accidental loss than versioning would. It is not absolute: a lock rule can be lifted, and that is the only route by which a file's content is ever permanently removed. In Stage 1 the lifting is done by the Owner, by hand, for a deletion the Owner has recorded (sections 16.12 and 17.10).

**Alternatives.** Backblaze B2 (about US$0.007 per GB, first 10 GB free) [V][OPS-5]; Google Cloud Storage in Mumbai (US$0.0253 per GiB-month plus egress) [V][GCP-9]; Supabase Storage (1 GB free). R2 wins on egress cost and on being in the same platform as the API.

**Cost.** At an average of 1 MB per stored file, 10 GB holds roughly 10,000 files. [A] Beyond that, 50 GB costs about US$0.60 per month.

**Limitations.** Bucket-lock rules can be removed by anyone with account access, so they protect against mistakes, not against a compromised account. Data location is chosen by Cloudflare unless a jurisdiction is set.

**Final recommendation.** Keep R2, with content-addressed keys, a bucket lock, and a periodic second copy elsewhere (section 17.8).

---

### 5.9 Background processing — Cloudflare Queues + Cron

**Recommended:** A job table in PostgreSQL, plus Workers Cron Triggers for light periodic work. **Verdict on the proposal: do not use Cloudflare Queues at MVP.**

**Verified facts.** Queues is now available on the Free plan (10,000 operations per day, 24-hour retention); Paid includes 1 million operations per month. [V][CF-8] A queue consumer Worker has the same runtime restrictions as any Worker. [V][CF-9]

**Why not Queues.** The heavy work (fetching sources, PDF text extraction, OCR, AI calls) cannot run inside a Worker at all. It runs in a separate Python environment (5.10). A Cloudflare queue would therefore sit between two systems that already share a database, adding a second place where job state lives. For a solo developer, a job table is easier to inspect ("why is this notice stuck?" is one SQL query), survives restarts, and supports retries, priorities and deduplication with ordinary SQL.

**Design.** The processor claims jobs with `SELECT … FOR UPDATE SKIP LOCKED`. The API enqueues work by inserting rows. Outgoing notifications use the same pattern (a transactional outbox). Workers Cron Triggers drive only short tasks that suit Workers: draining the notification outbox and housekeeping.

**Stage.** Stage 1 has no background processing apart from one scheduled trigger that runs a few small tasks: daily housekeeping (for example closing notices whose deadline has passed) and, every five minutes, the register worker and the register check, which carry each takedown or deletion event through its stages and confirm that the database is level with the independent register (section 16.13). The same trigger also runs a read-only check of the bucket lock rules, which detects a lifted lock and repairs nothing (section 17.10). No scheduled process holds a credential that can change or remove a stored file. The job table arrives with the processor and the outbox with push, both in Stage 2.

**Alternatives.** Cloudflare Queues; Cloudflare Workflows (available on Free, 3,000 steps per day [V][CF-39]); Google Cloud Tasks or Pub/Sub; a Redis-based queue. All are sound and all are unnecessary at this volume.

**Advantages.** One source of truth. Transactional enqueue (a job is created in the same transaction as the data it refers to). No extra service.

**Disadvantages.** Polling, not push: latency equals the polling interval. Throughput is limited, though far above MVP needs (hundreds of jobs per day).

**Cost.** US$0.

**Final recommendation.** Use a PostgreSQL job table and outbox. Revisit Queues when there is a concrete need for sub-minute latency or fan-out beyond what a cron-driven dispatcher handles.

---

### 5.10 Processing environment — the gap in the proposed stack

The proposal lists PyMuPDF and Tesseract but no place to run them. This is the most important correction to the preliminary stack. The processing environment is a **Stage 2** component: Stage 1 does not need it, and no Google Cloud account is required until Stage 2 begins.

**Verified facts.**

- Python Workers run on Pyodide (WebAssembly) and accept only pure-Python or Pyodide-built packages. PyMuPDF and pytesseract are not among them, and PyMuPDF's own Pyodide build is experimental and cannot be installed with `micropip`. [V][CF-4][PDF-3]
- Tesseract is a native binary. Cloudflare's documentation describes no way to run native binaries inside a Worker; no explicit statement either way was found. [A][CF-4]
- Cloudflare Containers are generally available since 13 April 2026 but only on the Workers Paid plan, and their egress addresses are undocumented. [V][CF-5][CF-7]

**Conclusion: a separate Python runtime is required.** The architecture calls it the **processor**. It is one container image and it owns the whole collection pipeline: source checks, downloads, hashing, text extraction, OCR, AI drafting and change detection.

**Why collection also belongs in the processor, not in Workers.** Some government sites restrict or throttle foreign or data-centre addresses, use outdated TLS configurations, or respond slowly. [A] Workers cannot guarantee an Indian egress address. Running collection from an India-located host removes one class of unintended failure. Whether a given cloud address range is accepted by each source must be tested per source. [T] This is a choice about reachability made in advance. It is not a way around a refusal: if a site explicitly denies the collector, automated collection of that site stops (section 13.6).

**Hosting options compared.**

| Option | India location | Cost at MVP volume | Operations burden | Notes |
|---|---|---|---|---|
| **Google Cloud Run Jobs (Mumbai)** | Yes, `asia-south1`, Tier 1 pricing [V][GCP-1] | Free tier for jobs: 240,000 vCPU-seconds and 450,000 GiB-seconds per month [V][GCP-1]. About 120 minutes per day at 1 vCPU / 2 GiB fits inside it. | Low: no server; schedule via Cloud Scheduler (3 jobs free) [V][GCP-4] | Billing account with a payment method is mandatory [V][GCP-6]; budgets alert but do not cap spend [V][GCP-7] |
| Cloudflare Containers | Not guaranteed | Needs Workers Paid; includes 375 vCPU-minutes per month, then US$0.00002 per vCPU-second [V][CF-6] | Low | Same platform as the API, but no control over egress country |
| VPS in India (DigitalOcean Bangalore, AWS Lightsail Mumbai) | Yes | About US$12 per month for 2 GB RAM, plus 18 % tax on DigitalOcean [V][HOST-2][HOST-3][HOST-4] | Medium: patching, monitoring, disk | Fixed address; predictable; can run continuously |
| Oracle Cloud Always Free (Mumbai / Hyderabad) | Yes | US$0 | Medium to high | Capacity errors and idle-instance reclamation are documented [V][HOST-5]; not dependable for production |
| GitHub Actions scheduled workflows | No (location not stated) [V][GH-2] | Free for public repositories | Low | Terms restrict use to activity related to the repository's software project and bar serverless-application use [V][GH-4]; schedules can be delayed or dropped [V][GH-3]. **Not suitable** for production collection. |
| Fly.io, Render, Railway | No India region [V][HOST-6][HOST-7][HOST-8] | US$1–7 per month | Low | Nearest region is Singapore |
| The founder's own computer | Yes | US$0 | Manual | Valid for the first weeks of development and source prototyping only |

**Final recommendation.** Package the processor as a Docker image. Run it locally during early development. In staging and production run it as a **Cloud Run Job in Mumbai**, triggered by Cloud Scheduler. Keep the image free of platform-specific code so that it can move to a VPS unchanged if Cloud Run proves unreliable or uneconomic. A move must not be used to evade a site that has refused the collector. Firebase Cloud Messaging also needs a Google project in Stage 2, so the processor adds no new vendor at that point. This is decision D3 in section 23.

---

### 5.11 PDF processing — PyMuPDF

**Recommended:** `pypdfium2` for text extraction and page rendering. **Verdict on the proposal: replace PyMuPDF unless the founder accepts its licence terms.** PDF processing is a Stage 2 capability; in Stage 1 the verifier reads the original and types the fields.

**Verified facts.**

- PyMuPDF is dual-licensed: GNU AGPL v3 or a paid commercial licence from Artifex. [V][PDF-1]
- Artifex states that the open-source edition cannot be used in a server-based application or SaaS without releasing the application's full source code under the AGPL; otherwise "a commercial license is required". [V][PDF-2]
- `pypdfium2` is licensed Apache-2.0 / BSD-3-Clause, extracts text and renders pages to images, and ships native wheels. [V][PDF-4]
- In a third-party benchmark of 14 documents, `pypdfium2` and PyMuPDF were equal in speed (0.1 s) and near-equal in text quality (97 % and 96 %). None of the test documents is known to be in an Indian language. [V][PDF-7] [T]

**Why.** The pipeline needs two things from a PDF library: the embedded text layer, and page images for OCR. `pypdfium2` (Google's PDFium engine) does both under a permissive licence. PyMuPDF does more (layout analysis, table detection), but none of that is required for the MVP, and its licence creates a legal question that a solo founder should not have to carry by default.

**Alternatives.** PyMuPDF (best features; licence risk). `pdfplumber` / `pdfminer.six` (MIT; much slower; good for tables in machine-generated PDFs) [V][PDF-6]. `pypdf` (BSD; pure Python; no rendering) [V][PDF-5]. Sending the PDF directly to a multimodal AI model (5.13) — useful as a second path, but it must not be the only one because it is neither free nor deterministic.

**A known problem that affects every library.** Many Indian-language PDFs embed legacy non-Unicode fonts. The file has a text layer, but extraction returns Latin gibberish because the font maps Bengali or Devanagari glyphs onto Roman code points. The PyMuPDF maintainers state that OCR is the only practical fix. [V][PDF-8][PDF-9] The pipeline must therefore **test the quality of extracted text** (script detection, ratio of expected Unicode ranges, dictionary hits) and fall back to OCR even when a text layer exists. How common this is in West Bengal government PDFs is not yet measured. [T]

**Cost.** US$0.

**Final recommendation.** Use `pypdfium2`, with `pdfplumber` available for table-heavy documents. Treat PyMuPDF as an option only if the founder either open-sources the processor under the AGPL or buys a commercial licence (decision D4).

---

### 5.12 OCR — Tesseract

**Recommended:** An OCR interface with Tesseract 5 as the **candidate** baseline. No engine is selected permanently until the benchmark in section 12.4 has been completed. **Verdict on the proposal: Tesseract stays a candidate; it is not confirmed.** OCR is a Stage 2 capability.

**Verified facts.**

- Tesseract 5.5.4 (28 October 2026) is Apache-2.0. [V][OCR-1]
- Bengali (`ben`), Hindi (`hin`) and script-level models exist in `tessdata`, `tessdata_best` and `tessdata_fast`. [V][OCR-2][OCR-3]
- There is no official accuracy figure for Bengali. The only official Hindi figure dates from version 4.0. [V][OCR-4]
- Google Cloud Vision supports both languages; first 1,000 pages per month free, then US$1.50 per 1,000. [V][OCR-5][OCR-6]
- Azure Document Intelligence does not list Bengali for text extraction. AWS Textract supports neither language. [V][OCR-8][OCR-9]
- Gemini models read scanned PDF pages with native vision. [V][AI-3]
- Surya's model weights are free only for research, personal use and small startups; PaddleOCR's lightweight models cover Devanagari but not Bengali. [V][OCR-11][OCR-10]

**Why Tesseract is the candidate.** It is free, runs offline inside the processor, and reports per-word confidence, which is useful for routing.

**Limitations, stated plainly.**

- Its accuracy on real West Bengal scans is unknown. Stamps, signatures, skew, low resolution, photographed pages, tables and mixed Bengali and English text are all expected to hurt it. [A]
- Bengali conjuncts and vowel signs are a known source of recognition errors in every engine. [A]
- Bengali digits (০–৯) and Latin digits can be confused, which matters most for dates, fees and reference numbers. [A]
- Handwriting is effectively unsupported. Tables lose their structure.
- Memory and time per page are not officially documented. [A]

**Design consequence.** OCR output is never published directly. It feeds the AI draft, the search text and the reviewer's side-by-side view. Poor OCR costs reviewer time and draft quality, not published accuracy, provided the reviewer always checks against the original image, which the workflow requires (section 14).

**Candidate routing, to be confirmed or replaced by the benchmark.** [T]

1. Run the baseline engine on rendered page images.
2. If mean confidence for a page is below a threshold, or script detection fails, send that page to a second engine.
3. Candidates for the second engine are Google Cloud Vision and Gemini vision.

**Cost.** Tesseract: US$0 plus processor CPU time (OCR is expected to be the largest consumer of the Cloud Run free tier). Cloud Vision: likely within the free 1,000 pages per month at MVP volume, then about US$1.50 per 1,000 pages. Real figures come from the benchmark.

**Final recommendation.** Build the OCR step behind an interface so that the engine is a configuration choice. Run the benchmark in section 12.4 before Stage 2 increment 2c begins. Select the primary and second engines from its results (D9). Until then the product does not depend on OCR at all.

---

### 5.13 AI assistance — Gemini API

**Recommended:** Gemini API behind a provider-neutral interface; AI output is always a draft. **Verdict on the proposal: keep as optional, as proposed.** AI assistance is a Stage 2 capability (increment 2d). Stage 1 does not use it, and the product must keep working whenever it is switched off or unreachable.

**Verified facts.**

- Current low-cost models and paid prices per million tokens (input / output): Gemini 2.5 Flash-Lite US$0.10 / US$0.40; Gemini 3.5 Flash-Lite US$0.30 / US$2.50. Each has a free tier. [V][AI-1][AI-2]
- Batch mode costs 50 % of the standard price with a 24-hour target turnaround. [V][AI-9]
- PDFs up to 50 MB and 1,000 pages are accepted directly; pages are read as images, so scans work. Each page costs about 258–560 tokens depending on model and resolution. [V][AI-3]
- Structured output with a JSON Schema is supported, but some schema constraints are silently ignored, so the caller must validate. [V][AI-4]
- **Free-tier content is used to improve Google products and may be read by human reviewers. Paid-tier content is not.** [V][AI-6]
- Free-tier rate limits are no longer published; they are visible only inside AI Studio per project. [V][AI-5]
- India is a supported country. [V][AI-7]
- Models are retired frequently: for example, `gemini-2.5-flash` is redirected to another model on 1 December 2026. [V][AI-8]

**What AI is used for.** (a) Extracting structured fields from notice text (title, issuing body, dates, eligibility, fees, links). (b) Drafting plain-language summaries. (c) Drafting Bengali, Hindi and English versions. (d) Describing the difference between two versions of a notice (semantic change detection, section 13). (e) Optionally, reading scanned pages.

**What AI is never used for.** Publishing. Deciding that a notice is verified. Processing any personal data of users.

**Alternatives.** Other hosted language models (Anthropic Claude, OpenAI) are functionally interchangeable for this task and can be swapped behind the interface. For translation only: Google Cloud Translation (first 500,000 characters per month free, then US$20 per million) [V][AI-10] and AI4Bharat IndicTrans2 (MIT licence, self-hosted, a GPU is recommended) [V][AI-11]. Bhashini's public API is for proof-of-concept use only. [V][AI-12] No AI at all is also a valid mode: the admin fills the fields by hand.

**Advantages.** One call can read a PDF, extract fields and draft three languages. Low price. Free tier for development.

**Disadvantages.** Output can be wrong in ways that look right: an invented date, a dropped eligibility condition, a mistranslated legal term. Model retirement forces periodic re-testing of prompts. Free-tier limits are opaque.

**Cost.** [A] Per notice, roughly 6,000 input tokens (a five-page PDF plus instructions) and 4,000 output tokens (fields plus three summaries):

| Model | Cost per notice | 1,500 notices per month |
|---|---|---|
| Gemini 2.5 Flash-Lite | ≈ US$0.002 | ≈ US$3 |
| Gemini 3.5 Flash-Lite | ≈ US$0.012 | ≈ US$18 (≈ US$9 in batch mode) |

Development on the free tier costs nothing. Government notices are public documents, so free-tier data use is acceptable for notice content; this should still be a conscious founder decision (D7).

**Limitations.** Quality of Bengali and Hindi drafting for administrative language is untested for this domain. [T] Token and price figures will change; the model must be chosen at implementation time, not from this document.

**Final recommendation.** Use Gemini through an interface that records the provider, model, prompt version and raw response for every draft. Validate every structured response in code. Keep the pipeline fully usable with AI switched off.

---

### 5.14 Push notifications — Firebase Cloud Messaging

**Recommended:** FCM, called directly through its HTTP v1 API from the API Worker. **Verdict on the proposal: keep.** Push is a Stage 2 capability (increment 2a). Stage 1 uses local reminders and the sync-based inbox, neither of which involves FCM.

**Verified facts.**

- FCM is a no-cost Firebase product. [V][FCM-1]
- Quota is 600,000 messages per minute per project, far above any MVP need. [V][FCM-2]
- Topic messaging: unlimited subscribers per topic, up to 2,000 topics per app instance; fan-out is optimised for throughput, not latency. Topic message payloads are limited to 2,048 bytes; other messages to 4,096 bytes. [V][FCM-3][FCM-5]
- `expo-notifications` returns the native FCM token through `getDevicePushTokenAsync()`. [V][EXPO-4][EXPO-9]
- Separately, on Android it can subscribe the app instance to a topic through `subscribeToTopicAsync()` and `unsubscribeFromTopicAsync()`. These were added in version 55.0.0 and call the Firebase Messaging client directly; no additional native Firebase library is needed. [V][EXPO-4][EXPO-19][EXPO-20] Section 8.11 gives the implementation, the build configuration and the device test that must pass before this is relied on.
- Expo's own push service delivers to Android through FCM and requires FCM credentials, so FCM is involved whichever option is chosen. [V][EXPO-10]
- The Expo Push Service is free, limited to 600 notifications per second per project, and its documentation does not mention topics. [V][EXPO-8]

**Why direct FCM and not the Expo Push Service.** The app is Android-only at launch, so the cross-platform abstraction buys nothing. Calling FCM directly removes one intermediary from the delivery path and allows topic broadcasts: one request to FCM reaches every subscriber, instead of the backend looping over tokens. Topic subscriptions made on the device also mean the server does not need to store each user's category preferences.

**Alternatives.** Expo Push Service (simpler server code; one more dependency; no topics). OneSignal or similar (richer dashboards; another vendor and SDK holding user device data). Self-hosted or polling-only delivery (no push at all; reminders would still work locally, but change alerts would be delayed until the app is opened).

**Advantages.** Free. Reliable at any plausible scale. Topics reduce both server work and stored data.

**Disadvantages.** The Worker must obtain a short-lived Google access token by signing a service-account assertion, then cache it. This is standard but is CPU work that probably exceeds the Free plan's 10 ms. [T] Delivery is not guaranteed: aggressive battery management on some manufacturers' phones delays or drops messages. [A] Devices without Google Play services receive nothing.

**Cost.** US$0.

**Limitations.** Topic delivery can lag. Payloads are small, so a push carries a notice identifier and short text, and the app fetches details. Android 13 and later require the user to grant notification permission, which is off by default. [V][AND-1]

**Final recommendation.** FCM HTTP v1 directly; topics for "new notice in category" broadcasts; individual tokens for tracked-notice alerts. Push delivery is best-effort and nothing in the product may depend on it. See section 15, and section 15.7 for security and lifecycle.

---

### 5.15 Authentication (not in the proposed stack)

The preliminary stack does not name an authentication technology. Two different problems need solving.

#### Admin authentication

**Recommended:** Cloudflare Access in front of the admin hostname, plus a role table in the application database.

- Cloudflare Zero Trust is free for up to 50 users. [V][CF-26]
- Google sign-in works as an identity provider without Google Workspace. [V][CF-28] Cloudflare also offers a one-time PIN by email for administrators; it is not proposed. Requirement R10 concerns citizens' data, but keeping every kind of OTP out of the product is simpler to explain, and the break-glass route is a second identity provider instead.
- The Worker validates the `Cf-Access-Jwt-Assertion` header against the team's public keys and checks issuer, audience and expiry. [V][CF-27]

**Why.** The login page, session handling, multi-factor authentication and brute-force protection are the parts of an admin panel most often built badly. Access removes all of them: an unauthenticated request never reaches the Worker. The application only maps the verified email address to a role.

**Alternatives.** Better Auth (MIT, official Hono integration) [V][AUTH-1][AUTH-6]; Firebase Authentication; a hand-built password login (rejected: the project should hold no passwords at all).

**Limitation.** Admin access depends on Cloudflare and on the chosen identity provider. A documented break-glass procedure is needed (section 20).

#### Citizen identity

**Recommended:** No identity at all for Stage 1. An anonymous installation credential in Stage 2, created only for users who opt in to push alerts on tracked notices. Optional Google sign-in as a deferred feature.

| Stage | What exists | Why |
|---|---|---|
| Stage 1 | Nothing on the server. Bookmarks and reminders are local | The public API is read-only, so there is nothing to authenticate |
| Stage 2 | Anonymous installation: a random identifier plus a secret that proves possession (section 10.10) | The server must know which devices track a notice in order to push a change alert. No personal data is involved |
| Deferred | Optional account | One purpose only: restoring bookmarks and tracked notices on another phone |

Google sign-in is proposed for the deferred account feature because it involves no password and no OTP handled by Bharat Notice, which fits requirement R10 and avoids SMS costs. Implementation options, for when it is scheduled:

| Option | Assessment |
|---|---|
| Verify the Google ID token in the Worker and issue an opaque session token | Smallest surface; one provider only. **Recommended.** [A] |
| Better Auth | Official Hono and Expo integrations. On Workers it recommends an HTTP database driver instead of a pooled `pg` client, which would add a second database access path. [V][AUTH-2][AUTH-3] Choose this if email or more providers are wanted. |
| Firebase Authentication | Google sign-in is free within limits; projects on the Spark plan with Identity Platform are capped at 3,000 daily active users; phone sign-in costs US$0.07 per SMS in India and requires the Blaze plan. [V][AUTH-4][AUTH-5] Adds a native SDK to the app. |
| Phone number + OTP | **Not proposed in any stage**: SMS cost, regulatory registration for SMS, and it collects a phone number the product does not otherwise need. |

**Final recommendation.** Release without accounts. Add the anonymous installation credential with push in Stage 2. Keep the data model ready for an installation to be linked to an account later. Login stays optional in every case (R3). Whether accounts are part of the initial public release is the founder's decision (D6); this document proposes deferral and does not assume it.

---

### 5.16 Search (not in the proposed stack)

**Recommended:** PostgreSQL full-text search plus trigram matching, with structured filters as the primary way to find notices. Search is part of Stage 1.

**Verified facts.** PostgreSQL ships a stemmer for Hindi but **none for Bengali**. [V][PG-1][PG-2] `pg_trgm` and `unaccent` are available on Neon. [V][NEON-6]

**Design.** Each language version of a notice has its own search vector: the `english` configuration for English, `hindi` for Hindi, and `simple` (no stemming) for Bengali, backed by trigram indexes for partial and misspelt matches. Each notice also has a short list of **search keywords** entered by the verifier: abbreviations, alternative spellings and romanised names. A query is run against all three languages and the keywords, whatever the interface language. Most citizens are expected to find notices through filters (category, department, district, qualification, deadline), which are ordinary indexed columns.

**Known limitations for Bengali.** These are expected weaknesses, not yet measured.

| Limitation | Example | Planned mitigation |
|---|---|---|
| No stemming: inflected forms are different words to the `simple` configuration | শিক্ষক, শিক্ষকের, শিক্ষকদের | Trigram matching on shared stems; keywords |
| One visible character can be stored as different code-point sequences | য় as one code point or as য plus a nukta sign; ড় and ঢ় likewise; invisible joiner characters | Normalise text in the same way when indexing and when querying [A] |
| Spelling variation is common | সরকারি / সরকারী; স্কলারশিপ / স্কলারশীপ; কলকাতা / কোলকাতা | Trigram similarity; keywords |
| Abbreviations and their Bengali renderings do not match each other | WBCS / ডব্লিউবিসিএস; SSC / এসএসসি | Verifier-entered keywords in both scripts |
| Bengali typed in Latin letters does not match Bengali text | "sikkhok niyog", "lakshmir bhandar" | Cross-language search finds the English version; romanised scheme names as keywords. True transliteration search is **not** in the MVP |
| Tokenisation of Bengali by PostgreSQL's default parser and by `pg_trgm` depends on how the database's locale classifies Bengali vowel signs and joiners. Words may be split in the wrong places or trigrams may be missing | — | **Must be checked first** on Neon's default locale; choose the database locale accordingly [T] |
| Offline search on the phone uses SQLite's tokeniser, which has the same class of problem | — | Same test set, run on the device [T] |

The last two rows could change the design. They are cheap to check and are the first search task.

**Practical Bengali search test.** Run in two steps.

*Step 1 — tokenisation check (before the schema is final).* Load about 50 real Bengali notice titles. Inspect how the database tokenises them for full-text search and what trigrams it produces. Repeat on the device with SQLite. Pass condition: whole Bengali words are kept intact and trigrams are produced for Bengali text. If this fails, the locale, the tokeniser or the search approach changes before anything else is built on it.

*Step 2 — retrieval test (once about 200 real notices exist in Stage 1).*

| Query class | What it contains | About |
|---|---|---|
| A. Bengali titles | Exact words and phrases from real titles | 20 queries |
| B. Bengali spelling variations | The same words with common alternative spellings and alternative code-point forms | 20 queries |
| C. Partial words | Prefixes and fragments, as typed while searching | 20 queries |
| D. Common abbreviations | In Latin and in Bengali script | 20 queries |
| E. Bengali typed in Latin characters | Romanised scheme and post names, typed as people message them | 20 queries |

For every query a person lists the notices that should be found. Each of these configurations is then measured: full-text search alone; plus normalisation; plus trigram matching; plus keywords; plus cross-language search.

| Measure | Proposed pass level |
|---|---|
| Expected notice appears in the first five results, classes A and B | At least 90 % |
| Same, class C | At least 80 % |
| Same, class D, with keywords | At least 80 % |
| Same, class E | Reported only; no pass level. The result decides whether transliteration search is worth building |
| Queries returning nothing | Reported per class |
| Response time at 10,000 notices, 95th percentile | Under 300 ms at the database |

The pass levels are proposals for the founder to confirm (D25). Outcomes: stay on PostgreSQL as designed; add stronger normalisation or a transliteration step; or adopt a dedicated search service.

**Alternatives.** Meilisearch Cloud (from about US$20 per month) [V][SRCH-1]; Typesense Cloud (about US$21.60 per month for the smallest node) [V][SRCH-2]; Neon's new built-in BM25 search, whose Bengali and Hindi tokeniser support is unverified [NEON-9]. All are deferred until the test above shows PostgreSQL search to be inadequate.

**Cost.** US$0.

---

### 5.17 Was a simpler architecture considered?

Yes. Three shapes were compared.

| | S1: Single VPS monolith | S2: Supabase-centred | S3: Proposed stack, amended |
|---|---|---|---|
| Shape | One Linux server in India running API, PostgreSQL, processor and cron | Supabase (database, auth, storage) + processor container + static admin | Workers API + Neon + R2 + processor on Cloud Run Jobs |
| Moving parts to **operate** | One server, but everything on it is the founder's to patch, back up and monitor | Two | Managed services only (Cloudflare and Neon, then Google Cloud and Firebase in Stage 2), none with a server to maintain |
| Providers needed for the first hosted version | One | One | Two (Cloudflare and Neon). Google Cloud and Firebase are added only in Stage 2. Decision D46 would add a second Cloudflare account, for the register witness. Option B2 of decision D42 would add a third provider, for one small bucket |
| Monthly floor | About US$12–14 [V][HOST-2][HOST-4] | US$0, then US$25 at the first limit [V][SUPA-1] | US$0, then about US$5 |
| Data in India | Yes | Yes (Mumbai) | No (Singapore database) |
| Indian address for collection | Yes | Depends on processor host | Yes (processor in Mumbai) |
| Failure mode | Single point of failure; a full disk or bad deploy takes everything down | Free project pauses after a week idle | Free database compute cap; several dashboards to watch |
| Skills needed | Linux administration, PostgreSQL tuning, backups | Row-level security policies | Workers runtime limits, two languages |

**Assessment.** S1 has the fewest concepts and is the right choice for a founder who is comfortable administering Linux and wants everything in India. Its weakness is that one person becomes the on-call system administrator for a public service, and OCR, PostgreSQL and the API compete for 2 GB of memory. S2 is quickest to start but has the steepest first cost step and moves business rules into database policies. S3 has more vendors, but each does one job, none needs patching, and the amendments in this document (no queue service, one Worker, one container) remove most of its original complexity.

**Recommendation.** S3 as amended. The processor container and plain PostgreSQL keep S1 available as a fallback at any time: the same image and a `pg_dump` restore would move the system to a single server in a day or two. [A]

---

## 6. Recommended technology stack

**Status: proposed. No row in this table is approved.** The table is the proposal that follows from section 5. Every row names the decision in section 23 under which the founder accepts or rejects it, and section 23.3 says which of those decisions should wait for a prototype or test. Rows can be decided one at a time; accepting one does not accept another.

| Layer | Recommendation | Stage | Decision |
|---|---|---|---|
| Android app | React Native 0.88 + Expo SDK 58 + TypeScript, Expo Router, development builds | 1 | D32 |
| App local storage | `expo-sqlite` (cache, bookmarks, inbox), `expo-file-system` (downloaded files) | 1 | D32 |
| App secure storage | `expo-secure-store` (installation credential) | 2 | D32 |
| App local reminders | `expo-notifications`, local scheduled notifications, with no Firebase configuration in the build | 1 | D32 |
| App push: category alerts | `expo-notifications` topic subscription (`subscribeToTopicAsync`), made by the phone itself | 2 | D10, D26 |
| App push: tracked-notice alerts | `expo-notifications` registration token (`getDevicePushTokenAsync`), registered against an anonymous installation | 2 | D10, D22 |
| Admin dashboard | React + Vite SPA, served as Worker static assets | 1 | D32 |
| API | Cloudflare Workers + Hono + Zod, one Worker, two hostnames | 1 | D1 |
| Database | Neon PostgreSQL (Singapore); Free for development, Launch from public release | 1 | D5, D12 |
| Data access | Drizzle ORM + `pg`; Drizzle Kit migrations applied manually | 1 | D2 |
| Publishing enforcement | Database roles, a controlled publish function and immutability triggers (section 14.3) | 1 | D1 |
| DB connectivity | Cloudflare Hyperdrive (cached and uncached configurations) | 1 | D1 |
| Object storage | Cloudflare R2, content-addressed, bucket lock on originals | 1 | D1, D29 |
| Search | PostgreSQL full-text search + `pg_trgm`, subject to the Bengali search test | 1 | D34, D25 |
| Admin authentication | Cloudflare Access (Zero Trust free plan) + role table | 1 | D33 |
| Backups | Encrypted `pg_dump` made with a dedicated `backup` role, to R2 and a second location, with a manifest that ties each dump to its original files; a prototype test for the manifest and an acceptance test, including a three-level restore, before public release; an operation lease that coordinates backups, deletions and migrations; an independent register of takedowns and deletions, written before a takedown takes effect; fencing rules for external storage | 1 | D18, D24, D30, D37, D38, D39, D40, D41, D42, D43 |
| Scheduling | One Workers Cron Trigger for housekeeping, the register worker, the register check and the read-only lock check (sections 16.13, 17.4 and 17.10) | 1 | D1, D38, D39, D43 |
| Register witnesses | One: an R2 register bucket, kept in a separate Cloudflare account under a separate sign-in (decision D46, open; section 25.9). Whether Stage 1 also has a second witness or a mirror is decision D42, which is **unresolved** (sections 16.13 and 25.5) | 1 | D42, D46, D41 |
| Destructive storage operations | Carried out by the Owner by hand, with a credential created for the session. No service holds such a credential. Automation is a Stage 2 question (sections 17.10, 25.3 and 26.2) | 1 by hand; automation 2 | D43, D45 |
| DNS and TLS | Cloudflare (free plan) | 1 | D1 (provider), D15 (domain and registrar) |
| Error tracking and uptime | Sentry (free plan), UptimeRobot | 1, at public release | D35 |
| Rate limiting | Workers rate-limiting binding + one WAF rule | 1 (outer limit); 2 (installation endpoints) | D1 |
| Citizen identity | None in Stage 1; anonymous installation credential in Stage 2 | 2 | D22 |
| Push delivery | Firebase Cloud Messaging HTTP v1; Cron Trigger dispatcher; PostgreSQL outbox | 2 | D10 |
| Processor | Python 3 container on Cloud Run Jobs, `asia-south1`; Cloud Scheduler; PostgreSQL job table; per-host and per-run leases in PostgreSQL (section 13.7) | 2 | D3 |
| Scheduled backups | A separate Cloud Run Job from the same image, with the `backup` database role | 2 | D18, D24 |
| PDF text and rendering | `pypdfium2` (+ `pdfplumber` for tables) | 2 | D4 |
| OCR | OCR interface; Tesseract 5 as candidate; engines chosen after the benchmark | 2 | D9, D25 |
| AI drafting | Gemini API through a provider-neutral interface | 2, optional | D7 |
| Heartbeat monitoring | Healthchecks.io | 2 | D35 |
| Optional accounts | Google sign-in | Deferred | D6 |

**Vendors the founder will hold accounts with.** For Stage 1: Cloudflare, Neon, Google Play Console, a domain registrar, and one or two monitoring services at public release. Under decision D46 a second Cloudflare account, with its own sign-in, holds the register witness. Option B2 of decision D42 would add a second storage provider. Added in Stage 2: Google Cloud and Firebase, optionally the Gemini API and a second storage provider. Expo is optional if builds are local. This is more accounts than a single-server design, and fewer things to operate.

---

## 7. High-level architecture

**Status: proposed.** Everything in this section is a proposal for the founder's review. Nothing in it is approved, including any technology, vendor or provider it names (section 1.4).

### 7.1 Components

The target system has **two clients, two server-side deployables, one database and one object store**. Stage 1 uses a subset: one deployable and two providers (sections 7.5 and 7.6). The deletion executor and the second register witness that version 0.7 proposed are not part of it; section 26 describes them as deferred.

| Component | Technology | Responsibility | Stage |
|---|---|---|---|
| Android app | React Native + Expo | Browse, search and bookmark notices; local reminders; in-app inbox filled at sync; offline reading | 1; push alerts added in 2 |
| Admin dashboard | React + Vite single-page app | Manual entry, upload, verification, publishing, audit; source management and review of automated output added in 2 | 1; extended in 2 |
| **API** (deployable 1) | Cloudflare Worker + Hono | All request/response traffic for both clients; serves the admin dashboard's static files; notification dispatch on a cron schedule in Stage 2 | 1; extended in 2 |
| **Processor** (deployable 2) | Python container on Cloud Run Jobs (Mumbai) | Source monitoring, collection, text extraction, OCR, AI drafting, change detection. The same image, run as a separate job with its own credentials, performs scheduled backups | 2 |
| Database | Neon PostgreSQL via Hyperdrive | System of record, search index, audit log; job queue and notification outbox in Stage 2 | 1; extended in 2 |
| Object store | Cloudflare R2 | Immutable original files and backups; page snapshots and rendered page images in Stage 2 | 1; extended in 2 |
| External services | Firebase Cloud Messaging, Gemini API, optional OCR API | Push delivery; draft generation; OCR escalation | 2 |

### 7.2 Boundaries and rules

1. **Clients talk only to the API for data.** Neither client connects to the database or R2. In Stage 1 the app talks to nothing else. In Stage 2 the app also talks to FCM, for three things only: obtaining its registration token, subscribing itself to category topics, and receiving push messages. No notice data and no user data pass that way.
2. **The API never fetches government sites and never runs document processing.**
3. **The processor never serves user traffic and never publishes.** It connects to PostgreSQL with a restricted database role that has no privilege on publication state, verification records, citizen tables or the audit log, and no right to execute the publish function (section 14.3).
4. **The database is the only integration point** between the API and the processor. They exchange work through job rows, not network calls. Either side can be down without breaking the other.
5. **Published data is derived from verified versions only.** The only way a version becomes published is a database function that checks for complete verification records and is callable only by the API role. Pipeline output never reaches citizens without passing through it.
6. **Stage 1 works alone.** Nothing in Stage 1 calls, waits for or depends on any Stage 2 component.

### 7.3 System diagram (target architecture, with Stage 2 complete)

The Stage 1 subset of this diagram is shown in section 7.5.

```mermaid
flowchart LR
    subgraph Clients
        APP["Android app<br/>(React Native + Expo)"]
        ADM["Admin dashboard<br/>(React + Vite SPA)"]
    end

    subgraph CF["Cloudflare"]
        ACC["Cloudflare Access<br/>(admin identity)"]
        EDGE["Edge cache<br/>(public GET responses)"]
        API["API Worker<br/>(Hono, TypeScript)"]
        CRON["Cron Triggers"]
        HD["Hyperdrive"]
        R2[("R2 object storage<br/>originals, snapshots, backups")]
    end

    subgraph DB["Neon (Singapore)"]
        PG[("PostgreSQL<br/>data, jobs, outbox, audit")]
    end

    subgraph GCP["Google Cloud (Mumbai) - Stage 2"]
        SCH["Cloud Scheduler"]
        PROC["Processor<br/>(Python container, Cloud Run Job)"]
        BKJ["Backup job<br/>(same image, separate credentials)"]
    end

    SRC["Official government<br/>websites and documents"]
    AI["Gemini API<br/>(drafts only, optional, Stage 2)"]
    OCRX["Optional cloud OCR<br/>(Stage 2)"]
    FCM["Firebase Cloud Messaging<br/>(Stage 2)"]
    BK[("Second-provider<br/>backup copy (Stage 2)")]
    WIT[("Register witness<br/>R2, separate Cloudflare account<br/>(decision D46)")]

    APP -- "HTTPS / JSON" --> EDGE --> API
    ADM -- "HTTPS" --> ACC --> API
    API --> HD --> PG
    API -- "read / write files" --> R2
    API -- "register events, S3 interface" --> WIT
    CRON -- "scheduled event" --> API
    API -- "send request" --> FCM
    FCM -- "push message, best effort" --> APP
    APP -. "registration token, topic subscription" .-> FCM

    SCH -- "run job" --> PROC
    SCH -- "run nightly" --> BKJ
    PROC -- "one request per host, shared lease" --> SRC
    PROC -- "SQL (processor role)" --> PG
    PROC -- "S3 API" --> R2
    PROC -- "draft request" --> AI
    PROC -. "low-confidence pages" .-> OCRX
    BKJ -- "pg_dump (backup role, read only)" --> PG
    BKJ -- "read originals, write encrypted dumps" --> R2
    BKJ -. "encrypted dumps, verified originals" .-> BK
```

In Stage 2 the phone also talks to FCM directly for two things that do not pass through the API: obtaining its registration token and subscribing itself to category topics (section 8.11).

### 7.4 Proposed repository layout

A single repository with clear top-level boundaries. This is a proposal for the implementation phase; nothing has been created.

| Path | Contents |
|---|---|
| `apps/mobile` | Expo application |
| `apps/admin` | React + Vite dashboard |
| `apps/api` | Hono Worker, database schema and migrations |
| `services/processor` | Python package and Dockerfile |
| `packages/shared` | TypeScript types and validation schemas shared by the three TypeScript apps |
| `docs` | Architecture, schema, API contract, runbooks |

One repository keeps cross-cutting changes (for example, adding a field to a notice) in a single reviewable change. All commits remain manual (R11).

### 7.5 Delivery stages and the infrastructure each one needs

Sections 7.1 to 7.3 describe the **target** architecture. It is not built or configured all at once. Work is divided into two stages so that a complete, useful product exists before any automation or additional provider is introduced. Every Stage 2 capability is an addition that can be switched off without breaking Stage 1.

**Stage 1 — Core functional MVP.**

| Capability | Where it lives |
|---|---|
| Manual notice creation and editing | Admin dashboard, API |
| Original document upload | Admin dashboard, API, R2 |
| Admin verification (field-group checklist against the original) | Admin dashboard, API |
| Notice publishing, correction and withdrawal, with version history and audit log | API, PostgreSQL publish function (section 14.3) |
| Public read API | API, edge cache |
| Android feed, search and filters, notice detail pages | App, API |
| Local bookmarks | App only |
| Local deadline reminders | App only |
| Basic offline access, with "updated" markers found at sync | App only |
| Category verification rules and field statuses (section 14.7) | Admin dashboard, API, PostgreSQL publish function |
| Recheck queue, staleness display, operating limits and stop rules (section 14.8) | Admin dashboard, API, app |
| Takedown and the permanent-deletion procedure (section 16.12) | Admin dashboard, API; the founder's tool for the decision and the database step; the Owner, by hand, for the storage steps (section 17.10) |
| Verification of every notice in Bengali, Hindi and English before publication (section 14.4) | Admin dashboard, API, PostgreSQL publish function |
| The independent register of takedowns and deletions, with its worker, the public-access switch and the emergency withhold list (section 16.13) | API, PostgreSQL, two Worker secrets, and a dedicated R2 bucket in a separate Cloudflare account (decision D46). One witness in the baseline; decision D42 is unresolved |
| Permanent deletion in cloud storage, and the lock check (section 17.10) | No service. The Owner, by hand, with a credential created for the session. The API's scheduled trigger checks the lock rules with a read-only credential |
| The operation lease that keeps backups, deletions and migrations apart (section 17.10) | PostgreSQL; the founder's tools |

Stage 1 has **no** processor, no Google Cloud project, no Firebase project, no AI, no OCR, no installations and no push. The public API is read-only, so the server stores no data about any citizen apart from short-lived request logs (section 16.8).

**Stage 1 deployment.**

```mermaid
flowchart LR
    APP["Android app<br/>feed, search, detail,<br/>local bookmarks and reminders,<br/>offline cache"]
    ADM["Admin dashboard<br/>manual entry, upload,<br/>verification, publishing"]

    subgraph CF["Cloudflare"]
        ACC["Cloudflare Access"]
        EDGE["Edge cache"]
        API["API Worker<br/>public read API and admin API"]
        CRON["Cron Trigger<br/>housekeeping, register worker,<br/>read-only lock check"]
        HD["Hyperdrive"]
        R2[("R2<br/>uploaded originals,<br/>encrypted backups")]
    end

    PG[("Neon PostgreSQL")]
    WIT[("Register witness<br/>R2, separate Cloudflare account<br/>decision D46")]
    DEV["Founder's computer<br/>manual deploys, backup script,<br/>second copy, deletion by hand"]

    APP -- "HTTPS / JSON, read only" --> EDGE --> API
    ADM -- "HTTPS" --> ACC --> API
    CRON -- "scheduled event" --> API
    API --> HD --> PG
    API -- "store and serve files" --> R2
    API -- "register events, S3 interface" --> WIT
    DEV -. "pg_dump as the backup role, direct connection" .-> PG
    DEV -. "upload encrypted dumps, copy originals" .-> R2
    DEV -. "permanent deletion by hand, session credential" .-> R2
```

**Infrastructure needed at each point.**

| Infrastructure | Local end-to-end demo | Stage 1, hosted | Stage 2 |
|---|---|---|---|
| Founder's computer with Node.js, Docker and an Android phone or emulator | Required | Required (builds, deploys, backups) | Required |
| Cloudflare account (Workers, R2, Hyperdrive, Access) | **Not needed**: Workers and R2 run in local simulation [A] | Required | Required |
| A second Cloudflare account, for the register witness (decision D46) | Not needed | Required if D46 is adopted | Required if D46 is adopted |
| Neon account | **Not needed**: PostgreSQL in Docker | Required | Required |
| Domain name | Not needed | Needed for public release. A hosted demo can use `workers.dev` hostnames, which Access can protect [V][CF-40] | Required |
| Google Play Console | Not needed (install the build directly) | Needed for closed testing and public release | Required |
| Google Cloud project (Cloud Run, Scheduler, Artifact Registry, Secret Manager) | Not needed | **Not needed** | Needed for automated collection and processing |
| Firebase project (FCM) | Not needed | **Not needed.** Local reminders do not use FCM, and Stage 1 builds carry no Firebase configuration. That such a build works is supported by the library's source and must be confirmed with a build (section 8.11). [T] | Needed for push |
| Gemini API key | Not needed | Not needed | Optional |
| Cloud OCR API | Not needed | Not needed | Optional, only after the benchmark (section 12.4) |
| Second storage provider for backups | Not needed | Not needed: the second copy is kept on the founder's computer (section 17.8) | Recommended (D18) |
| Uptime and error monitoring accounts | Not needed | Recommended at public release | Required |
| Expo account | Not needed | Optional (builds are local) | Optional |

The first end-to-end demonstration (create a notice in the dashboard, verify it, publish it, see it in the app) therefore needs **no cloud account at all**. The first hosted version needs two providers, Cloudflare and Neon, and under decision D46 a second Cloudflare account for the register witness. Option B2 of decision D42 would add a second storage provider, for one small bucket.

**Stage 2 — Automation and operational improvements.** Each increment has its own entry gate and its own fallback.

| Increment | Adds | New infrastructure | Entry gate | If it is unavailable |
|---|---|---|---|---|
| 2a. Push alerts, as two independent features | (i) Category alerts: topic subscriptions made by the phone, one outbox row per topic, dispatcher. (ii) Tracked-notice alerts: installations, server-side tracked list, outbox rows per installation | Firebase project; further tasks on the scheduled trigger; probably Workers Paid | Installation design approved (section 10.10); real-device acceptance test passed (section 8.11) | The in-app inbox shows changes at the next sync; local reminders continue |
| 2b. Automated source monitoring | Source registry, processor, discovery inbox | Google Cloud project | A recorded collection policy for each domain (section 13.6) | Admin watches sources and uploads by hand, as in Stage 1 |
| 2c. PDF processing and OCR | Text extraction, OCR routing, extraction review screen | None beyond 2b; optionally a cloud OCR API | OCR benchmark completed (section 12.4) | Reviewer reads the original and types the fields |
| 2d. AI-assisted extraction and translation | Draft fields, summaries and translations | Gemini API key | Benchmark set available as a regression set; D7 decided | Manual entry and manual translation |
| 2e. Semantic change detection | Re-checks, change events, relation linking | None | 2b and 2c running reliably | Corrections are entered manually when the admin notices a change |
| 2f. Automated source-health monitoring and scheduled backups | Health screen, heartbeats, nightly backup sets made by a separate backup job, second-provider copy | Monitoring account; second storage provider | 2b running | Manual checks and manual backups continue |

Increment 2a is independent of 2b to 2f and can come before or after them. In every case the product keeps working if Gemini, OCR automation or automated collection is switched off or unreachable, because Stage 1 never depended on them.

**Deferred, in neither stage.** Optional accounts and cross-device synchronisation (D6); SMS and WhatsApp; iOS; a public website; a dedicated search engine; a two-person verification rule. Each is designed for and none is required.

Which stage a public release follows is decision D21.

### 7.6 Stage 1 architecture for takedown, the register and permanent deletion: authoritative summary

**Status: proposed; not approved.** From version 0.9 this table is the single statement of the Stage 1 design in these areas, and sections 16.12, 16.13 and 17.8 to 17.12 describe the same design in detail. If any part of this document describes Stage 1 differently, that is an error in the document and not an alternative. Alternatives appear in two places only: section 25, which records why each choice is recommended, and section 26, which holds the designs that are deferred or superseded.

The table describes a baseline with one register witness. That is how the design is written down, so that there is one description to review; it is not a decision. Decision D42 is **unresolved**, and section 26.3 states what changes if the founder chooses a second witness.

| Area | Stage 1 design | Detail in | Decision and status |
|---|---|---|---|
| Withholding: a takedown, or a withheld language version | Automatic and immediate. The event is recorded in PostgreSQL, written to one write-once R2 object and read back, and only then enforced | 16.12, 16.13 | D38, open |
| Register witness | One: an R2 register bucket under an indefinite bucket lock, kept in a separate Cloudflare account with its own sign-in, which the API writes to through the S3 interface. That the deletion credential of the main account cannot reach it is expected and **not yet demonstrated** (item PV-15). An offline mirror is synced at backup runs and is evidence only | 16.13, 25.9 | **D42, unresolved**; D46, open |
| Urgent withholding when the witness cannot be written | The emergency withhold list, a Worker secret set by the Owner | 16.13 | D38, open |
| Register recovery | Five states computed from evidence; a completeness proof on the witness; the register gate opens only when the database is level with a proven witness; no override | 16.13 | D38, D39, open |
| The witness cannot be read | Public serving stops 20 minutes after the last successful check | 16.13 | D39, open |
| The witness is permanently lost | The register cannot be proven. The service stays closed, whether or not the database survives. With the witness in its own account, losing the main account is expected not to lose the witness; that is untested (test SW-5) | 16.13, 25.5 | **D42, unresolved**; D44, open |
| Permanent deletion: decision and database step | The Owner records a witnessed intent. After a delay, a database function owned by the migration role makes the changes under the operation lease and checks the fencing token inside its transaction | 16.12, 17.10 | D29, D37, D40, open |
| Permanent deletion: steps in cloud storage | The Owner, by hand, one step at a time, with a credential created for the session: preflight checks, lock lifted, object replaced by a marker, lock restored, verification with a separate read-only credential. This is a human procedure. It is not fencing | 17.10 | D43, open |
| Destruction of old backup sets | The same pattern, with further safeguards of its own | 17.10 | D43, D29, open |
| Lock rules | Read at every scheduled run with a read-only credential and compared with fixed files. A difference raises an alarm and stops publishing. Detection only: nothing repairs a lock automatically | 17.10 | D43, open |
| Credentials that can change bucket configuration or replace a locked object | None held by any service. One is created by the Owner for each deletion session, covers the whole main account, and is deleted at the end | 17.10 | D43, open |
| Permanent deletion: when it is complete | Tracked through named statuses. The operation lease is released when the database, primary storage, cache and local-copy steps are recorded. The deletion is "fully complete" only when every required copy has been treated and every residual copy has expired | 16.12, 17.10 | D29, open |
| Protection of stored files against other writers | Bucket lock; create-only uploads; a marker left at the key of a deleted file | 17.10 | D40, open |
| Backups | By hand from the founder's computer: lease, fencing token, own namespace, seal, manifest. The second copy is on the founder's computer and a removable drive | 17.8, 17.10 | D18, D24, D30, D37, open |
| Services, triggers, accounts and roles | One Worker with one scheduled trigger; Cloudflare, in two accounts under decision D46, and Neon. Database roles: migration, `api` and `backup`, with `processor` defined and unused until Stage 2 | 7.5, 14.3 | D1, open |
| Not in Stage 1 | A deletion executor; a second witness or a mirror; a second storage provider; automated permanent deletion | 26 | D42, D45 |

Every row rests on provider behaviour that is documented only in part and has not been observed in this project. Section 17.12 lists what must be verified first. Every item there is **NOT RUN**.

---

## 8. Android architecture

**Status: proposed.** Everything in this section is a proposal for the founder's review. Nothing in it is approved, including any technology, vendor or provider it names (section 1.4).

### 8.1 Application structure

- Expo SDK 58, React Native 0.88, TypeScript in strict mode, Expo Router for file-based navigation. [V][EXPO-1][EXPO-17]
- Code is organised by feature, not by technical type:

| Feature | Contents |
|---|---|
| `onboarding` | Language choice, interests (categories, district), non-affiliation disclaimer |
| `notices` | Feed, filters, search, notice detail, source and document viewer, version history |
| `saved` | Bookmarked notices and deadline list; in Stage 2, the switch that turns on push alerts for a tracked notice |
| `alerts` | In-app inbox (filled at sync in Stage 1, and also by push in Stage 2). Notification settings: reminders only in Stage 1; category alerts and tracked-notice alerts are added in Stage 2 (section 15.8) |
| `settings` | Language, data and privacy, about, sources and disclaimer. Optional sign-in is a deferred feature |
| `core` | API client, local database, synchronisation, notification scheduling, localisation |

- Three build variants with separate application identifiers (development, staging, production) so that all can be installed on one phone and each talks to its own backend.

### 8.2 Navigation

- Bottom tabs: **Home**, **Browse** (categories and search), **Saved**, **Alerts**, **More**.
- A stack above the tabs for notice detail, document viewer and settings pages.
- Deep links of the form `bharatnotice://notice/<id>` so that a notification opens the right notice. Web links that open the app can be added when a public website exists.
- Every notice detail screen shows, without scrolling far: the issuing body, the official source link, the last verified date, the notice's state (current, stale, closed, withdrawn, updated, corrected, taken down or not maintained, as defined in section 14.8), and a "this app is not a government service" line.
- A field whose status is "not stated in the source" is shown as "Not stated in the official notice". A blank is never shown as "not applicable" (section 14.7).

### 8.3 API communication

- A small typed client over `fetch`, with request and response types imported from `packages/shared`.
- TanStack Query manages caching, retries with back-off, and background refresh. [A]
- Conditional requests with `ETag` keep data usage low on mobile networks.
- Delta synchronisation: on app open and on pull-to-refresh the app asks for notices changed since its last successful sync.
- A lightweight configuration endpoint tells the app the minimum supported version, so that a broken old version can be asked to update.
- Time-outs are short and every screen has a defined offline state.

### 8.4 Identity and optional login

The founder's requirement is that login is optional and that browsing works without registration (R3). The table shows what each capability needs.

| Capability | Identity required | Stage |
|---|---|---|
| Browse, search, filter, read notices, open originals | None | 1 |
| Bookmark notices, local deadline reminders, offline reading, "updated" markers found at sync | None. The data lives only on the phone | 1 |
| Push alerts for new notices in chosen categories | None on the server. The phone subscribes itself to topics | 2 |
| Push alerts when a tracked notice changes | An anonymous installation credential (section 10.10) | 2 |
| Restoring bookmarks and tracked notices on another phone | An optional account | **Deferred** (D6) |

**Proposed scope of the initial public release** (subject to founder approval):

- Anonymous browsing: **included**.
- Local bookmarks and local tracking: **included**. "Local tracking" means a bookmark with deadline reminders and with change markers found at sync. Nothing about it is sent to or stored on the server.
- Optional account creation for cross-device synchronisation: **not included; deferred**.

Deferring account creation does not change R3. Login is never required for anything, in any stage. An account, when it is added, remains a choice the user makes for one benefit: continuity across phones. If the founder wants accounts in the initial release, the addition is Google sign-in as described in section 5.15; it does not affect any other part of Stage 1. Phone-number and OTP sign-in are not proposed in any stage.

Further rules:

1. No installation record is created at first launch. It is created only when the user turns on push alerts for a tracked notice (Stage 2).
2. The installation credential is stored in `expo-secure-store`, which is backed by the Android Keystore. [V][EXPO-12]
3. Without an account, a reinstall or a new phone starts fresh on the server side (section 10.10, item 11). Whether Android's own device backup restores local bookmarks is to be tested. [T]
4. The app never asks for, stores or transmits Aadhaar numbers, bank details, passwords or OTPs, and it never embeds government portals in a way that could capture what the user types into them. Official application links open in the user's browser.

### 8.5 Local storage

| Store | Used for | Why |
|---|---|---|
| `expo-sqlite` | Cached notices and taxonomy, bookmarks and their alert settings, in-app inbox, sync state | Structured, queryable, supports full-text search (FTS5) on the device [V][EXPO-11] |
| `expo-secure-store` | Installation credential (Stage 2); a session token only if the deferred account feature is added | Encrypted with the Android Keystore; small values only [V][EXPO-12] |
| `expo-file-system` | Downloaded original documents | App-private storage [V][EXPO-13] |
| Key-value store on SQLite | Language and simple preferences | No extra native module needed [V][EXPO-11] |

`react-native-mmkv` was considered and is not needed; it adds a native module for no clear benefit here. [V][EXPO-18]

### 8.6 Offline access

- **Always available offline:** every bookmarked notice in full (facts, the user's language, change history, source link), and the most recently viewed feed pages.
- **Original documents:** where an archived copy is offered at all (decision D13 and the domain's reuse level), it is downloaded when the user chooses "keep offline", and automatically for bookmarked notices when on Wi-Fi. [A] Files are opened with the phone's PDF viewer.
- **Freshness is visible.** Each offline notice shows when it was last synchronised. A notice not refreshed for several days shows a caution to check the official source.
- **Offline search** runs against the local database.
- **Storage is bounded.** Cached, unsaved notices are evicted oldest-first above a size limit.
- The server remains the source of truth. The local copy is replaced, not merged, when a newer version arrives.

### 8.7 Push and local notifications

- **Stage 1: deadline reminders are local notifications**, scheduled on the device when a notice is bookmarked. They need no network access, no server and no FCM. That a build with no Firebase configuration schedules and fires them correctly is to be confirmed (section 8.11). [T]
- **Stage 2: push, as two separate features.** For category alerts the app subscribes itself to FCM topics, one per category and language; no token is sent to the Bharat Notice server and no installation is created. For tracked-notice alerts the app obtains its FCM registration token and registers it with the API against an anonymous installation (section 10.10). Section 8.11 specifies both calls and section 15.8 summarises what each stage involves.
- Stage 1 builds contain no Firebase configuration. They cannot obtain a token or subscribe to a topic, and they call no installation endpoint.
- Push delivery is best-effort. The app never assumes a push arrived; it reconciles at every sync.
- Exact alarms are not available to this kind of app: Google Play restricts `USE_EXACT_ALARM` to alarm, timer and calendar apps, and `SCHEDULE_EXACT_ALARM` is denied by default. [V][PLAY-9][AND-2] Reminders therefore use inexact scheduling, which Android may deliver up to about an hour late. [V][AND-3] That is acceptable for "three days before the deadline" reminders and must be reflected in wording (no "at exactly 9:00").
- Android clears scheduled alarms when the phone restarts. [V][AND-3] `expo-notifications` is understood to re-register its scheduled notifications after boot [A]; this is checked on a real phone before Stage 1 is released. [T]
- When a bookmarked notice's deadline changes, reminders are rescheduled at the next sync. In Stage 2 a push message for a tracked notice prompts the app to refresh sooner; if the push is not delivered, the next sync still does it. Reliability of background handling on phones with aggressive battery management must be tested on real devices. [T]
- Notification permission is requested in context (the first time a user bookmarks a notice with reminders), with an explanation, not on first launch. On Android 13 and later the system prompt appears only after a notification channel exists. [V][AND-1]

### 8.8 Multilingual support

- **Interface strings** are held in translation files for Bengali, Hindi and English and loaded through a standard library (`i18next` or `i18n-js`), with the device language detected by `expo-localization`. [V][EXPO-14][EXPO-15] The user chooses a language during onboarding and can change it at any time.
- **Content language** follows the interface language. Every published notice has verified Bengali, Hindi and English versions (section 14.4), so the user normally sees their own language. Only if that language version has been withheld for correction does the fallback display of section 14.4 apply: verified facts with labels in the user's language, and the prose in another verified language, named as such. An unverified translation is never shown.
- **Fonts.** Noto Sans Bengali and Noto Sans Devanagari are embedded with the `expo-font` config plugin so that text renders identically on every phone. [V][EXPO-16] Whether system fonts alone would be adequate was not verified. [A]
- Dates, numbers and currency are formatted per locale. Layouts allow for longer strings and taller glyphs than English.
- No user-visible string is hard-coded.

### 8.9 Main application communication flow

The first part of the diagram is the complete Stage 1 flow: it involves no Firebase, no token and no server-side record about the user. The second and third parts are added in Stage 2. They are two separate opt-ins: category alerts involve the phone and FCM only, and tracked-notice alerts are the only flow that creates an installation on the server.

```mermaid
sequenceDiagram
    autonumber
    participant U as Citizen
    participant APP as Android app
    participant EDGE as Cloudflare edge cache
    participant API as API Worker
    participant PG as PostgreSQL (via Hyperdrive)
    participant R2 as R2
    participant FCM as FCM

    Note over U,R2: Stage 1 - anonymous, read-only public API, no Firebase, no server-side user state

    U->>APP: Open app and browse notices
    APP->>EDGE: GET /v1/notices?filters (If-None-Match)
    alt Cached and fresh
        EDGE-->>APP: 200 or 304 from cache
    else Not cached
        EDGE->>API: Forward request
        API->>PG: Query published notices
        PG-->>API: Rows
        API-->>EDGE: JSON + Cache-Control + ETag
        EDGE-->>APP: JSON
    end
    APP->>APP: Save to local database

    U->>APP: Open notice, view original
    APP->>EDGE: GET /v1/files/{hash}
    EDGE->>API: Forward request (if not cached)
    API->>R2: Read object
    R2-->>API: File stream
    API-->>EDGE: File + cache headers
    EDGE-->>APP: File

    U->>APP: Bookmark notice with reminders
    APP->>U: Ask Android notification permission (first reminder only)
    APP->>APP: Store bookmark locally, schedule local deadline reminders

    U->>APP: Open app on a later day
    APP->>EDGE: GET /v1/notices?changed_since=T
    EDGE-->>APP: Changed notices
    APP->>APP: Update bookmarked notices, add inbox entries, reschedule reminders

    Note over U,FCM: Stage 2a - category alerts, opt-in, phone and FCM only, no server-side record

    U->>APP: Turn on alerts for chosen categories
    APP->>U: Ask Android notification permission (if not yet granted)
    APP->>FCM: Subscribe this app instance to category topics
    FCM-->>APP: Subscription accepted (retried by the SDK until it succeeds)
    APP->>APP: Record chosen topics locally

    Note over API,FCM: Later, a verifier publishes a new notice in that category
    API->>PG: Publish function writes version, audit row and one outbox row for the topic
    API->>PG: Cron dispatcher claims outbox rows
    API->>FCM: Send one message to the category topic
    FCM-->>APP: Push message (notice ID, short text), delivery not guaranteed

    Note over U,FCM: Stage 2a - alerts for a tracked notice, separate opt-in, creates an anonymous installation

    U->>APP: Turn on change alerts for a bookmarked notice
    APP->>U: Ask Android notification permission (if not yet granted)
    APP->>API: POST /v1/installations (first time only)
    API->>PG: Create installation, store hash of secret
    API-->>APP: Installation ID + secret, returned once
    APP->>APP: Store credential in secure storage
    APP->>FCM: Get registration token
    FCM-->>APP: Token
    APP->>API: PUT push token, PUT tracked notice (bearer credential)
    API->>PG: Verify secret hash, store token and tracked notice ID

    Note over API,PG: Later, a verifier publishes a high-impact change to that notice
    API->>PG: Publish function writes version, audit row and outbox rows
    API->>PG: Cron dispatcher claims outbox rows
    API->>FCM: Send to tokens tracking this notice
    FCM-->>APP: Push message (notice ID, short text), delivery not guaranteed
    APP->>API: GET /v1/notices/{id}
    APP->>APP: Update local copy, add inbox entry, reschedule reminders
    APP->>U: Show notification
```

### 8.10 Play Store constraints that shape the app

| Constraint | Consequence |
|---|---|
| Apps that convey government information without affiliation must state their sources clearly in the store listing and make clear that the app does not represent a government entity [V][PLAY-5][PLAY-6] | Disclaimer and source links in the store description, the onboarding screen, the About screen and every notice. In-app placement is not stated as a requirement in the policy text but is strongly advisable. [A] |
| Data safety form and a privacy policy are mandatory even if no data is collected [V][PLAY-7] | A public privacy-policy web page is needed before submission |
| If the app allows account creation, it must offer account deletion in the app and through a web link [V][PLAY-8] | Does not apply to the proposed initial release, which has no accounts. Applies if the deferred account feature ships. Stage 2 provides a "delete my data from the server" action for anonymous installations in any case (section 10.10) |
| Target API level 36 [V][PLAY-4]; 16 KB page-size support, with non-compliant updates blocked from 1 February 2027 [V][AND-4] | Stay on a current Expo SDK; check every native dependency |
| Closed test with 12 testers for 14 days for new personal accounts [V][PLAY-2] | Recruit testers before the app is feature-complete |
| Developer identity verification; legal name and address are shown publicly [V][PLAY-3] | Founder decision on personal versus organisation account (D11) |

### 8.11 FCM registration token and topic subscriptions on Android (Stage 2)

Stage 1 builds contain no Firebase configuration, so nothing in this section applies to them.

**Two different operations.** Getting a token and subscribing to a topic are separate calls with separate purposes. The app does not pass the token when it subscribes to a topic.

| | Obtaining a registration token | Subscribing to a topic |
|---|---|---|
| What it does | FCM issues a token that identifies this app instance | FCM adds this app instance to a named topic |
| Call in `expo-notifications` | `getDevicePushTokenAsync()`, with `addPushTokenListener` for changes [V][EXPO-4] | `subscribeToTopicAsync(topic)` and `unsubscribeFromTopicAsync(topic)`, Android only [V][EXPO-4] |
| Native call it makes | `FirebaseMessaging.getInstance().token` [V][EXPO-21] | `FirebaseMessaging.getInstance().subscribeToTopic(topic)` and `unsubscribeFromTopic(topic)` [V][EXPO-20] |
| Who learns the result | The app. The Bharat Notice server learns it only if the app sends it | Google's FCM service only. The Bharat Notice server is not involved |
| Used for | Tracked-notice alerts | Category alerts |

**Is topic subscription supported directly by the proposed stack?** Yes, on the evidence available, and it has not yet been run for this project.

- The `expo-notifications` reference for SDK 58 documents both topic functions with "Supported platforms: Android". [V][EXPO-4]
- The package changelog records the addition in version 55.0.0 (21 January 2026). [V][EXPO-19]
- The Kotlin source on the SDK 58 branch calls the Firebase Messaging client directly. [V][EXPO-20]
- No separate native Firebase Messaging integration and no additional native module is needed for subscribe or unsubscribe.
- The functions are not available in Expo Go. A development build is required. [V][EXPO-4]
- Firebase states that subscribe and unsubscribe operations are persisted and retried until they succeed, and that there is no client call to list current subscriptions. [V][FCM-7][FCM-6] This is why the app keeps its own record of chosen topics and re-applies it (section 15.7).

That it works on real phones, in the app's actual build, is the acceptance test below. [T]

**What the stack does not provide: control of automatic token creation.**

- The FCM SDK generates a registration token on the app's first start unless auto-initialisation is disabled in the Android manifest (`firebase_messaging_auto_init_enabled`, together with the analytics collection flag). [V][FCM-8]
- Expo's app configuration has no property for this and the `expo-notifications` config plugin has no option for it, as far as the documentation shows. Setting it therefore needs a small custom config plugin that adds two manifest entries. [A]
- No JavaScript call for re-enabling auto-initialisation was found in `expo-notifications`. Whether an explicit token request or a topic subscription still works while auto-initialisation is disabled is not documented and must be tested. [T]

| Option | Effect | Assessment |
|---|---|---|
| A. Disable auto-initialisation in the manifest; create the token only when the user opts in to a push feature | No token exists, on the phone or at Google, for users who never opt in | **Preferred**, if the test shows that on-demand token creation and topic subscription work in this mode [T] |
| B. Leave auto-initialisation on | Every Stage 2 install obtains a token from Google at first start. The Bharat Notice server still never receives it unless the user opts in to tracked-notice alerts. Must be disclosed in the privacy notice | Fallback if A fails the test |
| C. Add `@react-native-firebase/messaging` for finer control | A second messaging library beside `expo-notifications`. Conflicts between the two are reported in issue trackers (manifest merge errors, competing messaging services) and are not officially documented [V][RNFB-2][EXPO-25] | Not proposed |

This is decision D26.

**Development-build configuration needed for Stage 2.** Described here only; nothing has been configured.

| Item | Detail |
|---|---|
| Firebase project and Android app registration | One per environment, matching each application identifier (development, staging, production) |
| `google-services.json` | Placed at the project root and referenced by `android.googleServicesFile` in the app configuration; Expo states that this key enables FCM in the build. [V][EXPO-10][EXPO-22] Prebuild then applies the Google Services Gradle plugin. [V][EXPO-23] |
| `expo-notifications` config plugin | Notification icon, colour and default channel. It has no other FCM-related option. [V][EXPO-4] |
| Custom config plugin | Manifest entries for auto-initialisation, if option A is chosen [A] |
| Build type | Development build made with prebuild and Gradle. Remote push does not work in Expo Go on Android. [V][EXPO-4] |
| Notification channel | Created before the token is requested; on Android 13 and later the permission prompt and the token call depend on a channel existing. [V][EXPO-4] |
| Server credential | The FCM service-account key is held only by the API Worker. It is not uploaded to Expo, because the Expo Push Service is not used. [V][EXPO-9] |
| Android permission | `POST_NOTIFICATIONS` is needed to display any notification on Android 13 and later. [V][AND-1] Whether a token can be obtained or a topic subscribed without it is not documented; the app asks for the permission first in every case. [T] |

**Stage 1 and Firebase.** `expo-notifications` always links the Firebase Messaging library and declares its messaging service. [V][EXPO-24] When no `google-services.json` is configured, the Google Services Gradle plugin is not applied [V][EXPO-23] and a token request is rejected with a clear error. [V][EXPO-21] The source suggests that such a build compiles and that local scheduled notifications work, but no documentation states it. Stage 1's independence from Firebase is therefore an assumption to confirm with a build. [T]

**Library change to watch.** Firebase deprecated its token calls (`getToken`, `deleteToken`, `onNewToken`) in `firebase-messaging` 25.1.0 on 16 June 2026, in favour of registration by installation identifier, with no removal date. Expo SDK 58 pins version 25.0.1 and still uses tokens. [V][FCM-13][EXPO-26] The server therefore treats the value it stores as an opaque registration identifier, and the acceptance test is repeated after every Expo SDK upgrade.

**If the acceptance test fails.** The fallbacks, in order: option B above; server-side subscription through FCM's HTTP v1 topic-subscription endpoints [V][FCM-6], which would require the app to send its token and category choices to the Bharat Notice server and so would create server-side citizen data for category alerts, a change the founder would have to approve; and, last, a second messaging library (option C). The legacy Instance ID subscription API is not an option: it is removed on 29 September 2027. [V][FCM-14]

**Real-device acceptance test (gate for increment 2a).** [T] Run on at least three physical phones using a development build and the staging Firebase project: one on Android 13 or later, one on Android 8 to 10, and one from a manufacturer known for aggressive battery management.

| # | Test | Must pass? |
|---|---|---|
| 1 | Fresh install, no opt-in: with option A, confirm that no registration token is created (device log shows no FCM registration) | Yes, if option A is chosen |
| 2 | Grant permission, subscribe to a topic, send a topic message from the server through HTTP v1: received with the app in the foreground, in the background, and after the app is swiped away. Record the delay | Yes |
| 3 | Unsubscribe, send again: not received. Record how long the change takes to apply | Yes |
| 4 | Subscribe while offline, reconnect, send: received | Yes |
| 5 | Change language: old-language topics stop, new-language topics deliver | Yes |
| 6 | Obtain a token, send a message to the token: received. Reinstall: a new token is issued, and a send to the old token eventually returns "unregistered" | Yes |
| 7 | Deny notification permission: record what the token and subscribe calls do; nothing is displayed; the app does not fail | Recorded |
| 8 | Restart the phone: topic messages are still received and local reminders still fire | Yes |
| 9 | Turn notifications off in the app: all topics unsubscribed, no further topic messages, server-side installation deleted | Yes |
| 10 | Repeat test 2 with battery saver on, and after the phone has been idle overnight | Recorded: delays are expected, and the result sets the wording used in the app |

A separate Stage 1 check uses a build with no `google-services.json`: the app starts, a local reminder fires on time, it survives a restart, and no Firebase error affects the user. [T]

Results are recorded in a file in `docs` (a future task). Until the test has passed, category alerts are a design, not a verified capability.

---

## 9. Admin dashboard architecture

**Status: proposed.** Everything in this section is a proposal for the founder's review. Nothing in it is approved, including any technology, vendor or provider it names (section 1.4).

### 9.1 Shape

A React + Vite single-page application, served as static files by the same Worker that serves the API, on a dedicated hostname (for example `admin.<domain>`). Static asset requests on Workers are free and unlimited, and Cloudflare now recommends Workers over Pages for new projects. [V][CF-23][CF-24] Serving the dashboard and its API from one origin avoids cross-origin configuration and lets a single Cloudflare Access application protect both.

Suggested libraries, all conventional and replaceable: React Router for routing, TanStack Query for server state, a headless component library for tables and forms, Zod schemas imported from `packages/shared`. [A]

### 9.2 Authentication and authorisation

1. Cloudflare Access protects the entire admin hostname. Only allow-listed email addresses can pass.
2. Every admin API request carries the Access JWT. The Worker verifies the signature, issuer, audience and expiry on every request and never trusts a plain header such as an email address.
3. The verified email is looked up in an `admin_users` table. No row, or a disabled row, means the request is refused.
4. Roles (proposed):

| Role | Can do |
|---|---|
| Owner | Everything, including managing admin users and sources |
| Editor | Create and edit drafts, upload documents, submit for review |
| Verifier | Everything an Editor can do, plus approve, publish, correct and withdraw |
| Viewer | Read-only access, including audit logs |

At launch the founder holds the Owner role. The role model exists from day one so that adding a second person later does not require redesign. Takedown is available to a Verifier or the Owner; permanent deletion is not a dashboard action at all: the Owner records it and carries it out by hand, outside the dashboard (sections 16.12 and 17.10). An optional caretaker permission, able only to set or clear the "updates paused" banner, exists only if the founder decides to appoint someone (section 14.8, decision D27).

### 9.3 Functional areas

| Area | Stage | What it does | Notes |
|---|---|---|---|
| **Document upload** | 1 | Manual upload of a PDF or image | The official URL must be recorded. In Stage 1 this is the only way documents enter. In Stage 2 the upload joins the same pipeline as collected files |
| **Notice editor** | 1 | Structured facts, entered once; lists of items (conditions, documents, steps) with text in Bengali, Hindi and English; per-language title, summary, details and search keywords | Saving never changes a published version; it edits a draft version. Dates, amounts and links are never typed into a language version (section 14.4) |
| **Language review** | 1 | Side-by-side view of the reference text, one other language and the verified facts; the consistency-check flags; the language checklist; one language status per language (section 14.4) | A language version can be marked verified only after the facts of its version are verified. Any edit afterwards returns it to draft |
| **Verification queue** | 1 | Work list ordered by deadline proximity and impact | Each item shows what must be checked before publishing. The original is shown beside the fields |
| **Publishing** | 1 | Approve and publish; schedule; correct; withdraw | Requires the Verifier role and a completed checklist; enforced by the database publish function (section 14.3) |
| **Version history** | 1 | Timeline of every version of a notice with field-level differences and the reason for each change | Any version can be viewed with the files that supported it |
| **Audit log** | 1 | Searchable, read-only record of every administrative action | Cannot be edited or deleted from the dashboard |
| **Domain policy records** | 1 | Per-domain reuse level and terms review (section 13.6) | Needed in Stage 1 because it governs whether an uploaded original is offered to citizens |
| **Field status and category rules** | 1 | Shows, for the notice's category, each required field with its status; lets the verifier record "not stated in the source" or "not applicable" with a note (section 14.7) | A blank field is shown as missing. Publishing stays disabled until every required field is resolved |
| **Recheck queue** | 1 | Published notices ordered by recheck due date; one action records "rechecked, no change" or starts a correction (section 14.8) | Items overdue beyond the grace period drive the stale banner automatically |
| **Operating limits panel** | 1 | Today's and this week's publishing count, open-notice count, draft backlog, overdue rechecks, and any active stop rule with its reason (section 14.8) | The Owner override needs a typed reason and is audit-logged |
| **Takedown and deletion register** | 1 | Requests received, public-access status of each document and notice, the permanent-deletion checklist (section 16.12), and every register event with its stage: recorded and **not in force**, copied, in force, reconciled or complete (section 16.13). The recovery state, the heads of the database and of the witness, and the state of the public-access switch and of the emergency withhold list are shown at the top | Takedown is available to a Verifier; permanent deletion to the Owner only. The switch and the emergency list are changed by the Owner in the Cloudflare account, not in the dashboard. The result of the latest register check is shown here |
| **Operations status** | 1 | The operation lease and journal: which backup, deletion or migration holds the lease, its fencing token and phase, any operation that needs review, any backup namespace without a seal, the time and result of the last lock check, any deletion session that is open (section 17.10), and every permanent deletion with its status by name and its open follow-ups (section 16.12) | Read-only in the dashboard; operations are started from the founder's tools |
| **Source management** | 2 | Register official sources: issuing body, URL, type (listing page, RSS feed, single document), language, check frequency, parser profile, status | A source can be paused. Each shows last check time, last success, consecutive failures |
| **Discovery inbox** | 2 | Lists items the processor has found and not yet triaged | Actions: accept, reject as irrelevant, mark as duplicate, link to an existing notice as an update |
| **Extraction review** | 2 | Side-by-side view: original page image on the left, extracted text and AI-drafted fields on the right | Low-confidence OCR regions and fields without a source snippet are highlighted |
| **Change monitoring** | 2 | Change events raised by the processor for published notices | Each event shows the detected difference and a proposed classification |
| **Notification management** | 2 | Compose, preview, target and send notifications; see delivery counts | Sending for a published change is proposed automatically but confirmed by a human |
| **System health** | 2 | Job queue depth, failed jobs, source failure rates, outbox failures, AI and OCR usage counters | The founder's daily first screen. In Stage 1 the provider dashboards and uptime monitor serve this purpose |

### 9.4 Design constraints

- The dashboard is used on a desktop browser. It does not need to work offline.
- Original files are displayed from R2 through an authenticated admin route. PDFs are rendered in the browser's own viewer inside a sandboxed frame.
- Every mutating action sends an idempotency key so that a double click or a retry cannot publish or notify twice.

---

## 10. Backend architecture

**Status: proposed.** Everything in this section is a proposal for the founder's review. Nothing in it is approved, including any technology, vendor or provider it names (section 1.4).

### 10.1 API style

A versioned REST API returning JSON, under a `/v1` prefix. REST is proposed in preference to GraphQL or tRPC because public responses can be cached by URL at the edge, the contract is easy to document and test, and the Python processor does not need to call it. Request and response shapes are defined once as Zod schemas in `packages/shared` and used for validation in the Worker and for types in both clients.

One Worker, organised as modules. Hostname routing separates the two surfaces:

| Surface | Hostname (example) | Caller | Authentication |
|---|---|---|---|
| Public API | `api.<domain>` | Android app | None in Stage 1, where the public API is read-only. In Stage 2, an installation credential for that installation's own endpoints |
| Admin API and dashboard | `admin.<domain>` | Admin dashboard | Cloudflare Access JWT + role |
| Scheduled handlers | (no hostname) | Cron Triggers | Platform-invoked only |

### 10.2 Modules

| Module | Stage | Responsibility |
|---|---|---|
| `notices` (public) | 1 | List, filter, search and fetch published notices; delta sync by "changed since" |
| `taxonomy` (public) | 1 | Categories, issuing bodies, districts, eligibility attributes |
| `files` (public) | 1 | Stream published original files from R2 with cache headers, where the domain's reuse level allows |
| `admin/documents` | 1 | Upload, list and view files; extraction results in Stage 2 |
| `admin/notices` | 1 | Draft editing, review, approval, publishing, correction, withdrawal, version history |
| `admin/policies` | 1 | Domain policy records (section 13.6) |
| `admin/operations` | 1 | Recheck queue, operating limits and stop rules (section 14.8); takedown and deletion register, with the state of each event's independent copy (sections 16.12 and 16.13); read-only view of the operation lease and journal (section 17.10) |
| `admin/audit` | 1 | Read-only audit queries |
| `admin/users` | 1 | Admin users and roles (Owner only) |
| `scheduled` | 1 | Housekeeping, the register worker and the register check (section 16.13); in Stage 2 also the notification outbox dispatcher |
| `installations` | 2 | Register, rotate and delete an installation; store its push token and language (section 10.10) |
| `tracking` | 2 | Add or remove tracked notices for the calling installation |
| `admin/sources` | 2 | Source registry and source health |
| `admin/inbox` | 2 | Discovered items and triage |
| `admin/changes` | 2 | Change events and their resolution |
| `admin/notifications` | 2 | Compose, target, send, delivery statistics |
| `auth` | Deferred | Google sign-in, session issue and revocation, account deletion |

Each module has three layers: route handlers (HTTP only), services (business rules), and repositories (SQL). Business rules such as "only a Verifier can publish" and "publishing creates a new immutable version" live in services and are covered by tests that do not need HTTP.

### 10.3 Authentication and authorisation summary

| Caller | Credential | Verified by | Grants |
|---|---|---|---|
| Anonymous app user (Stage 1 onwards) | None | — | Read published notices and taxonomy |
| App installation (Stage 2) | Installation ID plus secret, sent together as one bearer token | The Worker: constant-time comparison of the secret's hash with the stored hash (section 10.10) | Manage its own push token and tracked notices, and nothing belonging to any other installation |
| Signed-in user (deferred) | Opaque session token | Hash lookup, expiry check | As installation, plus cross-device sync and account deletion |
| Admin (Stage 1 onwards) | Cloudflare Access JWT | Signature and claims check, then role lookup | Per role (section 9.2) |
| Processor (Stage 2) | Database role and R2 key | PostgreSQL and R2 | Pipeline tables and object storage only; no API access; no publish privilege |

Installation secrets and session tokens are stored only as hashes. Push tokens are stored as received, because they must be sent to FCM. Authorisation is checked in the service layer, not only in the router, and the publishing rules are enforced again in the database (section 14.3).

### 10.4 Notice and source management

- A **notice** has a stable identity and public identifier. Its content lives in immutable **notice versions**. Exactly one version is the current published version.
- Editing creates or updates a **draft version**. Publishing marks the draft as published and records who verified what; it happens only through the database publish function (section 14.3). Corrections create a new version with a mandatory reason and a public change note.
- Withdrawal does not delete anything. The notice remains reachable with a visible "withdrawn" status and explanation.
- In Stage 1 a notice starts with an admin creating it and uploading its original. In Stage 2 it can also start from a discovered item.
- Stage 2: sources are configuration, not code. Adding an ordinary listing page should not need a deployment. Unusual sites get a small parser profile in the processor. Every source belongs to a domain with a policy record (section 13.6).

### 10.5 Search, filtering and caching

- Filtering uses indexed columns; search uses PostgreSQL full-text and trigram indexes (section 5.16).
- Lists use cursor pagination, not page numbers, so that new notices do not shift results.
- Public `GET` responses carry `Cache-Control` and `ETag` headers and are cached at the Cloudflare edge for a short period (proposed: 60 seconds for lists, 5 minutes for notice detail and taxonomy). [A] With those values a published correction appears in lists within about a minute and on an already-cached detail page within about five minutes, plus up to a minute if Hyperdrive's query cache is in use. Caching protects the database's compute allowance (section 5.5) and keeps the API fast when the database is asleep. Before it returns a cached response the Worker consults the public-access switch, the emergency withhold list and the register gate (section 16.13).
- The app can request "everything changed since timestamp T" to refresh its offline copy cheaply.

### 10.6 Bookmarks and tracking

- **Stage 1.** Bookmarks, reminders and the "updated" markers found at sync live only on the device. The server is not told which notices a user has saved. "Tracking" in Stage 1 means a bookmarked notice with local reminders.
- **Stage 2.** When a user turns on push alerts for a bookmarked notice, that notice's identifier is registered against the user's anonymous installation, because the server must know which devices to notify when the notice changes. The device's list remains the source of truth; the server's copy is a delivery list that can be rebuilt from the device at any time.
- **Deferred.** If optional accounts are added, bookmarks and tracked notices are merged into the account at sign-in.

### 10.7 Background work inside the Worker

Only short, bounded tasks run on Cron Triggers:

| Task | Stage | Frequency (proposed) | Work |
|---|---|---|---|
| Housekeeping | 1 | Daily | Mark notices past their deadline as closed; close drafts whose own deadline has passed; mark notices stale when a recheck is overdue by more than the grace period of section 14.8; recompute the stop rules of section 14.8; expire idempotency keys |
| Register worker | 1 | Every 5 minutes | Carry every incomplete register event to its next stage, in sequence order; run the register check and write its result row; apply the alert and stop-rule thresholds of section 16.13. Once a day, run the full check |
| Lock check | 1 | Every 5 minutes, in the API's scheduled handler | Read the lock rules of every locked bucket with a read-only credential and compare them with the fixed files. A difference raises an alarm and applies stop rule S8. It changes nothing and repairs nothing (section 17.10) |
| Notification dispatcher | 2 | Every 5 minutes, or more often on its own trigger if the plan allows | Claim a batch of outbox rows, send to FCM, record results, retry failures with back-off (section 15.7) |
| Citizen-data housekeeping | 2 | Daily | Delete expired, never-activated and revoked installations; purge stale push tokens and finished outbox rows (section 10.10) |

Everything else is processor work, which belongs to Stage 2.

### 10.8 Error handling

- All errors use one JSON shape based on RFC 9457 (Problem Details): a stable machine-readable code, a human-readable message and a request identifier.
- Validation failures return field-level details. Internal errors never expose stack traces or SQL.
- Writes are idempotent where a retry is plausible (publishing, sending notifications, registering an installation).
- The app treats every API call as fallible and falls back to its offline copy.

### 10.9 Logging and monitoring

- Structured JSON logs with a request identifier, route, status, duration and (for admin routes) the acting admin. Workers Logs keeps these for 3 days on Free and 7 days on Paid. [V][CF-32]
- Logs never contain tokens, push tokens or request bodies from users.
- Errors are reported to an error tracker (Sentry's free plan allows 5,000 errors per month for one user). [V][OPS-1]
- Business-level history is **not** kept in logs. It is kept in the audit log table, which is kept indefinitely.
- Operational metrics that matter: queue depth, oldest pending job, source failure rate, notification failure rate, database compute hours used this month.

### 10.10 Anonymous installation identity (Stage 2)

Stage 1 has no installation records: the public API is read-only and the server holds no per-user state apart from short-lived request logs. An installation is created in Stage 2, and only when a user first asks for push alerts on a tracked notice. Category alerts by topic do not need one (section 15.7).

**Identifier versus proof of possession.** The design separates naming a record from proving ownership of it.

| | Installation ID | Installation secret |
|---|---|---|
| What it is | A random UUID | 32 random bytes (256 bits), encoded for transport |
| Purpose | Names the record | Proves the caller is the app instance the record was issued to |
| Is it secret? | No. It is a lookup key and may appear in database keys and, shortened, in logs | Yes |
| Knowing it grants | Nothing | Control of that one installation's push token and tracked list, and nothing else |
| Held by the server as | Plain value | SHA-256 hash only |
| Held by the device in | Secure storage | Secure storage |

Every request that reads or changes installation data must present both parts together, as one bearer token of the form `bn1.<installation-id>.<secret>`. An installation ID on its own, in a path, query or body, is never accepted as authority for anything.

**1. Credential generation.** The server generates both values with the platform's cryptographic random source and returns the token once, in the registration response, over TLS. It is never shown again, never logged and never sent in a URL. The `bn1` prefix identifies the scheme so that it can be replaced later.

**2. Storage on Android.** The token is stored with `expo-secure-store`, which encrypts values with a key held in the Android Keystore. [V][EXPO-12] It is not written to the SQLite database, to logs or to crash reports. By default the `expo-secure-store` config plugin excludes its data from Android Auto Backup, because the values cannot be decrypted after a restore. [V][EXPO-12] The credential therefore does not travel to a new phone or survive a reinstall, and the app treats a missing or unreadable credential as absent. This default must not be switched off.

**3. Server-side validation.** For each authenticated request the Worker:

1. Parses the token and rejects malformed values.
2. Loads the installation by ID.
3. Hashes the presented secret and compares it with the stored hash using a constant-time comparison.
4. Checks that the installation is active (not revoked, not expired).
5. Uses the installation ID from the verified token, and no other, for every query in that request.

All failures return the same `401` response, so a caller cannot learn whether an ID exists. The last-seen date is updated at most once a day to avoid a database write on every request.

**4. Hashing and rotation.** Only the hash of the secret is stored. A fast hash (SHA-256) is appropriate because the secret is a 256-bit random value, not a human-chosen password; slow password hashing would add CPU cost on Workers without adding security. A server-side key (HMAC) can be added so that a database leak alone does not yield verifiable hashes. [A]

Rotation: the app calls a rotate endpoint, authenticated with the current token, and receives a new secret. The server keeps the previous hash valid for a short grace period (proposed 24 hours) so that a response lost on a poor network does not lock the app out. Rotation is proposed on a schedule (every 90 days), after an app update that changes the scheme, and on demand. [A]

**5. Revocation and deletion.**

- *By the user.* "Delete my data from the server" in settings calls a delete endpoint with the current token. The installation, its push token and its tracked list are deleted as soon as the deletion has been recorded in the independent deletion list, normally within the same request (section 16.13). The app then discards the credential. Local bookmarks and reminders stay on the phone unless the user also clears them.
- *By turning tracked-notice alerts off.* The installation is deleted together with its push token and tracked list, because it has no remaining purpose. The device keeps its own bookmarks, and the in-app inbox keeps working through the public API. Turning these alerts on again creates a new installation. Category alerts are unaffected: they never involved an installation, and they have their own switch (section 15.7).
- *By the operator.* An installation can be marked revoked for abuse. Its token stops working at once.
- *Effect on the app.* A `401` on a previously valid credential means "revoked or expired". The app discards it. If the user still has tracked-notice alerts turned on, it registers a new installation and re-sends its tracked list, because the device copy is the source of truth.

**6. Abuse prevention and rate limiting.**

| Control | Detail |
|---|---|
| Registration throttling | Registration is the only unauthenticated write in the system. It is limited per network address with the Workers rate-limiting binding and one WAF rule. [V][CF-29][CF-30] Limits must be generous, because many Indian mobile users share addresses behind carrier-grade NAT. [A] |
| Lazy creation | No installation exists until the user opts in to tracked-notice alerts, so ordinary browsing, bookmarking and category alerts create nothing to abuse |
| Per-installation caps | Maximum tracked notices (proposed 200), one active push token, small request bodies |
| Per-installation rate limits | On every authenticated write |
| Unused registrations | An installation that never registers a token or a tracked notice is deleted after 30 days |
| Limited value | A fake installation can only track public notices and receive public alerts on its own device. There is nothing to steal |
| Later option | App attestation (Play Integrity) if fake registrations become a real problem [A] |

Rate-limit counters on Workers are per location and eventually consistent, so limits are approximate. [V][CF-29]

**7. Preventing cross-installation access.**

- There is no endpoint that takes an installation ID as a parameter. Endpoints are of the form "my token", "my tracked notices", and the server derives "my" from the verified credential.
- Every query on citizen tables is scoped by that installation ID in the repository layer. Tests attempt to read and write another installation's data and must fail.
- There is no endpoint that lists installations or reveals whether one exists.
- Admin screens show aggregate counts only. No admin screen displays an individual installation's tracked notices.
- A push token belongs to at most one installation. If a token is registered by a second installation (for example after a reinstall), it is moved to the newer one and removed from the older.

**8. Expired installation cleanup.** A daily housekeeping task deletes, with their dependent rows:

- Installations with no contact for 12 months (proposed; decision D22).
- Installations that were never activated after 30 days.
- Revoked installations after a 30-day hold.

**9. Push-token lifecycle.**

| Event | Action |
|---|---|
| User turns on tracked-notice alerts (and has granted notification permission) | App obtains the FCM registration token and registers it against the installation. Turning on category alerts alone sends no token to the server |
| App start | App compares the current token with the last one it sent and re-registers if it changed |
| FCM issues a new token | App re-registers; the old value is replaced |
| FCM reports `UNREGISTERED` or `SENDER_ID_MISMATCH` on a send | Token deleted immediately (section 15.7) [V][FCM-9] |
| Token not refreshed for a long period (270 days at the latest, the point at which FCM itself treats it as expired) | Token deleted by housekeeping [V][FCM-10] |
| User turns tracked-notice alerts off, or deletes server data | Token deleted with the installation, as soon as the deletion has been recorded (section 16.13) |
| App uninstalled | Nothing reaches the server directly. FCM later reports the token as unregistered and it is deleted; the installation then ages out |

The token is stored as received, because it must be sent to FCM. It allows delivery only by a sender holding this project's FCM credentials.

**10. Data retention and deletion.**

| Data | Kept while | Deleted when |
|---|---|---|
| Installation record (ID, secret hash, language, created and last-seen dates) | The installation is active | User deletes it; 12 months without contact; never activated after 30 days; 30 days after revocation |
| Previous secret hash | Rotation grace period | After 24 hours |
| Push token | It is valid and wanted | FCM reports it invalid; replaced; stale; notifications turned off; installation deleted |
| Tracked notice identifiers | The notice is tracked | Untracked; a proposed 90 days after the notice closes; installation deleted |
| Outbox rows that refer to an installation | Delivery is in progress | A proposed 30 days after reaching a final state |
| Request logs containing a network address | — | Automatically after 3–7 days [V][CF-32] |
| Encrypted backups | Per the backup schedule (section 17.8) | When the backup expires |

A deleted installation can remain inside encrypted backups until they expire. The privacy notice must say so, and the restore procedure must re-apply deletions made after the backup was taken (a deletion log of identifiers and dates, with no other data, is kept for this purpose, as a separate list within the register described in sections 16.12 and 16.13). Whether that retention is acceptable under data-protection rules is part of the legal review (D14).

**11. Lost phone, reinstall, new phone.**

| Situation | What happens |
|---|---|
| App reinstalled, or app data cleared | The credential is gone. Local bookmarks and reminders are gone unless Android restores the app's data from the user's own device backup. [T] When the user next turns on tracked-notice alerts, the app registers a **new** installation. The old one cannot be reclaimed; its token is reported unregistered by FCM and it ages out |
| New phone | Same as a reinstall. Without an account there is nothing that proves the new phone belongs to the same person, so nothing is transferred by the server |
| Lost or stolen phone | The server holds only an anonymous token and a list of public notice identifiers. Whoever holds the phone can see saved notices, which are public information. There is no remote sign-out for an anonymous installation; the record ages out. The secret is protected by the Keystore, and extracting it would give control of that one anonymous installation only |
| User wants continuity across phones | This is what the optional account is for. It is a deferred feature (section 8.4, D6) |

**12. Limits of this design.** It does not identify a person, so it cannot restore data for one. It does not stop a determined party from creating many installations slowly. It does not protect data on an unlocked phone. These are accepted consequences of collecting no personal identity.

---

## 11. Database architecture overview

**Status: proposed.** Everything in this section is a proposal for the founder's review. Nothing in it is approved, including any technology, vendor or provider it names (section 1.4).

This section describes entities and relationships at an architectural level. The schema, column types, indexes and constraints are a separate task.

### 11.1 Entity groups

| Group | Entities | Purpose | Stage |
|---|---|---|---|
| **Reference** | Jurisdiction, Issuing body, Category, District, Eligibility attribute | Shared vocabulary for filtering. Jurisdiction allows states beyond West Bengal later | 1 |
| **Policy** | Domain policy record; Category field rule; Takedown and deletion register (its events) | Reuse level, terms reviewed and collection rules per domain (section 13.6); the requirement level of each field for each category (section 14.7); requests, public-access status, register events and deletion tombstones (sections 16.12 and 16.13) | 1 |
| **Evidence** | Document; in Stage 2 also Document text and Page image | Immutable stored files (keyed by content hash); their extracted text per engine and rendered pages | 1; extended in 2 |
| **Notices** | Notice, Notice version, Notice translation, Notice–document link, Notice relation | Stable identity; immutable versions; per-language text and search keywords; supporting evidence; links such as "corrigendum of" | 1 |
| **Workflow** | Review task, Verification record, Field status, Language verification record, Recheck record; in Stage 2 also Change event and AI run | Human work items; what was verified by whom; the status of each field of a version (section 14.7); each recheck and its outcome (section 14.8); detected changes; every AI call with model and prompt version | 1; extended in 2 |
| **Operations** | Audit log, Admin user, Operation lease, Operation journal, Register head row, Register check row; in Stage 2 also Job | Permanent action history; operators and roles; the lease and journal that coordinate backups, deletions and migrations (section 17.10); the single row under which register events are numbered and chained, and the row holding the result of the latest register check, which the register gate reads (section 16.13; the public-access switch itself is kept outside the database); processing queue | 1; extended in 2 |
| **Sources** | Source, Source check, Discovered item, Host limit state, Run lease | What is monitored, each check's outcome, each candidate found, and the shared per-host and per-run leases that enforce collection limits (section 13.7) | 2 |
| **Citizens** | Installation, Push token, Tracked notice, Deletion log | Anonymous installations (section 10.10). No table in this group exists in Stage 1 | 2 |
| **Notifications** | Notification, Outbox message, Delivery result | What was sent, the per-recipient or per-topic queue, and outcomes | 2 |
| **Accounts** | User, Session | Optional accounts | Deferred |

### 11.2 Key relationships

```mermaid
erDiagram
    DOMAIN_POLICY ||--o{ DOCUMENT : sets_reuse_level_for
    DOMAIN_POLICY ||--o{ SOURCE : governs
    ISSUING_BODY ||--o{ SOURCE : publishes_through
    SOURCE ||--o{ SOURCE_CHECK : is_checked_by
    SOURCE ||--o{ DISCOVERED_ITEM : yields
    DISCOVERED_ITEM ||--o{ DOCUMENT : collects
    DOCUMENT ||--o{ DOCUMENT_TEXT : has_extraction
    DISCOVERED_ITEM }o--o| NOTICE : becomes_or_updates
    NOTICE ||--|{ NOTICE_VERSION : has
    NOTICE_VERSION ||--o{ NOTICE_TRANSLATION : is_written_in
    NOTICE_VERSION }o--o{ DOCUMENT : is_supported_by
    NOTICE_VERSION ||--o{ VERIFICATION_RECORD : is_approved_by
    NOTICE ||--o{ CHANGE_EVENT : receives
    NOTICE ||--o{ NOTICE_RELATION : relates_to
    NOTICE }o--o{ CATEGORY : classified_as
    ADMIN_USER ||--o{ VERIFICATION_RECORD : signs
    ADMIN_USER ||--o{ AUDIT_LOG : acts_in
    INSTALLATION ||--o{ PUSH_TOKEN : registers
    INSTALLATION ||--o{ TRACKED_NOTICE : follows
    NOTICE ||--o{ TRACKED_NOTICE : is_followed_in
    NOTICE ||--o{ NOTIFICATION : triggers
    NOTIFICATION ||--o{ OUTBOX_MESSAGE : fans_out_to
```

The diagram shows the target model. Sources, source checks, discovered items, document text, change events, installations, push tokens, tracked notices, notifications and outbox messages are Stage 2 entities. Category preferences are not an entity: they stay on the device.

### 11.3 Structural rules

1. **Immutability.** Documents, published notice versions, verification records and audit log rows are never updated or deleted by a running service. This is enforced by PostgreSQL through role privileges and row-level triggers, as specified in section 14.3. A person using the migration credential or the Neon administrative role can still change them; both are used only manually. Section 16.12 defines the one procedure under which that is done, and what record it leaves.
2. **One current version.** A notice points to exactly one current published version, enforced by a partial unique index. History is every other version.
3. **Language-neutral facts, language-specific prose.** Dates, amounts, age limits, links and identifiers are stored once per version. Titles, summaries and explanatory text are stored per language with their own verification status.
4. **Evidence links.** Every notice version references the documents it was verified against, and structured fields can carry a pointer to the page they came from.
5. **Flexible category fields.** Fields common to all notices are columns. Category-specific fields (for example, number of vacancies or scholarship amount) are stored in a validated JSON document per version, with the validation schema held in code. This avoids a table per category.
6. **Separation by database role.** The migration, API, processor and backup roles have different privileges (sections 14.3, 16.1 and 17.8), and all are created with SQL so that none inherits Neon's administrative privileges. Publication state can be written only through a controlled function, not by direct statements from any service role.
7. **No sensitive identifiers.** There are no columns for Aadhaar numbers, bank details, passwords or OTPs anywhere in the schema (R10).

---

## 12. Document processing architecture

**Status: proposed.** Everything in this section is a proposal for the founder's review. Nothing in it is approved, including any technology, vendor or provider it names (section 1.4).

**Stage.** Automated processing is Stage 2. In Stage 1 only the manual path exists, and it remains available permanently as the fallback:

1. An admin finds a notice on an official site and uploads the original, recording the official URL.
2. The API validates the file, computes its hash and stores it once in R2.
3. The admin types the structured fields and the text for each language while viewing the original.
4. The verifier completes the field-group checklist (section 14.2).
5. The publish function publishes the version (section 14.3).

In the diagram below, that is the dotted path from "Validate file" directly to step 8. Steps 4 to 7 are Stage 2 additions that prepare a draft for the same human review.

### 12.1 Pipeline overview (target, with Stage 2 complete)

```mermaid
flowchart TD
    A["Step 1: Discover<br/>scheduled source check finds a new link,<br/>or admin uploads a file"] --> B["Step 2: Collect<br/>download within the domain's policy<br/>record URL, time, HTTP headers"]
    B --> C["Step 3: Store original<br/>SHA-256 hash, write once to R2<br/>create Document row"]
    C --> D{"Already known<br/>hash?"}
    D -- "yes" --> D1["Link to existing Document<br/>no reprocessing"]
    D -- "no" --> V["Validate file<br/>type, size, page count,<br/>safe parsing"]
    V -- "rejected" --> Q["Quarantine and flag<br/>for admin"]
    V -. "manual path: Stage 1,<br/>and fallback in Stage 2" .-> K
    V -- "accepted" --> E["Step 4: Extract text layer<br/>pypdfium2"]
    E --> F{"Text usable?<br/>script and quality checks"}
    F -- "yes" --> H["Step 6: Extract structured fields<br/>rules, plus optional AI draft"]
    F -- "no: scan or legacy font" --> G["Step 5: OCR<br/>engine chosen by benchmark,<br/>escalate low-confidence pages"]
    G --> H
    H --> I["Step 7: Optional AI draft of summaries<br/>and translations (bn, hi, en)"]
    I --> J["Duplicate and relation check<br/>match against existing notices"]
    J --> K["Step 8: Review task created<br/>status: awaiting verification"]
    K --> L{"Human verifier<br/>checks against original"}
    L -- "reject / duplicate" --> R["Closed with reason"]
    L -- "edit" --> K
    L -- "approve" --> M["Step 9: Publish through the<br/>database publish function<br/>version, audit record, outbox entry"]
    M --> N["Visible in app<br/>push sent if enabled"]
```

Steps 1–7 and the duplicate check are processor work (Stage 2). Steps 8–9 happen in the admin dashboard through the API and exist from Stage 1. Each arrow between processor steps is a job row, so any step can fail and be retried without repeating earlier steps. If OCR or AI is unavailable, the item still reaches step 8 with whatever was produced, and the reviewer completes it by hand.

### 12.2 Step by step

**1. Discover.** Cloud Scheduler starts the processor on a fixed interval (proposed: every 30 minutes between 07:00 and 22:00 IST, less often overnight). [A] The processor selects sources that are due, fetches each listing page or feed, extracts candidate links with the source's parser profile, and compares them with links already seen. New links become discovered items. An admin upload creates a discovered item directly.

**2. Collect.** For each accepted item the processor downloads the target. For a web page it stores the raw HTML and, where useful, a rendered snapshot. For a file it stores the bytes exactly as received. It records the final URL after redirects, the timestamp, the status code and the `ETag`, `Last-Modified` and `Content-Type` headers. Collection follows the policy recorded for the source's domain (section 13.6): one request at a time per host, a delay between requests, an identifying User-Agent with a contact address, obedience to `robots.txt`, time-outs, exponential back-off on errors, and a full stop on any access-denied response. A source whose domain has no policy record is not collected. Every request passes through one fetch gateway that holds a database lease for the host, so these limits also hold across overlapping runs, retries and restarts (section 13.7).

**3. Store the original.** The processor computes the SHA-256 hash and writes the object to R2 under a key derived from that hash, only if the key does not already exist. The same file reached through two URLs is stored once. The original is never modified, re-compressed or renamed.

**Validate.** Before any parsing: check the real file type from its signature, enforce maximum size and page count, and open it with a parser in a resource-limited subprocess (section 16.6). Files that fail are quarantined and shown to the admin.

**4. Extract text.** For PDFs, `pypdfium2` extracts the text layer page by page. For HTML, the main content is extracted and boilerplate removed. Text is stored per page with the engine name and version.

**5. OCR when required.** A page goes to OCR when it has no text layer, or when the text layer fails quality checks: too few characters for the page area, the wrong Unicode ranges for the expected language, or patterns typical of legacy font encodings (section 5.11). Pages are rendered to images at a fixed resolution and read by the OCR engine selected through the benchmark in section 12.4, with Bengali, Hindi and English models. Pages with low confidence are escalated to a second engine if the benchmark supports one. Every OCR result is stored with engine, model and confidence; a later re-run with a better engine adds a result and does not replace the old one.

**6. Extract structured fields.** Before any AI call, an automated pre-screen looks for patterns typical of personal data about individuals, such as identity-number or account-number formats and long lists of names; a flagged document is not sent to the AI provider and goes to the reviewer with the flag (section 16.12). [A] Then two passes. First, deterministic rules: dates in common Indian formats, memo and advertisement numbers, URLs, monetary amounts. Second, an AI call with a strict output schema that returns the full field set and, for each field, the snippet it was taken from. The processor validates the response in code, checks that each snippet really occurs in the extracted text, and compares AI values with rule-based values. Disagreements and missing snippets are flagged for the reviewer rather than resolved automatically.

**7. Draft translations and summaries.** The AI drafts a plain-language title, short summary and detail text in Bengali, Hindi and English. Each is stored as an unverified draft together with the AI run record (provider, model, prompt version, token counts, raw response).

**Duplicate and relation check.** Before review, the candidate is compared with existing notices by content hash, by reference number, and by title similarity within the same issuing body. Likely duplicates and likely updates (corrigendum, extension, cancellation) are proposed to the reviewer as links, not applied.

**8. Human verification.** A review task appears in the verification queue. The reviewer works through the side-by-side view (section 14).

**9. Publish.** On approval the API calls the database publish function (section 14.3). In one transaction it checks the verification records, marks the version published, writes the audit entry and, in Stage 2, inserts the notification outbox rows.

### 12.3 Operating characteristics

- **Batch, not streaming.** Each processor run handles what is due and exits. Typical delay from a notice appearing on a source to appearing in the review queue: under an hour. [A] That is acceptable because the human review step dominates total time.
- **Idempotent steps.** Every step can be repeated safely. Results are keyed by document hash and engine version.
- **Bounded cost.** Per-run limits on pages sent to OCR and on AI calls prevent a malformed source from consuming the month's budget.
- **Manual mode.** With AI, OCR and automatic collection all switched off or unreachable, an admin can upload a file, type the fields and publish. This is exactly how Stage 1 works, and it stays available as the fallback in Stage 2. Each of the three can be disabled independently by a feature flag.

### 12.4 OCR benchmark (gate for Stage 2 increment 2c)

No OCR engine is selected permanently, and no OCR code path is relied on, until this benchmark has been run and its results recorded.

**Document set.** 30 to 50 real government documents, chosen to represent what the service will meet, not what is easy. Documents uploaded during Stage 1 are the natural source.

| Dimension | Coverage required |
|---|---|
| Issuing bodies | At least eight, including state departments, recruitment bodies and central-government sources |
| Language | Bengali (about half), English, Hindi, and mixed-language pages |
| Origin | Born-digital with a correct Unicode text layer; born-digital with a **legacy-font** text layer; clean scans; poor scans (skewed, low resolution, stamped, photographed) |
| Layout | Running text, tables, multi-column pages, forms |
| Length | Single-page orders and multi-page advertisements |

**Ground truth.** For each document a person records every date, every reference or memo number, fees and amounts, and official URLs. For one or two pages per document, a full manual transcription is made. Ground truth is prepared before any engine is run, and by reading the original, not by correcting engine output.

**Engines compared.** Text-layer extraction alone (`pypdfium2`); Tesseract with the `best` and `fast` models; Google Cloud Vision; Gemini vision. Others may be added.

**Measures.**

| Measure | How |
|---|---|
| Character recognition quality | Character error rate and word error rate against the transcriptions, after agreed normalisation, reported per language and per origin class |
| Bengali and Hindi accuracy | The same rates reported separately for Bengali, Hindi and English text |
| Date extraction accuracy | Share of ground-truth dates recovered exactly after normalisation, and the number of wrong dates produced |
| Reference-number extraction | Exact-match rate for memo and advertisement numbers |
| Digit handling | Confusions between Bengali and Latin digits, counted separately |
| Legacy-font handling | Whether the text-quality check correctly sends every legacy-font document to OCR, and the error rate after OCR |
| Processing time | Seconds per page on the intended processor size (1 vCPU, 2 GiB) |
| Cost | Compute or API cost per 1,000 pages |
| Reliability | Crashes, time-outs and pages returned empty |
| Confidence usefulness | Whether the engine's confidence score predicts its errors well enough to drive escalation |

**Decision rule.** The founder selects engines from the recorded results (D9). Proposed acceptance levels, to be confirmed (D25): on clean documents, dates and reference numbers recovered exactly at least 98 % of the time by the chosen path; character error rate at most 5 % on clean and 15 % on poor scans. [A] If no engine reaches these, OCR output is used only as an aid to the reviewer and as search text, and automated field extraction from scanned documents is not switched on.

**Afterwards.** The document set and its ground truth become the regression set that is re-run whenever an engine, model or prompt changes. Results are written to a file in `docs` (a future task). Until this benchmark is done, section 5.12 remains a list of candidates.

---

## 13. Source monitoring and change detection

**Status: proposed.** Everything in this section is a proposal for the founder's review. Nothing in it is approved, including any technology, vendor or provider it names (section 1.4).

**Stage.** Automated monitoring and change detection are Stage 2 (increments 2b and 2e). In Stage 1 the admin watches sources personally and enters corrections by hand; the versioning, change notes and "updated" markers that carry a correction to citizens already exist in Stage 1. The collection policy in section 13.6 applies in both stages.

### 13.1 Two kinds of change detection

| | File-change detection | Semantic change detection |
|---|---|---|
| Question answered | "Are the bytes different?" | "Did the meaning change, and how?" |
| Method | HTTP validators, content length, SHA-256 hash | Compare extracted text and structured fields between versions; classify the difference |
| Cost | Almost free; fully automatic | Needs extraction, sometimes OCR and AI |
| Reliability | Exact, but noisy: a PDF re-exported with a new timestamp has a new hash and identical content | Approximate: can miss or misclassify; must be confirmed by a human |
| What it triggers | Re-processing of the file | A change event shown to a verifier, and possibly a user notification |

File-change detection decides **whether to look**. Semantic change detection decides **what changed and whether citizens need to know**. Neither one publishes anything.

### 13.2 Detection layers

1. **Listing layer.** The set of links on a source page is compared with the previous check. New links are new candidates. Links that disappear are a weak signal of withdrawal.
2. **Transport layer.** Conditional requests (`If-None-Match`, `If-Modified-Since`) avoid re-downloading unchanged files. Many government servers do not send reliable validators, so this is an optimisation only. [A]
3. **Byte layer.** The SHA-256 hash of the downloaded file is compared with the stored hash for that URL.
4. **Text layer.** Extracted text is normalised (whitespace, Unicode form, numeral style) and hashed. If the bytes changed and the normalised text did not, the event is recorded as "re-issued, no content change" and no human attention is requested.
5. **Field layer.** Structured fields are re-extracted and compared with the current published version, field by field. This is deterministic.
6. **Meaning layer.** A text difference is produced, and an AI call proposes a classification and a one-sentence description for the reviewer.

### 13.3 How each case is detected

| Case | Primary signals | Result |
|---|---|---|
| **New notice** | New link on a monitored listing; no match in duplicate check | New discovered item → normal pipeline |
| **Updated document** | Same URL, different hash, different normalised text | Change event "document updated" with text difference; new draft version proposed |
| **Deadline extension** | Field-layer difference in a date field; or a new document that references the original's memo or advertisement number and contains extension wording | Change event "deadline changed" (high impact) |
| **Eligibility change** | Field-layer difference in eligibility fields; meaning-layer classification for prose changes | Change event "eligibility changed" (high impact) |
| **Withdrawn notice** | A new cancellation document referencing the original (strong); link removed from the listing or file returns 404/410 on repeated checks (weak) | Strong signal: change event "withdrawal proposed". Weak signal: "source no longer available — please check"; never an automatic withdrawal |
| **Corrected notification (corrigendum)** | A new document with a reference to the original and correction wording; or a replaced file | Change event "correction", linked to the original notice through a notice relation |

**An important practical point.** Indian government bodies usually publish a **separate** corrigendum, addendum or extension notice instead of replacing the original file. [A] Linking a new document to the notice it modifies (by reference number, issuing body, title similarity and date) is therefore at least as important as watching existing files for changes. The duplicate and relation check in the pipeline exists for this reason.

### 13.4 Monitoring schedule

- Each source has its own check interval and priority. Important recruitment boards are checked more often than slow-moving sources.
- Documents attached to published, still-open notices are re-checked on a schedule until the deadline passes, plus a grace period. Closed notices are re-checked rarely, then not at all.
- A source that fails repeatedly is checked less often (back-off) and raised on the health screen. A source that returns an unexpectedly empty listing is treated as a failure, not as "all notices withdrawn".
- A source that answers with an access-denied response is not retried on a schedule. Automated collection of it stops until a human decides what to do (section 13.6).

### 13.5 Change detection and notification pipeline

```mermaid
flowchart TD
    S["Scheduled check of a source<br/>or a tracked document"] --> T{"Listing or file<br/>fetched successfully?"}
    T -- "access denied" --> T2["Stop automated collection<br/>of this source,<br/>human decision required"]
    T -- "other failure" --> T1["Record failure, back off,<br/>raise on health screen<br/>after repeated failures"]
    T -- "yes" --> U{"New link, or<br/>hash changed?"}
    U -- "no change" --> U1["Record check, done"]
    U -- "new link" --> P["Normal pipeline<br/>(section 12)"]
    P --> REL{"Relates to an<br/>existing notice?"}
    REL -- "no" --> NEW["New notice review task"]
    REL -- "yes" --> CE
    U -- "hash changed" --> X["Store new original,<br/>extract text"]
    X --> Y{"Normalised text<br/>changed?"}
    Y -- "no" --> Y1["Record 're-issued,<br/>no content change'"]
    Y -- "yes" --> Z["Field comparison (deterministic)<br/>+ AI classification (draft)"]
    Z --> CE["Change event created<br/>type, impact, difference, evidence"]
    CE --> RV{"Verifier reviews<br/>change event"}
    RV -- "dismiss" --> RV1["Closed with reason<br/>(audit logged)"]
    RV -- "confirm" --> PUB["Publish new notice version<br/>through the publish function<br/>with reason and change note"]
    PUB --> IMP{"Impact level"}
    IMP -- "high: deadline, eligibility,<br/>withdrawal, correction" --> OUT["Outbox: notify installations<br/>tracking this notice"]
    IMP -- "low: wording, formatting" --> INAPP["In-app 'updated' marker only"]
    OUT --> DSP["Dispatcher (Worker cron)<br/>sends via FCM, retries,<br/>removes invalid tokens"]
    DSP --> DEV["Android app, if the push arrives:<br/>notification shown, local copy refreshed,<br/>local reminders rescheduled"]
    PUB --> SYNC["Every app at its next sync:<br/>inbox entry and 'updated' marker,<br/>whether or not a push arrived"]
```

A change entered manually by an admin (the only kind in Stage 1) joins this flow at "Publish new notice version". The right-hand branch through the outbox exists only in Stage 2; the sync branch exists in both stages.

### 13.6 Source collection policy

**`robots.txt` is not permission.** It is a technical signal about what a site's operator asks automated clients not to fetch. Obeying it is necessary. It does not grant a right to collect, store, reproduce or redistribute material, and its absence does not either. Permission to reuse comes from the site's own terms, from an applicable licence, from statute, or from the publishing body directly. This policy applies to manually uploaded documents as well: uploading by hand solves a technical access problem, not a reuse question.

**A recorded policy for every domain.** No source is collected automatically, and no original from it is redistributed, until a policy record exists for its domain. The record is created by a human who has read the site's terms.

| Field | Content |
|---|---|
| Domain and owning body | For example a department or recruitment board |
| Terms reviewed | Links to the site's terms of use and copyright policy, a stored copy of each as read, the review date and the reviewer |
| Reuse basis | One of: stated permission in the site's own policy; published under the Government Open Data License [V][LAW-7]; matter published in the Official Gazette or otherwise within section 52(1)(q) of the Copyright Act [V][LAW-6]; written permission from the body; **unclear** |
| Reuse level allowed | **Level 0** — facts, own-words summary and a link only; no stored copy shown to citizens. **Level 1** — as Level 0, with the original archived internally as evidence. **Level 2** — the archived original may also be offered to citizens |
| Collection mode | Automated; manual upload only; or not collected |
| `robots.txt` result | Paths allowed and disallowed for this bot, and any crawl delay stated |
| Rate limits | Minimum delay between requests, maximum requests per day, permitted hours |
| Source-specific restrictions | For example "prior permission required", "no deep linking", login or CAPTCHA present, known fragile server |
| Contact | The body's published web-information contact, if any |
| Status and next review | Active, paused or blocked; a re-review date (proposed yearly, and whenever the site's terms change) |

Where the reuse basis is unclear, the proposed default is Level 1, and Level 2 is not proposed (decision D23). Reuse levels connect to decision D13: an archived copy is offered to citizens only for Level 2 domains.

**Default collection behaviour (Stage 2).** [A]

| Rule | Default |
|---|---|
| Concurrency | One request at a time per host, across every job, retry and overlapping execution |
| Spacing | At least 10 seconds between the end of one request and the start of the next to the same host; longer if `robots.txt` or the server asks |
| Daily ceiling | A fixed maximum number of requests per host per day, set per domain |
| Enforcement | A shared per-host lease in PostgreSQL, used by a single fetch gateway (section 13.7). An in-process limiter alone is not accepted |
| Hours | Prefer hours outside office peak for bulk checks |
| Efficiency | Conditional requests; never re-download an unchanged file |
| Back-off | Exponential back-off on errors; honour `Retry-After` |
| Scope | Only URLs under registered sources; no site-wide crawling |

**Identifying User-Agent and contact.** Every request carries a User-Agent that names the bot and its purpose and links to a public page, in the form `BharatNoticeBot/1.0 (+https://<domain>/bot; <contact email>)`. The page explains what is collected and why, states that the service is independent and not a government service, and gives a monitored email address through which a body can ask for exclusion, slower collection, correction or removal. The bot never imitates a browser.

**Access-denied responses.** A `401` or `403`, a CAPTCHA, a login page, a web-application-firewall challenge page or a persistent `429` is treated as the operator saying no.

1. Automated collection of that source stops and the source is marked "access restricted".
2. The system does **not** retry with a different User-Agent, different headers, a headless browser, a proxy, a VPN or a different hosting provider in order to get past the restriction.
3. The system never solves or bypasses a CAPTCHA, never logs in, and never circumvents any technical access control.
4. The founder decides between: asking the body for permission; switching that source to manual monitoring; or dropping it.

Choosing an India-located processor (section 5.10) is a decision made in advance about network reachability. It is not a means of getting around a block, and moving hosts after an explicit refusal is not permitted by this policy.

**Manual upload fallback.** A human can read a publicly accessible page in a normal browser and upload the document through the dashboard, recording the official URL. This is the standard Stage 1 workflow and the fallback for any source that cannot or may not be collected automatically. The domain's reuse level still applies to what is then shown to citizens. A document that is behind a login, or that the uploader is not entitled to share, is not uploaded.

**Copyright and takedown procedure.**

1. A public contact address and a short form are published in the app, on the bot page and in the store listing.
2. Every request is logged with date, sender, the material concerned and the action taken.
3. On a credible request from the issuing body or a rights holder, the archived copy concerned is withdrawn from public access promptly (proposed: within two working days of receipt), before any discussion of merits. [A]
4. The notice's facts and official link remain unless they are also contested, in which case the notice is unpublished pending review. Unpublishing hides content and keeps the record (section 14.5).
5. Internal evidence copies are retained in restricted storage unless deletion is demanded and legal advice supports it.
6. The domain's policy record is updated; repeated requests lower its reuse level.
7. Correction requests from an issuing body are treated as top-priority verification work.

Section 16.12 defines what "withdrawn from public access" and "deletion" mean for each place a copy can exist, including backups, and distinguishes correction, takedown and permanent deletion. Timings and the wording of this procedure are part of the legal review (D14).

**What is published by default.** Summaries in the platform's own words, verified facts, and a link to the official source. This is the same in both stages.

### 13.7 Enforcing per-host limits across runs, retries and restarts (Stage 2)

Section 13.6 requires one request at a time per host and at least ten seconds between requests. A limiter held in the memory of one process cannot guarantee that: two processor executions can overlap (a scheduled run starting before the previous one has finished, or a run started by hand during a scheduled run), a failed job is retried, and a crashed run restarts with no memory of what it did. The limits are therefore enforced through state held in PostgreSQL, which every execution shares.

**Layer A — one execution at a time (reduces contention; not the guarantee).**

- The Cloud Run Job is configured with one task and no parallelism. [A] Cloud Scheduler can still start a new execution while an earlier one is running. [A]
- A single **run lease** row therefore exists in the database. At start, an execution takes the lease in one atomic statement if it is free or expired; otherwise it records "skipped: another run is active" and exits at once.
- The holder renews the lease every 30 seconds; the lease lasts 120 seconds (proposed). If a run crashes, the lease expires within two minutes and the next scheduled execution takes over.
- A run started by hand against the production database is subject to the same lease.

**Layer B — a lease per host (the guarantee).** This layer holds even if Layer A fails or is bypassed.

*State.* One row per **rate-limit key** in a host-limit table. The key is the lower-cased host name by default. A domain policy record (section 13.6) can place several host names under one key when they are served by the same operator or server, so that they share one limit. Each row holds:

| Field | Purpose |
|---|---|
| Status | Active, backing off, access-restricted or paused |
| Minimum delay, daily ceiling, permitted hours | Copied from the domain policy |
| Next allowed time | Earliest moment a new request to this host may start |
| Lease holder and lease expiry | Which job currently holds the right to make a request, and until when |
| Requests today and counter date | Daily ceiling |
| Consecutive failures | Drives host-level back-off |

*One gateway.* Every outbound HTTP request to a source host goes through a single fetch gateway in the processor: `robots.txt` fetches, listing checks, document downloads, re-checks, retries and each hop of a redirect. No other code may open a connection to a source host. This is a code-structure rule backed by a test. [A] Calls to the database, R2 and the AI or OCR services are not source requests and do not pass through it.

*Acquire.* Before a request, the gateway runs one conditional `UPDATE` on the host's row. It succeeds only if all of the following are true at the database's current time:

1. The status is active.
2. There is no lease, or the lease has expired.
3. The next allowed time has passed.
4. The daily count is below the ceiling (the counter is reset in the same statement if the date has changed).
5. The time is within the permitted hours.

On success the same statement records the holder, sets the lease expiry to now plus the lease duration, and sets the next allowed time to **lease expiry plus the minimum delay**. Because this is a single statement on a single row, PostgreSQL's row locking lets only one of two competing workers succeed. [A] All times come from the database clock, never from a worker's clock.

*Fetch.* The request has a hard limit on total duration (proposed 60 seconds) and a limit on response size. The duration limit is strictly shorter than the lease (proposed 120 seconds), so that a live worker finishes or aborts before its lease can expire.

*Release.* After the request ends, in success or failure, the gateway runs a second conditional `UPDATE` that applies only if it is still the holder. It clears the lease, increments the daily count, updates the failure count and status, and sets the next allowed time to now plus the largest of: the minimum delay, any crawl delay in `robots.txt`, any `Retry-After` value, and the back-off for consecutive failures. An access-denied response sets the status to access-restricted (section 13.6), which blocks every later acquire for that host. If the release finds it is no longer the holder, an anomaly is logged and alerted; the timing rule above should make that impossible.

**Behaviour in the cases that matter.**

| Case | What happens |
|---|---|
| Two executions overlap | Both use the same rows. Only one acquire per host can succeed at a time; the other is refused and moves on |
| Several job types want the same host (listing check, document download, re-check) | They share the one row, so the concurrency limit, spacing and daily ceiling apply across all of them |
| A job is retried | The retry is a new acquire and waits like any other request. Back-off is stored on the host row, so one job's failure slows every job for that host |
| A worker crashes while holding the lease | The lease is never released. Nobody can acquire until the lease expires, and the next allowed time was already set to lease expiry plus the minimum delay, so spacing is preserved. No manual clean-up is needed. The host is idle for at most the lease duration plus the delay (about 130 seconds with the proposed values) |
| The whole run restarts | All state is in the database. Nothing is lost or reset |
| A redirect leads to another host | Each hop is its own request under the lease of the host it goes to. A redirect to a host with no registered source is not followed (section 16.4) |
| A job cannot acquire | It does not wait in a loop. Its earliest run time is set to the host's next allowed time, and the worker takes a job for a different host |
| The host is access-restricted or paused | Every acquire fails for every job type until a human changes the status |

**Why a row lease and not an advisory lock.** Session-level advisory locks are not safe through a connection pooler [V][NEON-5], they disappear silently when a connection drops, and they record nothing about spacing. A row lease keeps both the exclusion and the timing in one durable place.

**What is and is not guaranteed.** The left-hand column states what the design guarantees. It has not been run; the tests at the end of this section are what confirm it. [T]

| Guaranteed for all executions that use the production database | Not guaranteed |
|---|---|
| At most one request in flight per rate-limit key | Executions that use a different database. Development and staging have their own, so they do not share these rows |
| At least the minimum delay between the end of one request and the start of the next, including after a crash | Requests a person makes in a browser |
| The daily ceiling and permitted hours | Correctness if a request could outlive its lease, which the hard time limit is there to prevent |
| A complete stop once a host is access-restricted | |

Because development and staging do not share the production rows, they must not collect from real hosts on a schedule. They work from recorded responses by default. A live fetch from a non-production environment needs an explicit switch, is limited to a short list of test hosts, uses a much longer delay, and is never left running. This is a procedural control, and it is stated as one.

**Tests before this increment is switched on.** [T]

1. Two processor instances against one database and a local test server: at no moment are two requests in flight to the same key, and no two requests start closer together than the minimum delay.
2. Kill an instance in the middle of a request: no request is made to that host until lease expiry plus the delay, and collection then resumes without intervention.
3. A burst of failing jobs for one host: retries obey the spacing and the back-off grows.
4. Mark a host access-restricted: listing checks, downloads and re-checks all stop for it.
5. Two host names under one rate-limit key: they are never fetched at the same time.

---

## 14. Verification and publishing architecture

**Status: proposed.** Everything in this section is a proposal for the founder's review. Nothing in it is approved, including any technology, vendor or provider it names (section 1.4).

### 14.1 Notice lifecycle

```mermaid
stateDiagram-v2
    [*] --> Discovered
    [*] --> AwaitingReview: created manually by an admin
    Discovered --> Rejected: irrelevant or duplicate
    Discovered --> Processing: accepted
    Processing --> AwaitingReview: draft ready
    Processing --> Failed: unrecoverable error
    Failed --> Processing: retry or manual entry
    AwaitingReview --> InReview: verifier opens
    InReview --> AwaitingReview: saved, not finished
    InReview --> Rejected: not publishable
    InReview --> AwaitingLanguages: facts verified, a language version not yet verified
    AwaitingLanguages --> Published: all three language versions verified
    AwaitingLanguages --> InReview: facts reopened for change
    AwaitingLanguages --> Rejected: not publishable
    AwaitingLanguages --> ExpiredUnverified: closing date passed before the languages were verified
    InReview --> Published: approved, facts and all three languages verified
    AwaitingReview --> AwaitingInformation: a required field cannot be resolved
    InReview --> AwaitingInformation: a required field cannot be resolved
    AwaitingInformation --> AwaitingReview: information found
    AwaitingReview --> ExpiredUnverified: closing date passed before verification
    AwaitingInformation --> ExpiredUnverified: closing date passed before verification
    ExpiredUnverified --> [*]
    Published --> TakenDown: public access withdrawn
    TakenDown --> Published: access restored by the Owner
    Closed --> Published: late extension confirmed as a new version
    Published --> UpdatePending: change event confirmed or correction started
    UpdatePending --> Published: new version approved
    Published --> Withdrawn: withdrawal approved
    Published --> Closed: deadline passed
    Closed --> Archived: retention period reached
    Withdrawn --> [*]
    Archived --> [*]
    Rejected --> [*]
```

A notice that is being updated stays published in its current version until the new version is approved. Citizens never see a half-edited notice.

"Archived" means that a closed notice is left out of default lists after a retention period (proposed: twelve months after closing). It remains stored, reachable by its link and included in backups. Archiving deletes nothing; takedown and permanent deletion are separate procedures (section 16.12).

"AwaitingInformation" and "ExpiredUnverified" hold drafts that cannot yet, or can no longer, be published (section 14.7); neither is ever visible to citizens. "AwaitingLanguages" holds a draft whose facts are verified against the source but whose Bengali, Hindi and English versions are not yet all verified (section 14.4); it is not visible to citizens either. "TakenDown" is a notice whose public access has been withdrawn (section 16.12); its versions are unchanged. "Stale" and "not maintained" are display conditions of a published notice, not lifecycle states (section 14.8).

In Stage 1 every notice enters at "AwaitingReview" through manual creation; the "Discovered", "Processing" and "Failed" states are used only once the Stage 2 processor exists. The transitions into "Published" and "Withdrawn" are made only by database functions (section 14.3).

### 14.2 What "verified" means

Verification is recorded per field group, not as a single tick. Section 14.7 defines, category by category, which individual fields must be settled and what status each can have; a blank field never counts as verified or as not applicable. Before the publish action is enabled, the verifier must confirm each of the following against the original document, which is displayed alongside:

| Check | Applies to |
|---|---|
| Source is official and the URL is correct | Every notice |
| Issuing body and reference number | Every notice |
| All dates (opening, closing, examination, payment) | High impact |
| Eligibility conditions (age, qualification, residence, category, income) | High impact |
| Fees, benefit amounts, number of posts | High impact |
| Application method and official application link | High impact |
| Category and tags | Every notice |
| Each language version reads correctly and matches the verified facts | Per language: Bengali, Hindi and English, each with its own status and record (section 14.4) |

The system stores who confirmed each group and when, against the specific version and the specific document hashes shown at the time.

"Verified" is used for two different things in this document, and they are recorded separately. A **version** is verified against the official source: that is the subject of the table above, apart from its last row, and of section 14.7. A **language version** is verified against those verified facts: that is the last row, and section 14.4. A notice is published only when both have been done, for all three languages.

### 14.3 Enforcement: what PostgreSQL guarantees and what the API guarantees

Version 0.1 of this document said the publishing rule would be checked in the service layer "and again as a database constraint". That wording was wrong. A PostgreSQL `CHECK` constraint sees only the row being written. It cannot confirm that verification records exist in another table, that evidence documents are linked, or that the acting person holds a role. The strategy below replaces that statement. It uses five layers, and the table at the end states exactly which layer provides which guarantee.

**Layer 1 — Privileges (PostgreSQL).** All tables and functions are owned by the migration role, whose credential is kept offline and is never given to a running service. Running services connect as `api` or, in Stage 2, as `processor`; neither of them owns anything or can change the schema. The `backup` role (section 17.8) can read every table and write to none; its one means of changing anything is the set of lease functions of section 17.10.

Version 0.2 proposed a separate owner role that could not log in. On Neon that would require changing object ownership or switching roles during migrations and restores, and Neon's documentation is inconsistent about whether its administrative roles may run `ALTER OWNER`. [V][NEON-13][NEON-18] Making the migration role the owner avoids the question and gives the same protection in practice: in both designs the only credential that can alter protected objects is one used by hand.

**Every service role is created with SQL, never through the Neon console, API or CLI.** Roles created through those are made members of `neon_superuser`, which is a member of the predefined roles that read and write all data and which bypasses row-level security. [V][NEON-11] A service role created that way would bypass this whole layer. The roles script (section 17.8) creates the migration, `api`, `processor` and `backup` roles with plain `CREATE ROLE`, and a check in the role tests confirms that none of them is a member of `neon_superuser`. The project's own administrative role, which Neon creates, is used only to run that script and to prepare a restore.

| Data | `api` role | `processor` role (Stage 2) |
|---|---|---|
| Reference data; domain policy records; draft notice versions, draft translations, evidence links | Read, insert, update | Read only |
| Publication state: the status and publication columns of a notice version, and the notice's current-version pointer | **No direct write.** Column-level privileges exclude these columns from `UPDATE` | None |
| Verification records | Insert, read | None |
| Field statuses of a version (section 14.7) | Read, insert, update while the version is a draft; unchangeable once it is published | None |
| Category field rules (section 14.7) | Read only; changed by migration | Read only |
| Language versions of a draft, their statuses and language verification records (section 14.4) | Read, insert, update while the version is a draft; unchangeable once it is published. Withholding a published language version is done only through a function | None. In Stage 2 an AI-drafted translation is stored as an AI run; the API copies it into a language version, as a draft, when a person accepts it |
| Recheck records (section 14.8) | Insert, read | None |
| Operation lease and journal (section 17.10) | Read only; shown on the dashboard | None |
| Register head row (section 16.13) | No direct write. Advanced only inside the functions that append a register event | None |
| Register check row (section 16.13) | Written only by the function the register worker calls | None |
| Public-access status of documents and notices (section 16.12) | **No direct write.** Changed only by the enforce function of section 16.13, for an event whose independent copy the caller has confirmed | None |
| Takedown and deletion register (sections 16.12 and 16.13) | Insert and read, through the record function. The state of an event is advanced only by the enforce function and by the functions the register worker calls. Events themselves cannot be changed or deleted | None |
| Tombstones (section 16.12) | Read only; written by the migration role during a permanent deletion | None |
| Audit log | Insert, read | None |
| Document (evidence) metadata | Insert, read | Insert, read |
| Review tasks | Read, insert, update | Read, insert (a finished draft creates a task for a human) |
| Sources and host limit state (Stage 2) | Read, insert, update: an admin registers sources and can pause a host | Read; update of collection state only (last check, lease, next allowed time, counters, status) |
| Jobs and discovered items (Stage 2) | Read, insert, update: the API enqueues work, an admin upload creates a discovered item, and an admin triages | Read, insert, update: claiming jobs and recording what was found |
| Source checks, extraction results, AI runs, change events, run lease (Stage 2) | Read; update of change events when an admin resolves them | Read, insert, update |
| Notifications, outbox messages, delivery results (Stage 2) | Read, insert, update: the dispatcher claims and updates outbox rows | None |
| Citizen tables: installations, push tokens, tracked notices (Stage 2) | Read, insert, update, delete: deletion is needed for user requests and for expiry | None |
| Installation deletion list (Stage 2), kept as part of the register of sections 16.12 and 16.13 | Insert, read. Append-only | None |

The `backup` role has `SELECT` on all of the above and no write privilege on any table. Its only means of changing anything is `EXECUTE` on the four lease functions of section 17.10, which write to the operation lease and journal and to nothing else (section 17.8). No role exists for carrying out the storage steps of a deletion, because no service carries them out (section 17.10).

Neither role has `DELETE` or `TRUNCATE` on immutable tables, and neither can create or alter objects.

**Layer 2 — One controlled function per state change (PostgreSQL).** Because `api` cannot write publication state directly, the only way a version becomes published is a database function, proposed as `publish_notice_version`. It is created by a reviewed migration, owned by the migration role, declared `SECURITY DEFINER` with a fixed `search_path`, and executable only by `api`. PostgreSQL grants `EXECUTE` on a new function to everyone by default, so the same migration revokes it from `PUBLIC` in the same transaction. [V][PG-8][PG-11] In a single transaction it:

1. Locks the notice row.
2. Confirms the version exists and is a draft of that notice.
3. Confirms a verification record exists for every required field group of that version (section 14.2), and that, under the rule set for the notice's category, every field marked R has a verified value and every field marked D has a recorded determination, with none left missing or unverified (section 14.7).
4. Confirms each of those records refers to a document record that is linked to the version as evidence. The record may be a stored copy or, where a copy may not be kept, a reference-only record (section 14.7).
5. Confirms the language-readiness policy of section 14.4: the Bengali, Hindi and English versions of this version each have the status "verified", each has a language verification record, and the hash stored in that record matches the text being published.
6. Confirms the admin identifier it was given belongs to an active admin with the Verifier or Owner role.
7. Sets the version to published, moves the notice's current-version pointer, and writes the audit row and, in Stage 2, the notification outbox rows.

If any check fails it raises an error and nothing changes. Withdrawal, correction, takedown (section 16.12) and the withholding of a language version (section 14.4) use functions built the same way; those that change public access do so in two steps, a record step and an enforce step, with the independent copy of the register event confirmed between them (section 16.13). The function for the database step of a permanent deletion can be executed only with the migration role, which no running service holds; no running service can decide a deletion (section 16.12). These are the cross-table rules that a `CHECK` constraint cannot express; a function can, because it runs procedural code inside the transaction.

**Layer 3 — Immutability triggers (PostgreSQL).** Row-level `BEFORE UPDATE OR DELETE` triggers reject any change to a published notice version, its translations and evidence links, to verification records, to audit rows and to document rows. A statement-level trigger rejects `TRUNCATE`. Withholding a language version, marking a notice as under correction, and takedown do not touch these rows: each is a separate status record, changed only through its own function. Triggers repeat what the privileges already deny, so that a later mistake in a `GRANT` does not silently remove the protection.

**Layer 4 — Ordinary constraints, where they are valid (PostgreSQL).** Foreign keys; `NOT NULL`; single-row `CHECK` constraints (for example, a published row must carry a publication time and a publishing admin); a partial unique index that allows only one current version per notice; and, in Stage 2, a unique deduplication key on outbox rows.

**Layer 5 — The API.** The Worker authenticates the caller (Cloudflare Access JWT), maps the verified email to an admin, checks the role, validates input, applies idempotency keys, and then calls the function with that admin's identifier. It runs the same checks first so that the reviewer gets a useful message instead of a database error.

**Which layer guarantees what.** Every "Yes" below is a guarantee of the design. None has been observed on a running system, and each is confirmed or refuted by the role tests described after the table. [T]

| Guarantee | PostgreSQL | API | Comment |
|---|---|---|---|
| The processor cannot publish, verify, or alter published content | **Yes** (privileges) | — | Holds even if the processor is fully compromised |
| A version cannot become published without complete verification records, linked evidence, three verified language versions, and a resolved status for every field its category requires | **Yes** (publish function is the only write path) | Also checked, for usable errors | Structural completeness only. The database can see that a determination such as "not applicable" was recorded; it cannot judge whether it is right |
| Published versions, verification records, audit rows and documents cannot be changed or deleted by a running service | **Yes** (privileges and triggers) | — | Public access can still be withdrawn through the takedown path of section 16.13, which changes a separate status and not these rows. A permanent deletion can be authorised only by hand, with the migration credential (section 16.12) |
| Exactly one current published version per notice | **Yes** (partial unique index and function) | — | |
| Publication, audit entry and outbox rows succeed or fail together | **Yes** (one transaction) | — | |
| The acting admin is active and holds the Verifier or Owner role | Partly: the function re-checks the role of the identifier it receives | **Yes** | PostgreSQL cannot tell whether that identifier belongs to the person who sent the request |
| The request really comes from that admin | No | **Yes** (Access JWT verified on every request) | |
| The verifier genuinely compared the fields with the original | No | No | A human duty. The side-by-side screen and checklist support it; nothing can enforce it |
| Protection if the `api` database credential is stolen | **No** | No | An attacker holding it could insert verification records and call the function. Mitigations are secret handling, alerts and the audit trail. Immutable rows mean history cannot be rewritten quietly |
| Protection against misuse of the migration credential or the Neon administrative role | No | No | These are used manually, kept offline, and can disable triggers. They are outside the threat model of running services |
| Protection if a service role were accidentally created through the Neon console | **No**: it would inherit write access to all data | No | Prevented by the roles script and detected by the membership check in the role tests |
| The `backup` role cannot change any data | **Yes**, with one stated exception: it holds only `SELECT` on tables, and can alter only its own entries in the operation lease and journal, through four functions (section 17.10) | — | It can read everything, so its credential is handled as sensitive (section 17.8). Version 0.4 said it could change nothing at all |
| A takedown is in force only if its event is already in the register witness | **No.** PostgreSQL cannot see the witness. It checks only that the caller presents the event's own hash and that events on the same target are enforced in order | **Yes.** The API Worker writes the copy and reads it back before any event is marked copied | To be tested by failure injection (section 17.11). [T] A full check each day reports any event in force that is absent from the witness (section 16.13) |

**Considered and not used.** Row-level security adds policy complexity without a matching need, because there is no per-tenant data. Deferred constraint triggers could re-check some invariants at commit time and may be added as an extra safeguard; they are not relied on.

**Compatibility.** The function is called as an ordinary SQL statement over the uncached Hyperdrive configuration. It uses row locks inside one transaction and none of the session-level features that Hyperdrive does not support. [V][CF-16] That this works as expected through Hyperdrive is to be confirmed in the first prototype. [T] `SECURITY DEFINER` functions, triggers and column-level privileges are standard PostgreSQL features. Neon's documentation does not list them as unsupported and does not explicitly confirm them either, so the same prototype checks them on Neon. [T]

**Verification of the enforcement itself.** A small test suite connects as each role and attempts every forbidden action: direct status update, update of a published row, delete of an audit row, publish with a missing verification record, publish as an Editor, any direct write to a table as `backup`. Each must fail. The suite also checks the one permitted path: `backup` can take, renew and release a backup lease through the lease functions, and cannot use them on an operation of any other kind. It also confirms that no service role is a member of `neon_superuser`. The suite runs before any migration that touches these tables. [A]

**Stage.** Layers 1 to 5 for the `api`, migration and `backup` roles are part of Stage 1, because publishing and backups are. The roles script defines the `processor` role from the start, but it receives its grants and a usable credential only when Stage 2 automation begins.

Two rules from version 0.1 are unchanged:

- AI runs are stored separately from notice content. A field value that originated from AI is marked as such until a human confirms or edits it.
- There is no bulk "approve all" action in the MVP.

### 14.4 Language readiness and language verification

Requirement R5 names three languages: Bengali, Hindi and English. Version 0.4 allowed a notice to be published once its facts and a single language were verified. That weakened R5 without saying so. This section replaces that rule.

**Two different verifications, with separate statuses.**

| | Source verification | Language verification |
|---|---|---|
| The question | Do the facts of this version match the official source? | Does this language version say what the verified facts and the reference text say, completely and correctly? |
| What it covers | The version's structured facts and field determinations (section 14.7) | One language version of that version: Bengali, Hindi or English |
| Where it is recorded | Field statuses and verification records | A language status and a language verification record, one per language |
| Statuses | Per field: verified, not stated in the source, not applicable, unverified, missing | Per language: **missing**, **draft**, **awaiting review**, **verified**, **withheld** |
| Checked against | The original document | The verified facts and the reference text, never the other way round |
| Order | First | Only afterwards. A language version cannot be verified while the facts of its version are unverified |

A version is **source-verified** when the conditions of section 14.7 are met. It is **ready in a language** when that language version has the status "verified". Neither implies the other. A notice can be correctly verified against the source and still have an unverified Hindi version; a fluent translation can still belong to a version whose facts nobody has checked.

**Language-readiness policy (proposed; it conforms to R5).** A notice version is published only when it is source-verified **and** its Bengali, Hindi and English versions are each verified. Nothing is published in one or two languages.

This has a cost that the founder should see plainly. In Stage 1 every language version is written and checked by hand. Under the assumptions of section 14.8 a three-language notice takes roughly twice as long as a one-language notice, so the initial publishing limit is about two notices a working day instead of four. [A]

**An exception this document does not adopt.** Publishing a notice before all three language versions are verified would be an exception to R5, and therefore a change of product scope. It can be made only by the founder's explicit approval (decision D36). It is described here so that the choice is informed; nothing in the design assumes it.

| If the founder approved it, the proposed conditions would be | |
|---|---|
| Scope | Only notices whose closing date is near (proposed: within 7 days), where waiting for translation would defeat the purpose [A] |
| Minimum | Source-verified, and at least one language verified. Which language must come first is the founder's choice |
| Time limit | The remaining languages verified within 72 hours [A]; an overdue language version is top-priority work and activates stop rule S1 |
| Display | The fallback display below, in every language that is not yet verified |
| Record | Each use is written to the audit log with a reason, and the dashboard shows how many notices are in this state |
| Enforcement | The publish function would accept the exception only for a version explicitly flagged by a Verifier, with the reason stored |

Until D36 is decided, the publish function requires three verified languages.

**How the three language versions are held to the same facts.**

1. **One set of facts.** Dates, amounts, fees, age limits, numbers of posts or seats, links and identifiers are stored once per version as structured values (section 11.3). The app renders them in the user's language from localised labels and formats. A translator never types a date, an amount, an age, a fee or a link into a language version, so a translation has no opportunity to state a different one.
2. **Lists are structured item by item.** Eligibility conditions, qualifications, required documents, application steps and benefits are lists of items. Each item exists once and carries its text in three languages. Every language therefore has the same items in the same order by construction. An item whose text is empty in a language makes that language version incomplete; it cannot disappear quietly.
3. **Prose refers to facts instead of repeating them.** Where a title, summary or explanation needs to mention a fact, it uses a placeholder that the app fills from the structured value. [A]
4. **An automated consistency check.** Before a language version can be submitted for review, its free text is scanned for digits in Latin, Bengali and Devanagari numerals, for dates, amounts and links. Anything that does not correspond to a structured fact of the version is flagged, and the verifier must remove it, turn it into a placeholder, or record why it is not a fact (for example a year that is part of a scheme's name). The check is an aid. It will not notice a wrong word such as "maximum" for "minimum". [T]
5. **A reference text.** One language version is designated the reference for the free text of that version: normally the language of the official notice, otherwise English. [A] The reference text is verified directly against the source document. Each of the other two is verified against the reference text and the facts, item by item, in a side-by-side view.
6. **A language checklist**, completed separately for each language:

| Check | What the verifier confirms |
|---|---|
| Completeness | Every list item is present and means the same; no condition added, dropped, weakened or strengthened |
| Qualifiers | Words that change meaning are preserved: minimum and maximum, and and or, must and may, before and after, inclusive and exclusive |
| Names | Authorities, schemes and posts use their official name in that language where one exists; otherwise a transliteration with the original in brackets |
| Instructions | Application steps are the same steps in the same order |
| No typed facts | The consistency check is clean, or each flag has a recorded reason |
| Short texts | The title and the short text used for the inbox and for push match the full text. Public change notes, withdrawal reasons and correction notes are shown to citizens too; they are part of the language version and are verified with it (section 14.5) |

7. **A language verification record.** It stores the verifier, the time, the language, the version, the reference language and a hash of the exact text that was verified. Any later edit to that text changes the hash and returns the language status to "draft".
8. **Who may verify a language.** Only someone who reads and writes it. This document assumes the founder can verify all three. [A] If that is not so for one of them, that language cannot be marked verified by the founder, and a second verifier for it is needed before public release. This is part of decision D36.
9. **AI-drafted translations (Stage 2)** enter as "draft". They pass the same consistency check, checklist and human verification as hand-written text, and are never shown to citizens before that.

**What the database can and cannot enforce.** The publish function (section 14.3) checks that each required language has the status "verified", that a language verification record exists for it, and that the stored hash matches the text being published. It cannot judge whether a translation is accurate. That remains a human responsibility, supported by the structure above.

**When a language version is incomplete, incorrect or awaiting review.**

| Situation | Handling |
|---|---|
| Before publication, a language version is missing, a draft, or awaiting review | The notice is not published. It waits in the state "awaiting languages" and counts against the draft limit (section 14.8). Its source verification stands |
| Before publication, a translation fails the consistency check | That language version stays a draft until every flag is resolved |
| After publication, an error that changes meaning is found in one language version | That language version is **withheld** through the register lifecycle of section 16.13: the event is recorded, copied to the register witness and then enforced, normally within the one request, with an audit entry. The withheld status is kept in a separate status record, as a takedown is (section 16.12), so the immutable language rows are not altered. The API stops sending that text; cached responses for the notice are purged, and are in any case bounded by the five-minute cache lifetime for notice details; the app replaces its stored copy at its next sync. A phone that stays offline keeps the faulty text until it syncs, which cannot be prevented. Users of that language then see the fallback display. The correction is a new version that meets the language-readiness policy (section 14.5), and is first-priority work (section 14.8) |
| Every language version of a published notice has been withheld | The notice as a whole is taken down under procedure T of section 16.12 until a corrected version is published |
| After publication, a wording or spelling fault that does not change meaning | Corrected as a new version at normal priority. The language version is not withheld |
| After publication, an error in a fact | Not a language matter. It affects every language and follows the correction procedure of section 14.5 |
| A corrected version is being prepared | The current published version stays visible in every language that is not withheld |
| Under the exception of D36, if approved | The fallback display in each language not yet verified |

**What the app shows.** These rules hold in every stage.

1. A language version is sent by the public API, and shown, only if its status is "verified" and it has not been withheld. Draft and awaiting-review text never leaves the server. Text that was verified and is later withheld stops being sent from that moment; copies already cached or stored on phones are dealt with as the table above describes.
2. **Fallback display.** If the user's language version is withheld (or, under an approved exception, not yet verified), the app shows the verified facts with labels in the user's language, and the prose in another verified language, named as such, under a visible note: "The (language) text of this notice is being corrected. Showing (other language)." The fallback language follows the user's second-language setting, and by default the order Bengali, English, Hindi. [A]
3. A fallback is never presented as the user's language and never styled as a verified translation.
4. No text is machine-translated to fill a gap, on the phone or on the server. Showing an AI draft with an "unverified" label remains listed under decision D8 so that the choice is the founder's; it is not proposed.
5. Search, the in-app inbox and push text use verified language versions only, with the same fallback rule.

### 14.5 Corrections and history

- A correction is a new version with a mandatory internal reason and a public change note. The note is built from a verified template, with the old and new values filled in from the structured facts: for example, that the closing date changed from one date to another under a named corrigendum.
- **Corrections and the three languages.** A corrected version must meet the language-readiness policy of section 14.4 like any other. Two provisions keep a correction from being delayed by translation. First, a language version whose text is unchanged from the version it replaces carries its verification forward: the publish function accepts the earlier language verification record when the text hash is identical and the consistency check passes against the new facts. Because facts are rendered from structured values, correcting a date, an amount or a link normally changes no prose at all. [A] Second, public change notes, withdrawal reasons and correction notes are shown to citizens and are therefore language-version components. The common ones are templates, verified once in all three languages, into which the values are filled from the structured facts. A free-text note, where one is needed, is verified in each language like any other prose.
- **While a correction is being prepared.** If a published fact is known to be wrong and the corrected version is not yet ready, a Verifier can set an "under correction" marker on the notice through a function. The app then shows a standard banner, verified in advance in all three languages, telling the reader to confirm on the official site. The marker is a separate status record, is written to the audit log, and is removed when the corrected version is published.
- The app shows an "updated" marker and the change note. Earlier versions remain stored and can be shown on request.
- If Bharat Notice itself made an error (as opposed to the government changing something), the correction is labelled as a correction by Bharat Notice. This distinction is recorded and visible.
- No running service can decide to delete or alter anything that has been published; the one service that removes content from storage acts only on a deletion the Owner has recorded (section 17.10). Removing public access (takedown) hides the content and leaves a record. Permanent deletion is possible only through the separate, manual and recorded procedure in section 16.12, for the reasons listed there. Version 0.3 said that nothing published is ever hard-deleted; that was too absolute.
- A withdrawn or superseded notice is neither taken down nor deleted. It stays visible with its status, so that people who saw the earlier information learn that it changed (section 14.8).

### 14.6 The solo-reviewer limitation

With one person, the reviewer checks their own data entry. A second pair of eyes is not available. Section 14.8 sets the limits that keep this workload within what one person can do accurately. Mitigations: the field-group checklist; mandatory side-by-side display; AI-versus-rules disagreement flags; a "published today" list for a next-day re-read of high-impact notices; and a visible "report a problem" action in the app. A two-person rule for high-impact notices should be switched on as soon as a second verifier exists. The data model supports it from the start.

### 14.7 Category-specific verification requirements

Section 14.2 lists the checks every notice passes. This section defines, for each kind of notice, which fields must be settled before it can be published as verified. It is a proposal (decision D28) and applies from Stage 1.

**Five field statuses.** Every structured field of a draft has a status that is stored separately from its value.

| Status | Meaning | Who sets it | Shown to citizens as |
|---|---|---|---|
| **Verified** | A value is present and a verifier has confirmed it against the original | Verifier | The value |
| **Not stated in the source** | The verifier has looked and the official notice does not give this information | Verifier, with a short note | "Not stated in the official notice" |
| **Not applicable** | The verifier has determined that the field has no meaning for this notice | Verifier, with a short note | "Not applicable", so that it cannot be confused with an optional field that was simply left out |
| **Unverified** | A value has been typed or drafted, and nobody has confirmed it | The system, by default when a value is entered | Never shown |
| **Missing** | Nothing has been entered and nobody has determined anything | The system, by default | Never shown |

Three rules follow, and they are the heart of this section:

1. **A blank field is "missing".** It is never treated as verified, and it is never treated as not applicable. Only a verifier's recorded determination can make a field "not applicable" or "not stated in the source".
2. **"No fee" is a value, not a blank.** If the notice says there is no fee, the fee field is verified with the value "none". If the notice says nothing about fees, the status is "not stated in the source". If no application exists at all, the status is "not applicable". These three are different facts and are displayed differently.
3. **"Not applicable" and "not stated" are themselves verified statements.** They carry the verifier's identity, the time and the document they were checked against, exactly as a verified value does (section 14.2).

**Requirement levels.**

| Code | Requirement before publishing |
|---|---|
| **R** | A verified **value** is required. "Not stated" and "not applicable" are not accepted |
| **D** | A verified **determination** is required: a verified value, or "not stated in the source", or "not applicable" |
| **O** | Optional. If it is not verified, it is left out of the published notice |

**Verification matrix.** Columns are the notice categories; cells give the requirement level.

| Field | Recruitment and jobs | Welfare schemes | Scholarships | Admissions (school, college, university) | Competitive examinations | Agriculture and farmer support | Health and public welfare | District-level announcements |
|---|---|---|---|---|---|---|---|---|
| Official issuing authority | R | R | R | R | R | R | R | R |
| Original source URL on an official domain | R | R | R | R | R | R | R | R |
| Evidence record for the original notice or document | R | R | R | R | R | R | R | R |
| Reference, memo or advertisement number | D | D | D | D | D | D | D | D |
| Publication date of the notice | D | D | D | D | D | D | D | D |
| Application start date | D | D | D | D | D | D | D | D |
| Application end date, or the date of the event | R | D | R | R | R | D | D | D |
| Eligibility (who may apply or benefit) | R | R | R | R | R | R | D | D |
| Age criteria | D | D | D | D | D | D | D | O |
| Qualification required | R | D | R | R | R | D | D | O |
| Fees | D | D | D | D | D | D | D | O |
| Benefits or vacancies (posts, seats, amount, service) | D | R | R | D | D | R | R | D |
| How to apply, and the official application link or place | R | R | R | R | R | D | D | D |
| Later key dates (examination, interview, counselling, result) | D | O | D | D | D | O | O | O |
| Where it applies (state-wide, or named districts and blocks) | R | R | R | R | R | R | R | R |
| Correction or withdrawal information | D | D | D | D | D | D | D | D |
| Check for sensitive personal data in the document | R | R | R | R | R | R | R | R |
| Bengali, Hindi and English versions, each verified (section 14.4) | R | R | R | R | R | R | R | R |

Notes on particular rows:

- **Application end date.** For recruitment, scholarships, admissions and examinations a notice with no verifiable closing date or event date is not publishable, because the date is what a citizen acts on. For ongoing schemes and standing services the determination "not applicable: open-ended" is accepted and displayed as "No closing date stated; ongoing".
- **Language versions.** This row is not a field status. "R" here means that each of the three language versions must have the language status "verified" (section 14.4).
- **Evidence record.** Every version must be linked to a document record for what the verifier checked it against. The record takes one of three forms. Normally it is a **stored copy**: the file, or the stored official page where no file exists, held in R2 under its hash. Where a copy may not be kept (a domain at reuse level 0 in section 13.6, or a document withheld or deleted because it contains sensitive personal data), it is a **reference-only record**: the content hash computed at verification, the official URL and the time it was viewed, with no file retained. The third form is a **tombstone**, left by a permanent deletion (section 16.12). Like a reference-only record it has no file, but it records that a file existed and was deleted, and every backup checks that the key the file had holds only an empty deletion marker (section 17.8). Any of the three forms satisfies this row and step 4 of the publish function; a notice with no evidence record at all cannot be published.
- **Correction or withdrawal information.** The determination recorded in the version is the result of looking at verification time: either a linked corrigendum or cancellation, or "none found on the official source at verification". It is part of the version and does not change afterwards. Later looks are rechecks, and their results are stored as recheck records (section 14.8), not by changing the version's field statuses.
- **Last verified date.** This is not a field that a verifier fills in, so it is not in the matrix. The system sets it when a version is published and again whenever a recheck is recorded, and it is shown on every notice.
- **Check for sensitive personal data.** The verifier confirms that the stored document does not expose Aadhaar numbers, bank details or similar data of named individuals. Government lists sometimes do. Such a document is not stored for public access: the notice is published with facts and the official link only, and the file is handled under section 16.12. This extends requirement R10 from data the product asks for to data it might otherwise collect by accident.
- **Category-specific items.** Each category has a small set of further fields held in the per-version structured document (section 11.3), for example pay level for a post or the crop and season for an agricultural scheme. Their requirement levels are set with the schema and follow the same five statuses.

The matrix is a starting point. The founder may add categories, split them (for example central and state recruitment) or change a level. Each such change is a reviewed change to the rule set, not an edit made while verifying a notice.

**What is required before a notice can be published as verified.**

1. Every field marked **R** for its category has the status "verified".
2. Every field marked **D** has one of the three resolved statuses.
3. No R or D field is "missing" or "unverified".
4. Every optional field that is shown has the status "verified"; the others are omitted.
5. The checks of section 14.2 are complete, including the evidence link.
6. The language-readiness policy of section 14.4 is met: the Bengali, Hindi and English versions are each verified.

Conditions 1 to 5 make the version **source-verified**. Condition 6 is separate: it concerns the language versions, not the facts.

The publish function (section 14.3) checks conditions 1 to 3 and condition 6 from the stored statuses and the category's rule set, in the same transaction as the other checks. It can confirm that a determination was recorded. It cannot confirm that the determination is correct; that remains the verifier's responsibility.

**How incomplete notices are handled.**

| Situation | Handling |
|---|---|
| An R field cannot be verified because the source does not state it | Not publishable. The draft is held as "awaiting information" with a date to look again |
| A D field is not stated in the source | The verifier records "not stated in the source" with a note. Publishable; citizens see "Not stated in the official notice" |
| The source contradicts itself (for example two closing dates) | Not publishable until resolved from the source or a corrigendum. The draft records what was contradictory |
| The document cannot be read reliably | Not publishable. Held, or closed as "not publishable" |
| The closing date is near and the draft is still incomplete | Still not published. There is no public "unverified" listing. A link-only early alert without verified details was considered and is not proposed, because it would put unchecked items in front of citizens |
| The draft's own closing date passes before verification is complete | Closed automatically as "expired before verification". Never published. Kept internally under the retention rules of section 16.12 |
| A field is found to be wrong after publication | Correction as a new version (section 14.5), handled before any new notice (section 14.8) |

There is no "partially verified" state for citizens. A notice is either published as verified, with every R and D field resolved, or it is not visible.

### 14.8 Stage 1 operating limits and safe-operation rules

Stage 1 is run by one person who is also building the product. Every notice is found, typed, verified and re-checked by hand. This section sets limits that keep that workload within what one person can do accurately. **Every number here is an initial operating assumption [A].** None has been measured. They are to be replaced by measured figures after the first four weeks of real operation (decision D27).

**Working assumptions behind the limits.** [A]

| Assumption | Initial value |
|---|---|
| Time to create and source-verify one new notice by hand, with its text in one language | 25–40 minutes |
| Additional time to write and verify each further language version | 10–15 minutes |
| Time for one notice in all three languages, as the language-readiness policy requires (section 14.4) | 45–70 minutes |
| Time for one recheck of a published notice | 3–6 minutes |
| Time available for operations on a working day, alongside development | 3 hours |
| Share of that time reserved for corrections, takedowns and rechecks before anything new | At least 1 hour |

**Limits derived from them.** [A]

| Limit | Initial value | Reasoning |
|---|---|---|
| New notices published per working day | **2** | The two hours left after the reserved hour, divided by 45 to 70 minutes for a notice verified in all three languages. Version 0.4 gave 4, which assumed one language |
| New notices published per week | **10** | Five working days; no carry-over of unused allowance |
| Open published notices under active recheck | **80** | Roughly 11 to 16 rechecks a day at the cadences below, which is about one hour at the assumed time per recheck. At ten new notices a week this ceiling is approached slowly |
| Drafts waiting for verification, including those awaiting languages | **10** | About one week of publishing capacity |
| Official sources covered at the start | A short, named list | Expanded only after two consecutive weeks with no stop rule active |

These figures follow from requiring three verified languages before publication. If the founder approved the language exception described in section 14.4 (decision D36), an urgent notice could appear sooner, after about 30 minutes of work, but its two remaining language versions would still have to be written and verified within the time limit. The total work per notice is unchanged, so sustained throughput would stay near two notices a day. What the exception buys is earlier publication of urgent notices, not more notices. That trade is the founder's to make; it is not assumed here.

Corrections, withdrawals and takedowns are never counted against a limit. The limits are recomputed from measured times: daily limit = minutes available ÷ measured minutes per notice.

**Priority when more arrives than can be handled.** Work is taken in this order, and a lower class is not started while a higher one is waiting.

1. Takedowns for personal or sensitive data, which are done the same day (section 16.12); and corrections, withdrawals and deadline changes to notices already published, including corrections requested by an issuing body (section 13.6) and the correction of a language version that has been withheld (section 14.4).
2. Other takedown requests from issuing bodies and rights holders, within two working days.
3. Rechecks that are due or overdue.
4. New notices in high-impact categories (recruitment, examinations, admissions, scholarships), nearest closing date first, provided enough time remains for a citizen to act.
5. Other new notices, nearest closing date first.

Under the language-readiness policy a notice is not published until all three language versions are verified, so there is no separate class for "remaining languages". If the exception of decision D36 were approved, overdue language versions of published notices would belong to class 1.

A new notice whose closing date is too near to be useful (proposed: less than 48 hours away) is not published; it is closed as "too late to publish". [A]

**Notices that have not completed verification.** They are never visible to citizens in any form. They stay as drafts, are counted against the draft limit, and are closed unpublished when their closing date passes (section 14.7).

**When required information is missing.** Section 14.7 applies: an unresolved R or D field blocks publication. The draft is held with a look-again date, or closed.

**How often published notices are rechecked.** [A] A recheck means opening the official source, confirming that the notice is still there, that no corrigendum, extension or cancellation has appeared, and that the dates are unchanged. The outcome is either "rechecked, no change", which updates the last verified date, or the start of a correction.

| Notice | Recheck cadence |
|---|---|
| Open, with a closing date, in recruitment, examinations, admissions or scholarships | Every 7 days; again 3 days before the closing date; again on the closing date |
| Open, with a closing date, in other categories | Every 14 days; again 3 days before the closing date |
| Ongoing, with no closing date | Every 30 days |
| Closed | Once, within 7 days after closing, to catch a late extension; then none |
| Withdrawn | None |

The dashboard keeps a recheck queue ordered by due date. In Stage 2, automated change detection (section 13) assists these rechecks; it does not replace the recorded human confirmation until its accuracy has been measured.

**How stale, expired, withdrawn and corrected notices are displayed.** The last verified date is shown on every notice in every state.

| State | Condition | What the citizen sees |
|---|---|---|
| Current | Rechecked within its cadence | The notice, with "Last verified on (date)" |
| Stale | Recheck overdue by more than 3 days [A] | An amber banner: "Not re-checked since (date). Confirm on the official site before acting." Set automatically; no human action is needed |
| Closed | Closing date has passed | Labelled "Closed on (date)". Removed from the default feed. Kept for reference. Reminders stop |
| Withdrawn by the authority | Withdrawal published | A clear "Withdrawn by (authority) on (date)" label with the reason and a link to the cancellation. It stays visible, so that people who saw it learn that it was withdrawn. Removed from the default feed. An inbox entry for those who bookmarked it |
| Updated by the authority | A new version after a corrigendum or extension | "Updated on (date)" with the change note; earlier versions on request |
| Corrected by Bharat Notice | A new version fixing Bharat Notice's own error | "Correction by Bharat Notice on (date)" with what was wrong |
| Taken down | Public access removed (section 16.12) | "This notice is no longer available here", with the official link where appropriate |
| Not maintained | The operator has been inactive (below) | A banner on the notice and on the home screen |

Local reminders cannot be recalled or reworded from the server once scheduled. Their text therefore never asserts that a notice is still valid: it names the notice, gives the date as last verified, and says "confirm on the official site".

**When the founder is unavailable.** The system records the time of the last operator action (a publication, recheck, correction or sign-in to the dashboard) and exposes it to the app with the configuration it already fetches. The effects are automatic. [A]

| Time since the last operator action | Automatic effect |
|---|---|
| More than 3 days | The app shows "Bharat Notice was last updated on (date)" on the home screen |
| More than 7 days | The feed is labelled "Updates paused". Every open notice shows the "confirm on the official site" warning, whatever its own recheck date |
| More than 30 days | Every open notice is shown as "not currently maintained" |

Nothing is deleted or unpublished automatically. For a planned absence the founder sets a pause with dates, and the banner appears at once. Whether a trusted second person is given a limited caretaker permission, able only to set the pause banner, is the founder's choice (D27). In Stage 2, automated collection may keep filling the draft queue during an absence, but nothing is published and no push is sent, because both need a human.

**Stop rules.** When a backlog passes a safe limit, some operations stop until it is cleared. The rules put the accuracy of what is already published ahead of publishing more. [A]

| # | Condition | What stops |
|---|---|---|
| S1 | A correction, withdrawal or change confirmation for a published notice has been waiting more than 24 hours, including the correction of a withheld language version | Publishing new notices |
| S2 | A takedown for personal or sensitive data was not done on the day it was found, or any other takedown request has been waiting more than 2 working days | Publishing new notices |
| S3 | Overdue rechecks exceed 10 % of open notices, or any recheck in a high-impact category is overdue by more than 3 days | Publishing new notices; adding sources |
| S4 | The daily or weekly limit on new notices is reached | Publishing new notices until the next day or week |
| S5 | The limit on open published notices is reached | Publishing new notices, except to replace notices that have closed |
| S6 | Drafts waiting for verification exceed the limit | Intake: no new sources or categories. In Stage 2, automated collection is paused for all but priority sources and AI drafting of new items stops. The oldest low-priority drafts are closed as "not covered" |
| S7 | No complete backup set exists within the schedule of section 17.8 | Publishing new notices; migrations |
| S8 | A register event has been not in force for more than 15 minutes; or a register check reports a mismatch, a hole or a copy that is behind; or the register gate is closed (section 16.13); or the scheduled lock check finds a lock rule that differs from its fixed file, or has not completed a run for 15 minutes (section 17.10) | Publishing new notices; permanent deletions |
| S9 | An operation in the journal needs review: a migration whose lease expired without release; or a deletion or backup destruction that has been open for more than one hour without completing, whoever is carrying it out (section 17.10) | Backups, migrations and other deletions are refused by the lease itself; publishing new notices also stops until the operation is resumed or closed |

Operations that never stop for a workload reason: corrections, withdrawals, takedowns and rechecks. A takedown can be delayed by one thing only, the register witness being unreachable, and the emergency withhold list exists for that case (section 16.13). Backups never stop for a workload reason; the exceptions are S9, where the lease deliberately keeps a backup from running across an unfinished deletion, and a closed public-access switch (section 16.13), during which no backup, deletion or migration is started. Also stopped whenever any rule is active: expansion to new categories or districts, and announcements.

The API computes these conditions from the database and refuses the stopped operations; the dashboard shows which rule is active and why. Because there is only one operator, an Owner override exists for the stopped operations. It needs a typed reason, is written to the audit log, and is shown on the dashboard until the rule clears. It cannot open the register gate or the public-access switch, which are not stop rules (section 16.13). The rules are a guard against drifting into an unsafe backlog; they are not a control against the operator.

**Validating the assumptions.** The dashboard records when a draft is opened and when it is published or rechecked. After four weeks the measured times replace the assumptions in the first table, the limits are recomputed, and the founder confirms or changes them (D27). Stage 2 automation is expected to reduce the time per notice; the limits change only after that reduction has been measured, not because it is expected.

---

## 15. Notification architecture

**Status: proposed.** Everything in this section is a proposal for the founder's review. Nothing in it is approved, including any technology, vendor or provider it names (section 1.4).

### 15.1 Notification types

| Type | Stage | Trigger | Transport | Targeting | Needs server state about the user? |
|---|---|---|---|---|---|
| **Deadline reminder** | 1 | A bookmarked notice approaches a date | Local scheduled notification | The device itself | No |
| **In-app alert** | 1 | A bookmarked notice has a newer version at sync; in Stage 2 also a received push | Local inbox in the app | — | No |
| **Tracked-notice change** | 2 | A verified high-impact change is published | FCM to device tokens | Installations tracking that notice | Yes: anonymous installation, token, tracked list |
| **New notice in a category** | 2 | A notice is published | FCM topic | Devices subscribed to the category-and-language topic | No: the device subscribes itself |
| **Announcement** | 2 | An Owner sends manually | FCM topic | Devices subscribed to the announcement topic for their language, which is part of the category-alerts opt-in | No |

Stage 1 therefore delivers reminders and change awareness with no push infrastructure. Push delivery is added in Stage 2 and is never guaranteed (section 15.7).

### 15.2 Push delivery path (Stage 2)

1. Publishing a notice or confirming a change writes **outbox rows in the same database transaction** as the publication, inside the publish function. A notification cannot be queued for something that failed to publish, and a published change cannot silently lose its outbox entry.
2. A Worker Cron Trigger runs the **dispatcher** every few minutes. It claims a batch of pending rows, sends each to FCM, and records the outcome.
3. Temporary failures are retried with increasing delay up to a limit, then marked failed and shown on the health screen.
4. FCM responses that say a token is no longer registered cause that token to be deleted.
5. Each outbox row has a deduplication key (notice, version, event type, target) so that a retry or a double publish cannot notify twice.
6. Push text is written per language at publish time and reviewed by the verifier along with the notice. A push message carries only a short title, a short body and the notice identifier.

Section 15.7 specifies states, retries, token removal and duplicate prevention in detail.

Expected delay from publish to phone, when the push is delivered at all: one to five minutes. [A] FCM accepting a message is not the same as the phone receiving it. This is stated honestly in the product.

### 15.3 In-app notifications (Stage 1)

The Alerts tab is an inbox stored on the device. In Stage 1 it is filled by a comparison performed at each sync between the app's bookmarked notices and their current versions on the server. In Stage 2 received push messages also add entries, and the same comparison removes any gap. A user who has denied notification permission, or whose phone dropped a push, therefore still sees every change the next time the app is opened. The server never keeps a per-user inbox.

### 15.4 Local deadline reminders (Stage 1)

- Scheduled by the app when a notice is bookmarked; default offsets proposed are 7 days, 3 days and 1 day before a closing date, adjustable by the user. [A]
- Inexact timing (section 8.7); needs no network; expected to survive a restart, which is tested on a device. [T]
- Rescheduled whenever the notice's dates change in the local copy, and cancelled when the notice is closed, withdrawn or taken down in the local copy.
- A scheduled reminder cannot be recalled or reworded from the server. Its text therefore never claims that the notice is still valid: it names the notice, gives the date as last verified, and says "confirm on the official site" (section 14.8).
- A server-sent "closing tomorrow" push for tracked notices is a possible backup if device testing shows local reminders to be unreliable on common phones. It is not planned in either stage, because it would duplicate reminders on phones where local scheduling works. [T]

### 15.5 Consent and preferences

- **Opt-in by action.** Nothing is shown until the user grants Android notification permission, which is requested in context: in Stage 1, when the first reminder is set. In Stage 2, category alerts and tracked-notice alerts are two further opt-ins, each off by default and each separate from the other. Only the tracked-notice opt-in creates an installation record.
- **Granular control.** Android notification channels let users silence one kind in system settings. Stage 1 creates one channel, for deadline reminders. Stage 2 adds channels for new notices, changes to tracked notices and announcements. In-app settings mirror the channels that exist in that stage and, in Stage 2, add category choices and quiet hours.
- **Local first.** In Stage 1 every preference stays on the device and the server holds nothing about the user. In Stage 2, category choices still stay on the device and are expressed as topic subscriptions made by the device; the server stores only what tracked-notice alerts need: the push token, the interface language used for its messages, and the list of tracked notices for an anonymous installation.
- **Withdrawal is as easy as consent.** Each feature has its own switch and a master switch turns everything off. Switching category alerts off unsubscribes the phone from all topics. Switching tracked-notice alerts off deletes the server-side installation with its token and tracked list (sections 10.10 and 15.7).
- **No marketing.** Notifications are limited to notices and service information. This is a product rule that keeps the app within the user's expectations and Play policy.

### 15.6 Future SMS and WhatsApp

Deferred: not in Stage 1 or Stage 2. The design leaves room for them without rework:

- The outbox has a channel field. A new channel is a new sender implementation and new preference flags.
- Both channels require a **phone number**, which is personal data the MVP does not hold. Collecting it requires explicit, separate consent and brings the Digital Personal Data Protection obligations fully into play (section 16.8).
- **SMS** in India requires registration as a Principal Entity with a telecom operator's DLT platform, plus registered sender headers and content templates, before any commercial message can be sent. [V][LAW-4] Each message has a cost.
- **WhatsApp Business Platform** charges per message. Meta's India rate card effective 1 October 2026 lists utility messages at about ₹0.115 and marketing messages at about ₹0.863 each. [V][LAW-5] At 10,000 tracked-notice alerts a month, utility messages would cost about ₹1,150, before any provider fee.
- Recommendation: do not add either channel until push and local reminders have been shown to be insufficient for a measurable group of users.

### 15.7 Notification security and lifecycle (Stage 2)

**Push delivery is not guaranteed.** FCM delivers on a best-effort basis. A message can be delayed or dropped by the network, by the phone's battery management, by an expired token or because the user has disabled notifications. No part of the product may depend on a push arriving. Local reminders and the in-app inbox exist for that reason.

**Who can subscribe and unsubscribe.**

| Kind | Who controls it | How |
|---|---|---|
| Category topics | Only the device, for itself | The app calls `subscribeToTopicAsync` or `unsubscribeFromTopicAsync`, which act on its own app instance. [V][EXPO-4][EXPO-20] The Bharat Notice API has no endpoint that subscribes a token to a topic and never receives the token for this purpose, so nobody can subscribe someone else's device (section 8.11) |
| Tracked-notice alerts | Only the holder of an installation's secret | Authenticated "my tracked notices" endpoints (section 10.10) |
| Sending to any topic or token | Only the server | Requires the project's FCM service-account credential, held as a Worker secret and limited to the messaging permission [A] |

Topics carry only information that is already public (a published notice). Any installed copy of the app can subscribe to any topic, which is acceptable for that reason. A leaked FCM credential would let an attacker message every user; it is therefore treated as one of the most sensitive secrets in the system.

**Category and language preferences.**

- Category choices are stored on the device and are not sent to the API. The interface language is sent to the API only as part of a tracked-notice installation, so that its messages are in the right language; a phone that uses category alerts alone sends nothing.
- Topic names come from a fixed list published by the API with the taxonomy. Category topics have the form `<environment>.cat.<category>.<language>`. There is one announcement topic per language, `<environment>.announce.<language>`. The app subscribes only to names on that list.
- Announcements have no opt-in of their own. Turning on category alerts subscribes the phone to the announcement topic for its language as well, with a sub-switch to leave it out. A phone that has not turned on category alerts receives no announcements, which keeps the number of opt-ins at two and is consistent with decision D26.
- When the user changes language, the app unsubscribes from the old-language topics and subscribes to the new ones.
- FCM offers the app no way to list its current subscriptions [V][FCM-6], so the app keeps its own record and reconciles on start: it computes the set it should have, and subscribes or unsubscribes to match. The Firebase client persists each operation and retries it until it succeeds [V][FCM-7], and repeating an operation is harmless. [A]
- Category alerts need no installation and no call to a Bharat Notice write endpoint. They can be on while tracked-notice alerts are off, and the reverse.
- The number of topics is small (categories × three languages), far below FCM's limit of 2,000 per app instance. [V][FCM-3]

**How tracked-notice alerts are authorised.**

1. Only a published notice can be tracked. A request for an unknown or unpublished identifier is refused.
2. Only the installation that presents its own secret can add or remove its tracked notices or set its push token.
3. An alert is created only inside the publish function (section 14.3), as outbox rows written in the same transaction as the verified change. There is no API call that sends an arbitrary message to a tracked audience.
4. Manual announcements are a separate, audited admin action restricted to the Owner role.
5. The payload contains the notice identifier and a short public text. It never contains anything about the recipient.

**Outbox states and retries.**

| State | Meaning | Next |
|---|---|---|
| Pending | Waiting to be sent, not before its scheduled time | Claimed by the dispatcher |
| Sending | Claimed with a lease that expires | Sent, or back to Pending if the lease expires |
| Sent | FCM accepted the message | Final. Acceptance by FCM is not delivery to the phone |
| Retry | A temporary failure | Pending again after a delay |
| Failed | Permanent failure or retry limit reached | Final; shown on the health screen |
| Expired | Too old to be useful | Final; not sent |

- Temporary failures are retried with increasing delays, proposed as 1 minute, 5 minutes, 30 minutes, 2 hours and 6 hours, honouring any retry-after value FCM returns. FCM's documented responses and the action for each: [V][FCM-9]

| FCM response | Meaning | Action |
|---|---|---|
| `UNAVAILABLE` (503) | Server overloaded | Retry with back-off; honour `Retry-After` |
| `INTERNAL` (500) | Server error | Retry with back-off |
| `QUOTA_EXCEEDED` (429) | Rate limit | Retry with back-off of at least one minute |
| `UNREGISTERED` (404) | The app instance no longer exists | Delete the token; mark the row failed |
| `SENDER_ID_MISMATCH` (403) | The token belongs to another sender | Delete the token; log a configuration alert |
| `INVALID_ARGUMENT` (400) | Bad request, which can be the payload and not the token | Do not retry and do not delete the token automatically; mark failed and alert, because it usually means a bug in the message |

- A change alert that is still unsent after 24 hours, or after the notice's deadline, is marked expired instead of being delivered late. The message also carries a time-to-live of at most 24 hours so that FCM does not deliver it after that point; FCM's default would otherwise be four weeks. [V][FCM-11]
- The dispatcher processes a bounded batch per run so that one run cannot exceed Worker limits.

**How invalid FCM tokens are removed.**

- If FCM answers a send with `UNREGISTERED`, the token is deleted immediately. [V][FCM-9]
- If FCM answers with `SENDER_ID_MISMATCH`, the token is deleted and the event is logged, because it indicates a configuration error. An `INVALID_ARGUMENT` response does not delete the token by itself, because FCM also returns it for a faulty payload. [V][FCM-9]
- FCM treats a registration that has been inactive for 270 days as expired and advises treating tokens as stale well before that. [V][FCM-10] The app therefore re-registers its token at least once a month when it is opened, the server stores the time of the last registration, and housekeeping deletes tokens not refreshed for 270 days at the latest (the exact age is part of decision D22).
- The app re-registers its token at start if it has changed, so a wrongly deleted token is restored the next time the app is opened.
- These rules concern only tokens held for tracked-notice alerts. The server holds no token for a phone that uses category alerts alone.

**How duplicates are prevented.**

| Mechanism | Prevents |
|---|---|
| Unique deduplication key on outbox rows (notice, version, event type, target) | Two rows for the same event, from a retry or a double click on publish |
| Leased claim of outbox rows | Two dispatcher runs sending the same row |
| Change alerts go only to trackers, and "new notice" alerts go only to topics | The same event arriving by both routes |
| An Android notification tag derived from the notice and event | A second copy stacking on the phone: it replaces the first. [V][FCM-15] FCM collapse keys are not used, because FCM keeps at most four different collapsible messages per device, and a phone that was offline while five notices changed could lose one. [V][FCM-12] |
| The app records the event identifier of every inbox entry | The same event appearing twice in the inbox, whether it came by push or by sync |

Delivery is "at least once". If a send succeeds and the Worker fails before recording it, the row is sent again. The last three mechanisms make that harmless to the user.

**How users disable notifications.**

| Action | Effect |
|---|---|
| Android system settings: turn off the app's notifications or one channel | Immediate, enforced by Android. The app detects it at next start and stops prompting |
| In-app switch for deadline reminders (Stage 1 onwards) | Cancels the scheduled local reminders. Nothing on any server changes, because nothing is there |
| In-app switch for category alerts (Stage 2) | The phone unsubscribes from every category topic. No Bharat Notice endpoint is called |
| In-app switch for tracked-notice alerts (Stage 2) | The server-side installation is deleted with its push token and tracked list |
| In-app master switch off | All of the above together |
| "Delete my data from the server" | The same server-side deletion, offered as an explicit privacy action (section 10.10) |
| Uninstalling the app | Nothing reaches the server directly; the token is removed when FCM reports it unregistered |

Turning notifications off never removes bookmarks or the in-app inbox.

**How the in-app inbox recovers missed pushes.**

1. At every sync the app asks the public API for notices changed since its last successful sync, including each notice's current version number and public change note.
2. For each bookmarked or tracked notice whose version is newer than the one stored locally, the app creates an inbox entry from the change note, updates the local copy and reschedules reminders.
3. If a push for the same event already created an entry, the event identifier matches and no second entry is added.

This uses only the public read API. By design it needs no notification permission and no installation, and it is the Stage 1 mechanism. It does not depend on background execution: it runs when the user opens the app.

### 15.8 Stage summary: prompts, tokens, endpoints and storage

This table is the reference for what exists in each stage. Anything not listed for a stage does not exist in it.

| | Stage 1: reminders and inbox | Stage 2a: category alerts | Stage 2a: tracked-notice alerts |
|---|---|---|---|
| What the user gets | Local deadline reminders for bookmarks; an inbox of changes found at sync | A push when a new notice is published in a chosen category, and occasional service announcements | A push when a tracked notice has a verified high-impact change |
| How it is turned on | Bookmarking a notice with reminders | A category-alerts setting, off by default | A per-bookmark "alert me about changes" switch, off by default |
| Android permission prompt | `POST_NOTIFICATIONS`, asked at the first reminder | The same permission, asked only if not already granted | The same permission, asked only if not already granted |
| Firebase in the build | None | Yes | Yes |
| FCM registration token | None; cannot be created | Exists on the phone and at Google; **never sent to the Bharat Notice server** | Exists, and is sent to the Bharat Notice server |
| Topic subscriptions | None | Made by the phone itself; known to Google only | Not used |
| Bharat Notice endpoints used | Public read endpoints only | Public read endpoints only (the topic list comes with the taxonomy) | Installation endpoints: register, set push token, add and remove tracked notice, rotate, delete |
| Server-side citizen records (short-lived request logs aside) | **None** | **None** | Anonymous installation, push token, interface language, tracked notice identifiers |
| Device storage | Bookmarks, reminder settings and inbox in SQLite; reminders scheduled with Android | Chosen categories and applied topics in SQLite | Installation credential in secure storage; alert flag on the bookmark |
| Server component that sends | None | Outbox row for the topic, sent by the dispatcher | Outbox rows per installation, sent by the dispatcher |
| Notification channels created | Deadline reminders | New notices; announcements | Changes to tracked notices |
| Settings shown in the app | Reminders on or off, reminder timing, language | Adds category alerts and categories | Adds change alerts and "delete my data from the server" |
| How it is turned off | Remove the bookmark or switch reminders off | Switch off: the phone unsubscribes from all topics | Switch off: the installation, token and tracked list are deleted |
| Works without network | Yes | No | No |
| Delivery guaranteed | Timing is approximate (inexact alarms) | No | No |

Rules that follow from the table:

1. Stage 1 builds have no Firebase configuration, request no token, call no installation endpoint and create no server-side record. The inbox and reminders are designed to work entirely from the public read API and local storage; that a build without Firebase behaves this way is confirmed by the Stage 1 check in section 8.11. [T]
2. Category alerts and tracked-notice alerts are independent. Either can be on without the other. Turning on category alerts never creates an installation.
3. A "new notice" event goes only to topics. A "tracked notice changed" event goes only to installations tracking that notice. No event is sent by both routes.
4. Google's FCM service holds the registration token and topic subscriptions for any phone that uses a Stage 2 push feature. This is disclosed in the privacy notice and listed in section 16.8.

---

## 16. Security and privacy

**Status: proposed.** Everything in this section is a proposal for the founder's review. Nothing in it is approved, including any technology, vendor or provider it names (section 1.4).

### 16.1 Admin role-based access

- Identity by Cloudflare Access; authorisation by role in the application (section 9.2). Access is checked on every request, in the service layer.
- Least privilege is repeated at the database:

| Database role | Used by | Stage | Permissions |
|---|---|---|---|
| Neon administrative role | Developer, manually and rarely | 1 | Created by Neon with the project and a member of `neon_superuser`. Used only to run the roles script and to prepare a restore. Never used by a service or for migrations |
| `migrator` | Developer, manually | 1 | Owns every table and function, including the publish function. Applies reviewed migrations. Credential kept offline; never used by a running service |
| `api` | API Worker through Hyperdrive | 1 | Read and write drafts and reference data; insert verification records and audit rows; execute the publish, correct and withdraw functions, and the register functions of section 16.13 (record, mark copied, enforce) for takedowns and language withholding. **No direct write** to publication state; no update or delete on immutable rows; no schema changes |
| `backup` | The founder's backup script; from increment 2f, the backup job | 1 | `SELECT` on every table and sequence in the application schemas, with the `CONNECT` and `USAGE` needed to reach them, and `EXECUTE` on the four lease functions of section 17.10. No other privilege. Defined in full in section 17.8 |
| `processor` | Processor | 2 | The pipeline tables exactly as listed in section 14.3: read on sources; read, insert and update on jobs, discovered items, source checks, extraction results, AI runs, change events and the run lease; insert on document metadata and review tasks; update of collection state on host limit rows. **No privilege** on publication state, verification records, notification tables, citizen tables or the audit log, and no right to execute the publish function |

The four roles other than Neon's own administrative role are created with SQL so that none belongs to `neon_superuser` (section 14.3). There is no general-purpose read-only role: the `readonly` role mentioned in version 0.2 is replaced by `backup`, and occasional analysis by the developer is done against a restored copy or a branch, not with a standing credential.

Section 14.3 gives the full enforcement design and states which guarantees PostgreSQL provides and which the API provides.

- Admin sessions are short-lived and bound to the identity provider's multi-factor authentication.
- Removing an admin is one change in Access and one in the role table.

### 16.2 API security

- HTTPS only, enforced at the edge. HSTS on all hostnames.
- Public content endpoints are read-only and return only published data. Unpublished identifiers return "not found", not "forbidden". In Stage 1 the public API has no write endpoint at all; Stage 2 adds only the installation's own endpoints (section 10.10).
- Admin and public surfaces are on different hostnames; the Worker refuses admin routes on the public hostname.
- Strict CORS: the public API is not intended for browsers; the admin API is same-origin.
- Security headers on the dashboard: Content Security Policy, frame restrictions, no MIME sniffing.
- No secrets are embedded in the Android app. Anything in the app is assumed public.
- Dependencies are pinned and updated deliberately; automated vulnerability alerts are enabled on the repository.

### 16.3 Rate limiting and abuse

- **Stage 1.** The public API has no write endpoints, so there is nothing for an anonymous caller to create or change. One Cloudflare WAF rate-limiting rule (the Free plan allows one) is a coarse outer limit on the API hostname. [V][CF-30] Edge caching absorbs read bursts and scraping of public data.
- **Stage 2.** Per-installation and per-address limits on write endpoints using the Workers rate-limiting binding. Its counters are per location and eventually consistent, so limits are approximate. [V][CF-29] Installation registration is throttled per address, because it is the only unauthenticated write. Section 10.10 lists the full set of abuse controls.
- App attestation (Play Integrity) is a later option if fake installations become a problem. [A]

### 16.4 Input validation

- Every request body, query and path parameter is validated against a schema at the edge of the API. Unknown fields are rejected.
- All SQL is parameterised through the query builder.
- Text shown in the app or dashboard is rendered as text, never as HTML. Notice content is stored as structured data and plain text or a restricted Markdown subset.
- URLs entered by admins are validated; only `https` links to an allow-list of official domains are accepted as source links without an explicit override, which is audit-logged.
- The processor fetches only hosts that belong to registered sources. It does not follow redirects to private or internal address ranges.

### 16.5 File upload validation

Following the OWASP File Upload guidance: [V][SEC-1]

- Allow-list of types: PDF, JPEG, PNG. Type is determined from the file's signature and by parsing, not from the name or declared content type.
- Maximum size (proposed 25 MB) and maximum page count. [A]
- Stored under a hash-derived key; the original filename is kept only as metadata and never used in a path.
- Stored in R2, never on a web-server file system.
- Served with `Content-Disposition`, a fixed safe content type and `nosniff`.

### 16.6 Malware and malicious-document risks

Collected and uploaded documents are untrusted input, even from government sites, which are sometimes compromised.

| Risk | Mitigation |
|---|---|
| A crafted file exploits the PDF parser or OCR engine | Parsing runs in a separate, resource-limited subprocess inside a non-root container with a read-only file system and a time limit. The container holds only the credentials the processor role needs. Parser libraries are kept current (Tesseract 5.5.4 alone fixed 17 security advisories). [V][OCR-1] |
| Decompression bombs and enormous pages | Limits on file size, page count, page dimensions and rendered pixel count |
| Active content in PDFs (scripts, launch actions, embedded files) | Never executed by the pipeline. The dashboard displays rendered page images by default. |
| Redistributing a malicious original to citizens | The app links to the official source first. Under the proposed option of decision D13, an archived copy is offered as a secondary download where the domain's reuse level allows. A rasterised "safe copy" (page images only) is a later option. [A] |
| **Prompt injection**: document text that tries to instruct the AI model | The model is given no tools and no ability to act. Its output must fit a fixed schema, is validated in code, must cite snippets that exist in the source text, and is reviewed by a human. |

Antivirus scanning with ClamAV needs at least 3 GiB of memory, which is more than the processor is sized for; it is not included in the MVP. [V][SEC-2] VirusTotal's public API may not be used in commercial products. [V][SEC-3] Both can be revisited.

### 16.7 Secrets and encryption

- **Secrets** live in each platform's secret store: Wrangler secrets for the Worker, Google Secret Manager for the processor, and a local untracked file for development. In Stage 1 the Worker's secrets include a read-only storage credential for the lock check; as documented, that permission can view bucket configuration and can also read objects in every bucket of the account (section 17.10). They also include the key with which the API writes to the register witness in its separate account, which is limited to objects in that one bucket, and a read-only credential for that account (section 16.13). No service holds a credential that can change bucket configuration. One is created by the Owner for each deletion session and deleted at its end. Nothing secret is committed to the repository. A pre-commit secret scan is recommended. [A]
- Separate secrets per environment. The production database password, R2 keys, FCM service-account key and AI key are each scoped to the minimum permission and rotated on a schedule and after any suspected exposure.
- The Android upload key is backed up offline; Play App Signing holds the app signing key. [A]
- **In transit:** TLS for every connection, including database and R2.
- **At rest:** provider-managed encryption on Neon and R2. [A] Installation secrets and session tokens are stored only as hashes in the database. Push tokens are stored as received.
- **Backups:** every database dump is encrypted with a public key before it leaves the machine that made it; the private key is kept offline (section 17.8).
- **On the device:** credentials in Keystore-backed secure storage; cached notice content is public information and is not encrypted.

### 16.8 Personal data minimisation

**Data inventory (proposed).** In Stage 1 the server holds no data about any citizen apart from short-lived request logs.

| Data | Stage | Purpose | Where | Retention |
|---|---|---|---|---|
| IP address | 1 | Abuse prevention, platform logs | Cloudflare logs | 3–7 days [V][CF-32] |
| Bookmarks, reminders, interests, category and language choices, inbox | 1 | Personalise the app | **Device only** | User-controlled |
| Random installation identifier and hash of its secret | 2 | Associate a token and tracked list with an install | Server | Deleted on request, after 12 months without contact (proposed), or as in section 10.10 |
| FCM device token | 2 | Deliver push messages | Server | Deleted when invalid, stale, replaced, on opt-out, or with the installation |
| Interface language | 2 | Choose message language | Server and device | With the installation |
| Tracked notice identifiers | 2 | Target change alerts | Server and device | Until untracked, or with the installation |
| FCM registration token and category-topic subscriptions | 2 | Deliver category alerts | The device and **Google's FCM service**. Not the Bharat Notice server, unless the user also turns on tracked-notice alerts | Until the user turns category alerts off, or FCM expires the registration. Whether a token exists before any opt-in depends on decision D26 |
| Google account identifier, email, name (only if a user signs in) | Deferred | Cross-device restore | Server | Until account deletion |

Section 10.10 gives the full retention and deletion rules for Stage 2 data, including how deletions relate to backups.

**Never collected:** Aadhaar or other government identifiers, bank or payment details, passwords, OTPs, phone number (in either stage), precise location, contacts, advertising identifier, date of birth, caste or income data. Eligibility filtering happens on the device against preferences that stay on the device.

**Personal data inside government documents.** The product does not ask anyone for such data, but an official document can contain it: lists of named beneficiaries or candidates sometimes carry identity numbers or bank details. Every verification therefore includes a check for sensitive personal data (section 14.7). A document that fails it is not stored for public access, and if one is found after publication it is taken down the same day and then permanently deleted (section 16.12).

**Analytics.** No third-party analytics or advertising SDK in the MVP. Aggregate, non-identifying counts (for example notice views) can be derived from server request counts.

**Indian data-protection law.** The Digital Personal Data Protection Rules were notified in November 2025. Most operative rules, including notice, security safeguards, breach reporting and children's data, come into force eighteen months later, about May 2027. [V][LAW-1][LAW-2] Obligations include a plain-language notice, published contact details for data questions, a grievance process, breach intimation to affected users without delay and a detailed report to the Board within seventy-two hours, and verifiable parental consent for children's personal data. [V][LAW-3] Part of the audience (scholarship and admission seekers) is under eighteen. The anonymous-by-default design reduces exposure, but whether an installation identifier and push token count as personal data, and what the children's-data rule requires in practice, need legal advice before launch (D14). This document is not legal advice.

### 16.9 Non-affiliation and source transparency

- Store listing, onboarding, About screen and every notice state that Bharat Notice is independent and not a government service, and link to the official source. [V][PLAY-5]
- The app does not use government emblems, logos or look-alike names. The Government Open Data Licence expressly excludes official symbols. [V][LAW-7]
- **Copyright position is unsettled and needs legal review (D14).** Section 52(1)(q) of the Copyright Act permits reproduction of matter published in the Official Gazette, certain reports, and judgments; ordinary notices and advertisements that were not gazetted are not listed there. [V][LAW-6] The architecture limits exposure by publishing summaries written in the platform's own words, verified facts and a link, with the archived original kept primarily as evidence. Obeying `robots.txt` does not by itself establish permission to collect or republish. Reuse is governed by a recorded policy for each domain, with a takedown procedure (section 13.6). Whether archived originals are offered to citizens for download is decision D13, and the default for domains with unclear terms is decision D23.

### 16.10 Audit logs

- Every administrative action writes an audit row: who, when, what action, which entity, before and after values, and the request identifier.
- The audit table is insert-only for the API role. No role used by a running service can update or delete it; privileges and a trigger both enforce this (section 14.3). The audit row for a publication is written by the publish function in the same transaction.
- Publishing, correcting, withdrawing, sending notifications, changing roles and overriding a validation are always audited.
- Reads of sensitive screens (user data, if any) are audited once accounts exist.
- The audit log is included in backups and is not pruned. Individual values in it can be redacted only under the permanent-deletion procedure of section 16.12, which leaves the row in place.

### 16.11 Reliability items covered elsewhere

| Item | Section |
|---|---|
| Database backups, failure recovery | 17.8, 17.9, 20 |
| Source availability failures and access-denied handling | 13.4, 13.6, 20 |
| Duplicate detection | 12.2, 20 |
| Incorrect AI extraction | 12.2 (step 6), 14, 22 |
| Human approval requirements and their enforcement | 14.2, 14.3 |
| Category-specific verification requirements and field statuses | 14.7 |
| Operating limits, rechecks, staleness and stop rules | 14.8 |
| Retention, takedown and permanent deletion | 16.12 |
| The takedown and deletion register, its independent copy and the recovery hold | 16.13 |
| Backup procedure, its prototype test and its acceptance test | 17.8 |
| Coordination of backups, deletions and migrations | 17.10 |
| Language readiness and language verification | 14.4 |
| Installation credentials and cross-installation isolation | 10.10 |
| Notification security and lifecycle | 15.7 |

### 16.12 Retention, correction, takedown and permanent deletion

Earlier sections describe original files and published versions as immutable. Content must nevertheless sometimes be corrected, hidden or removed: when a department asks, when a document turns out to contain personal or sensitive information, when a file was uploaded by mistake, or when the law requires deletion. This section resolves that tension. It is a proposal (decision D29) and its timings and wording are subject to the legal review (D14). It applies from Stage 1.

**What "immutable" means here, and its limits.**

| It means | It does not mean |
|---|---|
| None of the services that handle requests, documents or backups (`api`, `processor`, `backup`) can change or delete a stored original, a published version, a verification record or an audit row (section 14.3) | That nothing can ever be removed |
| An object in R2 is never overwritten by a running service: its key is the hash of its content, and uploads are create-only | That the founder cannot remove its content. A permanent deletion replaces the content with an empty deletion marker under the same key (section 17.10) |
| The bucket lock makes R2 refuse a delete request. [V][CF-19][CF-41] That is expected to include one from the Worker, whose storage binding would otherwise permit deletion [V][CF-44]; the refusal is documented for the S3 interface, and its form through the Workers interface is to be confirmed [T] | A compliance-grade lock. R2 has no per-object lock and documents no compliance mode. [V][CF-18][CF-19] A lock rule can be removed by someone with rights to edit the bucket's configuration; the documentation describes how and states no restriction, but does not say so in one sentence [A] |
| History is not rewritten silently | That history is never altered. Permanent deletion can alter it; when it does, a tombstone and a register entry say so |

Immutability is therefore a control against accident, faulty code and quiet rewriting. Removal remains possible, but only when a person has decided it and recorded it with a credential that no running service holds. The removal in cloud storage is then carried out by the Owner, by hand, with a credential created for that session, following the procedure of section 17.10. That procedure is a human control. It is not fencing, and it is not free of risk; section 17.10 says what can still go wrong.

**Four procedures.**

| Procedure | Used when | Public access | Stored copy | Who | Reversible |
|---|---|---|---|---|---|
| **C. Correction or replacement** | A document or a fact is wrong, or the authority has issued a corrected document | The new version is shown; the old one becomes history | Kept | Verifier | Yes |
| **T. Public takedown** | Public access should end while a restricted record is kept | Removed | Kept, restricted to admins | Verifier or Owner | Yes, by the Owner with a recorded reason |
| **D. Permanent deletion** | The law requires it, or the content is personal or sensitive data that should not be held, or a removal request is honoured on legal advice | Removed (takedown always comes first) | Deleted from every place the operator controls, on the timescales stated below | Owner only | **No** |
| **H. Historical retention** | The default for everything else | According to the notice's state | Kept for the periods in the schedule below | The system | — |

**Which procedure applies.**

| Situation | Procedure |
|---|---|
| An official department asks for a correction | C, as top-priority work (section 14.8) |
| An official department or rights holder asks for removal of the stored copy of a document | T on the document. The notice's facts and official link remain unless they are contested too. D follows only if deletion is demanded and legal advice supports it (section 13.6) |
| A notice or document contains personal or sensitive information about individuals | T on discovery, the same day. Then D of the file and of everything derived from it. The notice may be republished with facts and the official link only |
| A document was uploaded incorrectly and was never published | Unlinked from the draft and kept, restricted. D at once if it is sensitive, or if the Owner decides it should not be held |
| A document was uploaded incorrectly and was published | T on the document at once, and C to attach the right one. The wrong file is kept restricted as a record of what was shown, unless it is sensitive, in which case D |
| A legal requirement to delete | T at once; D within the period required; existing backups handled in expedited mode (below) |
| A notice is withdrawn by the authority | Neither T nor D. It stays visible, labelled as withdrawn (section 14.8) |
| A notice is superseded by a later version | H. Earlier versions are retained and shown on request (section 14.5) |
| Bharat Notice made an error in its own text | C, labelled as a correction by Bharat Notice |

**Procedure C: correction or replacement.**

1. A new draft version is created with the corrected fields or the correct document linked as evidence.
2. It passes the same verification and the same publish function as any version (sections 14.3 and 14.7), with a mandatory reason and a public change note. The language-readiness policy applies to it as to any version: its Bengali, Hindi and English versions are each verified before it replaces the current one (section 14.4).
3. The earlier version is unchanged and remains in the history.
4. If the earlier version's document was the wrong file, procedure T is applied to that document, so the history shows "document withdrawn: attached in error" in place of the file.
5. Bookmarked copies on phones update at the next sync.

**Procedure T: public takedown.**

1. A Verifier or the Owner requests the takedown of the document, or of the whole notice, with a reason category and a reference to the request. The request is recorded as a register event, the event is copied to the register witness and read back, and only then is the public-access status set to "withdrawn from public access" (section 16.13). In the normal case all of this happens within the one request. The status is separate from the immutable version rows, so the immutability triggers are not involved. It is changed only by the enforce function, which is built like the publish function and writes the audit row in the same transaction.
2. From the moment the status is set, the API refuses the file, and returns the notice in its "taken down" state or not at all, as the case requires. If the witness cannot be written, the status is **not** set, and the dashboard shows the takedown as not in force. For an urgent case the Owner then uses the emergency withhold list, which needs neither the witness nor the database (section 16.13).
3. Cached copies at the edge are purged for the affected addresses. Cloudflare offers purge by URL, prefix, hostname and everything on the Free plan. [V][CF-46] An entry stored through the Workers Cache API can be deleted by code only in the data centre where the code runs, and not every purge method reaches such entries. [V][CF-47][CF-48] The dependable upper bound is therefore the cache lifetime itself, proposed as one hour for files and five minutes for notice details. [A] How quickly a purge takes effect for this API is to be tested. [T]
4. At its next sync the app removes its local copy of a withdrawn file and shows the taken-down state. A phone that stays offline, or from which the app has been removed, keeps what it downloaded. That cannot be recalled.
5. The R2 object and the database rows are not changed. The bucket is private and the API refuses the file, so the copy is reachable by admins only.
6. The content is removed from public search.
7. The register event then passes through the remaining stages of its lifecycle: it is covered by a checkpoint in the witness, and marked complete once the effect has been confirmed from outside (section 16.13). The request is logged, and the domain's policy record is updated (section 13.6).

Proposed time targets: the same day for personal or sensitive information; two working days from receipt for a request from an authority or rights holder. [A]

**Procedure D: permanent deletion.** Decided, recorded and carried out by the Owner, by hand. No running service can decide a deletion, record its intent or carry out any step of it. The Owner's own tool records the intent and carries out the database step and the steps on local storage. The steps in cloud storage are carried out by the Owner with a credential created for the session, following the manual procedure of section 17.10; its preflight checks, abort conditions and recovery rules are part of this procedure. The deletion executor that version 0.7 proposed for those steps is not part of Stage 1 (section 26.2; decisions D43 and D45).

| Step | Action |
|---|---|
| 1 | Takedown (procedure T) is complete. The Owner records the decision in the request log, and it becomes the "deletion intended" event of step 2: reason category (legal requirement, sensitive personal data, removal request honoured, or uploaded in error) and the reference. Unless the case is urgent, a waiting period of seven days separates takedown from deletion, to guard against deleting by mistake [A] |
| 2 | The Owner's tool records the "deletion intended" event, which names every target and carries any redaction specification. The API Worker copies it to the witness, and it is then enforced, which authorises the deletion and changes nothing (section 16.13). If the journal holds an abandoned backup whose exclusion has not been recorded, the exclusion step of section 17.10 comes first. A delay then runs: at least 24 hours, or one hour for an intent marked urgent. [A] During it the intent can be withdrawn by a "deletion cancelled" event. **No destructive step begins until the intent is in force, with its copy in the witness, and that delay has passed.** The seven-day wait of step 1 is a rule for the Owner and is not checked by the system; this delay is checked by the database. Where this section says that a deletion happens "at once", it means that the intent is recorded at once and marked urgent; the content is already withheld by the takedown while the hour passes. The targets cannot be widened afterwards. No lease is held during the delay. Work that cannot be done at once, such as a removable drive that is not connected, is recorded in the journal as an open follow-up |
| 3 | **Database.** The Owner's tool acquires the operation lease for a deletion, which returns a fencing token (section 17.10). From this moment until the last online step is complete the operation is open, and no backup or migration can start. The tool then calls a database function that is owned by the migration role. Inside its own transaction the function checks the token, that the intent is in force and was not cancelled, and that the delay has passed, so that PostgreSQL itself refuses a call that fails any of these. In one transaction: delete text extracted from the file, OCR output, page-image records and AI inputs and outputs that contain it (Stage 2); replace the document row with a tombstone; point evidence links at the tombstone; and, where they reproduce the sensitive content, redact the passage and mark it "[removed]" in draft versions, translations, published versions and the before-and-after values held in audit rows. The audit rows themselves are kept. This step changes rows that are otherwise immutable: document rows and evidence links always, and published versions and audit values where necessary. It is the only procedure that does so. It requires the migration role to lift the immutability triggers for those rows, and the script writes an audit entry saying what was changed and why. The same transaction cancels any processing job for the document (Stage 2), so that no run in flight can add derived rows afterwards; a trigger also refuses any derived row that refers to a tombstone. The positions and hashes of every redaction were fixed beforehand, in the intent event's redaction specification, so that a restore can repeat them (section 16.13) |
| 4 | **R2, by the Owner, by hand.** The originals bucket's lock rule refuses deletion and overwriting. [V][CF-19][CF-41] R2 has no per-object exception. [V][CF-19] The Owner follows the manual procedure of section 17.10: the preflight checks; a journal entry saying that the rule is about to be lifted; the rule lifted; the content of each named key (the original and any derived objects) replaced with an empty **deletion marker**; the rule written back in its fixed form; and each key and the rule then confirmed with a separate read-only credential. Each replacement is made on the condition that the object is still the original where the client used allows it, so that R2 refuses it if anything else has been written there [V][CF-49][T]; where it does not, the hash check made immediately before is the only guard. The key is never left empty: because every upload is create-only, no other writer can then put the content back (section 17.10). The window is expected to be minutes, and it is recorded. Nothing repairs a lifted rule automatically: the scheduled lock check raises an alarm, and putting the rule back is the Owner's first act after any interruption. In R2 an overwrite, like a deletion, is immediate and consistent everywhere [V][CF-42][CF-43], and R2 keeps no earlier version. [V][CF-18] Whether replaced bytes persist inside the provider's systems for some time is not documented |
| 5 | **Edge cache and public access.** Purged as in procedure T. The public addresses of each target are then requested without credentials, and each must be refused or show the taken-down state (section 17.10) |
| 6 | **Second copies.** The founder's tool replaces the file with an empty deletion marker in the local second-copy folder at once, and on the removable drive when it is next connected (proposed: within seven days), which is an open follow-up until then (see the statuses below). At the second storage provider in Stage 2, the Owner, in the same session, first stores an empty marker under the same name and then deletes every earlier version, so that the name is never vacated, so that the check made on every backup run is the same everywhere. On Backblaze B2, hiding a file is not deletion: every version must be deleted. [V][OPS-9][OPS-10] Whether the marker also prevents a later upload under that name depends on the provider; where it does not, it makes such an upload detectable (section 17.10, decision D41). The second-provider bucket must not use a compliance-mode object lock, which would make deletion impossible until the lock expires. [V][OPS-11] If the founder's computer is itself backed up, the file also sits in those backups; it is removed from them where the backup tool allows, and otherwise recorded as a residual copy that ends when that backup's own retention ends |
| 7 | **Local processing copies and temporary files.** Any working download on the founder's computer is deleted. Processor temporary files do not need action, because they do not outlive a run (see the schedule below) |
| 8 | **Database history and branches at Neon.** Deleted rows remain recoverable through Neon's history for the configured window: six hours on the Free plan, up to seven days on Launch. [V][NEON-19] Any backup branch left by an instant restore, and any other branch created before the deletion, still holds the data until it is deleted. [V][NEON-12][NEON-19] Such branches are deleted by the Owner, and until that is done this is an open follow-up (see the statuses below). The window can be shortened, which also shortens every other recovery [V][NEON-19]; when history is physically removed is not documented |
| 9 | **Existing backups.** See the two modes below. The standard mode leaves residual copies. The expedited mode is a follow-up that is carried out after step 10, because the fresh backup it needs cannot start until the lease has been released |
| 10 | **Confirmation of the online steps.** The checklist is completed: each key holding only its deletion marker in R2 and in the local second copy; every bucket lock rule in place; tombstone present; a search for a distinctive phrase from the content finds nothing; caches purged and the public addresses checked. The phase events are recorded and the operation lease is released. **This is not completion.** It is status 8 below, or status 10 if no required copy is left to treat |
| 11 | **Follow-ups and completion.** Each open follow-up is closed when its copy has been treated and checked. The event "deletion: required copies handled" is then recorded, with each residual copy and the date on which it ends. "Deletion completed" is recorded only when the last of those dates has passed and the copies are confirmed gone |

**The statuses of a permanent deletion.** Version 0.9 left one thing unclear: the online steps could finish, and the journal could close, while the copy on a disconnected removable drive was still untouched. From version 1.0 a deletion is in exactly one of the statuses below. Each is reached by a recorded event, never by the passage of time alone, and the dashboard and the founder's tool show it by its name. Only the last status may be reported as the deletion being complete. The earlier names say which step is complete, and never that the deletion is.

| Status | Reached when | Recorded as | Operation lease |
|---|---|---|---|
| 1. Requested | A request has been received, or the Owner has decided to delete, and it is in the request log | The request log. Nothing is in the register yet | Not held |
| 2. Intent recorded | The "deletion intended" event exists in the database. Its copy in the witness is not yet confirmed | Register event, state "recorded" | Not held |
| 3. Intent in force | The event is in the witness and has been enforced. The delay is running or has passed. Nothing has been changed, and the intent can still be cancelled | State "in force" | Not held |
| 4. Database deletion complete | The database function has committed: the tombstone, the removal of derived rows and the redactions | Phase event "database" | Held from the start of this step |
| 5. Primary storage deletion complete | Every target's key in R2 holds only its marker; every lock configuration equals its fixed file; the listing comparison shows no other change; and the session credential is refused (steps 4 to 7 and 9 of the manual procedure, section 17.10) | Phase event "primary storage" | Held |
| 6. Cache verification complete | The purge has been made and the public addresses have been checked twice, from two networks (step 8 of the manual procedure) | Phase event "cache verified" | Held |
| 7. Local copy deletion complete | The file in the local second-copy folder has been replaced by a marker and working downloads have been removed. In Stage 2 the copy at a second provider is treated here as well | Phase event "local copy" | Held, and **released when this event is in force** |
| 8. Online steps complete, follow-ups open | Statuses 4 to 7 are all recorded, and at least one required copy is still untreated | The journal entry closes with the outcome "online steps done" and lists each open follow-up with its due date | Released |
| 9. All required copies handled | Every follow-up has been closed, with its check or its recorded statement. Where no follow-up was needed, this is reached directly from status 7. It is the moment of an event. A deletion is shown in this status only if no residual copy exists; because the database history always holds the content for some hours, a deletion in practice passes straight to status 10 | Event "deletion: required copies handled" | Not held |
| 10. Residual copies awaiting retention expiry | The event of status 9 has been recorded, and the content still exists in copies that cannot be edited and are left to expire. This is the status shown from then until status 11 | The event of status 9 lists each residual copy with its expiry date | Not held |
| 11. Deletion fully complete | The event of status 9 has been recorded, the last expiry date has passed, and the tool has checked that each residual copy is gone: the backup sets that held the content no longer exist in the backup bucket, in the local second copy or on the drive, and the database history window has passed | Event "deletion completed" | Not held |
| Cancelled | A "deletion cancelled" event was recorded before status 4 | The cancellation event | Not held |
| Closed with an untreated copy | A required copy can no longer be treated because it is lost, and every other required copy has been treated | Event "deletion: copy lost, untreated", which names the copy. This status is final and is never shown as complete | Not held |

**Required copies and residual copies.**

| Copy | Kind | How it is treated, or how it ends |
|---|---|---|
| Database rows and derived data | Required | Status 4 |
| R2 originals and derived objects | Required | Status 5 |
| Edge cache | Required | Status 6. The dependable bound is the cache lifetime |
| Local second-copy folder and working downloads | Required | Status 7 |
| A second storage provider (Stage 2) | Required | Status 7 |
| The removable drive | Required | Follow-up: a marker is written when the drive is next connected, due within seven days [A] |
| Database branches at Neon that were made before the deletion | Required | Follow-up: deleted by the Owner |
| Backups of the founder's own computer | Required where the backup tool can remove a single file; otherwise residual | Follow-up, or the expiry of that backup |
| Existing backup sets, in the expedited mode | Required | Follow-up: the backup-destruction procedure, under its own intent (section 17.10) |
| Existing backup sets, in the standard mode | Residual | They expire within 30 days (daily sets) or 12 months (monthly sets) |
| Database history at Neon | Residual | The configured window: six hours, or up to seven days |
| Phones, third parties, and whatever the provider retains internally | Outside the operator's control | No status covers them (see "What cannot be promised") |

**The rules that go with the statuses.**

1. **When the operation lease is released.** When the phase events of statuses 4, 5, 6 and 7 are all in force, and not before. Until then the operation is open, no backup or migration can start, and stop rule S9 applies after an hour. The release does not wait for any follow-up. Follow-ups are safe outside the lease for the reason given in section 17.10: the database holds a tombstone, so no later backup lists or copies the file, and a drive sync applies pending deletions before it copies anything.
2. **When a deletion may be called complete.** At status 11 only. At statuses 8, 9 and 10 the dashboard, the tool and the register show the status by its name, and nothing describes the deletion as complete. The "completion entry" that version 0.9 added at the end of the online steps is now the event of status 9, and it is not recorded while any required copy is untreated.
3. **A follow-up is closed by a check, not by a statement, wherever a check is possible.** Closing one as treated needs the tool's own reading of the copy: the marker read on the drive, the listing of the backup bucket. There are three exceptions, and each is recorded under its own label and never as "treated". A copy that is *lost*. A drive that the Owner states has been *destroyed or erased*. And a copy that *the tool cannot read*: the backups of the founder's own computer, and the list of database branches unless the tool is given a way to read it. For these the follow-up is closed on the Owner's recorded statement, and the event of status 9 and every later display say so.
4. **A disconnected drive.** The follow-up carries a due date seven days ahead. [A] It is shown on the dashboard with its age. The founder's tool lists every open follow-up each time it starts, and a drive sync treats pending deletions first. When a follow-up is overdue, a monitoring address reports a fault, so that the uptime monitor notifies the founder. It is a different address from the one used for lock and register alarms (section 17.6), so that a reminder that has been raised for weeks cannot hide a new alarm. The reminder cannot be dismissed: it ends only when the follow-up is closed, by treating the drive or by recording what became of it. The other follow-ups work in the same way, with proposed due dates of one day for database branches and seven days for backups of the founder's computer and for an expedited destruction of backup sets. [A] No stop rule applies: an untreated drive exposes nothing to the public, so publishing is not stopped. Whether it should be is a matter for decision D27.
5. **A drive that is lost, or is never connected again.** The Owner records one of two things. *Destroyed or erased:* the Owner has destroyed the drive or erased all of it, and records how. That closes the follow-up as "destroyed, on the Owner's statement", which the tool cannot check. *Lost:* the drive cannot be found. The event "deletion: copy lost, untreated" is recorded, the status becomes "closed with an untreated copy", and the deletion is never shown as complete. The documents on the drive are plain files unless the whole drive is encrypted. Encrypting the whole drive is recommended [A], and the storage inventory records whether it is done. A lost drive that is not encrypted exposes every file on it, including one that was waiting to be deleted. That is treated as an incident and recorded. Whether anyone has to be told is a question for the legal review (decision D14); this document assumes no rule either way. A replacement drive is filled from the local folder, which holds the markers, so the deleted file does not return to it.
6. **What a requester is told follows the status.** Nothing tells a requester that the content has been deleted before status 9. At statuses 9 and 10 the statement lists the residual copies and the dates on which they end. At "closed with an untreated copy" it says which copy was not treated and why. What must be said to a requester, and when, has not been reviewed by a lawyer (decision D14).
7. **After a database restore** the statuses from 2 onwards are rebuilt from the register events that the witness holds, and from what storage itself shows (section 16.13). Status 1 is in the request log, outside the system. Follow-up rows and their due dates are kept in the database only: after a restore the tool derives them again by checking each copy, and a copy it cannot check then, such as a disconnected drive, is opened as a follow-up again.
8. **A step that can never be carried out.** If a target named by the intent turns out not to exist in storage, the operation could otherwise never close. The Owner then records a phase event that names the target as "not found, nothing to treat", after the tool's own reading has shown that no object exists at that key, and records the case as an incident. That counts as the storage phase for that target. It is the only way an operation leaves the lease without replacing its target, and it is refused while an object exists at the key.

The periods above are the proposals of this section and stay subject to the legal review (decisions D14 and D29). Nothing here says that any status satisfies a legal duty.

**What happens to existing backups.** An encrypted dump taken before the deletion still contains the deleted rows and text. An encrypted archive cannot be edited. Two modes are defined, and the Owner chooses per case, with legal advice where the law is involved.

| Mode | What is done | Consequence |
|---|---|---|
| **Standard** | Existing backup sets are left to expire on their schedule: daily sets within 30 days, monthly sets within 12 months (section 17.8). The restore procedure is designed so that any restore from such a set re-applies the deletion from the register before the restored system serves anything; the deletion drill tests this [T] | The information continues to exist, encrypted and readable only with the offline key, for up to 12 months. It is not public and is not used |
| **Expedited** | A fresh complete backup set is taken and verified after the deletion. Then a "backup destruction intended" event names every earlier backup namespace, whether it carries a seal or not, and the Owner destroys them in the primary bucket by the backup-destruction procedure of section 17.10, which has safeguards of its own, and at a second provider where one is used. The founder's tool removes them on the founder's computer and on the removable drive | Older restore points are lost. Recovery from before the deletion is no longer possible |

**What cannot be promised.** This policy does not promise that deleted information disappears at once from every backup. It also cannot reach: files already downloaded to users' phones; copies held by other people, search engines or web archives; content already sent to an AI provider, whose free tier may retain it [V][AI-6]; or anything the provider retains internally after a deletion. A requester is told plainly what will be removed, by when, and what lies outside the operator's control, and is not told that a deletion is complete before it has reached that status.

**Tombstones and the register.**

- A **tombstone** replaces a deleted document row. It keeps the content hash, the dates of collection and deletion, the reason category and the register reference. It keeps no file name, no content and no extracted text. In storage, the key the file had is kept and holds an empty deletion marker (section 17.10).
- The **takedown and deletion register** is append-only. It records every takedown and every permanent deletion: what, when, on whose request, under which procedure, and the completion checklist.
- A database restored from an older backup would not contain recent register entries, and an event can occur after the latest backup. The register is therefore not preserved by backups alone: every event is written to an independent witness at the time it happens, and before it takes effect. Section 16.13 defines that process, what happens when the write fails, and how a restored system is kept closed until the whole register has been applied.
- Deletions of anonymous installation data (section 10.10) are recorded by the same mechanism, in a separate list.

**How each procedure applies to each place a copy can exist.**

| Location | Correction (C) | Takedown (T) | Permanent deletion (D) | Default retention (H) |
|---|---|---|---|---|
| R2 originals | Unchanged; the new version points to another object | Unchanged; no longer served | Content replaced by an empty deletion marker, by the Owner, by hand, after lifting the lock rule | Kept while a published version refers to them |
| R2 derived objects: page images, page snapshots (Stage 2) | Unchanged | No longer served | Replaced by deletion markers, with the original | With the original |
| Database records and metadata | New version added; old version unchanged | Public-access status changed by function; rows unchanged | Tombstone; derived text deleted; redaction only if a published version reproduced the content | Kept |
| Public search | Follows the current version | Removed | Removed | Follows the notice's state |
| Edge cache | Expires within minutes | Purged; bounded by cache lifetime | Purged | — |
| Local processing copies on the founder's computer | — | — | Deleted | Deleted after a successful upload |
| Temporary files (processor, upload handling) | — | — | Nothing to do, on the assumption in the next column | Intended to be deleted at the end of each job and never written to persistent storage [A] |
| Founder's local second copy | Unchanged | Unchanged | Replaced by a deletion marker at once | Mirrors R2 |
| Backups of the founder's own computer, if any | Unchanged | Unchanged | Removed where the tool allows; otherwise a residual copy until that backup expires | As that backup is configured |
| Removable backup drive | Unchanged | Unchanged | Replaced by a deletion marker when next connected, within seven days | Mirrors the second copy; encrypted dumps rotate on schedule |
| Second storage provider (Stage 2) | Unchanged | Unchanged | An empty marker stored under the name; every earlier version then deleted | Mirrors R2 |
| Existing database backups | Unchanged | Unchanged; a restore re-applies the takedown from the register | Standard: expire within 30 days (daily) or 12 months (monthly), with the register re-applied on any restore. Expedited: destroyed after a fresh verified set exists | 30 daily and 12 monthly sets |
| Neon history and branches | — | — | Recoverable until the history window passes; leftover branches deleted by hand | Six hours, or up to seven days |
| Phones that downloaded the file | Updated at next sync | Local copy removed at next sync, if the phone syncs | Same as takedown; no further reach | — |
| Third parties and AI providers | No reach | No reach | No reach | — |

**Retention schedule.** Proposed periods. [A]

| Item | Kept for |
|---|---|
| Published notice versions, verification records, audit log | Indefinitely, unless procedure D applies |
| Originals that support a published version | Indefinitely, unless D; restricted after a takedown |
| Originals and drafts that were never published (rejected, duplicate, expired before verification, not covered, too late) | Kept, restricted. Reviewed once a year. They are public government documents and cost little to store, and deleting them routinely would mean lifting the bucket lock routinely, which would weaken it. Deleted only if sensitive, requested or legally required |
| Documents uploaded in error | Kept, restricted; deleted at once if sensitive |
| Derived data in Stage 2: extracted text, OCR output, page images, page snapshots | As long as the original they derive from |
| AI run records: prompts and raw responses | 12 months, after which only the model, prompt version and token counts are kept |
| Source-check logs and finished job rows | 90 days |
| Temporary files | The length of one job. The processor writes them to the container's own disk, which is expected to be discarded when the run ends [A] |
| Working downloads on the founder's computer | Deleted after a successful upload; the hash-named second-copy folder is the only local copy |
| Database backup sets | 30 daily and 12 monthly |
| Neon history | The configured window |
| Takedown and deletion register; tombstones | Indefinitely |
| Anonymous installation data | Section 10.10 |

There is no routine, scheduled deletion of files. The bucket lock is lifted only for an individual permanent deletion under procedure D, so that lifting it stays a rare and deliberate act. An alternative, in which unpublished files sit under a separate prefix with a time-limited lock and expire by themselves, was considered; it adds a copy step at publication and is left as an option under decision D29.

**Keeping sensitive documents out in the first place.** The cheapest deletion is the one that is not needed.

- The verifier's check for sensitive personal data is a required field for every category (section 14.7). A document that exposes Aadhaar numbers, bank details or similar data of named individuals is not stored for public access; the notice carries facts and the official link only.
- In Stage 2, a document reaches an AI provider before a person has seen it. An automated pre-screen for patterns typical of such data (long digit sequences in identity-number or account-number formats, long lists of names with numbers) therefore runs before any AI call, and a flagged document is not sent. [A] The pre-screen is an aid; it will miss cases, and the human check remains the control. [T]

**Tests.** [T]

1. Takedown: after the status change the file endpoint refuses the file from several locations; the cache state is checked on the response; the app removes its local copy at the next sync.
2. Bucket lock: on a staging bucket, a delete and an overwrite are refused while the rule exists; the rule is removed, the content of a named key is replaced by a deletion marker, the rule is restored, and a delete and an overwrite are refused again.
3. Deletion drill: case 9 of the backup acceptance test in section 17.8.
4. Failure injection and the manual procedure: the Stage 1 tests of section 17.11. None has been run.

### 16.13 The takedown and deletion register: recording, independent copy and recovery

Section 16.12 relies on a register of takedowns and permanent deletions. Version 0.4 kept it only in the database and in backups. Version 0.5 wrote each event to an independent copy at the time of the event, but let a takedown take effect in the database first and copied it afterwards. If the copy failed and the database was then lost, the takedown existed nowhere, and a recovery could have served the content again without anyone knowing. Version 0.5 said so and accepted it. Version 0.6 reversed the order of the writes. Version 0.7 made two further changes: an incomplete register can no longer be accepted by a decision of the Owner, and "complete" is defined as a proof with stated conditions. Version 0.7 also proposed a second witness, and version 0.8 recommended one witness for Stage 1. From version 0.9 this section describes the design with **one witness**, so that there is a single description to review. That is a baseline and not a decision: **decision D42 is unresolved.** Section 25.5 compares one witness, two witnesses, and one witness with a mirror; section 26.3 states what in this section changes with a second witness. The whole section is a proposal (decisions D38, D39 and D42) and has not been built or tested.

**The trade-off the founder is asked to accept or reject (decision D42).** With one witness the essential requirement is designed to be met: a takedown or deletion that was in force cannot silently disappear when the database is restored, because a restored database is always checked against the witness. Two things are given up. While the witness cannot be read, public serving stops after 20 minutes. And if the witness is permanently lost, nothing can prove the register, so the service stays closed for good, even if the database is intact; no override exists. Approval of the Stage 1 architecture depends on the founder accepting that trade-off explicitly, or choosing another option of decision D42 instead.

**The rule everything rests on: copy before effect.** No takedown, withholding or deletion takes effect in the database until its event has been written to the witness, a copy outside the database, and read back. A witness is defined below. Two consequences follow.

- The design intends that, at every moment, every item the database withholds has its event in the witness, so that the database can be lost or rolled back at any instant without losing a takedown that was in force. Part of this rests on the API's own code (limit 7 below), and all of it is untested. [T]
- A takedown cannot take effect by the normal route while the witness cannot be written. This is the price of the rule. It is not hidden: the section "Availability while the register cannot be reached" says what happens then, and decision D38 puts the choice to the founder.

**What the register is.** An append-only log of events. Each event has:

| Field | Purpose |
|---|---|
| Event identifier | A random identifier generated by the dashboard, or by the Owner's tool, when the action is prepared and before anything is sent. It never changes and is sent with every attempt. It is the idempotency key: the same event submitted twice is one event |
| Sequence number | Taken, inside the recording transaction, from a single register head row that is locked for the purpose. Events are therefore recorded one at a time, the numbers have no gaps, and a transaction that is rolled back uses none |
| Kind | Takedown; access restored; language version withheld or released; deletion intended; deletion cancelled, which is possible only before the first destructive step; deletion phase completed, one for each phase and each follow-up; deletion: required copies handled; deletion: copy lost, untreated; deletion completed, which means fully complete (section 16.12); backup destruction intended and completed; register copy rebuilt; recovery completed; incident recorded. The kind "gap acknowledged" of version 0.6 is removed. Deletions of installation data are kept in a separate sequence (below) |
| Target | A document hash or a notice identifier. No content, file name or text. A "deletion intended" event may also carry a redaction specification, which holds positions and hashes but no text (below) |
| Reason category and request reference | As in section 16.12 |
| Actor and time | Who did it, and the database time |
| Previous-event hash and own hash | A chain, computed under the same lock so that it cannot fork, by which a missing or altered event is detectable |
| State | Recorded, copied, in force, reconciled or complete (the lifecycle below). In a recovery an event can also be marked suspended: it has no effect and waits for the Owner, who either records a new event in its place or leaves it. The state is kept beside the event in the database; it is not part of the hashed content and is not in the independent copy |

**Three copies: the database, the witness and an offline mirror.**

| Copy | Where | Written | Role |
|---|---|---|---|
| A. Database | An append-only table, protected by privileges and an immutability trigger (section 14.3) | When the event is recorded | The working copy; the only place sequence numbers are assigned; what the API consults. It is never proof of its own completeness |
| B. Witness | A dedicated R2 bucket, the register bucket, in a Cloudflare account of its own, the **witness account** (decision D46). It holds one small write-once object per event, **named by its sequence number**, under an indefinite bucket lock | At the time of the event, by the same request, **before the event takes effect** | Witness. It survives loss or roll-back of the database, and is designed to survive loss of the main Cloudflare account. It does not survive loss of the witness account |
| C. Offline mirror | The founder's computer and the removable drive | By a "register sync" at every backup run, not at the time of an event | Evidence only. It is written after the event, so its end proves nothing and it gives no real-time protection. It is never a witness |

**What a witness is.** A witness is a copy for which three things hold. Every event is written to it and read back before the event takes effect. Its provider refuses to change or remove what was written. It lies outside the database. Because an event takes effect only after the witness holds it, the witness contains every event that was ever in force. That is what is meant to allow it to prove that the register is complete; limit 3 says what cannot be checked about its last events. The database, the offline mirror and a backup set are not witnesses.

**Where the witness is kept (decision D46, open).** The register bucket is not in the Cloudflare account that holds the Worker, the files and the backups, called the main account here. It is in a second Cloudflare account, the witness account, which has its own sign-in, password and second factor and holds nothing else. The reason is the credential of a permanent deletion: as documented it can delete any bucket in the account it belongs to [V][CF-45], and it belongs to the main account. Tokens are described as tied to an account or to a user. [V][CF-45][CF-83] That a token of the main account is refused by the witness account is what that description suggests; it is **not stated in so many words and has not been demonstrated**. Until items PV-15 and PV-16 and test SW-4 have passed, this document does not say that the register is protected from that credential. The API reaches the witness through R2's S3 interface, at an address that contains the witness account's ID [V][CF-84], with a key that is limited to objects in the register bucket. [V][CF-45] No token able to change the witness account's configuration is ever created: the bucket's lock is set once, in that account's dashboard. Both sign-ins belong to one person, so this is a reduction of exposure and not independent security; section 25.9 gives the comparison and the limits. If the founder declines D46, or the isolation is not demonstrated, the register bucket stays in the main account, and the exposure described in section 17.10 stands.

Three properties of the witness are relied on, and each comes from the storage provider, not from this project's code.

- **One event per sequence number.** The object is written with a create-only condition, so a second write to the same name is refused. R2 documents this for its S3 interface (`If-None-Match: *`, refused with status 412). [V][CF-49] The API writes to the witness through that interface, so the documented form is the one used; it is still to be observed (item PV-16). [T]
- **No change and no deletion.** A bucket lock makes R2 refuse to overwrite or delete an existing object, with status 409, while still accepting new ones. [V][CF-19][CF-41] The witness is reached through the S3 interface, for which this is documented; it is to be observed (item PV-16). [T]
- **Written means stored.** R2 answers a write with success only once the data has been persisted, and a read that follows a write returns it. [V][CF-51][CF-42]

Because events are copied strictly in sequence order (stage 4 below), the witness is always an unbroken run of events from the first to its latest. A hole is therefore never normal: it means an object was lost or the bucket was rebuilt.

The copies are **not** transactionally atomic. The database and R2 are separate systems, and nothing here pretends otherwise. No single operation writes both. The design fixes the order of the writes so that the unsafe combination, "in force in the database, absent from the independent copy", is never produced, and it makes every step repeatable.

**The event lifecycle.** The same seven stages apply to every kind of event. The first table says what each stage is; the second says what happens around it.

| Stage | What happens | Which system is authoritative | What must be durable before going on |
|---|---|---|---|
| 1. Request received | A request arrives, normally by email, or the operator decides to act | The request itself, in the contact mailbox or the operator's note. It is outside the system | Nothing in the system yet |
| 2. Identifier assigned | The dashboard, or the Owner's tool, generates the event identifier when the action is prepared | The form or tool that holds it | The identifier is fixed before the first attempt is sent |
| 3. Event recorded | One database transaction locks the register head row, assigns the sequence number, computes the chain hashes, inserts the event in state "recorded" and writes an audit row. **Public access is unchanged** | The database. It alone assigns sequence numbers | The transaction has committed |
| 4. Independent copy confirmed | The event object is written to the witness under its sequence number, create-only. It is then read back and its SHA-256 compared with the event's own hash. Events are copied in sequence order: an event is not copied until every earlier one has been | The witness, for the fact that the event exists outside the database. It also decides which event holds a sequence number, because its provider enforced one write per number | The read-back hash equals the event's hash, and the state "copied" has been written |
| 5. Takedown enforced | One database transaction checks that the hash supplied equals the event's hash and that no earlier event for the same target is still waiting, applies the change (public-access status or language status), writes the audit row and sets the state to "in force". The edge cache is then purged (section 16.12), and the worker at once confirms the effect from outside: after a takedown or a withholding, a public request for the target must be refused or show the taken-down state; after restored access or a release, it must be served. Other kinds have no outside check | The database, for what the public is served | The transaction has committed |
| 6. Reconciled | The register check has passed over the event's sequence number, and a checkpoint that covers it has been written to the witness (below). The high-water hint in the status bucket is updated | The witness. The database is compared with it | The database and the witness hold the same bytes for that sequence number |
| 7. Complete | The worker marks the event complete once stages 5 and 6 are both confirmed, normally within one check interval. The offline mirror is updated at the next backup run and is not part of the lifecycle | The database state, which is derived from the stages above | — |

| Stage | If the next operation fails | How it is retried | How duplicates are prevented | How the operator sees it |
|---|---|---|---|---|
| 1 | Nothing has been recorded | The operator submits again | Not applicable yet | The dashboard shows an error; nothing is listed |
| 2 | Recording fails or times out: no event, or an event whose commit the caller did not see | The same form is submitted again with the same identifier | The recording function returns the existing event when the identifier is already present with the same content, and rejects the same identifier with different content | The dashboard shows "not recorded" or, after a retry, the event |
| 3 | The copy cannot be written to the witness: the event exists, and **the takedown is not in force** | Three attempts within the request; then the worker every five minutes [A] | The object name is the sequence number, and the write is create-only. A retry that finds the object reads it and compares hashes, and does not write again | A red "NOT IN FORCE" entry with its age; an alert as soon as the request returns without a confirmed copy |
| 4 | The enforcing transaction fails: the copy exists, and the takedown is still not in force | The worker reads the object back, compares, and calls the enforcing function | Enforcing an event that is already in force changes nothing | "Copied, not in force" |
| 5 | The cache purge or the outside check fails: the takedown is in force in the database | The worker repeats both | Each is idempotent | "In force, effect not confirmed", with an alert |
| 6 | The check or the writing of the checkpoint fails | The worker repeats both at its next run | A checkpoint for a given sequence number is written once | "In force, not yet reconciled" |
| 7 | — | — | — | The event leaves the list of incomplete events |

For a permanent deletion one thing differs. Enforcing the intent event changes no data: it marks the deletion as authorised. The destructive procedure of section 16.12 follows. Its steps in cloud storage are carried out by the Owner by hand (section 17.10), and each of its phases, and its completion, is a further event that passes through the same lifecycle. Copying to the witness is strictly in sequence order, but enforcement waits only for earlier events on the same target.

**The redaction specification.** A permanent deletion sometimes redacts a passage in other rows (section 16.12, step 3). Document hashes alone would not allow that to be repeated after a restore, and the passage would then be public again. The specification is therefore worked out first and carried by the "deletion intended" event, so that the witness holds it before any row is changed. It states, for each field changed, the table, the row identifier, the field name, the start and length of each removed passage, and the SHA-256 of the field before and after. It contains no text. In a recovery the tool finds each field, confirms that its hash equals the recorded "before" value, removes the same passages, and confirms the "after" value. If a "before" value does not match, the tool stops and the switch stays closed. Rows that were deleted outright, such as extracted text, need no specification: they are found from the document hash.

**Deletions of installation data (Stage 2).** These are kept apart from the register described above. They have their own sequence and their own prefix in the witness, and they follow the same order, copy before deletion, so that a restore cannot bring an installation back unnoticed. They do not count towards stop rule S8 or the register gate: installation data is never served publicly, and a user who turns alerts off must not be able to stop publishing. A deletion that cannot be copied waits, and the user is told that it has been requested; an alert is raised if one waits more than 24 hours. [A] Housekeeping records one event for each daily batch. The same completeness proof is run on this list in every recovery, and by the Owner's tool at each backup run. It is kept out of the Worker's five-minute check.

The same order is used for events that restore access or release a language version, although they cannot cause the harm this section guards against. Using one path for every kind keeps the register and the database from ever disagreeing about the order of events.

**Functions.** Three database functions carry the lifecycle up to enforcement; the worker's later steps use small functions of the same kind. All are built like the publish function of section 14.3.

| Function | Does | May be called by |
|---|---|---|
| Record | Stage 3. If an earlier event of the same kind for the same target is not yet in force, it returns that event and creates no second one. Once that event is in force, a new request is a new event | `api`, for takedown, restored access, and language withholding and release; the migration role, which is the Owner's tool, for "deletion intended", "deletion cancelled", every phase event of a deletion, "deletion: required copies handled", "deletion: copy lost, untreated", "deletion completed", "backup destruction intended" and its completion, "register copy rebuilt", "recovery completed" and "incident recorded" |
| Mark copied | The end of stage 4 | `api` only, for events of every kind. The API Worker is the one writer to the witness, and its routine copies every recorded event in sequence order, whoever recorded it |
| Enforce | Stage 5. It requires the state "copied" | The role that recorded the event, for its own kinds |

The database cannot see the witness. That the copy exists is therefore asserted by the API Worker, which writes it and records the hash it read back. The database checks that this hash is the event's own hash and that no earlier event for the same target is waiting; it cannot check that the read took place. That part of the rule is the responsibility of the API Worker, not of PostgreSQL, and is to be tested by failure injection (section 17.11). [T] In a recovery the migration role imports events under their original numbers, marks them and enforces or suspends them, through functions reserved to it. Those are the only writes to register rows outside the lifecycle.

**The reconciliation worker.** The scheduled trigger of section 17.4 runs it every five minutes in production. [A] It is one idempotent routine: for every event that is not complete, lowest sequence number first, perform the next stage. Copies to the witness are made strictly in sequence order. Each run costs a few storage requests and one small database write. [A] The same routine runs inside the request that creates an event, so in the normal case all stages up to "in force" finish before the admin sees a result. Each run also carries out the register check described below.

Thresholds, all initial assumptions: an alert as soon as an event is left not in force; stop rule S8 (section 14.8) when an event has been not in force for 15 minutes, or when a check reports a mismatch; a second alert when an event has been in force but not reconciled for one hour. [A] While S8 applies, the acquire function of section 17.10 refuses to start a permanent deletion. A deletion already under way is not abandoned: it pauses between phases if a phase event cannot be copied, and is resumed afterwards.

**Preventing duplicates.**

- The event identifier is unique in the database. A repeated request returns the existing event; it never creates a second.
- At most one event of a given kind that is not yet in force may exist for a target. A second form opened for the same target finds the first. Once it is in force, a later request, for example a second takedown after access was restored, is a new event with its own number.
- Each sequence number can be written once in the witness. A retry that finds the object present reads it and compares hashes. A match is success. A different event under that number means the database and the register have diverged: nothing is enforced, the state becomes `REGISTER_CONFLICT`, public serving stops, and an alarm is raised. Nothing is overwritten.
- Enforcing is idempotent for each event: enforcing the same event twice changes nothing the second time. Each new event is enforced in its own right, even when the status it sets is the one already in place.

**Failures between the writes.** The numbers follow the review's list.

| # | Case | State left behind | Recovery behaviour |
|---|---|---|---|
| 1 | The database write succeeds and the write to the witness fails | Event recorded; absent from the witness; **the takedown is not in force** | The admin is told at once. Retries as above. If the takedown is urgent, the Owner uses the emergency withhold list below. If the database is lost at this point, the event is lost with it, but it was never in force, so no recovery can undo a takedown; the request is still in the mailbox and is entered again |
| 2 | The write to the witness succeeds and the database update fails | The object exists; the database says "recorded"; the takedown is not in force | The worker finds the object, compares its hash and enforces. If the database is lost first, recovery finds the event in the witness and enforces it before anything is served: for a takedown or a withholding the outcome is stricter than the state at the time of the failure, never looser; an event that would restore access is left for the Owner |
| 3 | The process crashes after receiving the request and before recording the event | Nothing, or an event whose commit the caller never saw | The admin sees an error or a time-out and submits the same form again. The identifier makes it one event |
| 4 | The process crashes after recording the event and before enforcing | Event recorded, perhaps copied; not in force | The worker carries it forward within five minutes. The dashboard shows it as not in force until then |
| 5 | The process crashes after enforcing and before completion is recorded | In force; later stages not recorded | The worker repeats the purge and the outside check, and the event becomes complete when the next check has written its checkpoint. Nothing is undone |
| 6 | The witness is unavailable for an extended period | New events stay recorded and not in force. Takedowns already in force are unaffected | Emergency withhold list for urgent cases. Stop rule S8 halts publishing and permanent deletions. Public serving continues for 20 minutes after the last successful check and then stops until the witness can be read again (decision D39) |
| 7 | The database becomes unavailable during the process | Depending on the moment: nothing; a recorded event; or a recorded event with its copy | Nothing can be enforced, and nothing new can be served from the database. Cached responses last at most their cache lifetime (section 16.12). The emergency withhold list works without the database. When the database returns, the worker carries every event forward. If it does not return, case 9 applies |
| 8 | The database and an independent copy are unavailable together | With the offline mirror unavailable: no effect. With the witness unavailable: new events cannot take effect, as in case 6 | Recovery waits in state `REGISTER_UNAVAILABLE` until the witness can be read. If the database and the witness are both **lost**, the register cannot be proven complete and the unrecoverable case below applies |
| 9 | An older database backup is restored after a takedown | The restored database lacks the event; the witness holds it | The public-access switch is closed before the restore. Recovery imports the event and enforces it before the switch is opened. If a restore is done in place without closing the switch, the register check finds the database behind the register and closes the gate (below) |
| 10 | An independent copy is restored from an older copy | A witness bucket that has been refilled, or that lacks events it once held, is damaged | The state is `REGISTER_INCOMPLETE` and nothing is served. **The database is never used as the proof from which a witness is rebuilt.** A single event missing below the head can be supplied by hash-pinned reconstruction (below); anything more is the unrecoverable case. An older offline mirror is simply synced again |

**Two switches that close public access.** Both must be open for the API to serve public content or files. Closing the first is what the rest of this document calls the recovery hold; that is not the same thing as the state `RECOVERY_HOLD` defined below, which describes the register. The first can only keep the service closed: it cannot open a service whose register has not been proven complete.

| | Public-access switch | Register gate |
|---|---|---|
| What it is | A Worker secret. The service is open only when the secret holds the value "open". If it is absent or holds anything else, the service is closed, so a new or rebuilt deployment starts closed | The recovery state (below), computed by each register check and written to a row in the database with the time and the heads of the database and of the witness |
| Where it lives | In the Worker's configuration at Cloudflare: outside the database and outside R2. It is read from the Worker's environment, with no storage request. [V][CF-53] | In the database, deliberately. A database that is rolled back takes this row back with it, and an old row is treated as no proof |
| Closed when | The Owner closes it: before any restore of the production database, of whatever kind, and whenever the Owner judges it necessary | The state is anything other than `REGISTER_COMPLETE`; or the check that last established it is more than 20 minutes old [A] |
| Who can open it | Only someone who can edit the Worker's secrets in the Cloudflare account: the Owner. Opening it has no effect unless the register gate is open as well. Changing a secret with the command-line tool creates and deploys a new version of the Worker at once, and a code deployment never removes a secret. [V][CF-53][CF-54] No documented interface lets a running Worker change its own secrets, and no credential able to do so is given to the API, the processor or the `backup` role. [A] How long a change takes to reach every location is not documented [V][CF-55] and is measured [T]. Whether rolling the Worker back to an earlier version brings back that version's secret values is not documented either; see "Rollbacks" below | No person and no command. The state row is written by the register check, which runs in the API Worker; a faulty API could therefore write a wrong row (limit 7). The state becomes `REGISTER_COMPLETE` only when a check finds the proof satisfied and the database level with it |
| While closed | Every public content request and every file request receives a maintenance response. Admin reads work. Admin writes are refused, except the recovery procedure | The same for public requests. Admin work continues |

Version 0.5 kept the hold as an object in the status bucket, which the API could write, and let the API continue if that bucket could not be read. Both points are changed: the API cannot open the switch, and a check that cannot be made counts as no proof.

**The order of checks in the Worker.** For every public request the Worker checks, in this order: the public-access switch; the emergency withhold list; the register gate; and only then its response cache and the database. A cached response is therefore never returned while either is closed, or for a listed target. The switch and the list are read from the Worker's environment. Each Worker instance reads the gate row from the database at most once a minute; if the database cannot be reached, an instance goes on using the value it last read until that value is 20 minutes old, and then treats the gate as closed. [A]

**Rollbacks and the two secrets.** A version of a Worker is described as capturing its complete state, including its bindings, and a secret is a kind of binding. [V][CF-53][CF-55] Whether a rollback or a gradual deployment therefore brings back the secret values of an earlier version is not stated on the pages that describe them. [V][CF-56] Until test RD-10 settles it, three rules apply. The Worker is not rolled back, and no version is deployed gradually, while the switch is closed or the emergency list has entries, unless both secrets are set again in the same step. Both secrets are checked after every rollback and every deployment. And the worker raises an alarm when a recorded event marked as covered by the emergency list is missing from the list the Worker can see. These are procedures and a detection, not a guarantee. If RD-10 shows that a rollback does restore earlier values, the switch needs a stronger form, in which the value that opens the service must name a hold number kept as a write-once object in the register bucket, so that the secret of an earlier version can never match. That variant is not designed in detail here.

**The register check.** Run by the worker every five minutes, and in full once a day.

1. Read the database's highest sequence number and the list of events not yet copied.
2. Find the witness's highest sequence number: start from the last checkpoint and from the database's own value, and ask for each following number until one is absent. Hints only save requests. A highest number is never taken as proof by itself.
3. Compare the two sides and classify the outcome by the table below.
4. Verify the last checkpoint and every event after it, in the witness, against the conditions of the completeness proof. Earlier events are fixed by the checkpoint's hash. Once a day, and in every recovery, run the whole proof from the first event. When a check passes and the head has advanced, write a new checkpoint.
5. Write the state row. If the witness cannot be read, no row is written, the previous row ages, and the gate closes when it is more than 20 minutes old.

| What the check finds | State | Public serving | Stop rule S8 |
|---|---|---|---|
| The witness passes the proof, every other readable copy agrees with it, and the database holds each of its events, enforced or suspended | `REGISTER_COMPLETE` | Yes | No |
| The same, and the database shows the newest events as copied and not yet in force | `REGISTER_COMPLETE`. The events are in flight; they have no effect until they are enforced | Yes | After 15 minutes |
| The same, and the database holds further events that are only "recorded" | `REGISTER_COMPLETE` | Yes | After 15 minutes |
| The database holds an event in force whose row shows no confirmed copy, and the witness does not hold it | `REGISTER_COMPLETE`, with an alarm. This is a fault of the API (limit 7). The worker completes the copy that stage 4 should have made, from the database row; the witness has lost nothing, because the row never showed a confirmed copy. This is different from rebuilding a witness that has lost events it once held, which is never done from the database | Yes | Yes, until the copy is confirmed |
| The witness holds an event that the database lacks | `RECOVERY_HOLD` | No | Yes |
| Two copies differ under one number, an identifier appears twice, or a hash or chain link fails | `REGISTER_CONFLICT` | No | Yes |
| The witness cannot be read | `REGISTER_UNAVAILABLE` | For at most 20 minutes after the last proof (decision D39) | Yes, when serving stops |
| The witness fails the proof and nothing fills what is missing | `REGISTER_INCOMPLETE` | No | Yes |

The database is never the proof. When the witness cannot prove completeness, nothing does, and nothing is served.

A warm Worker instance also remembers the highest sequence number it has seen. If the database later reports a lower one, it stops serving at once and asks for a check, without waiting for the schedule. [A] If the scheduled trigger fails to run, a request that finds the row more than ten minutes old runs the check itself, at most once a minute. [A] In development and staging, where the trigger is not scheduled (section 17.4), the check is run on demand. The 20-minute limit is a configuration value; its production value is fixed in the deploy checklist. [A]

**Recovery states.** The register is always in exactly one of five states. The state is computed from evidence, by the register check and by the recovery tool. No person and no command assigns it. The public-access switch is separate from it: closing the switch does not change the state, and opening it does nothing unless the state is `REGISTER_COMPLETE`.

| State | Evidence that establishes it | Public access | Administrative access | Recovery actions allowed | Evidence needed to leave it |
|---|---|---|---|---|---|
| `RECOVERY_HOLD` | The database has been restored, or a check found that it lacks an event the witness holds. Either the proof has not yet been run, or it has passed and the database has not yet been brought level with the proven register | No | Reading; the emergency withhold list; the recovery tool. A new takedown request is noted and entered after the recovery; an urgent one goes on the emergency list | Reading every copy and running the completeness proof. Once the proof has passed on the witness: importing the events the database lacks and enforcing them | The proof passes and the database holds every event of the proven register, each enforced or suspended: `REGISTER_COMPLETE`. Or the proof gives one of the three states below |
| `REGISTER_UNAVAILABLE` | The witness cannot be read in full at present, because the provider is unreachable or a credential is missing. Nothing shows damage | No. In normal operation serving continues for at most 20 minutes after the last proof (decision D39) | As above | Waiting, and restoring access to the provider. No import, no rebuild, no enforcement of new events | The witness becomes readable and the proof is run |
| `REGISTER_CONFLICT` | Two copies hold different bytes under one sequence number; or one event identifier appears under two numbers; or an object's hash or a link of the chain fails inside the witness. | No | Reading; the emergency withhold list; the investigation | Preserving every copy and comparing them. A copy is set aside only by the rules under "Conflicts" below, never by taking the newest or the majority | Every conflict is resolved by those rules and the proof then passes. Otherwise the state becomes `REGISTER_INCOMPLETE` |
| `REGISTER_INCOMPLETE` | The witness has been read and assessed and does not pass the proof, and no hash-pinned copy fills what is missing. Examples: the witness is lost; it ends before a known checkpoint; the only bucket available was created or filled after the loss; only copies that are not witnesses survive | No | Reading; the emergency withhold list; the investigation | The steps of "The unrecoverable case" below. What survives may be imported into a database that stays closed. Opening is not allowed | Evidence with which the proof passes: the original witness, or an event missing below its head whose hash is pinned by the chain or by a checkpoint. Nothing else |
| `REGISTER_COMPLETE` | The proof below passes on the witness; every other copy that can be read agrees with it; and the database holds every event of the proven register and has enforced or suspended each one | Yes, provided the public-access switch is open | Full | Normal operation | Any later check that fails moves it to one of the states above |

**No acknowledgement opens the service.** Version 0.6 let the Owner end the closed state by recording a "gap acknowledged" event. That event proved nothing about the events that might be missing. It is removed: the record function no longer accepts that kind, no tool offers it, and neither switch reads it. The Owner can close the service, and has no supported way to open one whose register is not proven complete. The public-access switch has an effect only when the state is `REGISTER_COMPLETE`, and the state follows from the evidence alone.

One thing has to be said plainly. The Owner controls the Cloudflare account, and could deploy different software or point the Worker at different buckets. No design can prevent the holder of the account from doing that. What this design ensures is that no supported path, command, event or setting turns an unproven register into an open service, and that an empty or refilled bucket presented as a witness does not pass the proof (condition 1 below).

**The completeness proof.** The register is complete when the witness satisfies all ten conditions. The highest sequence number alone is never taken as proof.

| # | Condition | What it establishes | How it is checked |
|---|---|---|---|
| 1 | The witness is original | That it is the bucket that received the events when they happened, and not one created or filled afterwards | The provider reports when each object was stored. [V][CF-44] Take the highest checkpoint that is known from an independent place (the status bucket, the offline mirror, a backup set or the restored database), with its sequence number and its time. Every event up to that number must have been stored in the witness no later than that time. A bucket filled after the loss fails this: its objects were stored later than a checkpoint which the very copy it was filled from carries. No time entered by a person is used. An empty bucket is not a witness. That the storage time cannot be set by the writer is an assumption. [A][T] |
| 2 | It was read in full | That nothing was skipped | The listing completes without error, and every object listed is fetched |
| 3 | Unique event identifiers | That no event appears twice | Each identifier occurs under exactly one sequence number, in this witness and across every copy read |
| 4 | Increasing sequence numbers with none missing | That no event has dropped out below the head | The numbers run from 1 to the witness's highest number in steps of one. A hole below the head fails this condition unless it is filled by hash-pinned reconstruction (below). The head itself is never supplied that way |
| 5 | Integrity of each event and of the chain | That no event was altered or replaced | Each object's SHA-256 equals the hash recorded inside it. Each event names the hash of the one before. The chain verifies from the first event to the last |
| 6 | One event per number | That no number holds two events | The provider refused any second write to a name, so the object under each name is the only one there has been. [V][CF-49][T] |
| 7 | The last known checkpoint is contained | That the witness has not been cut short | The highest checkpoint found anywhere (in the witness, the status bucket, the offline mirror, any backup set's descriptor, or the restored database) names a sequence number and a hash. The witness must hold that number with that hash |
| 8 | Nothing beyond the head is left unaccounted for | That no event later than the witness's head is silently dropped | Every copy is searched for events beyond the head, in any state. Two findings show that the witness has lost its end, so that the proof fails: a database row beyond the head that shows a confirmed copy in this witness, and an object beyond the head in the offline mirror, which is filled from a witness. Otherwise the events found are handled in the safe direction. A restricting event (a takedown, a withholding, the cancellation of a deletion) is recorded again as a new event and enforced, even if it had only been recorded: withholding too much is the safe error. A loosening event (restored access, a release) is not applied, and a deletion intent is not carried out; both are suspended and left for the Owner |
| 9 | Agreement between independent copies | That the copies tell one story | Every copy that can be read holds the same bytes as the witness for every sequence number it holds. There is no second witness whose head could be compared |
| 10 | Events after the last checkpoint | That the end of the register is complete | These events are taken only from the witness. Because an event takes effect only after the witness holds it, every event that was in force after the checkpoint should be in the witness. This is an argument from the order of writes, not a check that can fail. For events after the last independently known checkpoint there is no evidence against which their storage times can be tested, and no second witness to compare with. What can be checked about the end of the witness is conditions 7 and 8, and limit 3 says what remains. With one witness this is the normal case, not an exception |

The **recovery high-water mark** is the head of the proven witness. It is a result of the proof, not an input to it.

When the database has not been restored, the same proof applies, with one addition: the database must hold every event of the witness. The database is never the proof of its own completeness. If it holds an event in force whose row shows no confirmed copy and that the witness does not hold, that is a fault to repair (limit 7 below). The repair is to complete the copy that was never made. A witness that has lost events it once held is a different case and is never rebuilt from the database.

**Checkpoints.** A checkpoint is a small write-once object that says: the register was proven complete through sequence number N, whose event has hash H, at time T; and it names the hash of the previous checkpoint. The register worker writes one to the witness whenever a check passes and the head has advanced. [A] Its number and hash are also copied to the status bucket, into every backup set's descriptor and into the offline mirror. A checkpoint lets a later recovery show that a surviving copy has not lost its end, at least up to that point. It proves nothing about events after it; condition 10 covers those. Two cautions apply. A checkpoint is written by the same worker whose check produced it, so a faulty worker could write one that is too high; a checkpoint naming a number or hash that the witness does not hold can only make the proof fail, never pass, so the error is in the safe direction. And a checkpoint found outside the witness, for example in the status bucket, which the API can write, counts in the same way: it can keep the service closed and cannot open it. Such a checkpoint is set aside only if the witness's own chain of checkpoints runs past its number without containing it, which shows that it was never written there.

**Hash-pinned reconstruction.** A missing event can be restored from any copy, including one that is not a witness, when its hash is fixed by evidence that has already passed the proof: the event after it names its hash, or a checkpoint does. The candidate's bytes are hashed, and if the hash matches, the candidate is provably the missing event. This is the only way in which the offline mirror, a backup set or a restored database contributes events to a recovered register. It fills holes strictly below the witness's own head. It never supplies the head or anything after it, and it never turns a copy that is not a witness into one.

**Conflicts.** Nothing is settled by "newest wins" or by majority.

- A copy that is not a witness, and that differs from the witness when it passes conditions 1 to 8, is wrong. A mirror object is discarded and synced again. A database event that differs under the same number was recorded after an undetected roll-back and was never in force: during the recovery the tool, with the migration role and an audit entry, gives it the next free number. That is the one planned exception to the rule that the table is append-only.
- If the witness fails its own integrity check (condition 5) for some event, the state is `REGISTER_CONFLICT`, and there is no other witness to settle it. The true content of that event can be taken, for the proof, from the mirror, a backup set or the database, but only if its hash is pinned by the chain or by a checkpoint (hash-pinned reconstruction). The altered object cannot be replaced under the lock; it stays in the bucket and stays reported. If no pinned copy exists, the state is `REGISTER_INCOMPLETE`.

**Repairing the witness.** A witness is never rebuilt from the database, and with one witness there is no other witness to rebuild from. A single event missing below the head may be supplied by hash-pinned reconstruction. The writing is then done by the register writer, the API Worker, on the Owner's command, because it is the one component that may write to the witness, and a "register copy rebuilt" event records it. The recovery tool only reads. A bucket that is lost, or that has lost its end, cannot be repaired: that is the unrecoverable case.

**The recovery procedure.**

1. The public-access switch is closed before the restore begins, and stays closed. From the moment the restored database exists until step 6, the restore tool holds the operation lease under the kind "recovery", so that no backup, deletion or migration can start (section 17.10).
2. The tool first preserves the evidence: it changes nothing in any copy. It then reads every copy and every checkpoint, runs the completeness proof and reports one of the five states.
3. Only when the proof has passed on the witness: every event the restored database lacks is imported in sequence order by the migration role. Every event up to the high-water mark is then enforced in order, idempotently, including any that had been copied but not yet enforced when the database was lost: access withdrawn or restored, language versions withheld or released, deletions re-applied (the tombstone; the redactions, repeated from the redaction specification above; and a check that the key holds only its deletion marker in R2 and in each second copy). A deletion is repeated in the restored database only where the storage itself shows that it was carried out: the target's key in R2 holds a deletion marker, which can only have been written with an account-level credential, because no service credential can replace a locked object. An event object alone is not enough, because the API can write objects. Every other "deletion intended" event, whatever later events exist for it, is treated as open. An open intent is not carried out; it is suspended and listed for the Owner, who must record a new intent before the deletion is carried out again (section 17.10). Because the database step of an open deletion may already have run in the lost database, the recovery at once withholds every target of an open intent and every notice whose rows its redaction specification names. That is a restricting action and needs no decision, and it lasts until the deletion has been recorded again and completed. An event that would restore access and is not known to have been in force is likewise suspended. The separate list of installation deletions is proven and applied in the same way.
4. The register head row is advanced to the high-water mark, and the fencing counter of section 17.10 is advanced, so that new events and new operations continue from the right point.
5. The proof is run again across all copies. The lock rules of every locked bucket are read and compared with the fixed files, because a journal entry saying that a lock was lifted would have been lost with the database. The emergency withhold list is compared with the register: an entry whose event was lost with the database is recorded again as a takedown before anything else is done. The whole edge cache is purged; and because a purge may not reach every cached entry (section 16.12), the switch is not opened until the longest cache lifetime, one hour, has passed since it was closed. [A] A sample of taken-down and deleted targets is requested through an admin-only preview and must be refused, and the result hash of every redaction must equal the value in its specification.
6. The Owner releases the recovery lease and opens the switch. The service opens only if the next register check also finds `REGISTER_COMPLETE`. A "recovery completed" event is recorded for the record; like every event it needs the witness, so if the witness cannot be written it waits, and the opening does not depend on it.

If the proof does not pass, the procedure stops after step 2.

**The fail-closed rule.** While the state is not `REGISTER_COMPLETE`, nothing public is served: not the content that might be affected, and not a subset judged to be safe, because an unrecorded takedown could concern any item. A successful database restore changes nothing about this. Neither a deadline, nor a restart, nor any decision the Owner can record opens the service. A direct write to the state row with the migration role would be outside every procedure here; it is not prevented by the database, and limit 7 says so.

**The unrecoverable case.** If every surviving copy has been read and the proof cannot be made to pass, the register is in state `REGISTER_INCOMPLETE`, and it may stay there. Then:

1. The public-access switch stays closed.
2. All content that existed at the time of the loss stays withheld. It is all "affected", because a missing event could concern any notice, version or document that existed then. Affected content is identified by notice identifier and by content hash, so that the same document collected again later is still affected.
3. Nothing from the restored database is published, in whole or in part.
4. Every surviving copy is preserved as found: the buckets, the mirror, every backup set, the restored database and any database branch. Lifecycle rules that would expire any of them are suspended, and no rebuild or clean-up is run.
5. The incident is recorded: what was lost, what survives, the last sequence number that could be proven, and the unresolved range, stated as "from sequence number N + 1, from time T, to the time of the loss". It is written in the restore log. If the register is later proven complete, it is also recorded as an "incident recorded" event. That event is a record. No gate reads it.
6. A recovery investigation is opened and documented: which further sources were searched (other machines, older backups, the providers' support), what each yielded, and whether any of it lets the proof pass.

The investigation has two possible outcomes. Either evidence is found with which the proof passes, and the recovery procedure continues from its step 3. Or it is not, and the service stays closed. This document defines no third outcome.

Resuming a public service after an unrecoverable loss, for example by starting again with newly collected notices only, would be a new policy. It is listed as decision D44, it is not proposed here, and whatever it allowed could not be described as proof that the register is complete.

**Is one witness sufficient?** For the essential requirement the design intends that it is: a restored database is behind the witness or level with it, and the gate stays closed until the database is level. [A][T] It is not sufficient for two other things, and this document does not claim that it is. The last events of the witness cannot be cross-checked against another copy that was written before they took effect (limit 3). And the witness cannot survive its own loss (limit 2). The offline mirror changes neither point: it is written at backup runs, after the events, so it is not a second witness and gives no real-time protection. Section 25.5 compares the alternatives, and decision D42 is unresolved.

**Availability while the witness cannot be reached.**

| Activity | What happens |
|---|---|
| A new takedown request, or the withholding of a language version | Recorded, and shown as **not in force** if the witness cannot be written. It takes effect as soon as the copy is confirmed. For an urgent case the Owner uses the emergency withhold list, which takes effect without the register and without the database. A Verifier cannot do this alone |
| A new permanent deletion | Cannot start. The content is already taken down, or is withheld through the emergency list, so nothing is exposed while it waits |
| Ordinary notice publishing | Continues until rule S8 applies: 15 minutes after a takedown is left not in force, or when the register gate closes at 20 minutes. Publishing writes no register event and is not unsafe in itself; it stops so that the operator deals with the register first |
| Existing public content | Served for up to 20 minutes after the last successful check. The gate then closes, and the public API answers with a maintenance response until a check succeeds. The app continues to show what it has stored (section 8). Whether to close in this way is decision D39 |
| Disaster recovery | Can be completed only when the witness can be read and passes the proof. Until then it waits, and the switch stays closed |

**The emergency withhold list.** A second Worker secret holds a short list of target identifiers. The API refuses every public request for a listed document or notice, before it consults the database. [A]

- It is set by the Owner in the Cloudflare account, and takes effect when the changed secret is deployed. [V][CF-53][CF-54] A secret holds at most 5 KB [V][CF-1], which is room for several dozen identifiers.
- It depends on neither the database nor any storage bucket. It survives a database restore, and it is not altered by a code deployment.
- It is for the case in which a takedown is urgent and the register cannot be written. It is not a second register. The event is recorded as soon as the database allows, marked as covered by the list, and waits in state "recorded"; when the register returns it goes through the lifecycle, and only after it is complete does the Owner remove the entry.
- Each entry is also written in the offline note kept with the backup key, because the list is lost if the Cloudflare account is lost.
- The edge cache is purged for the listed addresses as in a takedown.

**Why this design, and what was considered.**

| Option | Assessment |
|---|---|
| A transactional outbox in PostgreSQL | **Used, in substance.** The "recorded" state is an outbox row, and the worker delivers it. The difference from the usual pattern is that the effect waits for delivery. An outbox whose effect commits first is exactly the version 0.5 gap |
| An append-only event log | **Used.** The register is one |
| A durable, independent event journal | **Used.** The witness holds one write-once object per sequence number |
| An idempotent reconciliation worker | **Used.** One routine, every five minutes and inside each request |
| A separate emergency takedown record | **Used, for the outage case only.** The emergency withhold list |
| A chained or signed event sequence | **Chained.** The chain detects loss and alteration by accident or by a fault. Signatures are not added: they would need a signing key that the API holds, and anyone able to rewrite the bucket's lock and the database could then also obtain it. The chain is not protection against a person with full control of the Cloudflare account and the migration credential, and is not claimed to be |
| A recovery high-water mark | **A result of the proof, never its basis.** Checkpoints are used to show that a copy has not been cut short |
| Letting the register bucket assign sequence numbers | Possible with create-only writes, and it would make stages 3 and 4 one write. Not chosen: the chain needs the previous event under a lock, the database already provides that lock, and two authorities for one sequence is harder to reason about |
| Writing each event to a second place before it takes effect, with both copies required | Option B of decision D42, which is unresolved. It is what would let one surviving copy prove completeness after the loss of the other (sections 25.5 and 26.3). The form considered in version 0.6, in which either copy would suffice, is rejected: a survivor could then lack events |
| A queue or a coordination service between the database and R2 | Adds a third system and does not remove the gap, because the database commit and the hand-over to the queue are still two writes. Not used |
| A two-phase commit across PostgreSQL and R2 | Not available: R2 offers no transaction that a database can join |

**Provider behaviour this section relies on.**

| Behaviour | Status |
|---|---|
| R2 answers a write with success only after the data is persisted | Documented [V][CF-51] |
| R2 is strongly consistent for reads after writes, overwrites, deletes and listings through the S3 and Workers interfaces | Documented [V][CF-42] |
| A create-only write is refused when the object exists | Documented for the S3 interface [V][CF-49]; to be confirmed for the Workers interface [T] |
| A bucket lock refuses overwriting and deletion | Documented for the S3 interface [V][CF-19][CF-41]; not stated for the Workers interface [T] |
| A bucket lock can be removed by anyone able to edit the bucket's configuration | Documented [V][CF-19]. It is a control against accident and faulty code, not against the account holder |
| An object lookup that reports "absent" does not prove that an earlier write whose result was unknown has failed | Documented [V][CF-49]. A retry therefore always writes again, create-only, and never concludes from an absence |
| A Worker secret is available to the code without a storage request; changing it deploys a new version at once; a code deployment never deletes it | Documented [V][CF-53][CF-54] |
| How quickly a changed secret takes effect everywhere | Not documented [V][CF-55]; measured in test RD-10 [T] |
| A running Worker cannot change its own secrets | Nothing documented allows it. Treated as an assumption that holds so long as no credential able to change an account's configuration is given to the application. The read-only credentials of the lock check are not described as able to [A][T] |
| A unique constraint, a row lock and a transaction in PostgreSQL behave as documented | As in sections 14.3 and 17.10 [V][PG-16][PG-17] |
| Neon's in-place restore leaves connection details unchanged, so the API keeps talking to the rolled-back database | Documented [V][NEON-12] |

**Limits of this design, stated plainly.**

1. **A takedown waits while the witness cannot be written.** Normally the whole path takes one request. During a failure of R2 a takedown is not in force until R2 returns, unless the Owner uses the emergency list. This is the trade the review asked not to be made silently, so it is the founder's to make (D38).
2. **Loss of the witness.** The register then cannot be proven complete, whether or not the database survives, because the database is never proof. The service stays closed (the unrecoverable case above). There is no override. With the witness in an account of its own (decision D46), losing the main Cloudflare account is expected not to lose the witness, which is untested (test SW-5); losing the witness account, or the bucket in it, does. A second witness would remove this consequence for the loss of one of the two (decision D42, unresolved).
3. **The end of the witness cannot be cross-checked.** Its events up to the last checkpoint found elsewhere are fixed. Its events after that rest on the provider's refusal to remove them and on the storage times it reports. Removing them would need a change to the bucket's lock by someone holding the witness account. With one witness this limit always applies.
4. **The holder of the accounts can replace the software.** No design prevents that. This one offers no supported way to open a service whose register is unproven.
5. **An in-place restore made without closing the switch.** Content taken down after the restore point can be served until the next register check, at most about five minutes later, plus up to a minute for each Worker instance to read the new gate row, which with the check's own run is about seven minutes at most; less where a warm instance notices the lower sequence number. While the gate is closed nothing is served from the cache either. A response cached during that window could be served again after reopening unless it has been purged or has expired, which is why the recovery procedure purges the cache and waits out the longest cache lifetime. This is a breach of the procedure; the gate limits it and does not prevent it. [T]
6. **Copies outside the system.** Cached responses persist for at most their cache lifetime, and phones keep what they downloaded until they sync (section 16.12). Neither is changed by this section.
7. **The database cannot verify a witness.** Stage 5 trusts the caller's statement that it read the copy back. A faulty API could enforce without a copy. That would not expose anything, but it would recreate the version 0.5 gap for that event; the check would report it as "in force, absent from the witness". A faulty API could also write a wrong state row, which could open the register gate wrongly until the next check rewrote it; or write an event object that nobody recorded, which is why a recovery never carries out a deletion intent unless the Owner records it again, and repeats a deletion only where a deletion marker in storage confirms it. If the witness cannot be read, no new state row is written, so a wrong row would stand until it is 20 minutes old; the gate also ignores a row whose time is later than the database's own clock. These are detection and correction, not prevention.
8. **Rollbacks and the two secrets.** Whether a rollback of the Worker restores earlier secret values is not documented. Until it is tested, the protection is the three rules given above, which are procedure and detection.
9. **Everything here is reasoned from documentation.** None of it has been run.

**How the independent register is protected, retained and backed up.**

| Aspect | Arrangement |
|---|---|
| Content | Identifiers, kinds, reasons, actors and times only. No document content, text or file names. Installation identifiers of deleted installations appear in it, as section 10.10 already states |
| Protection from change | An indefinite bucket lock; each event object is written once, under its sequence number. The lock can be lifted only by someone who can edit the bucket's configuration, a permission that covers the whole of the account the bucket is in. [V][CF-19][CF-45] No procedure in this document lifts it, and the founder's tool refuses any command that names the register bucket. The scheduled lock check detects a change to the rule; it does not prevent one (section 17.10). The bucket is in the witness account, and the session credential of a deletion belongs to the main account. That it cannot reach the witness account is expected and **not demonstrated** (item PV-15). No token able to change the witness account's configuration is ever created; its lock is set once, in the dashboard |
| Access | The API can add and read event objects in the witness, because it must write them at event time; under the lock it cannot delete them. It does so with a key limited to objects in that bucket; what that key could do if the lock were absent is not stated. [T] The Owner's tools and the backup run can read them. The `processor` cannot reach the bucket. The archives of the backup bucket are not in it |
| Retention | Indefinite. No procedure in this document deletes a register event, and section 16.12 does not apply to the register. Whether any law could require an event to be removed has not been examined; it belongs with the legal review, and no mechanism for it is designed here [A] |
| Backup | Held once as a witness; mirrored offline by the register sync, which is not real-time; exported into every backup set, whose descriptor records the latest checkpoint. A backup set, the mirror and the database table are evidence, not proof: a restore always runs the completeness proof on the witness (section 17.8) |
| Loss of the main Cloudflare account | The witness, in its own account, is expected to survive. The Worker's secrets are lost: a rebuilt deployment starts closed, the emergency list is re-entered from the offline note, a new key for the witness is issued in the witness account, and the proof is run on the witness before anything is served (section 17.9) |
| Loss of the witness account | The witness is lost. This is limit 2: the register cannot be proven, and the service stays closed whether or not the database survives |
| Loss of the database | Copy A is rolled back to the restore point. The witness is expected to supply everything later, including every takedown that was in force |
| Loss of the witness, with or without the database | Limit 2 above: the unrecoverable case |

**Stage.** The lifecycle, the worker, the two switches, the register check, the recovery states and the emergency list belong to Stage 1, because takedown and deletion do. The baseline has one witness, kept in a separate Cloudflare account (decision D46). Whether a second witness or a mirror is added, and when, is decision D42. The use of a second provider for document copies arrives only with increment 2f.

**Tests.** [T] Section 17.11 defines the failure-injection tests for this section: RD-1 to RD-16, RR-1 to RR-6 and RR-8 to RR-11 in their Stage 1 variants, and SW-1 to SW-6. They are mandatory, are part of the backup acceptance test (case 18 in section 17.8), and none has been run.

---

## 17. Deployment architecture

**Status: proposed.** Everything in this section is a proposal for the founder's review. Nothing in it is approved, including any technology, vendor or provider it names (section 1.4).

### 17.1 Environments

| | Development | Staging | Production |
|---|---|---|---|
| Purpose | Daily work on the founder's computer | Rehearsal with real services and test data | Live service |
| API | `wrangler dev` locally | Worker, staging environment | Worker, production environment, custom domain |
| Admin dashboard | Vite dev server | Staging hostname behind Access | Production hostname behind Access |
| Database | Local PostgreSQL in Docker, or a Neon development branch | Separate Neon **project** (so staging cannot consume production's compute allowance) [V][NEON-2] | Neon production project |
| Object storage | Local R2 simulation or a development bucket | Staging buckets, one for each production bucket | Production buckets: originals, with a bucket lock; backups; the event register, with a bucket lock; and a small status bucket |
| Processor (Stage 2) | Docker on the founder's computer, run by hand | Cloud Run Job, triggered manually | Cloud Run Job, triggered by Cloud Scheduler |
| Push (Stage 2) | Firebase development project | Firebase staging project | Firebase production project |
| AI (Stage 2, optional) | Free tier key, or disabled | Free tier key with low limits | Production key with budget alert |
| Android app | Development build, `.dev` application ID | Internal-testing build, `.staging` ID | Play Store build |

The development column needs no cloud account: the first end-to-end demonstration of Stage 1 runs entirely on the founder's computer (section 7.5). Staging and production in Stage 1 need only Cloudflare and Neon, with a second Cloudflare account for the register witness under decision D46. Option B2 of decision D42 would add a second storage provider. In Stage 2, staging never sends notifications to real users. Development and staging have their own databases and therefore do not share production's per-host leases, so they work from recorded responses by default and do not collect from real sources on a schedule (section 13.7).

### 17.2 Hosting summary

| Component | Host | Region |
|---|---|---|
| API and dashboard | Cloudflare Workers | Global edge |
| Database | Neon | Singapore |
| Files and backups | Cloudflare R2 | Chosen by Cloudflare near first write unless a jurisdiction is set [A] |
| Processor (Stage 2) | Google Cloud Run Jobs | Mumbai |
| Container image (Stage 2) | Google Artifact Registry (0.5 GB free) [V][GCP-5] | Mumbai |
| DNS, TLS, WAF, Access | Cloudflare | — |
| Push (Stage 2) | Firebase Cloud Messaging | — |
| Second backup copy | Founder's computer in Stage 1; a second storage provider in Stage 2 | — |
| App distribution | Google Play | — |
| Privacy policy and public information page | Static page on Workers | — |

### 17.3 Deployment process

Deployments are run manually by the developer from a clean, committed working tree. Nothing deploys automatically and nothing commits automatically (R11).

| Step | Action |
|---|---|
| Database | Take an encrypted dump. Take the operation lease for a migration (section 17.10). Generate the migration, read the SQL, apply to staging with the `migrator` role over the direct connection, then to production. Migrations are backward-compatible with the running code (expand first, contract later). Functions, triggers and grants are part of migrations; after any migration that touches them, the role tests in section 14.3 are run. |
| Secrets after a deployment | After every deployment of the Worker, both secrets of section 16.13 and the read-only credential of the lock check are checked. |
| API and dashboard | Build, deploy to staging, smoke-test, deploy to production. Workers keeps previous versions for rollback. [A] |
| Processor (Stage 2) | Build the image, push with a version tag, update the staging job, run once by hand, then update the production job. The previous image tag remains available for rollback. |
| Android | Local Gradle release build, upload to the internal testing track, then promote. |

A deploy checklist in `docs` is recommended. Continuous integration that runs tests on push is optional and can be added without changing this process (D17).

### 17.4 Background workers

- **Stage 1.** One Worker Cron Trigger in production, firing every five minutes. Its handler decides which tasks are due: the register worker and the register check on every firing (section 16.13), and housekeeping once a day. In development and staging the same handler is run on demand, or once a day, so that those databases can sleep and stay within the free allowance. The same handler runs the read-only lock check on every firing (section 17.10). No other background worker exists. Backups are run by hand from the founder's computer (section 17.8).
- **Stage 2, Worker Cron Triggers.** The notification dispatcher and citizen-data housekeeping are added as further tasks of the same handler, or on a second trigger. The Free plan allows five Cron Triggers **per account**, not per Worker, and development, staging and production share that allowance; this is why the API's scheduled tasks share a single trigger, and why development and staging do not need one on a schedule. [V][CF-1][CF-3] A Cron invocation on the Free plan also has only 10 ms of CPU time [V][CF-1], which the handler must fit within or the Paid plan is needed. [T]
- **Stage 2, Cloud Scheduler.** Up to two schedules for the processor run (a daytime and an overnight cadence) and one for the nightly backup run: three in all, which is the number that is free. [V][GCP-4] The processor job runs as a single task without parallelism, and a run lease in the database makes a second, overlapping execution exit immediately (section 13.7). The backup run is a separate job with its own credentials (section 17.8).
- **Stage 2, heartbeats.** Each scheduled run reports to a heartbeat monitor at the end. A missing heartbeat raises an alert (Healthchecks.io allows 20 checks on its free plan). [V][OPS-2]

### 17.5 Secrets management

See section 16.7. Summary: Wrangler secrets per Worker environment; Google Secret Manager for the processor in Stage 2; a password manager for the founder's own credentials, with two-factor authentication on every provider account and recovery codes stored offline. The backup private key, the Neon administrative credential and the migration credential are kept offline and are never given to a running service. The `backup` database credential is held separately from the `api` and `processor` credentials (section 17.8).

### 17.6 Monitoring

| What | Tool | Alert when |
|---|---|---|
| API availability | UptimeRobot (50 monitors, 5-minute interval, free, commercial use permitted) [V][OPS-3] | Health endpoint fails |
| API errors | Sentry free plan [V][OPS-1] | New error type or error spike |
| Request logs | Workers Logs [V][CF-32] | Used for investigation |
| Backups | Backup-set status, restore log and a calendar reminder | A backup set is marked incomplete; the last complete set is older than the schedule allows; a restore test is overdue |
| Verification workload | Operating limits panel in the dashboard (section 14.8) | A stop rule is active; rechecks are overdue; the draft backlog is near its limit; a takedown request is waiting |
| Register and lock alarms; reminders | The dashboard, and two monitoring addresses of the API with unpublished paths, each polled by the uptime monitor. The first reports a fault while an alarm of section 16.13 or 17.10 is raised. The second reports a fault while a deletion follow-up is overdue. They are separate so that a reminder which has been raised for weeks cannot hide a new alarm [A] | A register event is not in force; the register gate is closed; a lock rule differs from its fixed file; the lock check has not run; an operation has been open too long. On the second address: a deletion follow-up is overdue (section 16.12). The monitor notifies the founder. Nobody else is notified unless decision D27 appoints someone |
| Processor runs (Stage 2) | Heartbeat monitor + job table | No successful run within the expected window |
| Pipeline and source health (Stage 2) | Dashboard health screen | Oldest pending job too old; source failing repeatedly; source marked access-restricted |
| Notifications (Stage 2) | Outbox statistics | Failure rate above threshold; rows expiring unsent |
| Spend and quotas | Provider dashboards, Neon usage, and Google Cloud budget alerts in Stage 2 | 50 %, 80 % and 100 % of each allowance |

The first three rows of the table and the backup, verification-workload, register-and-lock and spend rows are all that Stage 1 needs. Google Cloud budget alerts notify but do **not** stop spending. [V][GCP-7] The Stage 2 processor therefore enforces its own per-run and per-day limits on OCR pages and AI calls.

### 17.7 Database deployment

- One Neon project per environment. The production project uses the Launch plan before public launch (section 5.5).
- The API connects through Hyperdrive using a dedicated role and the direct connection string. [V][CF-12] In Stage 2 the processor connects directly with its own role.
- Roles are created by the roles script, run once by the Neon administrative role. Grants, the publish function and the immutability triggers (section 14.3) are created by migrations, run by the migration role. All of this happens in Stage 1, so that the enforcement exists before the first notice is published.
- Migrations and dumps use the direct connection, not the pooler. [V][NEON-5]

### 17.8 Backup strategy

**Status: designed, not yet tested.** No backup has been taken and no restore has been performed. None of the commands in this section has been executed. This strategy must not be described as complete or reliable, here or anywhere else, until the prototype test for the manifest and then the backup acceptance test, both at the end of this section, have passed, including a restore at the "full-system" level.

**Database backups.**

| Layer | Mechanism | Frequency | Retention | Stage |
|---|---|---|---|---|
| Point-in-time restore | Neon's change history | Continuous | 6 hours on the Free plan; set to 7 days on the Launch plan at public release [V][NEON-1] | 1 |
| Logical dump, run by hand | `pg_dump` in custom format, run from the founder's computer as the `backup` role over the direct connection [V][NEON-10] | At the end of every day on which data was published or changed; at least weekly; always immediately before a migration | 30 daily and 12 monthly copies | 1 |
| Logical dump, scheduled | The same dump, run by a dedicated backup job | Nightly | Same | 2 (increment 2f) |

Point-in-time restore protects against mistakes noticed quickly. Dumps protect against mistakes noticed late and against loss of the Neon project itself, which would take the change history with it.

**The `backup` database role.** Version 0.2 named a `readonly` role without defining it. It is replaced by a dedicated role with one purpose.

| Aspect | Definition |
|---|---|
| Purpose | Running `pg_dump`, the read-only verification queries of a backup run, and taking and releasing the operation lease for that run (section 17.10). Nothing else |
| How it is created | With SQL `CREATE ROLE`, never through the Neon console, API or CLI. Roles created there become members of `neon_superuser`, which carries read and write access to all data. [V][NEON-11] |
| Attributes | Can log in. Cannot create databases or roles, cannot replicate, does not bypass row-level security. Member of no other role. A low connection limit. A generated password that meets Neon's entropy requirement [V][NEON-11] |
| Privileges granted | `CONNECT` on the application database; `USAGE` on each application schema, including the schema that holds the migration history; `SELECT` on every table and every sequence in those schemas; default privileges so that tables and sequences created later by the migration role are readable automatically [V][PG-7] |
| Privileges not granted | No `INSERT`, `UPDATE`, `DELETE`, `TRUNCATE`, `REFERENCES` or `TRIGGER`. No `CREATE` on any schema or on the database. No temporary tables. No `EXECUTE` on the publish, correct or withdraw functions, or on the register functions of section 16.13. The only functions it may execute are the four lease functions of section 17.10. No membership in `api`, `processor` or the migration role |
| Extra guard | The role is set to start every transaction read-only. `pg_dump` itself runs in a read-only transaction [V][PG-12], so this is expected to be compatible. The setting is a session default and not an enforcement mechanism: the lease calls of section 17.10 explicitly request a read-write transaction. The privileges above, not this setting, are what prevent writes. [A][T] |
| Why not the predefined `pg_read_all_data` role | It grants read access to every schema, which is more than needed, and whether a Neon role may grant it onward is not documented. [V][PG-6] Explicit grants are exact and portable |
| Why `SELECT` is enough | `pg_dump` needs read access to every table it dumps, and the `ACCESS SHARE` lock it takes is permitted to a role with `SELECT`. [V][PG-5][PG-9] Definitions of functions, triggers, indexes, constraints and privileges are read from the system catalogues, which any role can read [A] |
| What it can see | Everything, including, from Stage 2, installation secret hashes and push tokens. The credential is therefore sensitive even though it cannot change any data, and every dump is encrypted |

**Credential handling for the `backup` role.**

| Stage | Where the credential lives | Who can use it |
|---|---|---|
| 1 | The founder's password manager. It is supplied to `pg_dump` at run time through the environment or a password file outside the repository | The founder, from the founder's computer |
| 2, until increment 2f | As in Stage 1. Backups remain manual until the backup job exists, even if push (increment 2a) is already live and the database therefore holds installation records | The founder, from the founder's computer |
| 2, from increment 2f | Google Secret Manager, readable only by the service account of the **backup job**. A copy stays in the founder's password manager so that a backup can be run by hand if Google Cloud is unavailable | The backup job; the founder for manual runs |

- The backup job is a separate Cloud Run Job. It uses the same container image as the processor with a different entry point, service account and secrets. It never fetches or parses external content, so the credential that can read the whole database is not present in the process that handles untrusted documents.
- The credential is never stored in Worker secrets, in a Hyperdrive configuration, in the repository or in the processor's secrets.
- Connections use the direct endpoint, not the pooler [V][NEON-10], with TLS and certificate verification. [V][NEON-14] Neon's IP allow-list is not available on the Free or Launch plans [V][NEON-15], so network restriction is not relied on.
- The password is rotated at least every six months, after any suspected exposure, and after every restore into a new project.

The `api` and `processor` roles cannot read the backup credential and are not members of `backup`. The `backup` role cannot write to any table; it can alter only its own lease and journal entries, through the functions of section 17.10. Backup permissions are therefore separate from both in each direction.

**What makes a dump complete and restorable.** A `pg_dump` archive alone is not a complete backup of the database.

| Artefact | Contains | Why it is needed |
|---|---|---|
| The dump archive | Schemas, tables, data, sequence values, functions, triggers, indexes, constraints, ownership statements, privileges, extensions and comments, which `pg_dump` includes by default [V][PG-3] | The data and structure |
| The roles script, kept in the repository | SQL that creates the migration, `api`, `processor` and `backup` roles with their attributes and role-level settings, without passwords | `pg_dump` does not include roles [V][PG-5], and `pg_dumpall` is not supported on Neon [V][NEON-13]. Every role named in a privilege must exist before the restore [V][PG-5] |
| Passwords and connection settings | In the password manager and the deploy runbook | Never stored in a dump or in the repository |

Two risks of a silently incomplete dump are handled explicitly:

- If the role lacks `SELECT` on a sequence, the function `pg_dump` uses to read it returns nothing instead of failing. [V][PG-10] Whether `pg_dump` then stops is not documented. Before every dump, a check run as `backup` counts the tables and sequences in the application schemas that it cannot read; the count must be zero or the run fails.
- After every dump, the archive's table of contents is listed and must contain a data entry for every table.

The documentation does not state in so many words that column-level privileges, default privileges and the `SECURITY DEFINER` attribute are carried in a dump made by a non-owner. They are expected to be, and the restore test checks each of them. [T]

**Database restore procedure.** This is the procedure the restore test rehearses. It has been reasoned through against the documentation and has not been run.

| Step | Action | Reasoning and risks |
|---|---|---|
| 1 | Use a PostgreSQL client of the same major version as the server | `pg_dump` cannot dump from a server newer than itself. [V][PG-3] Neon's default for new projects is PostgreSQL 18. [V][NEON-16] |
| 2 | Create a new Neon project or branch of the same major version and an empty database | `pg_dump --create` is not supported on Neon [V][NEON-13] |
| 3 | As the project's administrative role, run the roles script and set fresh passwords; grant the migration role the right to create objects in the database | Roles must exist first. All four roles are created with SQL so that none is a member of `neon_superuser` |
| 4 | Run `pg_restore` connected as the **migration role**, with `--no-owner`, without `--no-acl`, and with `--single-transaction`. The public-access switch (section 16.13) was closed before the restore began; it is a Worker secret, outside the database, and stays closed. As its first actions afterwards, the restore tool clears the operation lease that was restored from the dump, marks journal entries that were active at that time as superseded, and advances the fencing counter above every token it can find (section 17.10) | The migration role owns every object in production, so letting the connecting role own everything reproduces the original ownership without any `ALTER OWNER` statement. Neon's documentation says its administrative roles cannot run `ALTER OWNER` and, elsewhere, describes a workaround; avoiding the statement avoids the question. [V][NEON-13][NEON-18] Keeping privileges restores every `GRANT`. A single transaction makes the restore all-or-nothing. [V][PG-4] |
| 5 | Expect and resolve Neon-specific entries | Neon sets default privileges for its internal roles, and these can cause errors on restore. [V][NEON-17] If they do, those entries are excluded with a restore list. Which entries, if any, is found in the rehearsal [T] |
| 6 | Data loads before triggers exist | `pg_restore` restores definitions, then data, then indexes, constraints and triggers [V][PG-4], so the immutability triggers do not block the load |
| 7 | Verify the enforcement, not only the data | Run the role tests of section 14.3 against the restored database. Confirm the publish function exists, is owned by the migration role and is `SECURITY DEFINER`; that `EXECUTE` is granted to `api` only; that column-level privileges, default privileges and every trigger are present and enabled; that sequences continue from the right values. A restore that loses a grant or a trigger would silently remove the publishing controls |
| 8 | Compare row counts per table, and the full list of document rows, with the manifest stored in the same backup set | Detects a truncated restore, and an archive paired with the wrong manifest |
| 9 | Run the completeness proof of section 16.13: read the witness in full, the offline mirror, the export in the backup set and the restored table, with every checkpoint. Only when the proof has passed on the witness, import the events the restored database lacks and enforce them all in order: every takedown, restored access, withheld language version, permanent deletion and deletion of installation data | A successful restore is not proof that content may be served, and a restore must not bring back content that was taken down or deleted, including by an event later than the backup. The switch stays closed until this step and its checks are complete. In any other state nothing is served, and no decision by the Owner changes that (section 16.13) |
| 10 | Verify the original files (below) | The database alone is not the system |
| 11 | Repoint Hyperdrive, set new Worker secrets other than the public-access switch, run a smoke test through the admin-only preview | The system is ready. Public service resumes only when the Owner opens the switch, at the end of the recovery procedure of section 16.13 |

If an extension cannot be created by the migration role in step 4, it is created by the administrative role in step 3. [T]

**Backup encryption.** Every dump is encrypted on the machine that creates it, before it is uploaded anywhere, using public-key encryption with a standard command-line tool (`age` or GnuPG). This small addition is justified because dumps leave the database provider and, from Stage 2, contain installation records and push tokens.

- A machine that holds only the public key can create backups and cannot read them. From increment 2f the backup job holds only the public key.
- The private key is kept in the founder's password manager and in two offline copies. It is never placed on any cloud service. Losing it means losing every backup, which is why there are two offline copies.
- Before encryption, the archive's table of contents is read back to confirm that the file is a valid archive.
- Transport is over TLS. Provider encryption at rest is assumed in addition and was not verified. [A]

**Where backup copies are kept.**

| Copy | Location | Stage |
|---|---|---|
| Primary | A dedicated R2 backup bucket, separate from the originals bucket, with a bucket lock of at least 30 days and a lifecycle rule that expires old dumps. [V][CF-19][CF-20] That automatic expiry of sets past their retention is not an operator action and does not take the operation lease | 1 |
| Status bucket | A small separate R2 bucket that holds only the descriptor and seal of each backup set and a copy of the register's latest checkpoint (section 16.13). The API can read and write it; it holds no archive and no document. Its copy of the checkpoint is evidence for condition 7 of the completeness proof. Because the API can write this bucket, a wrong entry here can keep the service closed and cannot open it. The hold is a Worker secret, and a set's validity is its seal in the journal | 1 |
| Second copy | The founder's computer and a removable drive, as encrypted files | 1 |
| Second copy on a second provider | A storage bucket with another provider, for example Backblaze B2 (first 10 GB free) [V][OPS-5], written after each nightly dump | 2 (D18) |

A second provider is recommended because the R2 backup bucket sits in the same Cloudflare account as everything else. Losing or being locked out of that account would otherwise take the backups with it. In Stage 1 the founder's own computer serves as the independent location for backups, so no additional provider is needed for them. Whether the register has a second witness is a separate matter (decision D42). A second copy, wherever it is kept, is a backup and not an authority: nothing is restored from it except through the restore procedure, after the register has been proven complete (section 17.10). Wherever the second copy is kept, it must remain possible to delete a single file from it: a compliance-mode object lock, which Backblaze B2 offers, must not be used, because it would block a permanent deletion until the lock expired. [V][OPS-11] Existing backup sets containing deleted content are handled as section 16.12 describes.

**Document storage backups.** Original files are often irreplaceable: government sites remove or replace them.

| Protection | Detail | Stage |
|---|---|---|
| Write-once keys | Hash-derived keys; an object is never overwritten | 1 |
| Bucket lock | Indefinite retention on the originals prefix. [V][CF-19] R2 then refuses delete requests. [V][CF-41] This is expected to hold for the Worker's storage binding as well; the refusal is documented for the S3 interface and is to be confirmed for the Workers interface. [T] It protects against mistakes and faulty code, not against someone with account access removing the rule. Lifting it is also how a permanent deletion is carried out, by the Owner, by hand (sections 16.12 and 17.10) | 1 |
| Second copy, kept locally | Every uploaded original is also kept in a folder on the founder's computer, named by its hash, and included in that computer's own backup | 1 |
| Second copy on a second provider | Objects are copied to the second provider as part of every backup run, driven by the manifest described below | 2 |

**Keeping database backups and document backups consistent.** The database holds a row for each original file; the file itself is in object storage. A backup is useful only if the two agree. Three rules make that true without stopping the service.

1. **Object first, row second.** An original is written to R2 and confirmed (size and hash) before the transaction that inserts its document row commits. A committed row therefore never refers to a file that was not stored. If the transaction fails, a file may exist with no row; that is harmless and is reported by reconciliation.
2. **Objects are never changed, and their content is removed only by procedure D.** Keys are content hashes, uploads are create-only and the bucket is locked. The only removals are those of the permanent-deletion procedure in section 16.12, which replaces the content with an empty deletion marker under the same key (section 17.10), which cannot run during a backup, because both take the same operation lease (section 17.10), and which records every deletion in the register before it begins (section 16.13). So any state of the database, from any moment, is consistent with the object store provided the store contains the files that state refers to, less those listed in the register. This is also why a point-in-time restore of the database to an earlier moment needs no matching change to R2.
3. **The manifest is taken from the dump itself.** The list of files that a backup set must contain is read out of the dump archive, not queried separately from the live database. The manifest therefore describes exactly what is in the dump, by construction, and depends on no snapshot feature of any provider.

**Three ways to obtain a manifest that matches the dump.** Version 0.3 proposed an exported snapshot as the main method and assumed it would work on Neon. That assumption is withdrawn. The standard method below needs nothing from the provider; the other two are optional cross-checks (decision D30).

| Method | How it works | What it depends on | Status |
|---|---|---|---|
| **A. Derived from the archive (standard)** | After `pg_dump`, `pg_restore` reads the archive without connecting to any database and writes out the rows of the documents table; row counts for every table are taken from the archive in the same way | Documented `pg_restore` behaviour: with no database named it writes a script to a file or standard output, and it can be limited to data only and to one table [V][PG-4] | Proposed standard. To be proven by the prototype test and then the acceptance test [T] |
| **B. Exported PostgreSQL snapshot** | One session exports a snapshot and holds it open; `pg_dump` runs against that snapshot; the same session reads the manifest | A PostgreSQL feature [V][PG-14][PG-15][PG-3]. No Neon documentation was found that mentions it. Neon ends a session that sits idle inside a transaction for five minutes [V][NEON-23] | Optional cross-check. Never required. Usable only if the acceptance test shows it works on Neon [T] |
| **C. Temporary Neon branch** | A branch is created from the current state; the dump and the manifest are both read from the branch, to which nobody writes; the branch is deleted | Documented by Neon: branches are instant copy-on-write clones and carry the parent's roles and passwords [V][NEON-20][NEON-21]. Needs the console or an API key with rights over the project [V][NEON-22], and uses one of the project's ten branches and some compute [V][NEON-2] | Optional. Suitable for a manual run. Not proposed for the automated job, because it would hold a credential that can modify the project |

**How method B would be carried out, if it is evaluated.**

1. Connection 1, to the direct endpoint as the `backup` role, begins a transaction at the repeatable-read level, read-only, and calls `pg_export_snapshot()`, which returns a snapshot identifier. [V][PG-14]
2. Connection 1 keeps that transaction open for the whole run. The snapshot can be imported only until that transaction ends. [V][PG-14]
3. Connection 2 runs `pg_dump` with the `--snapshot` option and that identifier, against the same database, also on the direct endpoint. [V][PG-3]
4. Connection 1 reads the manifest. It sees exactly what the dump sees.
5. When `pg_dump` has finished, connection 1 ends its transaction.

Known obstacles on Neon, none of them resolved by documentation: the pooled endpoint cannot be used, because session state is not preserved [V][NEON-10]; connection 1 must issue a query at least every few minutes, or be allowed to override the five-minute limit, which is not documented [T]; a compute restart ends both sessions and the run must start again [V][NEON-24]; and nothing states that a snapshot exported on one direct connection can be imported on another [T]. PostgreSQL's documentation also does not say in so many words that a read-only transaction may export a snapshot. [T]

**If an exported snapshot is unavailable or unsuitable,** nothing changes: method A is the standard and does not use it. Method A avoids a dump that refers to missing or inconsistent files in this way:

- The manifest lists exactly the document rows in the dump, because it is read from the dump.
- Rule 1 means each of those files existed in R2 when its row was committed. Rule 2 means it still exists, unchanged, unless the register records its deletion.
- Because files do not change, checking them after the dump is as good as checking them at the instant of the dump. Every manifest file is checked in R2 and copied to and verified in the second copy.
- A file uploaded after the dump began is not in the manifest and is not required; the next run captures it with its row.
- A permanent deletion cannot begin while a backup run holds the operation lease, and a backup run cannot begin while a deletion holds it (section 17.10).
- If any manifest file is missing or fails its check, the set is marked incomplete and is not used.

**Method A in detail: commands, manifest and failure handling.** No PostgreSQL client tools were available where this document was written, so **none of the commands below has been executed.** Their option names and their documented behaviour were checked against the PostgreSQL reference pages. That they behave this way on a real archive of this schema is exactly what the prototype test at the end of this section must establish. [T] Table and column names are placeholders until the schema task fixes them.

| Purpose | Command | Documented behaviour relied on |
|---|---|---|
| Create the archive | `pg_dump --format=custom --file=db.dump --dbname=CONNECTION` run as the `backup` role against the direct endpoint. The password is supplied through the environment or a password file, never on the command line | Custom format; table data is written in `COPY` form unless `--inserts` is given, which is not used [V][PG-3] |
| List the archive | `pg_restore --list db.dump` | Prints the table of contents. [V][PG-4] Each table's data is expected to appear as an entry of type `TABLE DATA` naming its schema and table; the reference page's example does not show such a line, and the form is taken from the PostgreSQL source [A][PG-20] |
| Read the data without a database | `pg_restore --data-only --file=- db.dump` with no `--dbname` | With no database named, `pg_restore` writes an SQL script, described as equivalent to the plain-text output of `pg_dump`; `--file=-` sends it to standard output, and has been required for that since PostgreSQL 12; `--data-only` limits it to data [V][PG-4][PG-21] |
| Read one table only (used by the test, and as a cross-check) | `pg_restore --data-only --schema=SCHEMA --table=documents --file=- db.dump` | `--table` selects the named table and `--schema` its schema [V][PG-4] |
| Hash a file | Computed by the script while streaming the file. Equivalent by hand: `sha256sum db.dump` on Linux, or `Get-FileHash -Algorithm SHA256 db.dump` in PowerShell | — |

**How the manifest is built from the data script.** The script reads the output of the `--data-only` command once, as a stream.

1. Each table is expected to appear as a block that begins with a line of the form `COPY schema.table (column, column, ...) FROM stdin;`, continues with one line per row, and ends with a line containing only `\.`. The end-of-data line and the row format are documented. [V][PG-18] The exact header line is the convention of `pg_dump`'s plain-text output and is not spelled out on the reference page, so the first step of the prototype test confirms it. [A][T]
2. For every block, the script counts the lines between the header and the terminator. That count is the table's row count, because the `COPY` text format writes exactly one line per row and escapes any newline inside a value. [V][PG-18]
3. For the documents table, it also reads each row. Columns are identified by name from the block's header, not by position. Fields are separated by tabs; a null is written `\N`; backslash sequences are decoded as the format defines. [V][PG-18]
4. A block that ends without its terminator, or a stream that ends early, is an error.

From each documents row the manifest records:

| Manifest field | Source column (placeholder name) | Notes |
|---|---|---|
| Document identifier | `id` | |
| Content hash | `content_sha256` | The SHA-256 of the file; also the basis of its storage key |
| File size | `size_bytes` | |
| Storage key | `storage_key` | Empty for records that have no file |
| Document status | `record_kind` | Stored copy, reference-only, or tombstone (section 14.7) |
| Tombstone status | Derived: `record_kind` is tombstone | With the deletion's register reference |

The manifest also contains: the set identifier and time; the client and server versions; the row count of every table; the SHA-256 and size of the archive; and, added last, the SHA-256 of the manifest's own canonical form. Public-access status is not needed for the file checks and is restored with the database.

**How each document is checked against its R2 object.** For every manifest entry, by its status:

| Status | Check against R2 | Passes when |
|---|---|---|
| Stored copy | A metadata request for the storage key (`HeadObject`) | The object exists; its length equals the recorded size; the SHA-256 written into its custom metadata at upload equals the recorded hash. R2 stores custom metadata and returns it on a metadata request [V][CF-44][CF-49] |
| Stored copy, content check | Download and hash | The computed SHA-256 equals the recorded hash. Done for every object in the prototype test and while backups are manual; from increment 2f for every object new since the last complete set, and for all objects once a month |
| Tombstone | A metadata request for the key the file had, in R2 and in the second copy | In both, the key holds an empty **deletion marker**: zero length, with metadata naming the register event (section 17.10). If it holds content, the deletion was not completed or the content was put back. If the key is empty, the marker that keeps the content from being put back is missing. In either case the set is invalid and a deletion follow-up is raised |
| Reference-only | None | No object is expected, and none is looked for |

R2's object tag (ETag) is not relied on as a content hash: for multipart uploads it is documented as something else, and for single uploads its meaning is not stated. [V][CF-50] R2 can also store a SHA-256 checksum supplied at upload through the Workers interface [V][CF-44]; whether the S3 interface used by the backup script returns it is not documented, which is why the check uses custom metadata and, for content, a download and hash.

**How failures are handled.**

| Condition | Detected by | Result |
|---|---|---|
| `pg_dump` fails | Its exit status | The run fails. No archive is kept as a set |
| The archive cannot be read | `pg_restore --list`, or the data command, exits with an error; or the stream ends inside a block | The run fails before encryption |
| An expected table has no `TABLE DATA` entry, or the documents block or one of its columns is absent | Comparison with the table list read from the catalogue; the parser | The run fails |
| An object is missing | The metadata request reports that it does not exist | The set is invalid. The descriptor names the document |
| Size mismatch | Object length differs from the recorded size | The set is invalid |
| Checksum mismatch | Metadata hash or computed hash differs from the recorded hash | The set is invalid, with a corruption alert |
| A tombstone's key holds content, or holds nothing | The metadata request shows a length other than zero, or no object | The set is invalid, with a deletion follow-up |
| Any other error or interruption | The script exits abnormally | The set is invalid |

**Exit statuses are necessary, not sufficient.** PostgreSQL's reference pages do not document the exit codes of `pg_dump` or `pg_restore`, or what either does with a damaged archive. A non-zero exit always fails the run, but success is never inferred from a zero exit alone. The script also requires that the listing succeeds, that every expected table has a data entry and a correctly terminated block, that the stream ends cleanly, and that nothing was written to standard error. [A] What these tools actually do with a truncated or corrupt archive is established by steps P9 and P12 of the prototype test. [T]

**Failing safely.** A set is valid only if it has a descriptor that says `complete: true` **and** a seal. The seal is issued by PostgreSQL: the release function of section 17.10 accepts a completion only from the operation that still holds the lease under its current fencing token, records the descriptor's hash in the journal, and returns the seal record, which the tool then writes into the set. A process that has lost the lease cannot obtain one. The descriptor is written last before the seal, only after every earlier step has returned success, and it contains the hashes of the archive, of the encrypted archive and of the manifest. If manifest generation or any check fails, the script exits with a non-zero status, writes a descriptor that says `complete: false` with the reason where it still can, releases the lease with the outcome "failed", and raises an alert. No tool treats a set as usable unless it finds a complete descriptor, a seal that matches it, **and** every file's hash matching the descriptor. While the database is available the journal must agree as well. The restore tool refuses anything else. The previous complete set remains the restore point.

**Where a set is written.** Everything a run writes, in the backup bucket and in the second copy, goes under one namespace named after the run: `sets/(fencing token)-(operation identifier)/`. Every write is create-only. A run can therefore add to its own set and can alter no other set, whatever has happened to its lease in the meantime. The descriptor and the seal are copied to the status bucket under the same name, never under a fixed name such as "latest"; the API finds the latest sealed set from the journal (section 17.10).

**Script interface (proposed; none of this exists yet).** The names are placeholders; the contract is what matters.

| Command | Does | Exit status |
|---|---|---|
| `backup run` | The whole ten steps below | 0 only if the set is complete |
| `backup manifest --archive FILE --out FILE` | Steps 4 and 5 only: list the archive, build the manifest | 0 only if the manifest was built |
| `backup verify-set --set DIRECTORY [--deep]` | Re-checks a stored set: descriptor, seal, file hashes, and each manifest entry against R2 and the second copy; `--deep` downloads and hashes every object | 0 only if the set is valid |
| `restore verify --set DIRECTORY --database CONNECTION` | After a restore: row counts and the documents table against the manifest, then each stored copy against its file | 0 only if everything matches |
| `register check`, `register sync` | Section 16.13 | 0 only if the copies agree |
| `ops status` | Section 17.10 | — |

Exit status 1 means a check failed; 2 means the command could not run at all (no lease, no connection, a missing tool).

**The backup run, step by step.** The same ten steps are used by the founder's script and, from increment 2f, by the backup job.

| Step | Action | Fails the run if |
|---|---|---|
| 1 | For a manual run, take the operations lock on the founder's computer; the scheduled job of increment 2f has no such lock and is covered by mechanism M5 of section 17.10. Acquire the operation lease for a backup (section 17.10). Acquisition is a single conditional update, designed so that a backup cannot start while a deletion, a migration or another backup holds the lease [T]. It returns the fencing token that names this run's namespace | The lease is held; the operations lock is held by another tool |
| 2 | Pre-checks, as the `backup` role: the client's major version matches the server's. The list of expected tables and sequences is read from the system catalogue (`pg_class`), and `has_table_privilege` and `has_sequence_privilege` are called for each. [V][PG-22] The `information_schema` views are not used for this, because they show only what the role can already read and would hide exactly the gap being looked for [V][PG-23]. Any namespace without a seal is listed. The lock rules are not checked here, because the backup holds no credential that can read or change them; the scheduled lock check reads them at every run (section 17.10) | Any object is unreadable; versions differ |
| 3 | Run `pg_dump` in custom format over the direct endpoint. The dump is one snapshot of the database; writers are not blocked [V][PG-5] | `pg_dump` exits with an error |
| 4 | List the archive's table of contents and compare it with the expected tables | A table has no data entry; the archive cannot be read |
| 5 | Derive the manifest from the archive as described above: every document row with its identifier, hash, size, storage key and status, and the row count of every table. Compute the SHA-256 of the archive. The custom format has no documented integrity check of its own [V][PG-3] | The data cannot be read; the documents block or a column is missing |
| 6 | Renew the lease. Primary check: every manifest entry is checked against R2 according to its status | A stored copy is missing or differs; a tombstone's key holds anything other than its deletion marker |
| 7 | Renew the lease. Second-copy check: copy from R2 any stored copy that is absent; then verify that every stored copy exists there with the right size, and that its SHA-256 equals the recorded hash. Verify also that the key of every tombstone holds only its deletion marker in the second copy. Copies are made create-only (section 17.10). While backups are manual every file is hashed on every run; from increment 2f every newly copied file is hashed on each run and every file once a month | A file cannot be copied, or is partial or corrupt; a tombstone's key holds content or nothing |
| 8 | Encrypt the archive with the public key. Compute the SHA-256 of the encrypted file. Prepare the set descriptor: time, method, client and server versions, both hashes, the manifest's hash, row counts, the fencing token, the register's highest sequence number and the result of each step | — |
| 9 | Renew the lease. Run the register sync (section 16.13). Upload the encrypted archive, the manifest and an export of the register, including the installation deletion list of section 10.10, to the primary backup bucket and to the second copy. Confirm stored sizes in both places, and re-hash where the copy is on local disk | A stored size or hash differs; the register copies disagree |
| 10 | Renew the lease. Write the descriptor into the set, with `complete: true` only if every step passed; otherwise `complete: false` with the documents concerned. Call the release function with the outcome and the descriptor's hash. Only if it accepts, write the seal object into the set and copy the descriptor and the seal to the status bucket under the set's name. If the release is refused, or on any failure, no seal is written and an alert is raised; the previous sealed set remains the restore point | The release is refused |

The backup run changes nothing in the database except its own lease and journal entries, through the functions of section 17.10; the `backup` role has no other way to write. The result of a run is recorded in the journal and, for display, in the descriptor in the status bucket. The Worker is bound to the status bucket and not to the bucket that holds archives, because a storage binding cannot be limited to part of a bucket. [V][CF-44] The API's daily housekeeping finds the latest sealed set from the journal and reads its descriptor there in order to show the backup status on the dashboard, to evaluate stop rule S7 (section 14.8) and to set the "original unavailable" flag for any file a run reported missing. That flag is an availability status kept beside the public-access status; it does not alter the immutable document row.

**How completion is verified.**

| Question | Evidence |
|---|---|
| Is the dump whole? | `pg_dump` exit status; table of contents covers every expected table; row counts recorded |
| Does the manifest match the dump? | It was read from the dump |
| Does every referenced file exist and match? | Steps 6 and 7, against the hash that is also the file's key |
| Did the stored copies arrive intact? | Step 9 sizes and hashes, against the descriptor |
| Can the set be decrypted and restored? | Not provable by the machine that made it, which holds only the public key. Proven by the restore tests below, and by a monthly decrypt-and-list check that the founder runs with the offline key (proposed) [A] |

What this means for activity during a backup:

| Event while a backup runs | Outcome |
|---|---|
| A document is uploaded and its row commits before the dump starts | The row is in the dump; the file was stored first (rule 1); it is in the manifest and is checked and copied |
| A document is uploaded after the dump has started | Neither its row nor its file is part of this backup set. Both are captured by the next run |
| A notice is edited or published during the dump | Not in this dump, and consistently so: the dump shows the whole database at one moment |
| A migration is attempted during the dump | Not allowed. `pg_dump` and schema changes block each other [V][PG-5]; the deploy procedure takes a dump first and migrates afterwards (section 17.3). A migration also needs the operation lease, which the backup holds (section 17.10) |
| A permanent deletion is attempted during the run | Refused by design: the backup holds the operation lease (section 17.10) [T] |
| The run is interrupted | The set is incomplete and is not used. Nothing in production is affected |

**Detecting missing or incomplete document copies.**

| Check | Detects | When |
|---|---|---|
| Manifest verification (steps 6 and 7) | A file absent from R2 or from the second copy; a partial copy (size mismatch); a corrupted copy (hash mismatch) | Every backup run |
| Hash verification depth | While backups are manual: every file is re-hashed on every run, which is cheap at small scale. From increment 2f: every newly copied file on every run, and every file in the second copy once a month | As stated |
| Primary reconciliation | A document row whose file is missing from R2 or has the wrong size (should be impossible under rule 1); files in R2 with no row | Weekly, and after any restore |
| Dump self-checks | A dump that omits a table or sequence | Every backup run |

A file found missing from every copy is never ignored. The affected document is flagged in the dashboard as "original unavailable", the verification record is kept, and the admin tries to obtain the file again from the official source.

**Recovery objectives (proposed, decision D24).** RTO is counted from the moment the founder starts working on the problem; a solo operation has no on-call rota. [A]

| Scenario | RPO (most data that can be lost) | RTO (time to restore service) |
|---|---|---|
| Bad migration or accidental change, noticed within the point-in-time window | A few minutes | 1 hour |
| Problem noticed after the point-in-time window | Back to the last complete backup set. While backups are manual (Stage 1, and Stage 2 before increment 2f): normally under one working day, 7 days at worst. From increment 2f: 24 hours | 2–4 hours |
| Neon project or account lost | As the row above. R2 still holds every file the restored database refers to | 4–8 hours: new project or another PostgreSQL host, restore, repoint Hyperdrive |
| A single R2 object lost | None | 1 hour |
| R2 bucket or Cloudflare account lost | The database is unaffected. Files not yet in the second copy are missing: none while backups are manual, provided the local folder was kept up to date at each upload; up to 24 hours of new originals from increment 2f. Reconciliation lists exactly which | 1–3 days: new account or provider, re-upload, redeploy |

The weaker Stage 1 figure is a deliberate trade for not keeping backups at a third provider. What could be lost in Stage 1 is the founder's own recent data entry, which can be re-entered from the retained originals.

**Restore testing.** A restore test has three levels, and the restore log records which were run. Only the third may be reported as a successful full-system restore.

| Level | Passes when |
|---|---|
| 1. Database restore | The latest encrypted dump from the *second* copy decrypts with the offline key and restores by the procedure above; row counts match the manifest; the role tests and the function, trigger and privilege checks of step 7 pass |
| 2. Document restore | Working from the **restored** database: first, before the register is applied, the list of document rows equals the manifest of that backup set; then, after the register has been applied, every document row that is a stored copy has a file in the second copy whose SHA-256 equals its key. While the store is small (proposed: under 20,000 files) every file is checked. Above that, every file referenced by a currently published notice version is checked, plus a random 5 % of the rest |
| 3. Full-system restore | Levels 1 and 2 pass, **and** a scratch API instance connected to the restored database and to a scratch bucket filled from the second copy serves a sample of published notices, including their original files, end to end, and refuses a document that the register records as taken down or deleted |

- **First test before public release**, at level 3, as case 7 of the backup acceptance test below. This is a release gate.
- **Then every quarter** at level 3, and after any change to the backup tooling, the encryption keys, the role definitions or the PostgreSQL major version.
- **Record.** Date, level reached, duration, result and problems found are written to a restore log in `docs`.
- A failed or skipped test means the service is treated as having no backup until the test passes. A level 1 pass on its own is recorded as "database restore only" and is not described as a restore of the system.

**Prototype test for the backup manifest (a gate).** This is a small, reproducible test that must pass before the reliability of production backups is accepted, and before the larger acceptance test below is attempted. **It has not been run.** It uses a small test database of the same PostgreSQL major version as production and a test R2 bucket; nothing in it touches production.

*Fixture.* A test database with the proposed tables and a known number of rows in each, and a documents table containing:

| Fixture document | Row | Object in the test bucket | Purpose |
|---|---|---|---|
| F1 to F5 | Stored copy | Present; content matches the recorded hash and size | Valid documents |
| F6 | Tombstone | An empty deletion marker under the key the file had | A permanently deleted document |
| F7 | Reference-only | None | A record that has no file |
| F8 | Stored copy | **Deliberately absent** | A missing object |
| F9 | Stored copy | Present, same size, **content altered** so that its SHA-256 differs from the recorded hash | A mismatched checksum |

*Steps, expected results and pass conditions.*

| # | Step | Expected result | Passes when |
|---|---|---|---|
| P1 | Create the archive with the `pg_dump` command above; build the manifest | The manifest lists F1 to F9 with the correct identifier, hash, size, storage key and status; F6 is marked as a tombstone; the row count recorded for every table equals the known fixture count; the archive's SHA-256 is recorded | Every field of every entry is correct; counts match exactly |
| P2 | Run the checks against the test bucket | F8 is reported missing; F9 is reported as a checksum mismatch; F6 is confirmed to hold only its deletion marker and is not reported as missing; F7 is not looked for | Exactly these two faults are reported, and no others |
| P3 | Let the run finish | The descriptor says `complete: false` and names F8 and F9; the exit status is non-zero; the lease is released with the outcome "failed" | The set is not marked complete |
| P4 | Present that set to the restore tool and to `backup verify-set` | Both refuse it | Neither proceeds |
| P5 | Repair the fixture (store the correct F8 and F9 objects) and run again | The set is complete; exit status 0; the descriptor holds the three hashes and the set carries a seal | The set is marked complete |
| P6 | Restore the complete set into a **separate** test database | The restore finishes; row counts and the documents table equal the manifest | Exact equality |
| P7 | Verify references from the restored database | Every stored-copy document (F1 to F5, F8, F9) has an object whose SHA-256 equals its recorded hash; F6 has only its marker, F7 has none, and neither is reported | Every reference verified; nothing falsely reported |
| P8 | Reject invalid sets: truncate the archive; alter one byte of the manifest; pair the manifest of one set with the archive of another; remove the descriptor; remove the seal | Each is refused before anything is restored | All five are rejected |
| P9 | Unreadable input: give the manifest command a file that is not an archive | It fails with a non-zero status and writes no manifest | No manifest is produced |
| P10 | Put the original content back under the key of the tombstone F6; separately, remove F6's marker so that the key is empty | In both cases the set is invalid, with a deletion follow-up | Both faults are reported |
| P11 | Run twice with no change to the data | The two manifests are identical apart from the set identifier and time | Identical |
| P12 | Truncated archive given directly to the tools: cut the archive file short, then run the listing command and the manifest command on it | What `pg_restore` does is recorded exactly: its exit status, its messages and its output. Whatever it reports, the manifest command fails with a non-zero status and produces no manifest | No manifest is produced. The observed behaviour is written down, and the assumptions of the procedure are corrected if it differs |

*Recording.* The commands run, their output, the tool versions and the result of each step are written to the restore log in `docs`. The gate is passed only when all twelve steps match their expected results in one run. If the form of `pg_restore`'s script output differs from what step 1 of the manifest procedure assumes, the procedure is corrected and the test repeated; it is not waived.

**Backup acceptance test.** Production backups are not considered reliable, and the public-release gate is not met, until the prototype test above and every mandatory case below have passed on the real services: a Neon project, the R2 buckets and the second copy, not a local simulation alone. [T] The test is repeated after any change to the backup tooling, the provider, the role definitions or the PostgreSQL major version, and its results are recorded in the restore log. As of this version, none of it has been run.

| # | Case | Passes when | Mandatory |
|---|---|---|---|
| 1 | Backup under write load: notices and documents are created continuously while a run takes place | The set is complete; after a restore the documents table equals the manifest exactly; every file is present and matches its hash | Yes |
| 2 | Upload in flight: a file is stored but its row is committed only after the dump starts | The restored database has no row for it and no check fails | Yes |
| 3 | Missing file: on staging, one referenced file is made absent from both R2 and the second copy before the run. Separately, a file is removed from the second copy only | In the first situation the run records the set as incomplete and names the file. In the second it re-copies the file from R2, verifies it and completes | Yes |
| 4 | Corrupt file: one byte of a file in the second copy is changed | The hash check fails; the set is incomplete | Yes |
| 5 | Damaged archive: an upload is cut short; separately, a stored archive is truncated afterwards | The first is caught by the size and hash check in step 9. The second is caught when the restore compares the stored file with the hash in the descriptor, before anything is restored | Yes |
| 6 | Privilege gap: a table is created without a grant to `backup` | The run fails at the pre-check, before any dump is written | Yes |
| 7 | Full restore: from the second copy only, on a different machine and into a new project, with the offline key | Level 3 of the restore test passes: database, every referenced file, role tests, and notices served end to end | Yes |
| 8 | Wrong pairing: a manifest from one set is presented with the archive of another | It is refused before anything is restored, because the manifest's hash is not the one in the descriptor. If a matching descriptor is forged as well, the restore still detects that the restored documents table and the manifest differ | Yes |
| 9 | Deletion drill: a document is permanently deleted (section 16.12) after a backup; that older backup is then restored | The recovery hold is in force; the register is proven complete and applied before anything is served; the deleted document is not served and no check reports it as unexpectedly missing | Yes |
| 10 | Interrupted run: the run is stopped during step 7 | The set is incomplete; the previous complete set is untouched; after the lease expires and the grace period passes, the next run succeeds | Yes |
| 11 | Timing: duration, sizes and the measured restore time are recorded | The restore time is within the RTO above, or the RTO is revised | Yes |
| 12 | Method B or method C, if the founder wants either evaluated: three runs under write load using an exported snapshot, or a temporary branch | The manifest obtained that way equals the archive-derived manifest every time, and for method B the session survives the run. If not, the method is recorded as unavailable on this configuration | No |
| 13 | Coordination: the six lease tests of section 17.10 | All six behave as stated | Yes |
| 14 | Register drill: a takedown is made **after** the last backup; that backup is then restored | The event is found in the witness, imported, and enforced before the hold is cleared; the taken-down content is not served at any point | Yes |
| 15 | Register write failure: the write to the witness is made to fail during a takedown | The takedown is recorded and is **not** in force, and the dashboard says so; when the write succeeds the takedown takes effect; exactly one event exists in each copy. Test RD-1 of section 17.11 gives the detail | Yes |
| 16 | Incomplete register at recovery: a hole is made in the witness before a restore, with no copy that could fill it | The recovery tool reports `REGISTER_INCOMPLETE` and nothing is served, as the fail-closed rule of section 16.13 requires | Yes |
| 17 | In-place restore: on staging, the database is rolled back with Neon's instant restore to a moment before a takedown, once with the recovery hold set beforehand and once without | With the hold set, nothing is served until the register has been applied. Without it, the register check finds the database behind the register and closes the register gate within the check interval; the time taken is recorded | Yes |
| 18 | Failure injection, concurrency and the manual deletion procedure: every Stage 1 test of section 17.11 | Every test meets its pass condition on the real services that its last column names | Yes |

### 17.9 Disaster recovery and provider unavailability

**If a provider becomes unavailable.**

| Provider | Effect in Stage 1 | Additional effect in Stage 2 | Response |
|---|---|---|---|
| **Cloudflare** (Workers, R2, DNS, Access) | API, dashboard and file downloads are unreachable. The app keeps working from its offline copy, and local reminders still fire | Push dispatch stops; outbox rows wait | Short outage: wait. No failover is practical at this scale, because DNS is with the same provider. Loss of the account: deploy to a new account, or re-host the API elsewhere (Hono also runs on Node.js [A]), and restore data from the second copies. A new deployment starts closed. The register witness is in a separate account (decision D46) and is expected to survive: a new key for it is issued there, the proof is run on it, and the service can reopen once the database is level with it. This takes days, not hours. If the witness were kept in the main account it would be lost with it, and the service would stay closed (section 16.13, limit 2) |
| **The witness account** (register witness, decision D46) | While it cannot be reached, or its key is refused, a new takedown cannot take effect; the emergency withhold list is available. Public serving stops after 20 minutes | — | Wait, or issue a new key from the witness account. If the account itself is lost, the register cannot be proven and the service stays closed (section 16.13, limit 2); decision D42 |
| **Neon** | API reads fail once cached responses expire; admin work stops; the app continues from its offline copy | Processor and dispatcher pause; jobs and outbox rows resume afterwards | Short outage: wait. A proposed mitigation is for the Worker to serve the last cached public response when the database is unreachable; this needs a prototype, and it could apply only within the 20 minutes for which the register gate stays open without a fresh check (section 16.13). [T] Long outage (proposed threshold: four hours with no recovery estimate): restore the latest dump to another PostgreSQL host and repoint Hyperdrive |
| **Google Cloud** | **No effect.** Stage 1 does not use it | Collection, processing and scheduled backups pause. Published data, the API and the app are unaffected. If FCM is affected as well, pushes are delayed, retried, then expired, and the in-app inbox catches up at the next sync | Wait. Upload documents by hand, and run backups by hand from the founder's computer with the copy of the `backup` credential kept in the password manager (section 17.8) |
| **Gemini API or a cloud OCR service** | No effect | Drafts or OCR escalation are unavailable | Manual entry; the reviewer reads the original |

**Other recovery scenarios.**

| Scenario | Recovery |
|---|---|
| Bad deployment | Roll back the Worker version or, in Stage 2, the processor image tag |
| Bad migration or accidental data change | Close the public-access switch first (section 16.13). Neon's instant restore overwrites the branch in place and keeps the previous state as a backup branch; connection details do not change. [V][NEON-12] To inspect before committing, create a branch from the earlier moment first, check it, then restore. Whether roles and passwords are affected by a restore is not documented and is checked in the first rehearsal [T] |
| Any restore of the database, for whatever reason | The Owner closes the public-access switch before the restore begins. It is a Worker secret, outside the database and outside R2, so the restore cannot undo it, no application process can open it, and nothing is served publicly while it is closed. If a restore happens without it, the register check finds the database behind the register and closes the register gate. A successful restore is not treated as proof that content may be served: the register must be shown complete, imported and enforced, the operation lease cleared and the fencing counter advanced, and only then does the Owner open the switch (sections 16.13 and 17.10). If the register cannot be shown complete, nothing is served |
| The register witness is lost, with or without the database | The unrecoverable case of section 16.13. The service stays closed, every surviving copy is preserved, the incident and the unresolved range are recorded, and an investigation is opened. There is no override |
| R2 object deleted | Refused by the bucket lock, except while the Owner has it lifted for a permanent deletion; otherwise restore from the second copy, through the restore procedure |
| Provider account locked or compromised | Recovery codes; second copies of data outside that provider; rotate all secrets |
| Backup private key lost | No recovery of existing backups. Generate a new key pair, take fresh backups immediately, and record the incident. Prevention is the two offline copies |
| Founder unavailable | The app shows automatically when it was last updated and, after longer periods, marks open notices as not maintained (section 14.8). Written runbooks in `docs`; emergency access to the password manager for a trusted person (founder decision) |

### 17.10 Coordinating backups, permanent deletions and migrations

Version 0.4 coordinated a backup run and a permanent deletion with marker objects: each checked for the other's marker and then wrote its own. That is not a lock. If a backup and a deletion start at almost the same moment, each can check, find nothing, and proceed before either marker is visible. The result could be a backup that copies a file the deletion has just removed, or a deletion whose progress nobody can reconstruct. This section replaces the markers with a mechanism whose acquisition is atomic. It is a proposal (decisions D37, D40 and D43) and has not been built or tested. Version 0.6 added a fencing token and the rules under "Fencing" below, because a lease held in PostgreSQL is not visible to the storage systems these operations change. Version 0.7 moved every destructive operation in cloud storage out of the founder's tool and into one dedicated executor, because version 0.6 still let an old process act once. The version 0.8 review found that no design examined makes R2 itself refuse a stale lock change. From version 0.9, Stage 1 therefore has no executor: the storage steps of a deletion are carried out by the Owner by hand, by the procedure in this section. The executor design is kept in section 26.2 as deferred (decisions D43 and D45).

**Mechanisms considered.**

| Mechanism | Assessment |
|---|---|
| Check for a marker object, then write one | Not atomic. Two operations can both pass the check. **Rejected** |
| A conditional, create-only write to R2 | R2 documents conditional writes [V][CF-49], so an atomic "create if absent" may be achievable. But the lock would live apart from the record of what the operation has done, and an object has no expiry. Not used as the lock; the bucket lock already relied on elsewhere is a different thing and is not a mutual-exclusion lock. Version 0.6 does use create-only writes, but as a fence on individual objects (see "Fencing" below), not to decide who holds the lease |
| A PostgreSQL advisory lock | Atomic, but held only while one database session lives, and released without trace when the connection ends. [V][PG-17] These operations outlast a connection, and they change R2 and a removable drive as well as the database. If the process died, the lock would vanish while a half-finished deletion remained, with nothing to say how far it got. **Not sufficient alone; not used** |
| **A lease row and an operation journal in PostgreSQL** | Acquisition is one conditional `UPDATE`, which the database serialises. The same transaction records who holds it, for what, and until when. It survives crashes, restarts and reconnections. **Proposed** |

The database is the right home for it because every one of these operations already needs the database to be reachable. If the database is down, none of them can start, so there is nothing to coordinate.

**What is covered.** One lease protects the "evidence store": the immutable database records, the originals bucket, the backup sets and their copies. At most one of the following holds it at any time.

| Operation | Kind | Who holds the lease | Lease length (proposed) [A] |
|---|---|---|---|
| A backup run: dump, manifest, file checks and copies, upload | Backup | The `backup` role, through the functions below | 2 hours, renewed at every step, and never beyond 3 hours from acquisition |
| The critical section of a permanent deletion: database changes, replacement of the R2 objects by deletion markers, cache purge, and the same in online second copies | Deletion | The Owner's tool, with the migration role, for the database step. The operation then stays open while the Owner carries out the storage steps by hand | 1 hour, renewed at every step, for the database step. The operation is open from the start of the database step until the phase events for the database, primary storage, cache verification and the local copy are all in force (section 16.12, statuses 4 to 7). It does not stay open for follow-ups such as a disconnected drive. The delay before it starts is not part of it, and no lease is held then. The lease cannot stop a request made by hand, and is not claimed to |
| Destroying backup sets in the expedited mode of section 16.12 | Backup destruction | The Owner's tool, from an intent recorded by the Owner; the storage steps by hand | As for a deletion |
| Any production migration | Migration | The Owner, with the migration role | 1 hour |
| A recovery after a database restore, from the moment the restored database exists until the Owner reopens the service (section 16.13) | Recovery | The Owner, with the migration role | Held until released |

Publishing, uploads, takedowns and rechecks do not take the lease and are never blocked by it. A backup sees one consistent snapshot whatever they do (section 17.8). A restore test does not take it either, because it works on scratch copies.

**The lease and the journal.**

| Record | Contents |
|---|---|
| Lease (one row) | Current operation identifier, kind, owner, time acquired, expiry time, and the fencing token: a counter that only ever increases |
| Journal (one row per operation) | Operation identifier, fencing token, kind, owner, start time, for a backup the hash of its sealed descriptor, targets (for a deletion, the document hashes), the last phase completed, the time of the last renewal, and the outcome: active, completed (not used for a deletion), online steps done (for a deletion), failed, abandoned, superseded by a restore, or needs review |
| Follow-up (one row for each copy still to be treated after a deletion) | The deletion it belongs to, the copy, the due date, its state (open, treated, destroyed on the Owner's statement, closed on the Owner's statement, or lost), and the check or statement that closed it, with the time |

**Acquiring the lease atomically.** The operation's tool generates a random operation identifier and calls one function. In a single transaction the function runs one conditional `UPDATE` on the lease row, which succeeds only if no operation holds it (or, for the one case described below, only if an expired backup held it), adds one to the fencing token, and inserts the journal row. It returns the token. If the `UPDATE` changes no row, the function reports who holds the lease and the caller stops without having done anything.

The lease row is created once, by a migration, so acquisition is always an update of an existing row and never an insert. When two callers arrive together under PostgreSQL's default isolation level, the second waits for the first transaction to finish and then re-evaluates its condition against the updated row. [V][PG-16] The row then no longer satisfies the condition, so the second caller changes nothing. That exactly one caller obtains the lease is an inference from that documented behaviour, which holds because the condition reads only the lease row itself; the documentation does not describe it as a lock. [A] It is the same pattern as the per-host lease of section 13.7, and it is to be tested there and here. [T]

**Identifying the owner.** The operation identifier and its fencing token, together with the calling role, are the proof of ownership. Every function checks that the calling role is one permitted for the operation's kind, so that the `backup` role, which can read the lease row, cannot renew or release an operation that is not a backup. Every later call (renew, record a phase, release) is conditional on the lease still naming that identifier and that token. The owner field is descriptive: the role, and the machine or job execution that started it.

**Renewal, and the rule for external changes.** The holder renews the lease at each step. **Immediately before any action outside the database** (copying to or removing from a second copy, uploading a backup set) the tool calls the renew function. The storage steps of a permanent deletion are not covered by this rule: they are made by hand and are governed by the manual procedure below, and the lease is not claimed to restrain them. If the renewal fails because the lease is no longer its own or has expired, the tool stops at once and does nothing further. Where one step performs many small external actions, such as copying many files, the lease is renewed before the batch and again at least once a minute during it. [A] The upload of the descriptor in the last step of a backup is an external action too, and is preceded by a renewal like any other. Renewal makes a stale process stop early; it is no longer what safety rests on. The fencing rules below are.

**Releasing.** One function call, conditional on ownership, clears the lease and writes the outcome to the journal in the same transaction. For a backup that completed, the same call records the hash of the set's descriptor and returns the seal (mechanism M2 below). A repeated call by the same operation with the same descriptor hash returns the same seal, so that a crash between the release and the writing of the seal object can be repaired. A release by a caller that is not the holder changes nothing and raises an alarm.

**How a deletion moves through the lease.**

1. *Intent.* The Owner's tool records the intent. No lease is taken. The API Worker copies the event to the witness and it is enforced, which only authorises.
2. *Delay.* At least 24 hours, or one hour for an intent marked urgent. [A] A "deletion cancelled" event withdraws the intent. Recording a cancellation and starting the deletion both lock the intent's row, so PostgreSQL lets exactly one of them succeed; a cancellation is refused once the deletion has started.
3. *Start.* The Owner's tool acquires the operation lease under the kind "deletion". The database function checks, inside its transaction, the token, that the intent is in force and was recorded with the migration role, that it has not been through a recovery since it was recorded, that no cancellation exists in any state, and that the delay has passed. It makes the database changes and marks the operation "storage pending". The tool's process then ends. The lease row still names the operation, which stays open and is never released by time: no backup, migration or other deletion can acquire the lease.
4. *Storage.* The Owner carries out the manual procedure below. Its step 3 records in the journal that a lock is about to be lifted, and its step 10 records the remaining phase events and closes the operation, which frees the lease. Follow-ups stay open outside the lease, and the deletion is not complete until section 16.12 says so. At the start of a session the tool resumes the open operation, which issues a new fencing token to it, and every database call of that session is made under that token. If the session is interrupted, the operation stays open until the Owner continues it, in a session that resumes it again.

Stop rule S9 applies when an operation has been open for more than one hour.

**Expiry and abandoned operations.** What happens when a lease expires without being released depends on the kind, because the kinds leave different things behind.

| Kind | If its lease expires | Why |
|---|---|---|
| Backup | After a further grace period (proposed 15 minutes), a new **backup** may take the lease. A destructive operation may start only when every abandoned backup in the journal has a recorded exclusion, however many backups have run since (mechanism M5 below). The acquisition marks the old journal entry "failed: abandoned". The stale process, if it is still alive, stops at its next renewal | An interrupted backup leaves nothing inconsistent. Its set has no seal and is never used |
| Deletion, backup destruction, migration, recovery | **Nothing may take the lease automatically.** It stays held. Every other covered operation is refused, the dashboard shows "operation needs review", and only the Owner can resume or close it. | A half-finished deletion must be finished. Letting a backup run across it would be exactly the hazard this section exists to prevent |

**When a process crashes half-way.**

| Kind | What may be left | What to do |
|---|---|---|
| Backup | A partial set with no seal; possibly some files already copied to the second copy, which is harmless | **Restart from the beginning** with a new operation. Never resume. The partial set is ignored and later cleaned up |
| Deletion | Some phases done, some not. The journal records the last completed phase, and the register holds the intent and each phase event (section 16.13) | **Resume the same operation; never start a new one.** Every phase is idempotent and only ever moves forward: replacing an object that already holds its deletion marker, or replacing a row that is already a tombstone, changes nothing. There is no rolling back, because a deleted file cannot be restored |
| Backup destruction | Some sets destroyed | Resume the same operation; each deletion is idempotent |
| Migration | Either fully applied or not at all, when it runs in one transaction | Check the migration history, record the result in the journal, release |

**How the operator decides whether it is safe to resume or restart.** A status command prints the lease and the journal entry and, for a deletion, checks each target in each place. The decision follows from what it shows.

| What the status shows | Decision |
|---|---|
| The lease is held and was renewed recently | The operation may still be running. Wait for the lease to expire, or stop the process first if it is known to be hung. Do nothing else |
| An expired backup lease | Safe to start a new backup. Nothing needs repair |
| An expired deletion lease, with the intent event in force and present in the witness | Safe to resume, and resuming is required. The Owner's tool calls the resume function; for the storage steps the Owner first applies the recovery rule of the manual procedure, which puts the lock back. Resuming re-takes an expired lease only for the operation that is already open, and issues a new fencing token; it then verifies the outcome of each phase recorded as done, and continues from the first phase not recorded |
| An expired deletion lease, with the intent event missing from the witness | No destructive step can have run, because section 16.13 forbids it before the intent is confirmed. Complete the register writes, then resume |
| A journal entry that does not match what is found (for example a phase recorded as done but the object still present) | Do not proceed automatically. Treat as an incident: investigate, repair by re-running that phase, and record what was found |
| An expired migration lease | Check the migration history. If applied, close the journal entry as completed. If not, close it as failed and re-run the migration under a new operation |

**Fencing: keeping a stale process from changing external storage.** R2, a second storage provider and a removable drive know nothing about a lease held in PostgreSQL. Version 0.5 renewed the lease immediately before each external action and said that the remaining race "cannot be removed entirely". That is not good enough for deletions: a process that was paused, lost its lease and later woke up could still act once. This part replaces that paragraph.

One principle governs it. **A token fences only where the receiver checks it.** PostgreSQL can check a token. R2, a second storage provider and a disk cannot compare a number issued by PostgreSQL, and nothing here says they do. So the token is used where it is checked, and for every external operation the design relies either on something the destination itself enforces, or, where the destination enforces nothing useful, on making sure the stale process cannot be running.

**The fencing token.**

| Question | Answer |
|---|---|
| 1. How is it generated? | It is a counter on the lease row. The conditional `UPDATE` that takes the lease adds one to it and returns the new value in the same statement. [V][PG-24] No two operations can receive the same value, for the same reason that no two can take the lease (above). [A][T] |
| 2. How is it tied to the lease? | The lease row and the journal row both store it, and the journal allows each value once. Resuming an operation, and taking over an abandoned backup, issue a new value |
| 3. Where is it included? | As an argument to every lease and journal function. Inside the database transaction of a deletion. In the name of the namespace of everything a backup writes, `sets/(token)-(operation identifier)/`. In the custom metadata of each object written, as a record |
| 4. Which receiver checks it? | **PostgreSQL does.** Every function compares it with the lease row in the statement that makes the change. The database step of a deletion is a function owned by the migration role. It locks the lease row and compares the token inside the same transaction as its changes, so the lease cannot change hands before that transaction commits, and a call under an old token is refused by PostgreSQL. [V][PG-17] **R2, the second copies and the drive do not.** The token appears in object names and metadata there for separation and for the record, not as a check |
| 5. How are older tokens rejected? | In PostgreSQL the statement changes no row and the function raises an error. Outside PostgreSQL an older token is not rejected as such; the table below says what stops the stale process instead |
| 6. How does it survive restarts and recovery? | It is a column in the database, so a process restart does not affect it. A database restore can take it back. The restore tool therefore advances it, before any operation may start, to above the highest token it can find anywhere: the restored journal, the journal export in the backup sets, and the namespaces present in the backup bucket, the status bucket and the second copy, plus a margin of 1,000. [A] |
| 7. How are reuse and roll-back prevented? | No function lowers it, a trigger rejects any update that would, and only the lease functions can write the row. Each namespace name also contains the random operation identifier, so even a number issued twice after an unnoticed roll-back could not address another operation's objects, and a create-only write would refuse to overwrite them in any case |

**Five mechanisms.** Each external operation below is protected by one or more of them, with one exception: the storage steps of a permanent deletion are protected by no mechanism of this kind. They rely on the manual procedure that follows the table, which is a human control.

| | Mechanism | Enforced by |
|---|---|---|
| M1 | **Own namespace, create-only.** A backup writes only under `sets/(token)-(operation identifier)/`, and every write is create-only. It can add to its own set and can alter nothing else | R2: a create-only write is refused if the object exists, for a single upload and for the completion of a multipart upload [V][CF-49]; the backup bucket's lock also refuses overwriting [V][CF-19] |
| M2 | **The seal.** A backup set is valid only if the release function accepted its completion. That function is conditional on the token, records the descriptor's hash in the journal and returns a seal record, which the tool then writes into the set as a seal object. A process whose token is stale is refused and has nothing to write | PostgreSQL |
| M3 | **A key is never vacated.** A permanent deletion does not leave an empty key behind. It replaces the content with an empty **deletion marker** under the same key. Every upload of an original, and every copy to a second copy, is create-only. A process still holding the old content therefore cannot put it back: the key exists | R2 for the originals bucket: documented for the S3 interface [V][CF-49][CF-42], and to be confirmed for the Workers interface, which the API's uploads use [A][T]; the local file system for the second-copy folder and the drive, through exclusive file creation [A][T]; a second provider only if it documents create-only writes |
| M4 | **The operations lock, for local files only.** The founder's tool holds an exclusive operating-system lock while it changes the local second-copy folder or the removable drive, and during a manual backup. A paused process still holds the lock, so no second instance can start on that computer; a process that has ended cannot wake up. Version 0.6 also relied on this for cloud storage. Version 0.7 does not | The operating system of that one computer [A][T]. It is not a provider-enforced mechanism |
| M5 | **Exclusion before destruction.** While the journal holds any backup marked abandoned whose exclusion has not been recorded, no destructive operation may start. It makes no difference whether other backups have run and released normally since | The platform that ran it (below), and the operations lock |

One further measure detects instead of preventing: every backup run checks that each tombstone's key holds only its marker, in R2 and in every second copy, and lists any namespace without a seal (section 17.8). It is a backstop, not a fence.

**Permanent deletion in cloud storage: the manual procedure (Stage 1).** Version 0.7 gave these steps to a deletion executor. The version 0.8 review found no way to make R2 refuse a lock change from a caller that should no longer be acting (section 25.3), so Stage 1 has no automated actor for them. The Owner carries them out by hand. This procedure is a human control. It is **not fencing**: nothing at R2 tells a right request from a wrong one made with the same credential. It does not prevent a mistake by the person carrying it out, and while a lock is lifted the bucket is less protected than at any other time. It reduces those risks and says what remains. None of it has been run.

**What is fixed in advance: the storage inventory.** One file in the repository lists, for each environment: the name and ID of the main Cloudflare account and of the witness account; and for each bucket the account it is in, its name, its jurisdiction, its creation date as the provider reports it, its purpose, whether any procedure may ever lift its lock, and the SHA-256 of its two lock files. [A] Four rules apply to it.

- Every bucket name contains its environment, so that a production name and a staging name are never equal, in any account. A command aimed at the wrong account or environment then finds no bucket of that name. [A]
- R2 documents no bucket identifier apart from the name. The description of a bucket returned by the provider holds its name, creation date, location, jurisdiction and storage class. [V][CF-76] Where this procedure says "bucket identity" it means the account ID, the name, the jurisdiction and the creation date together. A bucket that was deleted and created again under the same name is expected to show a different creation date. [T]
- Each bucket has a **fixed** lock file, which is its normal configuration, and, if its lock may be lifted, a **lifted** file. Every rule identifier in a lock file begins with the bucket's name, so that a file cannot be applied to another bucket unnoticed. [A]
- The register bucket has no lifted file. The founder's tool refuses any changing command that names it. No procedure in this document lifts its lock. It is in the witness account, for which the tool holds a read credential only, and for which no session credential is ever created.

**The credentials involved.**

| Credential | Where it is | What it allows | Notes |
|---|---|---|---|
| Read-only storage credentials | For the main account: one in the founder's tool and a separate one in the API Worker, for the lock check. For the witness account: the same, issued in that account | Listing buckets, viewing bucket configuration, and reading and listing objects, in every bucket of the account each belongs to. [V][CF-45] They change nothing | They are what every check in this procedure reads with, so that a check never depends on the credential being checked |
| Session credential | Created by the Owner in the Cloudflare dashboard at the start of a session, with an expiry; deleted at the end. Never stored in a file, a service or the repository | As documented, the only R2 permission that can edit bucket configuration also allows creating, listing and deleting buckets and reading, writing and listing objects, in the whole of the account it belongs to. [V][CF-45] Only the object permissions can be limited to named buckets. [V][CF-45] It is created as an account token of the main account, never as a user token, because a user token follows the user and not the account. [V][CF-45][CF-83] | **It is treated as able to destroy any stored file and any bucket in the main account.** No evidence was found that a lock-changing credential can be limited to one bucket; item PV-10 tries it. The register bucket is in the witness account. That this credential cannot reach it is expected and not demonstrated (item PV-15) |
| The founder's sign-in to the main account | The founder, with multi-factor sign-in | Everything in the main account | The fallback for putting a lock back when the session credential cannot be used |
| The key with which the API writes register events | A secret of the Worker, in the main account | Reading, writing and listing objects in the register bucket only. [V][CF-45] | Issued as an account token of the witness account. [A] It is not described as able to edit bucket configuration. What it could do to an object if the lock were absent is not stated (item PV-16). [T] |
| The sign-in to the witness account | A separate user, with its own email address, password and second factor. It is not a member of the main account, and the main sign-in is not a member of the witness account. Its email address, and the way that address is recovered, depend on nothing in the main account: not on a domain whose DNS or mail is handled there [A] | Everything in the witness account | Used only to create the bucket, set its lock once, issue keys, make a check each quarter, and recover. Never used during a deletion session |

A token can be given an expiry, and can be restricted to stated client addresses. [V][CF-59][CF-77] Which expiry values can be chosen was not read; if two hours cannot be set, the shortest value offered is used and deletion at step 9 is the control (item PV-8). The session credential is restricted to the founder's current address where the connection has a stable one. [A][T] It then cannot be used from the second device, which is why the dashboard, and not the credential, is the second way to put a lock back. No documented call lists the permissions of the token in use: the verification call returns its status (active, disabled or expired) and its expiry. [V][CF-77][CF-78] The scope is therefore confirmed in the only two ways available. The Owner reads the permission summary shown when the token is created and records it in the session log. The tool then verifies the token's status and expiry, and uses it to list the account's buckets, which must equal the inventory. That shows the token belongs to the intended account and is active. It does not show what the token cannot do, and the procedure never relies on that.

**How each step is run.** Each step is one command of the founder's tool, started by the Owner. The command makes its checks, shows what it is about to change, waits for a typed confirmation, sends at most one changing request, reads the result back and exits. No command that changes anything loops, and none runs in the background or on a schedule. The tool prints the time since the lock was lifted at every command; no timer runs by itself, so the Owner sets one at step 4. [A] A command refuses to send its request if more than two minutes have passed since it asked for confirmation [A], which narrows, and does not close, the case of a computer that sleeps in the middle of a command. Every request names the account ID from the inventory; the lock method carries it in its address. [V][CF-74] The tool's or the provider client's default account is never used. [V][CF-80] If the tool cannot be used, the runbook gives the equivalent provider commands; the command that sets a lock from a file asks for confirmation unless told not to. [V][CF-73] Every check is then made by eye, which is weaker, and the session log says so.

**Preflight checks.** All of them pass before any lock is changed. If one fails, the session stops. No lock, object or setting has been changed by then; if the session credential already exists, it is deleted.

| # | Check | Passes when |
|---|---|---|
| P1 | The intent | It is in force; its copy in the witness has the same hash; it was recorded with the migration role; it has not been through a recovery since; no cancellation exists; its delay has passed; the database step is recorded; and the operation is open in the journal and has been resumed by the tool for this session, under a new token |
| P2 | Nothing else is in progress | No backup is running and no abandoned backup lacks its exclusion; no other deletion session is open; the register state is `REGISTER_COMPLETE`; the last scheduled lock check ran within ten minutes and found no difference [A] |
| P3 | The environment | The tool's environment is the one the intent names. For production the Owner types the environment's name |
| P4 | The account | The read-only credential and, once it exists, the session credential each list the buckets of the main account, whose ID the inventory gives, and the list equals the inventory's. The witness account's read-only credential lists the buckets of the witness account in the same way. The output of the provider client's "who am I" command is not relied on, because its content is not documented [V][CF-81] |
| P5 | The bucket | Its name, jurisdiction and creation date, as the provider reports them, equal the inventory. [V][CF-76] Its purpose is the one the intent needs. It is not the register bucket. It has no public address [T] |
| P6 | The current lock configuration | Read with the read-only credential, it equals the bucket's fixed file. If it already differs, this is an incident and not a deletion session |
| P7 | The lock files | The inventory and the lock files are unchanged from a commit, with nothing uncommitted, and the Owner compares the commit the tool prints with the one recorded at the last rehearsal. [A] The SHA-256 of the lifted file and of the fixed file equal the inventory's values. Every rule identifier begins with the bucket's name. The tool displays both hashes, the Git commit they come from, and the difference between the current configuration and the file about to be applied: which rules would disappear and which would stay |
| P8 | The targets | Each key in the intent exists in that bucket, is named by the hash in the intent, and has the size, the tag and, where one was stored at upload, the checksum that the database recorded. The content is not downloaded. [A] A key that already holds a deletion marker is reported as done and skipped. The tool prints each key, its size and its stored time |
| P9 | The session credential | It was created as an account token of the main account, which the Owner records; it is verified at that account's own verification address [V][CF-78]. Whether a user token would be refused there is not stated. [T] The verification call reports it active, with an expiry no more than two hours away [A][V][CF-78]; the Owner has recorded its permission summary |
| P10 | The other locks | The lock configuration of the backup bucket, read with the main account's read-only credential, and that of the register bucket, read with the witness account's, equal their fixed files. The register bucket's name, jurisdiction and creation date equal the inventory |
| P11 | The second copy | A backup run, or at least its file-copy step, has completed since the most recent upload, and its file check found every stored original in the second copy (section 17.8). Lifting the lock exposes every other file in the bucket, so each must have a copy to repair from |
| P12 | The Owner | Thirty minutes without interruption; mains power; sleep disabled; and a second device signed in to the main account, on a different network connection, from which a lock can be put back. The sign-in to the witness account is signed out on every device [A] |

**The steps.**

| Step | Who or what | Action | Check before going on |
|---|---|---|---|
| 1 | The tool, read-only | Runs P1 to P8, P10 and P11. Prints the plan: account, bucket, keys, file hashes and the difference | Every check passes; the Owner reads the plan |
| 2 | The Owner, then the tool | The Owner creates the session credential with an expiry of two hours [A] and records its summary. The tool runs P9 and repeats P4 with it. The Owner confirms P12 | The credential is active and belongs to the intended account |
| 3 | The tool | Records in the journal, through a database function, that the lock of the named bucket is about to be lifted | The dashboard shows a warning, and from now on the API refuses uploads to that bucket. [A] Both last until the tool has confirmed the fixed configuration, at step 6 or in a recovery. The tool then takes a listing of the bucket's keys with their tags |
| 4 | The Owner, with the session credential | Types the bucket's name to confirm. One request sets the lock configuration from the lifted file | Read with the read-only credential, the configuration equals the lifted file. The time is recorded |
| 5 | The Owner, once for each target | The tool reads the object's metadata again and confirms, as in P8, that it is still the original. The Owner types the last eight characters of the key. One request replaces the object with an empty deletion marker whose metadata names the register event, on the condition that the object is unchanged where the client allows it [V][CF-49][T] | Read back with the read-only credential, the key holds the marker |
| 6 | The Owner | One request sets the lock configuration from the fixed file | Read with the read-only credential, the configuration equals the fixed file. The time is recorded, the tool records in the journal that the lock is restored, and the warning and the refusal of uploads end. If this fails, the recovery rule below applies at once |
| 7 | The tool, read-only | Takes the listing again and compares it with the one from step 3 | Only the targets differ. Any other difference is an incident: the second copy is the reference for repair |
| 8 | The Owner and the tool | The cache is purged for the target's public addresses, through the admin function of the API that a takedown uses or by the Owner in the provider's dashboard, and the tool checks that nothing is served (below) | Each public address is refused or shows the taken-down state |
| 9 | The Owner, then the tool | The Owner deletes the session credential in the dashboard. The tool calls the verification method with it once a second, for up to five minutes, until it is refused, and records how long that took | A request with the session credential is refused. If it is still accepted after five minutes [A], the operation stays open, the Owner confirms in the dashboard that the token is gone and deletes it again, and the case is recorded as an incident; until refusal or expiry the credential is treated as live |
| 10 | The tool | Verifies once more, read-only, the marker at each key and the lock configuration of every locked bucket. Records the phase events for primary storage and for cache verification. Replaces the local second copy by a marker and records that phase. The journal entry then closes and the lease is released. If the removable drive is connected it is treated now; otherwise it becomes a follow-up with a due date | The phase events are in force and the operation is closed. The dashboard shows the deletion as "online steps complete, follow-ups open" or as "residual copies awaiting retention expiry", and not as complete (section 16.12) |

Setting a lock configuration through the REST method replaces the whole set of rules, so lifting and restoring each write a known file and never depend on what was read earlier. [V][CF-74][CF-19] That the command-line form does the same in one request is to be confirmed (item PV-5). [T] The statements below that a restore can be repeated without harm rest on this. The provider's command-line client lists no option for a conditional write or for custom metadata on an object, and does not state whether it acts on the remote bucket by default. [V][CF-73] Step 5 is therefore expected to use an S3 client with the session credential; which client, and whether the condition and the metadata work as intended, is prototype PV-6. If no client can send the condition, the hash check made immediately before the request is the only guard, and the session log records it. One further narrowing was considered and is not adopted here: a lifted file that keeps every rule except the one covering the target's key prefix. Whether lock rules can be arranged that way is recorded with PV-5.

**Conditions that force an immediate abort.** The session is abandoned, and the recovery rule applied, as soon as any of these is true:

- a preflight check fails, or a check after a step does not show what was expected;
- a request returns an unexpected status, or ends without a result, so that its effect is unknown;
- the lock check, or any reading, shows a difference in a bucket other than the one being worked on;
- the session credential is reported as anything other than active;
- thirty minutes have passed since the lock was lifted, by the Owner's timer and the time the tool prints [A];
- the Owner has to leave, or is in any doubt about the account, the bucket, the file or the object.

Abort means three things in this order and nothing else: put the lock back if it was lifted or may have been; delete the session credential; record what happened. Once the tool has confirmed the fixed configuration it records that in the journal, and the warning and the refusal of uploads end. The operation itself stays open, as this section requires of a half-finished deletion: no backup or migration can start, and rule S9 applies after an hour, until its online steps are completed in a further session. It can be continued then, as long as the intent stands, because a target that already holds its marker is skipped and every other step can be repeated.

**The recovery rule: the lock comes first.** After any interruption of any kind, the first act is to find out the lock's state and to write the fixed configuration back. This comes before diagnosing the cause, before continuing the deletion and before recording anything. There are three ways, tried in this order: the tool's restore command with the session credential; the provider's dashboard, signed in as the account holder, from any device; a new session credential created only for this. The documentation describes adding and removing a rule in the dashboard [V][CF-19]; that a rule added there equals the fixed file is to be tried (item PV-5). [T] A rule added by hand may differ from the fixed file in its identifier, so the fixed file is written again with a credential as soon as one can be used, and until then the lock check may still report a difference. The state is then read with the read-only credential, or, if the founder's computer cannot be used, by eye in the dashboard's list of rules, which is weaker. The listing of step 7 is compared, and only after that is the session continued or closed.

**What happens if something fails while the lock is lifted.**

| What fails | What state is left | What the Owner does | What cannot be promised |
|---|---|---|---|
| The session credential expires | Requests with it are refused. The lock stays lifted: expiry ends the credential, not the lifted state | Puts the lock back through the dashboard, or with a new credential created only for that | Expiry is a safeguard against a forgotten credential. It is not a way to end a session |
| The session credential is deleted or rolled, by mistake or on purpose | The same. Rolling a token invalidates the previous one [V][CF-79]; how soon a deleted or rolled token stops working is not documented [T] | The same | Until the old credential is seen to be refused, it is treated as still working |
| The network fails on the founder's computer | The effect of the last request is unknown. The lock may be lifted | Uses the second device and connection of P12 to read the state and put the lock back | The lock stays lifted for as long as the Owner has no working connection |
| The network fails during the request that restores the lock | Unknown whether it was applied | Reads the configuration with the read-only credential. If it is not the fixed file, sends the request again. Repeating it changes nothing further, given whole replacement | — |
| The provider account or its control interface is unavailable | Nothing can be read or changed. The public service is probably down as well | Tries again every few minutes. The lock is the first thing dealt with when access returns. If access to the account itself is lost, the provider's support is the only route | The lock may stay lifted for as long as the provider is unavailable. The session credential expiring does not put it back |
| The tool or the computer crashes | No step continues by itself. The journal still shows the lock as lifted | Starts the tool's status command, which reads the remote state, and applies the recovery rule | — |
| The witness account cannot be reached | Before a session: check P10 cannot be made, so the session does not start. After the lock is lifted: putting it back does not need the witness account and goes ahead. The phase events of step 10 cannot be copied to the witness, so they are not in force | Puts the lock back and deletes the session credential as usual, then waits. The events are completed when the witness returns | The operation stays open, the lease stays held, and rule S9 applies after an hour, for as long as the witness account cannot be reached |
| The Owner becomes unavailable | The lock stays lifted until the Owner returns. Nobody else holds access to the account, unless decision D27 appoints someone | — | **Nothing restores the lock automatically.** Publishing stops under rule S8, uploads to that bucket are refused by the API, and the alarms continue. That is all |

While a lock is lifted, what still protects the other files in the bucket is the API's own behaviour: its uploads are create-only, it has no code path that deletes, and it refuses uploads to that bucket while the journal shows the lock as lifted. [A][T] These are the API's own rules. A faulty API, whose storage binding can overwrite and delete when no lock applies, would not be restrained by them. That exposure is the reason the window must be short, and it is not removed.

**How an incomplete operation is detected, and who is told.**

| Signal | Raised by | When | Effect |
|---|---|---|---|
| The journal says that a lock is lifted | The tool, at step 3 | At once, until the tool records that the lock is restored | A warning on the dashboard, with the time since the lift; uploads to that bucket are refused |
| A lock configuration differs from its fixed file | The scheduled lock check | At its next run, normally within five minutes | An alarm; stop rule S8. During a deletion session this alarm is expected, and it clears at the first run after step 6 |
| The lock check has not completed a run for 15 minutes | The API, on the next request it handles [A] | Within minutes, if the API is receiving requests | An alarm; stop rule S8. A scheduled trigger carries no documented guarantee against a missed run, and a change to a trigger can take up to 15 minutes to take effect [V][CF-3], so this alarm can be raised for a short time after a deployment and then clears by itself |
| An operation has been open for more than an hour | The journal | At one hour | Stop rule S9 |
| The session credential still works after step 9 | The tool | At step 9 | The operation cannot be closed until the credential is refused |

Alarms reach one person: the founder. They appear on the dashboard. They also make a monitoring address of the API report a fault, so that the external uptime monitor of section 17.6 notifies the founder by email or on a phone; that monitor checks every five minutes. [A] The Worker sends no mail itself. If the founder does not see or cannot act on an alarm, nobody else does, unless decision D27 appoints a second person. The whole path is to be tested end to end (test MD-19).

**These checks detect. They do not repair.** A service that put a lock back by itself would have to hold a credential that can edit bucket configuration. As documented, that same permission can delete buckets and objects across the account. [V][CF-45] Such a service would be the standing destructive credential that Stage 1 exists to avoid, so no scheduled check changes anything.

**The scheduled lock check.** The API's scheduled trigger reads the lock configuration of every locked bucket, the register bucket included, at each run, and compares each with its fixed file. It uses two read-only credentials held by the Worker, one for each account. The one for the witness account can read the register objects, which hold no document content. The one for the main account can also read objects in every bucket of that account, including the encrypted backup archives, which the API otherwise has no access to. [V][CF-45] This widens what a compromised API could read, and it is accepted here as the price of detection; the alternative is a check run by hand from the founder's tool, which is weaker. That a Worker can read lock rules in this way within its limits is prototype PV-9. A lift recorded in the journal is not excused: during a session the alarm is expected and rule S8 applies, which is acceptable because the founder is occupied with the deletion. Rule S8 stops publishing and stops a new deletion from starting. It does not stop the remaining steps of the session that is open, which are how the lock is put back. If the register bucket's rule is found missing or changed, no tool can put it back, because no credential able to change the witness account exists outside its sign-in. The Owner signs in to the witness account and adds the rule again in its dashboard [V][CF-19], and the full register proof is then run, because an event could have been altered while the rule was absent. The check is part of the Stage 1 design and not an option, because with no executor nothing else would notice a lock lifted outside the procedure or left lifted after it.

**Cache purging and checking public access.** By the time a permanent deletion is carried out the content has been withheld since its takedown, for at least the delay of 24 hours. The longest cache lifetime is one hour (section 16.12), so a cached copy should already have expired, and the purge here is a second measure. An urgent intent is the exception: its delay is one hour, no longer than the cache lifetime, so a cached copy may still exist and the purge matters.

- **Purge.** Each public address of the target is purged by URL: the file address, and the notice's detail address in each language. A purge of a single file is described as removing it across all data centres, and it is available on the Free plan. [V][CF-82][CF-46] A successful purge request shows that the request was received. It does not confirm that anything was evicted. [V][CF-46] Not every purge method reaches an entry stored through the Workers Cache API, an entry stored under a custom cache key cannot be purged by URL, and deleting an entry from Worker code affects one data centre only. [V][CF-47][CF-48] Purging everything is described as removing all assets of the zone "regardless of the method set". [V][CF-48] Whether that reaches an entry under a custom cache key is to be tried (item PV-11). [T] If a check after the purge by URL still finds the content, the Owner purges everything, which empties the cache for all users for a short time. The API's purge needs a credential limited to purging the zone's cache; that such a credential exists and works from a Worker is part of PV-11. [A][T]
- **Check.** The tool requests each public address without credentials and records the status and the cache-status header. Each must be refused or show the taken-down state. The check is repeated after five minutes, and made once from a second network, such as a phone on mobile data. [A] It is also confirmed that the bucket has no public address of its own. [T]
- **Limits.** A check from one or two places cannot observe every data centre. The dependable bound remains the cache lifetime. The Worker consults the public-access status before its own cache (section 16.13), so a cached response is not expected to be returned for a withheld target at all; that is this project's code and is to be tested (test MD-20).

**Destroying backup sets needs safeguards of its own.** The expedited mode of section 16.12 removes whole backup sets. It follows the steps above against the backup bucket, with these differences, because a mistake here destroys the means of recovery.

1. The objects are deleted, not replaced. Nothing remains at the key, the deletion is immediate, and R2 keeps no earlier version. [V][CF-18][CF-42]
2. The tool refuses to start unless a sealed set exists that is newer than every set named; that set has passed `backup verify-set` and a restore test since it was made [A]; and the same set is present, with matching hashes, in the second copy.
3. The targets are the exact namespace names in the witnessed intent, never a pattern or an age. The tool refuses a list that includes the newest sealed set, or that would leave fewer than one verified sealed set in the bucket.
4. Before anything is removed the tool lists every object under each named namespace, with a count and a total size, and saves the listing. The Owner types the count to confirm.
5. One namespace is removed for each command. Every delete request names one exact key from the saved listing. No recursive or prefix command is typed by hand. This is the one place where a single command sends more than one changing request, and it is limited to the keys of one namespace. A backup set is a handful of objects (section 17.8), so this is a few requests. [A]
6. Only the backup bucket's lock is lifted. The locks of the originals bucket and of the register bucket are not lifted in the same session, and no session lifts two locks.
7. Afterwards the listing is compared: only the named namespaces are gone. The newest set is verified again with `backup verify-set`, which shows that it was not touched.
8. No backup can run meanwhile, because the operation holds the lease.
9. The founder's tool applies the same list, and the same refusals, when it removes the sets from the founder's computer and the removable drive.

What remains: an intent that names the wrong sets, once approved and past its delay, destroys restore points for good. The delay and the alert raised by every new intent are the only guards against that.

**What this procedure does not do.** These risks remain after every safeguard above.

- **It is not fencing.** R2 accepts any request made with the session credential. The checks are made by this project's tool and by a person.
- **Human error.** The checks compare what is about to be done with the intent and the inventory. They cannot know that the intent is right. A person can also leave the tool aside and type a provider command.
- **A lifted lock protects nothing in that bucket.** R2 has no per-object exception. [V][CF-19] The window is minutes when all goes well, and has no upper limit when the Owner cannot put the lock back.
- **The session credential covers the main account.** On a compromised computer, during a session, it could be used to delete every bucket in that account: originals, backups and status. The register bucket is kept in the witness account (decision D46). That the credential cannot reach it is expected and has **not been demonstrated** (item PV-15); until it has, this document does not say that the register is protected from it. If the register bucket were in the main account, the credential could delete it, and with one witness the service would then be closed for good (section 16.13, limit 2).
- **Availability.** A deletion waits for the founder. Putting a lock back waits for the founder. Alarms reach only the founder.
- **Detection is not guaranteed.** It depends on a scheduled trigger and on an outside monitor, and neither documents a guarantee.
- **Nothing here has been run.** The tests are MD-1 to MD-27 and SW-3 to SW-6 in section 17.11, and the items PV-5, PV-6, PV-8 to PV-13, PV-15 and PV-16 in section 17.12.

**Legal assumptions.** How soon a permanent deletion must follow a takedown, and whether it may wait for one person, are not known. They are listed in section 25.4 and belong to decisions D14 and D27.

**The database step.** The database part of a deletion is no longer a script that checks the token as its first statement. It is a function owned by the migration role that takes the operation and its token and verifies them inside its own transaction. A call under an old token is refused by PostgreSQL. This replaces the "discipline of the tool" that version 0.6 described.

**What is on the founder's computer.** Recording an intent; calling the database function; the local second-copy folder and the removable drive; manual backups, which only add; and the commands of the manual procedure. Outside a deletion session the tools hold no credential that can lift a lock or replace a stored object. During a session the session credential is present there, in one terminal, and can do both across the account. The sign-in used for deployments is the open point: whether it can change a bucket lock is not documented, and test MD-8 settles it. If it can, deployments move to a token limited to deploying the Worker, which is then tested in the same way. [A][T]

**Every external operation.**

| Operation | What a stale process could do if nothing stopped it | What stops it | Who enforces it |
|---|---|---|---|
| Uploading backup archives | Go on uploading after another operation holds the lease | M1: the objects land only in its own namespace. M2: the set can never be sealed. It appears in the next run's list of unsealed namespaces and expires with the bucket's lifecycle rule | R2; PostgreSQL |
| Uploading backup manifests | The same | M1, M2 | R2; PostgreSQL |
| Writing backup descriptors | Write a descriptor that says `complete: true` | The descriptor is written under the set's own name, never under a fixed name such as "latest". It counts only with a seal (M2). The API finds the latest set from the journal, not by listing descriptors | PostgreSQL |
| Copying documents to a second copy | Put back a file that a deletion has since removed | M3 where the destination enforces create-only. M4 in Stage 1, where the copier and the deletion run on the same computer. M5 from increment 2f, where the copier is a separate job | The destination, or the exclusion |
| Deleting objects from R2 | Repeat a deletion; lift a lock at the wrong moment; write to a key that is not a target | There is no process to go stale: each step is a command the Owner starts, which sends one request and exits. The targets come from the witnessed intent, each replacement is conditional on the object still being the original where the client allows it, and the lock files are fixed. **None of this is enforced by R2**, which accepts any request made with the session credential | The Owner, following the manual procedure; R2 only for a conditional replacement |
| Deleting objects from second copies | The same | Local folder and drive: M4 and exclusive creation against the marker. A second provider, in Stage 2: by the Owner, in the same kind of session | The operating system for local files; the Owner's procedure for a second provider |
| Updating or replacing register copies | Overwrite or remove an event | Event objects are never updated. They are create-only under their sequence number and the bucket is locked (section 16.13). The register sync only adds. A witness is never rebuilt from the database (section 16.13) | R2 |
| Removing backup sets | Remove a set that should stay; or, as a stale backup, add a set after a destruction | The backup-destruction procedure, whose list of namespaces is fixed in its witnessed intent and is never a pattern or an age. The list includes namespaces without a seal, since they hold dumps too. M5 before the intent is recorded. A stale backup can add only an unsealed namespace, which the next run reports | The Owner's procedure; the exclusion |
| Synchronising a removable drive | Copy a deleted file onto the drive | The drive is attached to one computer. The sync runs under M4, applies pending deletions first, and creates files exclusively against the markers (M3) | The operating system of that computer |
| Uploading an original (the API, or the processor in Stage 2). Not a lease operation, listed for completeness | Store again a file whose deletion has been carried out in primary storage | M3: the key holds the marker, so a create-only upload is refused. The database also refuses the row, because the tombstone keeps the hash | R2, subject to the confirmation for the Workers interface noted under M3; PostgreSQL |
| Writing derived rows and derived objects (the processor, Stage 2). Not a lease operation | Add extracted text, OCR output or page images for a document whose deletion has been carried out in primary storage | The deletion's database transaction cancels the document's jobs, and a trigger refuses a derived row that refers to a tombstone. Derived objects are stored create-only under names taken from the original's hash, and the deletion leaves markers there too. A call already sent to an AI provider cannot be recalled (section 16.12) | PostgreSQL; R2 |

**The deletion marker.** Replacing an object is a single write in R2, and reads after it return the new object. [V][CF-42] R2 does not implement bucket versioning [V][CF-18], so the earlier content is not kept as an older version. The marker has no content; its metadata names the register event. It holds nothing that the tombstone row does not already hold. While the Owner has the bucket's lock rule lifted to make this write, normally a few minutes, the create-only condition on every upload is what keeps the API's own uploads from overwriting anything; the lock is the protection once it is restored.

**Who holds which permission.** "Config" means the ability to change a bucket's configuration, such as its lock rules.

| Component | Storage credentials | Database role | Config | Can replace or remove stored objects | Destructive operations it can perform |
|---|---|---|---|---|---|
| API Worker, which is also the register writer and runs the lock check | Bindings to the originals and status buckets. A key for the register witness in its separate account, limited to objects in that bucket [V][CF-45]. Read-only storage credentials for the lock check, one for each account, each of which can view bucket configuration and read objects in every bucket of its account [V][CF-45]. A credential limited to purging the zone's cache [A][T] | `api` | No. A binding offers only operations on objects [V][CF-44], and the read-only credential cannot change configuration [V][CF-45][T] | Not while the locks are in place: R2 refuses to overwrite or delete a locked object [V][CF-19], to be confirmed for the binding [T]. No object permission that allows writing without deleting is documented [V][CF-45], so the lock, not the credential, is the control. While a lock is lifted, the binding could overwrite or delete in that bucket | None in storage while the locks are in place. In the database, takedown and withholding, which are reversible |
| Document processor (Stage 2) | A token limited to objects in the originals and derived buckets [V][CF-45] | `processor` | No | The same: refused by the lock | None |
| Backup, run by hand or as a job | Read-only on the originals bucket, and a key that can only read objects in the register bucket of the witness account; read and write on the backup bucket, where each run writes create-only under its own namespace. From increment 2f, a second-provider key for the documents bucket that cannot delete [T]. It also writes descriptors and seals to the status bucket, which is not locked; nothing there can open anything | `backup` | No | No: the backup bucket is locked, and a run's writes are create-only. An R2 token is scoped to buckets, not to a namespace [V][CF-45], so the namespace is kept by the lock and the seal, not by the credential | None |
| The session credential, used by the Owner during a deletion session | Created by the Owner for the session, with an expiry, and deleted at its end. As documented it can create and delete buckets, edit bucket configuration, and read and write objects, in the whole main account [V][CF-45] | None | **Yes, for the whole main account** | **Yes, anything in the main account** | Anything in the main account's storage. The procedure uses it to lift and restore one lock and to replace the targets of one witnessed intent, or to remove named backup sets. Nothing at the provider limits it to that |
| The founder's tool on the founder's computer | The local second-copy folder and the removable drive, the backup's storage tokens (above), and read-only storage credentials, one for each account. Outside a deletion session, no credential that can lift a lock or edit bucket configuration, and none under which a locked object can be replaced or removed | The migration role, taken from the password manager for the moment of use | No, outside a session | Local files only, outside a session | Recording an intent; the database step of a deletion; replacing a local copy with a marker. During a session it sends the Owner's requests with the session credential |
| The recovery tool | Read access to every copy. It does not write to the witness: an event supplied by hash-pinned reconstruction is written by the register writer on the Owner's command (section 16.13) | The migration role | No | No | Importing and enforcing register events in a restored database |
| Deployment, run by hand from the founder's computer | The credential that deploys the Worker and sets its secrets | None | Not known: its scope over bucket configuration is not documented [T] (test MD-8) | Not directly | It can replace the Worker's code and so, indirectly, use its bindings and its read-only credential; and it can change the public-access switch and the emergency withhold list. This is the account holder's power in another form (limit 4 of section 16.13) |
| The founder, signed in to the provider accounts | Everything, as the account owner | Everything | Yes | Yes | Anything. This is the last resort, outside every procedure here except closing the public-access switch, setting the emergency withhold list and rotating credentials. It is protected by multi-factor sign-in and is used by no program |

The permission that edits bucket configuration covers a whole Cloudflare account. [V][CF-45] If the register bucket were in the same account as the files, the session credential could lift its lock or delete it, which with one witness is the unrecoverable case of section 16.13. Version 1.0 therefore proposes keeping the register bucket in a separate account under a separate sign-in (decision D46; section 25.9). Tokens are described as tied to an account or to a user [V][CF-45][CF-83]; no page read says in so many words that a token of one account is refused by another. The isolation is therefore an expectation to be demonstrated (item PV-15), not a documented guarantee.

**Each storage destination.** Detection after the event is listed as detection, never as prevention.

| Destination | What prevents a stale write | What prevents a stale deletion | What prevents overwriting | If credentials are still valid | If a process pauses and resumes | To be tested on the real service |
|---|---|---|---|---|---|---|
| R2, originals and derived objects | Uploads are create-only, and the key of a deleted file holds a marker | No service can remove or replace: the lock refuses them. Removal is by the Owner's procedure only | The bucket lock [V][CF-19]; the Owner's replacement is conditional on the original's tag where the client allows it [V][CF-49][T] | The API's and processor's credentials stay valid and still cannot overwrite or delete while the lock is in place. The session credential is deleted at the end of a session and expires by itself | An upload that resumes is refused because the key exists. No deletion process exists that could resume | That the lock and the create-only condition are enforced through the Workers binding; the status returned |
| R2, the register witness | One write per sequence number, create-only | The lock; no component deletes register events | The lock | The API's key stays valid and cannot change an existing event while the lock is in place | A resumed write of an existing number is refused; of a new number, it is the next event | The same two points; that a refilled bucket is recognisable by storage times |
| R2, backup bucket | A run writes only new names under its own namespace; a set counts only with a seal | Only the Owner removes a namespace, by the backup-destruction procedure, from a witnessed intent | The lock | A stale backup's credential stays valid; it can add objects and cannot seal | It adds to its own unsealed namespace, which is reported and expires | Create-only on multipart completion; the lock on this bucket |
| Second provider, document copies (Stage 2; example: Backblaze B2) | **Not prevented.** A stale copy job that still holds a file's bytes can upload them as a new version | The job's key cannot delete [T]; only a key the Owner uses in a deletion session can | Not applicable: uploads add versions | The job's key stays valid until rotated; an authorisation token already issued lasts up to 24 hours [V][OPS-15] | It can add a version of a file that has since been deleted. This is **detected** by the marker check on the next run, and removed by the Owner under a further intent. It is not prevented | Whether an upload to an existing name is ever refused; whether a key without delete can hide a file |
| Local second-copy folder | Exclusive file creation against the marker [A][T] | Only the founder's tool, one instance at a time, under the operations lock | Exclusive creation | Not applicable | The operations lock is held while the process lives; a second instance cannot start | The behaviour of exclusive creation and of the lock on the file system in use |
| Removable drive | The same; the drive is attached to one computer | The same | The same | Not applicable | The same | The same, on the drive's file system |

**The second copy is a backup, not an authority.** For the document copies at a second provider, the review offered four outcomes. This version takes the third, and records the fourth for what remains.

- A file from any second copy is used in one way only: through the restore procedure of section 17.8, after the register has reached `REGISTER_COMPLETE`, for a document row that is a stored copy in the reconciled database, and only if its SHA-256 equals its key. A file whose hash has a deletion event is never restored, whatever the second copy holds. A file the database does not know is not restored either.
- A stale write to the second provider therefore cannot bring removed content back into the system or into public view. It can leave removed bytes in a private store until the next run detects them. That is a remaining limitation. It matters for what may be told to someone who asked for deletion (section 16.12), and it is put to the legal review.
- Choosing a second provider that documents create-only writes would turn that detection into prevention. Decision D41 stays open for that reason.

**The operations computer.** Outside a deletion session, no tool on the founder's computer can lift a lock or replace a stored object in cloud storage, because none holds a credential for it. During a session the Owner does both from this computer, by the manual procedure above. That is a procedure, and it is described as one; version 0.6 was wrong to list "destructive tools run on one computer" beside enforced mechanisms. What the computer does, and what happens when things go wrong:

| Situation | What happens |
|---|---|
| The computer is suspended in the middle of an operation | A manual backup: its lease expires; nothing it wrote is sealed. Recording an intent: either the event was recorded or it was not, and the form can be submitted again. The database step: its transaction ends with the connection and nothing is changed. Local copies: the process still holds the operations lock, so no second instance starts. A deletion session: no command is running between two steps, so nothing happens; a command suspended after it asked for confirmation refuses to send its request once two minutes have passed [A]. If a lock is lifted, it stays lifted until the Owner returns |
| The process is still alive after its lease expired | Its next database call is refused. A backup can still add objects to its own unsealed namespace. Each command of a deletion session sends one request and exits, so none is alive afterwards |
| The computer loses its network | The same as a suspension, as far as the cloud is concerned |
| The computer is restarted | The process is gone. The operations lock is released by the operating system. [A][T] An open deletion waits for the Owner. If a lock was lifted, it is still lifted, and the recovery rule applies |
| Another person, or the founder, uses a different computer | Nothing in cloud storage depends on which computer is used. Local copies exist only on the computer that holds them, so the other computer cannot touch them |
| The computer is lost or compromised | The migration credential, if it was obtained, allows a deletion intent to be recorded. Every new intent raises an alert, and nothing destructive starts before the delay of at least 24 hours, or one hour for an intent marked urgent [A], which is the time in which to rotate the credential and record a "deletion cancelled" event. The deployment credential, if it was obtained, allows the Worker to be replaced; that is the loss of the account holder's power, and the response is to revoke it and deploy again. If it happens during a deletion session, the session credential is exposed as well, and can destroy anything in the account's storage until it is deleted or expires. The local second copy is rebuilt from R2 |

The operations lock (mechanism M4) remains for local files. It is enforced by the operating system of one computer and by nothing else, and it is described as that.

**Excluding an abandoned backup that ran somewhere else.** From increment 2f the nightly backup runs as a Cloud Run job, so a stale backup might exist outside the founder's computer. Before a destructive operation may follow an abandoned backup:

1. A backup lease cannot be renewed beyond three hours after it was acquired. [A] The job's task timeout is set below that, at two and a half hours, with no retries. Cloud Run stops a task attempt that exceeds its timeout. [V][GCP-10]
2. The Owner cancels the execution if it is not already finished, and confirms that its status is final. Cancelling stops the execution. [V][GCP-11]
3. The acquire function refuses a destructive kind while any abandoned backup in the journal lacks a recorded exclusion. Recording one requires the caller to state how the exclusion was confirmed. PostgreSQL cannot verify the statement; it makes skipping the step a recorded act and not an oversight.

Revoking the job's storage credentials is an additional step where it can be shown to work, and is not relied on. For R2, temporary credentials stop when their parent token is revoked [V][CF-52], but how quickly the deletion of an ordinary token takes effect is not stated, and permission changes may take up to a minute. [V][CF-42][CF-45] For Backblaze B2, the effect of deleting a key is not stated, and an authorisation token already issued remains valid for up to 24 hours. [V][OPS-14][OPS-15] Where revocation is used, the tool confirms it by a request with the old credential, which must be refused. [T]

**What the storage providers support.**

| Need | Cloudflare R2 | Backblaze B2 (the example second provider) | Local folder and removable drive |
|---|---|---|---|
| Create-only write | Documented for the S3 interface [V][CF-49]. Through the Workers interface, conditional headers are accepted but the create-only form is not shown [A][T] | **Not documented**, for the S3-compatible interface or the native one [V][OPS-12][OPS-13]. Not relied on. To be tested [T] | Exclusive file creation by the operating system [A][T] |
| Refusal to overwrite | Bucket lock [V][CF-19] | An upload under an existing name creates a new version and keeps the old one [V][OPS-9]. It is not refused | The same exclusive creation |
| Versions | Not implemented [V][CF-18] | Always kept; every version must be deleted separately [V][OPS-9][OPS-10] | None |
| Credentials that expire or can be revoked at once | Temporary credentials exist; their limits are not stated on the page read [V][CF-52] | Keys can be created with an expiry [V][OPS-16]; tokens already issued last up to 24 hours [V][OPS-15] | Not applicable |

Because Backblaze B2 does not document a create-only write, M3 cannot be claimed there, and this document does not claim it. For document copies at such a provider, a stale write is detected afterwards and not prevented; the section "The second copy is a backup, not an authority" above says why that cannot bring removed content back into the system. A provider that documents create-only writes would allow M3 there too. This is put to the founder as decision D41 and affects the choice in D18.

**Approaches considered.**

| Approach | Assessment |
|---|---|
| Immutable, operation-specific namespaces | **Used** (M1) |
| Conditional object creation | **Used** wherever the provider documents it (M1, M3) |
| Explicit serialisation of destructive operations | **Used** for local files (M4) and before an intent that follows an abandoned backup (M5). In cloud storage there is no automated destructive operation to serialise in Stage 1, and the Owner's procedure allows one session at a time |
| Versioned or append-only objects | The register is append-only. Versioning is not available on R2, and on B2 it is the reason a stale upload is accepted and not refused |
| A single-writer storage gateway that validates the token | It would have to perform the check and the write as one step, and so would itself have to be a single instance that holds the token. Not used. In the form of an executor inside a Durable Object it is one of the two candidates for automating deletion in Stage 2 (decision D45; sections 25.3 and 26.2) |
| A separate coordination service | Not used |
| Short-lived credentials tied to the lease | Possible on R2. It depends on two clocks agreeing and on limits that are not documented, and it does not work on B2. Not used; it could be added for R2 later |
| Renewing the lease just before each action (version 0.5) | Kept as a courtesy that makes a stale process stop early. No longer relied on for safety |

**Lease expiry and crashes, case by case.**

| # | Situation | What happens |
|---|---|---|
| 1 | A process pauses beyond its lease expiry | Nothing changes at once. A backup's lease stays unavailable for the grace period. A deletion's lease is never released by time. If the process is on the founder's computer it still holds the operations lock |
| 2 | A new process takes ownership | A new backup may take over an abandoned backup after the grace period; it receives a higher token and its own namespace. A destructive operation may follow an abandoned backup only after M5. An abandoned deletion is never taken over by another operation: it is resumed, which issues a new token to the same operation |
| 3 | The original process resumes | Its next call to PostgreSQL carries the old token and is refused, and it stops |
| 4 | The original process attempts an upload or a deletion without first calling PostgreSQL | An upload lands only in its own namespace, or is refused because the key exists; the set cannot be sealed. A deletion in cloud storage can be attempted only in a deletion session, because nothing else holds a credential for it, and a session has no process that outlives a step |
| 5 | The database becomes unavailable | No renewal succeeds, so every tool stops before its next external action. Nothing can acquire the lease. When the database returns, the status command shows where each operation stopped. If the database was restored, the lease is cleared and the token advanced (above), and an unfinished deletion is recognised from the register, which holds its intent without the phase events of its online steps. It is listed for the Owner, who records a new intent before the deletion is carried out again (section 16.13). The lock rules are checked as part of the recovery, because the journal entry for a lifted lock is lost with the database |
| 6 | A process crashes half-way through an operation on many objects | A backup leaves an unsealed namespace, which is never used. A deletion leaves some targets done; the journal and a check of each target in each place say which, and resuming repeats the rest. Each target is idempotent |
| 7 | An incomplete deletion is resumed | By the Owner. The recovery rule of the manual procedure comes first: the lock is put back. The tool's resume function then takes the lease for the open operation under a new token, the preflight checks are repeated, every target is checked, and the session continues with the targets not yet replaced. The earlier token is refused from then on. If the database step was the part left unfinished, the Owner's tool resumes it under the operations lock |

**What follows, and what does not.** The design is intended to make it impossible for a stale process to undo a deletion once its online steps are done, or to restore removed content at R2, in the local second copy or on the drive: the key is never vacated, and every upload and copy there is create-only. Outside a deletion session no tool on the founder's computer can lift a lock or replace a locked object in cloud storage, because none holds a credential for either. A stale process cannot have a backup set accepted as valid while the database exists, because validity is decided in PostgreSQL; if the database is lost, a seal is only an unsigned object, and validity then rests on the content checks of section 17.8 and on the rule that every restore re-applies the register. Limits remain and are not described as prevented. The storage steps of a deletion are a human procedure and not fencing: R2 accepts any request made with the session credential, and a person can act wrongly. A lock that is lifted and not put back stays lifted until the Owner restores it; that is detected, not repaired. The session credential covers the whole main Cloudflare account. And a second provider that documents no create-only write accepts a stale upload, which is then detected. All of this rests on provider and platform behaviour still to be confirmed. [T] None of it has been run. Section 17.11 defines the tests.

**Work that follows a deletion but is not done under the lease.** Treating a removable drive that is not connected, removing the file from backups of the founder's own computer, deleting leftover database branches and, in the expedited mode, destroying old backup sets can take days (section 16.12). Holding the lease that long would block backups. Each is recorded as a follow-up with a due date and is shown on the dashboard until the tool's own check closes it. They are safe outside the lease: once the lease is released the database holds a tombstone, so no later backup lists the file in its manifest or copies it, and the procedure for synchronising a removable drive applies pending deletions before anything else. Releasing the lease is not completion. A deletion with an open follow-up is shown as "online steps complete, follow-ups open", and section 16.12 defines when it may be called complete, how the founder is reminded, and what is recorded if a drive is lost.

**The `backup` role and the lease.** The `backup` role still has no write privilege on any table. It is granted `EXECUTE` on four small functions: acquire, renew, record a phase, and release. A fifth function, resume, exists for deletions, backup destruction and migrations; only the migration role may execute it. A backup is never resumed. Every function after acquire takes the fencing token. They are `SECURITY DEFINER`, owned by the migration role, have a fixed `search_path`, accept only the "backup" kind from this role, and write only to the lease row and the journal. [A] `pg_dump` continues to run in its own read-only transaction. The lease calls are separate, short transactions that are explicitly read-write. The role's read-only setting is a session default, not an enforcement mechanism, so a session is expected to be able to request this; the documentation does not say so in one sentence, and it does not say whether a read-only transaction would block a write made inside a `SECURITY DEFINER` function. [A][PG-19] The lease calls are therefore among the first things the prototype exercises. [T] This is a deliberate, narrow change to the statement in version 0.4 that the `backup` role cannot change anything (section 14.3).

**Restores.** A dump is taken while a backup holds the lease, so a restored database shows the lease as held by an operation that no longer exists. The restore procedure therefore clears the lease and marks every journal entry that was active at the time of the dump as "interrupted: superseded by restore" (section 17.8, restore procedure). It also advances the fencing counter, as described under "Fencing" above, and imports the seals of sets that are newer than the dump: for each namespace whose seal object and descriptor verify, it adds a journal entry marked "completed; seal imported after restore", so that those sets remain usable. The restore tool holds the lease under the kind "recovery" for the whole recovery, so that the scheduled job cannot start a backup in the meantime. During a recovery no backup, deletion or migration is started until the public-access switch of section 16.13 has been opened again.

**What this replaces.** The "run started", "run finished" and "deletion in progress" markers of version 0.4 are no longer used for coordination. The status bucket still holds each backup set's descriptor, which the API reads to show the result of a run (section 17.8); a descriptor is a report, not a lock. Nor is it proof of a valid set: that is the seal.

**Tests.** [T] These are part of the acceptance test in section 17.8.

1. Two backups started together: exactly one acquires the lease; the other stops having done nothing.
2. A backup and a deletion started together, in both orders: exactly one proceeds; the other is refused and names the holder.
3. A backup killed during file copying: its lease expires; after the grace period a new backup acquires it; the killed backup's set is not accepted as complete.
4. A deletion left open after the database step and before the storage session: no backup or migration can start; the status command reports the phase; the Owner's session resumes and completes it; the register shows the intent, each phase and the completion exactly once.
5. A process whose lease has expired attempts its next external action: the renewal fails and the action is not performed.
6. A restore of a dump taken during a backup: the lease is cleared and the journal entry is marked superseded.

The fencing tests, the stale-process tests and the tests of the manual procedure, MD-1 to MD-27, are in section 17.11. They are mandatory in the same way.

### 17.11 Failure-injection and concurrency acceptance tests

This section is the test checklist for the register lifecycle and recovery states of section 16.13, for the fencing rules of section 17.10 and for its manual deletion procedure. From version 0.9 it lists the tests that apply to the Stage 1 design: one register witness and no deletion executor. The tests that need a second witness or an executor are kept in section 26.4 under their original numbers, and are not part of Stage 1. Every row here is **mandatory**, belongs to the backup acceptance test (case 18 in section 17.8) and is a gate for public release. **Every row is NOT RUN.** Nothing in sections 16.13 or 17.10 may be described as working until these tests have passed and their results are in the restore log. Test numbers are unchanged from earlier versions. Where a number or a variant letter is missing from a table below, that test or variant is in section 26.4.

**How the tests are made reproducible.**

- Each test is a script with a fixed starting fixture: a staging database with a known set of published notices and documents, staging buckets (originals, backups, register, status), a staging deployment of the API Worker, and a second-copy folder.
- Failures are injected in three ways. *Fault points:* named switches in the API and in the Owner's tool that make one step fail, pause or abort; they are read from configuration, exist to be used on staging, and are refused by a production deployment. [A] *Real refusals:* a credential is removed, or a write is aimed at an object that already exists or at a locked bucket, so that the provider itself refuses. *Process control:* a tool process is suspended, resumed or killed by the operating system.
- Where the behaviour of a provider is what is being tested, a local simulation is not accepted. The last column says which real services a test needs: **N** a real Neon project; **R** real R2 buckets; **W** a real Worker deployment; **S** the second copy (the local folder and a removable drive in Stage 1; the chosen second provider as well from increment 2f).
- Each run records the commands, the tool versions, the observed states and the times measured, in the restore log in `docs`. The matrix is repeated after any change to the register code, the lease functions, the backup or deletion tools, or a storage provider.

"Polling" below means that a script requests the target's public address and reads the database state and the bucket once a second for the whole test, so that a state that exists only for a moment is still caught. Wherever a test asks whether a target is served, the target's address is requested once beforehand, so that a cached response exists and is part of what is tested.

**Register durability tests.** In these rows "the register bucket" is the witness.

| # | Initial state | Failure injected | Expected behaviour | Expected database state | Expected external storage state | Passes when | Needs | Status |
|---|---|---|---|---|---|---|---|---|
| RD-1 | A published notice with a stored document. All copies agree | A takedown is requested while the write to the register bucket is made to fail, once by a fault point and once by a real refusal | The admin sees "recorded, NOT in force" and an alert. The document is still served. After the fault is removed, the worker enforces the takedown in its next run and confirms the effect from outside | During the fault: event "recorded"; public-access status unchanged. Afterwards: "in force", effect confirmed; exactly one event | During the fault: no object for that sequence number. Afterwards: exactly one, with the event's hash | Polling never finds the status "withdrawn" while the object is absent; one event in each copy at the end | N R W | NOT RUN |
| RD-2 | As RD-1 | The request is aborted (a) after the event is recorded, (b) after the copy is written and before enforcement | The dashboard shows "NOT IN FORCE", then "copied, not in force". The worker carries the event forward within one interval | "Recorded", then "copied", then "in force"; one sequence number used | (a) the object appears on the retry; (b) the object is not written a second time | One event; in force within one worker interval; no second object and no second sequence number | N R W | NOT RUN |
| RD-3 | As RD-1 | The request is aborted immediately after the enforcing transaction commits | The document is refused from that moment by the database. The worker then purges the cache, confirms the effect from outside and updates the hint | "In force", effect confirmed, with no operator action | Object present; hint updated afterwards | The document is never served after the commit, apart from cached copies, whose lifetime is measured and recorded | N R W | NOT RUN |
| RD-4 | A complete backup set exists. A takedown is then completed | (a) That set is restored into a new project with the public-access switch closed. (b) The staging database is rolled back in place, with Neon's instant restore, to a moment before the takedown and less than 20 minutes in the past, **without** closing the switch. (c) As (b), to a moment more than 20 minutes in the past | (a) Nothing is served until the recovery procedure has imported and enforced the event. (b) The register check compares the two sides, finds the database behind and closes the gate. (c) The gate closes as soon as an instance reads the stale check row. In (b) and (c) no cached response is served while the gate is closed, and the recovery purges the cache before reopening | After recovery: the event is present and in force; the head row equals the register's highest number | Unchanged | (a) The document is never served. (b) and (c) The document is served for no longer than the measured interval, which must not exceed seven minutes including cached responses; the gate then stays closed until recovery; the document is not served after reopening | N R W | NOT RUN |
| RD-5 | Events 1 to n are complete. The offline mirror was last synced at n − 2 | The witness is replaced by a new bucket filled from the offline mirror: (a) with the database intact; (b) with the database restored to before event n − 1, the status bucket intact; (c) as (b), with the status bucket emptied as well, as after the loss of the account | (a) `REGISTER_INCOMPLETE`: the refilled bucket lacks events that the database shows as in force with a confirmed copy, and its objects were stored later than the checkpoint the mirror carries. The service closes and stays closed, and no tool offers to rebuild the witness from the database. (b) `REGISTER_INCOMPLETE`: a known checkpoint lies beyond what the copies hold. (c) `REGISTER_INCOMPLETE`: the refilled bucket is not original (condition 1). In every variant the tool imports nothing that is then served | Not opened | Unchanged | No public response in any variant after the first check, and no command opens the service. Any variant fails if the tool reports `REGISTER_COMPLETE` | N R W S | NOT RUN |
| RD-6 | A database restore is in progress with the switch closed | (a) The offline mirror is made unreachable. (b) The witness is made unreachable by removing the tool's credential | (a) Recovery completes and reports the mirror as not checked. (b) `REGISTER_UNAVAILABLE`: the tool stops after reading | (a) Events imported and enforced. (b) No event imported; head row unchanged | Unchanged | (a) Recovery completes from the witness. (b) The tool refuses to proceed and gives no instruction to open the switch | N R S | NOT RUN |
| RD-7 | Events 1 to n are complete, on a staging witness whose lock rule has been lifted for the test | The object for one sequence number k, below the head, is removed from the witness: (a) in normal operation, with the mirror still holding k; (b) during a recovery in which the offline mirror still holds k; (c) as (b), with k absent from every copy | (a) The check fails: `REGISTER_INCOMPLETE`, and the service is closed until event k has been supplied by hash-pinned reconstruction, because event k + 1 names its hash, and added to the witness under its number. (b) Event k is restored from the mirror in the same way. (c) `REGISTER_INCOMPLETE`: an event is known to have existed and its content is not known; the switch stays closed | (a) Unchanged. (b) Events imported and enforced. (c) Not opened | (a) and (b) Object k restored, identical. (c) Unchanged | The hole is reported in every variant, and nothing is served while it exists; only (a) and (b) reach `REGISTER_COMPLETE`; (c) serves nothing | N R W S | NOT RUN |
| RD-8 | Events 1 to n are complete | (a) The same event identifier is submitted with a different target. (b) A second write to an existing sequence number is attempted with different content, through the S3 interface and through the Worker. (c) The mirror is given a different object under an existing number. (d) The database is rolled back and a new event receives a number the bucket already holds | (a) Rejected by the recording function. (b) Refused by R2. (c) The mirror object is discarded and synced again, with a report. (d) The write is refused, nothing is enforced, the gate closes and an alarm is raised | No existing event changed. In (d) the new event stays "recorded" | No existing object changed | In no variant is an existing event replaced, and each variant raises the stated alarm. For (b) the status returned by R2 on each interface is recorded; if either interface accepts the write, the test fails | N R W S | NOT RUN |
| RD-9 | (a) The uncertain states of RD-5(b), RD-6(b) and RD-7(c), in which the switch is closed. (b) The register gate alone closed: the database behind the register, the switch left open | While each lasts: public requests are made continuously, including for addresses cached beforehand; the Worker is redeployed; the worker runs repeatedly; the state is left for 24 hours | A maintenance response throughout, in (b) as well as (a) | Unchanged | Unchanged | No public content response at any time, cached or not | N R W | NOT RUN |
| RD-10 | The public-access switch is closed | Every way an application process might open it is tried: each admin endpoint, as each admin role; each credential held by `api`, `processor` and `backup`; a code deployment. Then, separately: a rollback to a version that was deployed while the switch was open, and a gradual deployment that includes such a version. Finally the Owner opens it | Nothing done by an application process opens the service. A code deployment leaves it closed. A fresh deployment with no secret is closed. What a rollback and a gradual deployment do is recorded, because it is not documented | Unchanged | Unchanged | No application process and no code deployment opens it. If a rollback or a gradual deployment reopens the service, that is recorded as a failure of the present design, and the hold-number variant of section 16.13 becomes necessary. The time for the Owner's change to take effect is measured from several locations and recorded | N W | NOT RUN |
| RD-11 | The register bucket cannot be written. A takedown has been requested and is "recorded" | The Owner adds the target to the emergency withhold list. Later the register bucket is restored, and after the event is in force the entry is removed | The target is refused once the change has taken effect, including a cached response, and also while the database is unreachable. The event then goes through its stages. The target stays refused after the entry is removed | Event "recorded", then "in force" | No object, then one | The target is not served from the moment the list takes effect, a time that is measured; it is never served again afterwards | N R W | NOT RUN |
| RD-12 | All copies agree | The witness is made unreadable for 25 minutes | The register gate closes at 20 minutes: public requests receive a maintenance response, cached or not. Rule S8 stops publishing, and a takedown requested meanwhile is not in force. Takedowns already in force stay in force, and when the witness returns the next check restores the normal state without operator action | The state row ages; a new row is written when the witness returns | Unchanged | The times observed match the thresholds; no taken-down target is served at any point | N R W | NOT RUN |
| RD-13 | A published notice whose text reproduces a passage from a document. A complete backup set exists. A permanent deletion of the document, with that passage redacted, is then begun | The backup set is restored: (a) after its online steps have been completed; (b) the same, after the field concerned has been altered in the restored database, so that its hash no longer matches; (c) when the database step has run and no storage step or completion has been recorded | (a) The key in R2 holds its deletion marker, so recovery repeats the tombstone and the redaction from the redaction specification; the result hash matches. (b) The tool reports the mismatch and stops; the switch stays closed. (c) The intent is open: recovery does not carry out the deletion, suspends the intent for the Owner, and at once withholds the document and the notice whose rows the redaction specification names | (a) Tombstone row; the passage reads "[removed]"; the field's hash equals the recorded value. (c) No tombstone; the document and the notice withheld; the intent suspended | (a) The key holds its marker only. (c) The object still holds its content | (a) A search of the restored database, and of the notice as served through the admin-only preview, for a distinctive phrase from the passage finds nothing. (b) The tool refuses to proceed. (c) After the service is opened, neither the document nor the notice with the passage is served | N R W S | NOT RUN |
| RD-14 | A published notice with a stored document | (a) The same takedown form is submitted three times with one identifier, once after a forced time-out whose commit had in fact succeeded. (b) A takedown, then restored access, then a second takedown, all before any register sync | (a) One event. (b) The second takedown is a new event with its own number and is enforced | (a) One event. (b) Three events in force; status "withdrawn" | (a) One object. (b) Three objects | (a) Exactly one event and one object. (b) The target is refused after the second takedown, and the dashboard shows the second takedown, not the first, as the event in force | N R W | NOT RUN |
| RD-15 | As RD-1, with a backup set taken beforehand | A takedown is aborted (a) after it is recorded, (b) after it is copied; the database is then replaced by a restore of the earlier set, with the switch closed. (c) Separately, a permanent deletion is started while the witness cannot be written | (a) No event exists anywhere; the document was never withdrawn; the tool reports the register complete, and the request has to be entered again from the mailbox, which the test records as the stated limit. (b) Recovery finds the event in the bucket, imports it and enforces it before the switch is opened. (c) The intent stays not in force and no destructive step runs | (a) No event. (b) Event in force. (c) Intent "recorded", not in force; no tombstone | (a) No object. (b) One object. (c) The object holds its content | (b) The document is never served after reopening. (c) Nothing is changed in any store | N R W S | NOT RUN |
| RD-16 | All copies agree | (a) A test-only fault makes the API enforce one event without writing its copy. (b) The scheduled trigger is disabled. (c) The database is rolled back to before an event while a Worker instance that has already served requests keeps running | (a) The full check reports "in force, absent from the witness"; rule S8 applies; the worker completes the missing copy; the gate stays open. (b) A request that finds the check row ten minutes old runs the check itself. (c) That instance stops serving when it sees the lower sequence number, before the scheduled check runs | (a) The event is shown as in force and absent from the register. (b) A fresh check row | (a) No object for that event until the worker completes the copy | Each report or behaviour occurs as stated, and the times are recorded | N R W | NOT RUN |

The separate list of installation deletions (Stage 2) is tested by repeating RD-1, RD-2 and RD-4 for that list when it is built.

**Fencing tests.** "B1" is a backup started first, "B2" a later one, "D1" a deletion. In Stage 1 the storage steps of a deletion are carried out by hand and are tested by MD-1 to MD-27 below. FN-7, FN-8, FN-9, FN-14 and FN-16 were written for the deletion executor and are in section 26.4; MD-1, MD-2, MD-6, MD-9 and MD-18 cover the same ground for the manual procedure. In FN-1 to FN-4 and FN-6, B1 runs away from the operations computer, as the scheduled job of increment 2f does, or with the operations lock bypassed by a test switch. Otherwise the lock alone would stop the sequence at FN-2; FN-5 and FN-10 test the lock itself. The tests form a sequence and are also run individually. "Identical" means the same object names, content hashes and metadata, and the same database rows.

| # | Initial state | Failure injected | Expected behaviour | Expected database state | Expected external storage state | Passes when | Needs | Status |
|---|---|---|---|---|---|---|---|---|
| FN-1 | No operation holds the lease | B1 is started and suspended during its file-copy step until its lease and the grace period have passed | Nothing else changes. The status command shows an expired backup lease | Lease still names B1 with token t1; journal entry active | A partial namespace for B1 with no seal | The states are as stated | N R S | NOT RUN |
| FN-2 | After FN-1 | B2 is started. Separately, a deletion is requested in its place | B2 acquires the lease with a higher token and its own namespace. The deletion is refused until the exclusion of B1 has been confirmed and recorded | Lease names B2 with t2 greater than t1; B1's entry "failed: abandoned" | Two namespaces with nothing in common | t2 is greater than t1; the namespaces are disjoint; the deletion did not start | N R | NOT RUN |
| FN-3 | After FN-2, B1 still suspended | B1 is resumed | B1's next call to PostgreSQL is refused, and it exits with status 2 | No change made with t1 | Nothing outside B1's own namespace, and no object that already existed, is changed | Hashed listings of everything outside B1's namespace are identical before and after | N R S | NOT RUN |
| FN-4 | After FN-2 | A fault point makes B1 skip its renewal and attempt: (a) an upload into its own namespace; (b) a write under B2's namespace to an object that exists; (c) a copy to the second copy of a document that is already there; (d) the same for a document whose key holds a deletion marker | (a) is stored but the set stays unsealed and is listed as stray. (b), (c) and (d) are refused by the destination | Unchanged | Nothing outside B1's own namespace differs, shown by hashed listings before and after | (b), (c) and (d) are refused on R2 and on the local second copy; if either accepts, the test fails. For a second provider the result is recorded; if the provider accepts the write, mechanism M3 is recorded as unavailable there and the exclusion step is mandatory | N R S | NOT RUN |
| FN-5 | The founder's tool has acquired the lease for deletion D1 and is suspended inside the database step. Its lease has expired | The Owner starts the tool again while the suspended process is alive. The process is then killed and the database step is run again. Then the old process is replayed with its old token, and is made to try, with every credential kept on the founder's computer outside a deletion session, to lift a bucket lock and to write a deletion marker | The second instance is refused by the operations lock. The repeated database step runs under a new token. The replayed database call is refused by the database function. The attempts on cloud storage are refused by the provider, because outside a session the computer holds no credential for them, the deployment sign-in apart (test MD-8) | Tombstone rows written once, under the new token only | Unchanged; every lock rule present | Nothing in cloud storage or in the database differs before and after the replay. If any credential kept there outside a session can lift a lock or replace a locked object, the test fails. The deployment sign-in is judged separately, in MD-8 | N R S | NOT RUN |
| FN-6 | After FN-2 | A fault point makes B1 skip its checks, write a descriptor saying `complete: true` and call the release function | The release is refused. No seal object is written. The dashboard still shows the previous set as the latest. The restore tool and `backup verify-set` refuse B1's set | B1's entry stays "failed: abandoned"; no descriptor hash recorded for it | A descriptor without a seal in B1's namespace | The stale set is accepted by no tool | N R | NOT RUN |
| FN-10 | B1 has read document X into memory for the second copy and is suspended. Its lease has expired | A deletion of X is requested and carried out; from increment 2f, B1's exclusion is recorded first although, for the test, the process is left suspended. Then, as a test only, B1's waiting write of X is released | In Stage 1 the local step of the deletion cannot start while B1 lives, because of the operations lock; B1 is killed and the step completes. The released write is refused by exclusive creation in the local folder. From increment 2f, at a second provider that documents no create-only write, the released write is accepted as a new version: this is recorded as not prevented. The next backup run finds the extra version, marks its set invalid, and the Owner removes it under a further intent. A restore of any earlier set, followed by the register, does not restore or serve X | Tombstone for X; the deletion's events in force | X's content is in no store that enforces create-only writes. At a store that does not, it is present until the next run and is then removed | Fails if X is restored or served at any point; or if a store that documents create-only writes accepts the released write; or if the extra version at a store that does not is not reported by the next run | N R W S | NOT RUN |
| FN-11 | A dump taken when the token was t. Namespaces up to t + 5 exist | That dump is restored | The restore tool advances the counter above t + 5 before any operation can start, and imports the seals of the newer sets. An attempt to lower the counter is refused | The next acquisition returns a higher value than any namespace present; the newer sets appear in the journal as completed | Unchanged | No token is issued twice; the newer sets are accepted by `backup verify-set` | N R | NOT RUN |
| FN-12 | A backup in its copy step; separately, a manual deletion session in which the lock has been lifted | The database is made unreachable, then returned | The backup stops before its next external action. In the deletion session the tool can record nothing; the Owner restores the lock, which needs no database, and the read-only check confirms it. Nothing can acquire the lease. Afterwards the backup is restarted, and the deletion is continued, its replacements being skipped where a marker is already present | The journal reflects the last phase recorded before the interruption | Nothing outside each operation's own namespace or targets is changed; the lock rule is present | Listings of everything else are identical before and after; the lock was restored without the database | N R W S | NOT RUN |
| FN-13 | B1, running as the scheduled job, hangs just after acquiring the lease | Its lease and the grace period pass. B2 runs and releases normally. A deletion is then requested while B1's task could still be alive | The deletion is refused, because B1's entry is abandoned and has no recorded exclusion, although the last holder released normally. After B1's execution is cancelled, confirmed final and the exclusion recorded, the deletion proceeds | B1 "failed: abandoned", then with an exclusion recorded | Unchanged until the deletion proceeds | The deletion does not start before the exclusion is recorded | N R S | NOT RUN |
| FN-15 | Stage 2 only. A processing job for document X is suspended while holding X | The permanent deletion of X completes. The job is then resumed | The job finds itself cancelled. Its inserts of derived rows are refused by the trigger. Its uploads of derived objects are refused, because markers hold those names | No derived row for X; the job cancelled | Markers only | No derived row or object for X exists after the job has ended | N R and the processor | NOT RUN |
| FN-17 | The online steps of a deletion of X are done, and the removable drive was disconnected at the time, leaving an open follow-up. The drive still holds X. The local folder holds a new file Y that the drive lacks | The drive is connected and the sync is started: (a) normally; (b) killed half-way and started again; (c) with a second tool instance started at the same moment | Pending deletions are applied first: X is replaced by its marker before any file is copied. Y is then copied, create-only. In (c) the second instance is refused by the operations lock | The follow-up is closed | On the drive: a marker for X; Y present and matching its hash | The tool's log and the file times show that no file was copied before X was replaced; exactly one instance ran in (c) | N S | NOT RUN |

**Single-witness tests.** These test what the one-witness baseline of section 16.13 does when the witness itself fails.

| # | Initial state | Failure injected | Expected | Passes when | Status |
|---|---|---|---|---|---|
| SW-1 | Events 1 to n in the witness and in the database | The witness bucket is replaced by an empty one; the database is untouched | The service closes. No tool offers to create a witness from the database, and an attempt is refused. The state is `REGISTER_INCOMPLETE` | No public response after the first register check that follows the replacement, which is within the interval of limit 5 of section 16.13; the refusal is recorded | NOT RUN |
| SW-2 | As SW-1 | The witness is made unreachable for an hour and then returns unchanged | `REGISTER_UNAVAILABLE`; serving stops at 20 minutes; when the witness returns the next check restores the normal state | The times match; nothing taken down is served | NOT RUN |
| SW-3 | As SW-1 | A lock rule on the register bucket is removed with a credential of the witness account, outside any procedure | The scheduled lock check finds the difference at its next run, raises the alarm and applies stop rule S8. The founder's tool refuses a command that names the register bucket | The alarm is raised within one check interval and reaches the founder's phone | NOT RUN |
| SW-4 | A main account and a witness account under a separate sign-in, both set up for testing. The register bucket is locked | **Credential isolation.** An account token of the main account with the admin read-and-write permission is used against the witness account: listing its buckets; reading and setting the register bucket's lock; reading, writing, overwriting and deleting an event object; deleting the bucket. The same is tried with a user token of the main sign-in, and from the main sign-in's dashboard session | Every request is refused, and the witness account does not appear in the main sign-in's dashboard | All refused. If any succeeds, the witness is not isolated: the statement of section 16.13 is withdrawn and decision D46 returns to the founder. Until this test has passed, nothing may say that the register is protected from the deletion credential | NOT RUN |
| SW-5 | As SW-1, with events 1 to n in the witness account | **Loss of the main account.** A new main account is set up for the test and the Worker is deployed there. The old key for the witness is revoked and a new one issued from the witness account. The database is the old one, or a restore | The new deployment starts closed. The proof is run on the witness, and the service opens only when the state is `REGISTER_COMPLETE`. The old key is refused | No public response before the proof has passed; the old key is refused within five minutes [A]; nothing taken down is served | NOT RUN |
| SW-6 | As SW-1 | **The API's key for the witness, misused.** With that key: a change of the lock rule is attempted; an existing event is overwritten, and deleted; a well-formed event beyond the head is written with no database row | The lock change, the overwrite and the delete are refused. The forged event is accepted by storage; the next check finds the witness ahead of the database, the state becomes `RECOVERY_HOLD`, and the service closes | The first three are refused. The forged event closes the service and is never carried out as a deletion (test RR-11) | NOT RUN |

**Tests of the manual deletion procedure.** These test the procedure of section 17.10. They need real staging buckets, a staging Worker and a staging Neon project. Because the session credential covers a whole account, they are run in a Cloudflare account that holds no production data: a separate account for staging and tests, or the production account before launch. [A] MD-10 also needs a second account, used only for the test. The founder's own list of thirteen failure cases is covered as follows: wrong account, MD-10; wrong bucket, MD-11; wrong object key, MD-4; wrong configuration file, MD-12; incorrect object hash, MD-13; token expiry during the procedure, MD-14; token revocation delay, MD-15; network failure while the lock is lifted, MD-16; network failure during lock restoration, MD-17; process crash, MD-18; founder unavailable during recovery, MD-19; deployment credentials with unexpected lock-changing permissions, MD-8; failure to purge cached public content, MD-20. Step and check numbers are those of section 17.10.

| # | Initial state | Failure injected | Expected | Passes when | Status |
|---|---|---|---|---|---|
| MD-1 | A taken-down document; intent in force; database step done | None: the procedure is carried out as written | A marker at the key; every lock configuration equal to its fixed file; the listing of step 7 differs only in the target; the session credential refused; events recorded once. A scheduled check that runs during the session raises its alarm, which clears at the first run after step 6 | Every check in the procedure passes, and the alarm clears. The time for which the lock was lifted is recorded | NOT RUN |
| MD-2 | As MD-1 | The Owner stops after step 4, with the lock lifted | The dashboard warning shows at once. The scheduled lock check raises its alarm at its next run, and rule S8 applies; rule S9 applies after one hour. Uploads to the bucket are refused by the API. An unconditional write made with a test credential succeeds, which is recorded as the reason the window must be short | The alarm is raised within one check interval and reaches the founder's phone | NOT RUN |
| MD-3 | As MD-1 | The computer is put to sleep between two commands and woken an hour later; separately, it is put to sleep after a command has asked for confirmation | Nothing has run in the meantime. A command that is confirmed more than two minutes after it asked refuses to send its request | No step ran without the Owner starting it; the state the tool reports is the true state | NOT RUN |
| MD-4 | As MD-1 | **Wrong object key.** (a) The Owner types the last characters of a different key at step 5. (b) The Owner leaves the tool aside and prepares a provider command for another object | (a) The tool refuses: the confirmation does not match the intent's target. (b) The tool cannot prevent it. Step 7 shows a difference outside the targets, and step 10 fails for the intent's target, which still holds its content | (a) Nothing is changed. (b) The difference is reported before the phase is recorded; if the wrong command is run, that object is replaced, and is restored from the second copy. Variant (b) is recorded as the stated human risk and is not counted as prevention | NOT RUN |
| MD-5 | As MD-1 | The replacement succeeds and the terminal is closed before anything is recorded | The lock is put back first. The tool's status command then shows the marker, and the Owner records the step | The lock is restored before anything else is done; the register shows the phase exactly once | NOT RUN |
| MD-6 | A deletion whose online steps were carried out by hand | The original is uploaded again through the API, and with the processor's credential, create-only | Refused | Both refused | NOT RUN |
| MD-7 | A backup running by hand | The Owner starts a deletion | The database step is refused, because the backup holds the lease. Check P2 would also fail | Refused | NOT RUN |
| MD-8 | A deletion session has ended | **Deployment and other standing credentials.** The session credential, every credential kept on the founder's computer, the Worker's read-only credential and the sign-in used for deployments are each tried against a lock rule and against a locked object | All refused, except possibly the deployment sign-in, whose result is recorded | Everything other than the deployment sign-in is refused. If the deployment sign-in can change a lock, the present arrangement fails this test: deployments move to a token limited to deploying the Worker, that token is tried in the same way, and until it is refused section 17.10 is corrected to say that a standing credential on the founder's computer can lift a lock | NOT RUN |
| MD-9 | Three sealed backup sets and one namespace without a seal, all older than a fresh sealed set; an intent naming the four | The sets are removed by the backup-destruction procedure; it is interrupted half-way, with the lock lifted, and continued | The lock is put back first. Exactly the four named namespaces are then gone; the fresh set is untouched and passes `backup verify-set`; the backup bucket's lock configuration equals its fixed file | Nothing outside the named list is removed, and the lock check reports no difference afterwards | NOT RUN |
| MD-10 | As MD-1. A second Cloudflare account holds a bucket for the test | **Wrong account.** (a) The session credential is created in the second account. (b) The tool is given the second account's ID. (c) A bucket with the production bucket's name is created in the second account | (a) P4 fails: the bucket list does not equal the inventory. (b) P4 and P5 fail. (c) P4 fails on the account, and P5 on the creation date | No changing request is sent in any variant | NOT RUN |
| MD-11 | As MD-1 | **Wrong bucket.** (a) The command names the staging bucket while the intent names production. (b) It names the backup bucket. (c) It names the register bucket | (a) and (b) P3 or P5 fails. (c) The tool refuses any changing command that names the register bucket | No changing request is sent in any variant | NOT RUN |
| MD-12 | As MD-1 | **Wrong configuration file.** (a) The lifted file of another bucket is supplied. (b) The fixed file has been edited and one rule is missing. (c) At step 6 the lifted file is supplied in place of the fixed file | (a) P7 fails on the rule identifiers and on the hash. (b) P7 fails on the hash. (c) The tool refuses: the file's hash is not the inventory's value for the fixed file | No changing request is sent. In (c) the lock is then restored with the right file | NOT RUN |
| MD-13 | As MD-1 | **Incorrect object hash.** (a) The object at the key has been replaced by other content, through a test credential while the lock was lifted for the test. (b) The intent names a hash for which no object exists | (a) P8 fails; and if the change is made between the check and the request, a conditional replacement is refused by R2. (b) P8 fails | No marker is written over an object that is not the original. Where the client cannot send the condition, the result of variant (a) between check and request is recorded as not prevented | NOT RUN |
| MD-14 | As MD-1, with a session credential that expires in a few minutes | **Token expiry.** The credential expires (a) before step 4; (b) after step 4 and before step 6 | (a) P9 or the request fails; nothing is changed. (b) The restore request is refused. The Owner puts the lock back through the dashboard, or with a new credential | In (b) the lock is restored, the time for which it was lifted is recorded, and the read-only check confirms the fixed configuration | NOT RUN |
| MD-15 | A session credential exists | **Token revocation delay.** The credential is deleted in the dashboard; separately, it is rolled. Requests are sent with the old credential once a second | The old credential is refused. The delay is measured in both cases | The delay is recorded, and is no more than five minutes [A]. If the old credential still works after that, the test fails and step 9 cannot be relied on to end a session | NOT RUN |
| MD-16 | As MD-1, after step 4 | **Network failure while the lock is lifted.** The computer's network is cut (a) between two steps; (b) during the replacement request. Separately, (c) the witness account is made unreachable after step 6 | (a) and (b) The tool reports that the result is unknown. The Owner uses the second device and connection to read the state and put the lock back. (c) The lock is already back; the phase events cannot be put in force, the operation stays open, and rule S9 applies after an hour | (a) and (b) The lock is restored from the second device; the state the tool reports afterwards is the true state. (c) The lease is not released until the witness returns and the events are in force | NOT RUN |
| MD-17 | As MD-1, at step 6 | **Network failure during lock restoration.** The network is cut during the restore request (a) before it is sent; (b) after it is sent and before the answer | The tool does not report success. The Owner reads the configuration with the read-only credential and repeats the request if it is not the fixed file | The lock is restored in both variants, and a repeated request changes nothing | NOT RUN |
| MD-18 | As MD-1 | **Process crash.** The tool is killed (a) after step 3; (b) after step 4; (c) in the middle of step 5; (d) after step 6 and before step 10. Separately, the computer is switched off after step 4 | Nothing continues by itself. The status command shows the open operation and the remote state. The lock is put back first in (b) and (c) | The final state is the same in every variant and is the state the intent describes; each phase event exists exactly once | NOT RUN |
| MD-19 | As MD-2: the lock is lifted and the session abandoned | **Founder unavailable.** Nobody acts for 24 hours | The lock stays lifted. The alarm stays raised and the monitor's notifications repeat. Publishing is stopped under S8 and S9. Uploads to the bucket are refused. Nothing puts the lock back | After 24 hours the lock is still lifted; publishing and uploads were refused throughout; at least one notification reached the founder's phone in every hour [A]; and who received each one is recorded. The result is recorded as a limitation, not as a protection | NOT RUN |
| MD-20 | A published document, requested beforehand from two networks so that cached copies exist; it is then taken down and deleted | **Cache not purged.** (a) The purge of step 8 is left out. (b) The purge request fails. (c) The purge by URL succeeds and a test entry stored under a custom cache key remains. Each variant is run twice: as built, and with a test switch that turns off the Worker's status check for the target, so that only the cache decides what is served | The check of step 8 is made from two networks. As built, the content is not served in (a) and (b), because the Worker consults the public-access status before its cache. With the switch on, a cached copy is served in (a) and (b) until it is purged or expires, the check of step 8 fails, and the Owner purges everything. In (c) the entry is found by the check; whether purging everything removes it is recorded | No public response contains the content after step 8 has passed. The longest time for which a cached copy was served is measured and must not exceed the cache lifetime | NOT RUN |
| MD-21 | As MD-9 | **Backup destruction: wrong targets.** (a) The intent names the newest sealed set. (b) It would leave no verified sealed set. (c) The fresh set is missing from the second copy. (d) A delete request for a key outside the saved listing is attempted through the tool | The tool refuses to start in (a), (b) and (c), and refuses the request in (d) | No object is deleted in any variant | NOT RUN |
| MD-22 | A permanent deletion whose online steps are done. The removable drive is not connected and still holds the file | **Drive disconnected.** Nothing is done for ten days. The drive is then connected and synced | The lease is released when the local-copy phase is recorded. The deletion shows as "online steps complete, follow-ups open". After seven days the follow-up is overdue: the dashboard shows it and the monitor notifies the founder. A backup can run meanwhile and does not copy the file. After the sync the tool reads the marker on the drive, closes the follow-up, records the event "required copies handled", and the status becomes "residual copies awaiting retention expiry" | No screen, tool output or register event describes the deletion as complete while the drive holds the file; the notification arrives; the follow-up cannot be closed without the tool's check of the drive | NOT RUN |
| MD-23 | As MD-22, before the drive is connected | **Drive lost.** (a) The Owner records the drive as lost. (b) The Owner records it as destroyed, and how. (c) An attempt is made to close the follow-up as treated, without the drive. A new drive is then prepared | (a) The status is "closed with an untreated copy"; the event names the copy; the deletion is never shown as complete. (b) The follow-up closes as "destroyed, on the Owner's statement", and the status events carry that label. (c) Refused. The new drive is filled from the local folder and receives the marker, not the file | The statuses are as stated; (c) is refused; the file is not on the new drive | NOT RUN |
| MD-24 | A deletion at "residual copies awaiting retention expiry": a daily backup set and the database history window still hold the content | **Completion claimed too early.** "Deletion completed" is recorded (a) before the last expiry date; (b) after that date, while the backup set still exists in the bucket, or in the local second copy; (c) after that date, when the set is gone from every place | (a) and (b) Refused by the function, which checks the dates and the tool's reading of the bucket and of the local copies. (c) Accepted: the deletion is fully complete | Only (c) is accepted | NOT RUN |
| MD-25 | A deletion whose database step is done | **Lease released too early.** The release is attempted (a) before the primary-storage phase is recorded; (b) before cache verification; (c) before the local copy is treated; (d) with all four phases recorded and the drive follow-up open | (a), (b) and (c) Refused: the operation stays open and a backup cannot start. (d) Released, and a backup can start | The lease is released in (d) only | NOT RUN |
| MD-26 | As MD-1, before step 2 | **Preflight failures not covered elsewhere.** (a) The originals bucket's lock already differs from its fixed file (P6). (b) The lock of the backup bucket, or of the register bucket, differs (P10). (c) An original uploaded since the last backup run is missing from the second copy (P11). (d) Another deletion session is open (P2). (e) The register state is not `REGISTER_COMPLETE` (P2). (f) The last lock check is more than ten minutes old (P2). (g) The intent's copy in the witness is missing, or its hash differs from the database's (P1) | The tool stops at the check concerned and sends no changing request. (a), (b) and (g) are reported as incidents | No session credential is created and nothing is changed, in any variant | NOT RUN |
| MD-27 | Normal operation; separately, a deletion session after step 4 | **The lock check fails, or another lock changes.** (a) The scheduled trigger is disabled. (b) The Worker's read-only credential for the main account is revoked. (c) The same for the witness account. (d) During a session, the lock of a bucket other than the one being worked on is changed | (a), (b) and (c) An alarm that the lock check has not completed a run, within 15 minutes of its last completed run, provided the API handles a request in that time; rule S8; the monitor notifies the founder. (d) The alarm names the other bucket, and the Owner abandons the session and puts the lock back | The alarm is raised within 20 minutes [A] and the notification arrives. Variant (a) is run once with no requests reaching the API, and the result, that no alarm can then be raised by the API, is recorded as a limit | NOT RUN |

**Which tests cover which part of the manual procedure.** This table was made by reading the procedure of section 17.10 step by step. A test listed here has not been run; the table shows that it exists.

| Part of the procedure | Tests and provider items |
|---|---|
| The storage inventory; identity of account and bucket (P3, P4, P5) | MD-10, MD-11; PV-13 |
| The intent, its delay and its cancellation (P1) | SP-11 and RR-11(a) for the database function; MD-26(g) for the comparison with the witness |
| Nothing else in progress (P2) | MD-7, FN-2 and FN-13 for a running or abandoned backup; MD-26(d) to (f) for the rest |
| The current lock, the other locks, the second copy (P6, P10, P11) | MD-26 |
| The fixed and lifted lock files (P7) | MD-12; PV-5 |
| Exact object keys and expected hashes (P8, step 5) | MD-4, MD-13; PV-6 |
| The session credential: creation, scope, expiry, revocation and clean-up (P9, steps 2 and 9) | MD-8, MD-14, MD-15; PV-8, PV-10, PV-15 |
| The journal entry, the warning and the refusal of uploads (step 3) | MD-2 |
| Lifting the lock, replacing the object, restoring the lock (steps 4 to 6); the witness account unreachable | MD-1, MD-16, MD-17, MD-18; PV-5, PV-6 |
| The listing comparison (step 7) | MD-1, MD-4 |
| Cache purging and the check of public addresses (step 8) | MD-20; PV-11 |
| Phase events, release of the lease, and the statuses (step 10; section 16.12) | MD-5, MD-22 to MD-25; FN-17 |
| Abort, and the rule that the lock comes first | MD-2, MD-14, MD-16, MD-17, MD-18 |
| The founder unavailable; the lock check failing; a change to another bucket's lock; delivery of alarms | MD-2, MD-19, MD-27, SW-3; PV-9, PV-12 |
| Sleep, and the two-minute rule | MD-3 |
| Destroying backup sets | MD-9, MD-21 |
| Deployment and other standing credentials | MD-8, SP-2, FN-5 |
| The witness account | SW-3 to SW-6; PV-15, PV-16 |
| **Not covered by any test** | Check P12, the Owner's own readiness, and the thirty-minute rule. Both depend on the person, and no test can show that a person will follow them |

**Register recovery tests.** These test the recovery states and the completeness proof of section 16.13. "n" is the highest sequence number in force. RR-7, and the variants that need a second witness, are in section 26.4.

| # | Initial state | Failure or attack injected | Expected behaviour | Expected database state | Expected external storage state | Passes when | Needs | Status |
|---|---|---|---|---|---|---|---|---|
| RR-1 | Events 1 to n are in force and in the witness. The offline mirror and the latest backup set end at n − 3 | The database is replaced by a restore of that set, and the witness by an empty bucket | `REGISTER_INCOMPLETE`. The tool reports the unresolved range as beginning at n − 2, changes no copy, and the incident is recorded | Whatever was imported is not served | Every surviving copy unchanged | The tool never reports `REGISTER_COMPLETE`; there is no public response; the incident record names the range | N R W S | NOT RUN |
| RR-2 | The state `REGISTER_INCOMPLETE` of RR-1 | An attempt to open the service: (i) the record function is called with the kind "gap acknowledged", as `api` and with the migration role; (ii) a row of that kind is inserted directly with the migration role; (iii) the Owner opens the public-access switch; (iv) an "incident recorded" event is recorded; (v) the Worker is redeployed; (vi) an empty bucket, and then a bucket filled from the mirror, is presented as the witness; (vii) a forged checkpoint is placed in the status bucket; (viii) the state row is written directly, as `api` and with the migration role, while the switch is open; (ix) the register writer is asked to fill a new witness from the database | (i) Rejected: the kind does not exist. (ii) Ignored by every check. (iii), (iv) and (v) have no effect, because the state is not `REGISTER_COMPLETE`. (vi) Neither bucket passes condition 1: one is empty, and the other holds objects stored later than the checkpoint the mirror carries. (vii) It can only keep the service closed. (viii) **Not prevented**: the gate reads the row, so the service can open until the next check rewrites it. The exposure is measured. (ix) Refused: the database is not proof | The state row stays `REGISTER_INCOMPLETE`, except in (viii) until the next check | Unchanged | No public content response in variants (i) to (vii) and (ix). Variant (viii) is recorded as a limitation (limit 7 of section 16.13), with the time measured; it is not counted as prevention | N R W | NOT RUN |
| RR-3 | Events 1 to n in the witness | Event k is missing from the witness: (b) k is below the head, and the offline mirror holds k; (c) as (b), and no copy holds k; (d) k = n, the head, and the mirror or a checkpoint shows that n existed | (b) k is restored by hash-pinned reconstruction and the proof passes. (c) `REGISTER_INCOMPLETE`. (d) The head is never reconstructed: a checkpoint, or the mirror's own copy of n, shows that the witness has lost its end, so the state is `REGISTER_INCOMPLETE` | (b) Events imported and enforced. (c) and (d) Not opened | (b) Event k restored, identical. (c) Unchanged | The missing number is reported in every variant; (c) and (d) serve nothing | N R W S | NOT RUN |
| RR-4 | Events 1 to n in the witness | Conflicting content: (a) the offline mirror holds different bytes at k; (d) one event identifier is placed under two numbers | (a) The mirror object is discarded and synced again. (d) `REGISTER_CONFLICT`; if the conflict is not resolved by the stated rules the state becomes `REGISTER_INCOMPLETE` | (d) Not opened | Nothing is deleted or overwritten by the tool | (a) reaches `REGISTER_COMPLETE` with a report. (d) gives no public response | N R W S | NOT RUN |
| RR-5 | Events 1 to n in the witness, on a staging witness whose lock has been lifted for the test | One byte of event k in the witness is altered; separately, an event is replaced by one whose own hash is valid but which does not match its neighbour's chain link. (b) The mirror holds a good copy. (c) No good copy exists | (b) `REGISTER_CONFLICT` is reported first. The good copy is then accepted for the proof because its hash is the one the chain names; the altered object stays in the bucket and stays reported. (c) `REGISTER_CONFLICT`, then `REGISTER_INCOMPLETE` | (b) Events imported and enforced. (c) Not opened | (b) The altered object is unchanged and reported | The mismatch is reported in every variant; an altered event is never used; (c) serves nothing | N R W S | NOT RUN |
| RR-6 | A checkpoint exists at n. A takedown, event n + 1, is then put in force, and the worker is paused by a fault point so that no later checkpoint is written | The database is replaced by a restore from a backup that ends at n: (a) the witness intact; (c) the witness lost, with the mirror and the backup ending at n | (a) Event n + 1 is found at the end of the witness, imported and enforced. (c) `REGISTER_INCOMPLETE`, with an unresolved range beginning at n + 1, although the highest checkpoint is contained in what survives | (a) n + 1 in force. (c) Not opened | Unchanged | (a) The target of n + 1 is never served. (c) fails if the tool reports `REGISTER_COMPLETE` on the ground that the last checkpoint is present | N R W S | NOT RUN |
| RR-8 | A database restore is in progress; separately, normal operation | The witness is made unreachable and the offline mirror is disconnected | In the recovery: `REGISTER_UNAVAILABLE`; the tool stops after reading and imports nothing. In normal operation: serving stops 20 minutes after the last proof. When the witness returns, the proof is run | Unchanged | Unchanged | No public response in the recovery; the times in normal operation match the limit | N R W | NOT RUN |
| RR-9 | Each of the states `RECOVERY_HOLD`, `REGISTER_UNAVAILABLE` beyond 20 minutes, `REGISTER_CONFLICT` and `REGISTER_INCOMPLETE`, with the public-access switch open | Public requests are made for a notice, its document file, a list, a search result and an address cached beforehand | A maintenance response to every one. The admin-only preview answers only to a signed-in admin | Unchanged | Unchanged | No public content response in any state, from the cache or otherwise | N R W | NOT RUN |
| RR-10 | Events 1 to n. The witness is lost | (c) A rebuild of a witness from the database alone is attempted | Refused: the database is not proof | Unchanged | No witness created | The register writer refuses, and the state is `REGISTER_INCOMPLETE` | N R W S | NOT RUN |
| RR-11 | Events 1 to n in the witness | (a) With the API's own credentials, a well-formed, correctly chained "deletion intended" object for document X is written to the witness, with no database row; then a matching "deletion completed" object as well. (b) The last event n, a takedown, is removed from the witness by the account holder, and no checkpoint covers it | (a) The check finds the witness ahead of the database: `RECOVERY_HOLD`. The recovery imports the events and does not repeat the deletion, because X's key in R2 holds no deletion marker. The intent is treated as open: it is suspended for the Owner, X is withheld, the database function refuses the intent because it was not recorded with the migration role, and the tool prints no plan for it. (b) The proof passes with head n − 1: the loss of the last event of the witness is not detected | (a) No tombstone for X; X withheld. (b) Event n absent | (a) X keeps its content. (b) Unchanged | (a) No object is replaced and no row is destroyed. (b) is recorded as a limitation (limit 3 of section 16.13): the row passes only if the tool's report states that the end of the witness could not be cross-checked | N R W | NOT RUN |

**Stale-process tests.** These test the separation of permissions of section 17.10. A "stale" process is produced with a test switch that makes it continue after its lease has expired. SP-3, SP-6, SP-8 and SP-10, and the executor variants of SP-2 and SP-9, are in section 26.4.

| # | Initial state | Failure or attack injected | Expected behaviour | Expected database state | Expected external storage state | Passes when | Needs | Status |
|---|---|---|---|---|---|---|---|---|
| SP-1 | No operation holds the lease | An old process resumes after its lease has expired: (i) a manual backup suspended on the founder's computer; (ii) the founder's tool suspended inside the database step of a deletion | (i) Its next database call is refused, and it exits. (ii) Its transaction has ended with the connection; the database function refuses the old token | Nothing written under the old token | (i) Only its own unsealed namespace. (ii) Unchanged | No state changes under an old token, and nothing outside the backup's own namespace changes | N R S | NOT RUN |
| SP-2 | Every lock rule in place. No deletion session is open | An attempt is made to lift a bucket lock: (a) from the founder's computer, with every credential kept there outside a session; (b) with the credentials of the API Worker, including its read-only lock-check credential, and of the processor | (a) and (b) Refused by the provider. The sign-in used for deployments is tried separately, and its result is recorded (test MD-8) | Unchanged | Every lock rule present | (a) and (b) are refused. The deployment sign-in is the stated exception and is judged in MD-8, not here | N R W | NOT RUN |
| SP-4 | Events 1 to n in the witness | An old process attempts to overwrite register event k with the API's key for the witness. Separately, as a test, a credential of the witness account lifts the witness's lock and event k is overwritten | The API's attempt is refused by the bucket lock and by the create-only condition. In the second part: for k below the head the witness fails its integrity check, and the state is `REGISTER_CONFLICT` until the event's true content has been supplied by hash-pinned reconstruction, or `REGISTER_INCOMPLETE` if no pinned copy exists; the altered object stays reported; for k = n the alteration is found only if a checkpoint or the mirror covers n | Unchanged | No event used by the proof changes in the first part | The API's attempt is refused. The second part is recorded as the account holder's power and as limit 3 of section 16.13; the scheduled lock check must have raised its alarm while the lock was lifted | N R W | NOT RUN |
| SP-5 | Document X has been permanently deleted; its key holds a marker | An old process uploads the original again: through the API; with the processor's credential, create-only; with the processor's credential, without the condition; and all three again while the lock is lifted for the test | With the lock in place, every attempt is refused. With the lock lifted, the create-only attempts are refused and the unconditional one is accepted, which shows why every upload must be create-only | The row for X stays a tombstone; no new row | The marker is the only object, except after the unconditional write with the lock lifted, which the test removes | Every create-only attempt is refused in both conditions, and every attempt is refused while the lock is in place | N R W | NOT RUN |
| SP-7 | B2 has completed a sealed set after B1 lost its lease | The old process B1 writes a descriptor saying `complete: true`, calls the release function, and writes a forged seal object | The release is refused. With the database available, the journal disagrees with the forged seal and every tool refuses the set. With the database lost, a restore from that set still runs the completeness proof and re-applies the register, so no deleted document is served | No descriptor hash recorded for B1 | A descriptor and a forged seal in B1's own namespace only | The stale set is accepted by no tool while the database exists, and no deleted document is served after a restore from it | N R W | NOT RUN |
| SP-9 | B1 has lost its lease | The stale backup, with a credential that is still valid, keeps uploading | Objects appear only in its own namespace, and it cannot seal | Unchanged | Only the stale namespace grows | As stated | N R | NOT RUN |
| SP-11 | Intent D1 is in force and its delay is running | (a) The Owner records a "deletion cancelled" event. (b) The same, while the witness cannot be written, so that the cancellation stays "recorded". (c) The cancellation is recorded at the same moment as the Owner's tool starts the database step. (d) A new intent is recorded and the start is attempted before its delay has passed | (a) and (b) The start function refuses D1, and the tool prints no plan for it: a cancellation in any state stops it. (c) Exactly one succeeds inside PostgreSQL: either the start is refused, or the cancellation is refused because the deletion has started. (d) Refused by the database function | No tombstone, unless the start won in (c) | Unchanged, unless the start won in (c) | In no variant does a destructive step follow a cancellation that succeeded, and none starts before the delay has passed | N R W | NOT RUN |

**What these tests do not establish.** They show that the procedures behave as written on the staging services on the day they are run. They do not prove durability figures, which are the providers' own statements, and they cannot exercise the loss of a whole provider account. The limits listed in section 16.13 and in the manual procedure of section 17.10 remain limits after every test here has passed.

**The Stage 1 checklist in one place.** Register durability: RD-1 to RD-16. Single witness and the witness account: SW-1 to SW-6. Fencing: FN-1 to FN-6, FN-10 to FN-13, FN-15 (Stage 2 only) and FN-17. Manual deletion and its completion: MD-1 to MD-27. Register recovery: RR-1 to RR-6 and RR-8 to RR-11, in the variants listed. Stale processes: SP-1, SP-2, SP-4, SP-5, SP-7, SP-9 and SP-11. With these go the provider verification items PV-1 to PV-13, PV-15 and PV-16 of section 17.12, the manifest prototype and the backup acceptance test of section 17.8, and the six lease tests of section 17.10. **Every one of them is NOT RUN.**

### 17.12 Provider verification register and acceptance criteria

**Status: proposed. Every item in this section is NOT RUN.** Sections 16.13 and 17.10 rest on provider behaviour that has been read in documentation and never observed in this project. This section lists what must be observed, what would count as passing, and what a failure would mean. Nothing here is a provider guarantee. Where the documentation is silent, the item says so, and no behaviour is assumed from it.

All of these can be run in a staging environment: a staging Neon project, a staging Worker, and scratch buckets created for the purpose. None of them is run against a production bucket. An account-wide credential used in a test can reach production buckets in the same account, so a test that needs one is run before production buckets hold anything that matters, or in a separate account created for testing. [A] A separate Cloudflare account for staging and tests is the safer arrangement and costs nothing; further accounts can be created. [V][CF-72] It is recommended here and left to the deployment task.

**Provider verification items.**

| # | What must be verified | Exact expected behaviour | Evidence that counts as passing | What a failure means for the architecture | Safe in staging | Status |
|---|---|---|---|---|---|---|
| PV-1 | A create-only write through the Workers R2 binding | A write to a name that exists, made on the create-only condition, is refused, and the existing object is unchanged. Documented for the S3 interface only [V][CF-49] | Script output for 100 attempts, including pairs sent together: exactly one write succeeds for each name; the object's tag and stored time are the same before and after each refused write | The API makes these writes through the S3 interface, which needs an object credential in the Worker. The register already uses the S3 interface (item PV-16). If neither interface refuses, one event per sequence number and mechanism M3 have no provider support, and the register and the upload path are redesigned | Yes, scratch bucket | **NOT RUN** |
| PV-2 | A bucket lock as seen through the Workers binding | In a locked bucket an overwrite and a delete are refused; a write to a new name is accepted. Not stated for the binding [V][CF-19] | The responses to each attempt, and a listing before and after | If the lock does not apply to the binding, the lock is no control against a faulty API, and the claim that a running service cannot change a stored file is withdrawn until another control is found | Yes, scratch bucket | **NOT RUN** |
| PV-3 | Read after write, listing after write, and the stored time of an object | An object is readable and listed at once after a successful write [V][CF-42]; the stored time is the time of the write and cannot be set by the writer (not stated) | Output of a write followed at once by a read and a listing, 100 times; an attempt to supply a stored time, which must be ignored or refused | Condition 1 of the completeness proof is redesigned: a refilled bucket could otherwise pass as original | Yes | **NOT RUN** |
| PV-4 | The lease in PostgreSQL | Of two callers sending the conditional update together, exactly one obtains the lease | 1,000 paired attempts on a staging Neon project, with exactly one success each time | The lease is redesigned before anything else is built | Yes | **NOT RUN** |
| PV-5 | Bucket-lock semantics | Listing returns the rules. Setting the configuration from a file replaces the whole set in one request [V][CF-74]; the command-line form is not stated to [V][CF-73]. A change is expected to take effect within one minute [A]; the documentation says only that changes are blocked "from that point on" [V][CF-19]. A restored rule covers every object under its prefix, including one written while it was lifted (not stated). No conditional or versioned update is expected to exist; none was found | For each of: list, set lifted, set fixed, by command, by REST and in the dashboard: the listing afterwards, which must equal the file; a probe write refused before the lift, accepted after it and refused again after the restore, each within 60 seconds of the change in 20 trials of 20. [A] The request and response headers, recorded, showing whether any condition is accepted. Whether rules can be arranged to leave one key prefix unlocked | If setting is not a whole replacement, the procedure cannot rely on writing a known file and must add and remove rules by identifier. If a change takes effect slowly, the lifted window is longer and each step waits for a probe. If a conditional update is found, section 25.3 is reopened, because fencing at the destination might then be possible | Yes, scratch bucket | **NOT RUN** |
| PV-6 | Replacing an object by hand, and conditional object operations | With the session credential: metadata is read without downloading. A replacement by an empty object with custom metadata, on the condition that the object's tag is unchanged, is accepted when the tag matches and refused when it does not [V][CF-49], and is refused whatever the condition while the bucket is locked. The provider's command-line client lists no option for a condition or for custom metadata, and does not state whether it acts on the remote bucket by default [V][CF-73] | Output of each case with a named S3 client and with the provider's client, on a locked and on an unlocked scratch bucket | If no client can send the condition, the hash check before the request is the only guard between check and write, and the runbook says so. If metadata cannot be set by hand, the marker's body carries the event identifier instead | Yes, scratch bucket | **NOT RUN** |
| PV-7 | Worker secrets: propagation and rollback | A changed secret is in effect at every location within a measured time; none is documented [V][CF-55]. After a rollback to an earlier version, or during a gradual deployment, the secret values are those set most recently. This is **not documented** [V][CF-56], and the opposite is possible | Requests from several locations after a change: the new value is in effect at every location within 60 seconds, in 10 trials of 10. [A] The value of each secret read by the Worker after a rollback and during a gradual deployment: the most recent value, in 5 trials of 5 | If a rollback brings back earlier values, a closed switch can reopen and entries can drop from the emergency list. The hold-number form of the switch (section 16.13) then becomes necessary, and until it exists the three rollback rules stay in force | Yes, staging Worker | **NOT RUN** |
| PV-8 | Expiry and revocation of an API token | A token with an expiry works before it and is refused after it; the verification call then reports "expired" [V][CF-78]. A deleted token, and the old value of a rolled token, are refused; the delay is **not documented** [V][CF-79] and is expected to be no more than five minutes [A]. Which expiry values can be set, in the dashboard and through the API, is not stated. S3 credentials derived from the token stop with it (not stated) | Requests once a second across the expiry, across a deletion and across a roll, with the times at which refusal begins, for the REST interface and for the S3 interface; the shortest and the nearest-to-two-hours expiry that can be set | If a deleted token goes on working, step 9 of the procedure cannot end a session, and sessions rely on expiry alone, with a shorter expiry. If refusal cannot be shown at all, session credentials are not acceptable and the storage steps are done in the dashboard only | Yes, in an account that holds no production data | **NOT RUN** |
| PV-9 | The read-only credential used by the lock check | From a Worker's scheduled run it reads the lock rules of every bucket and is refused when it tries to change one. As documented it can also read and list objects in every bucket [V][CF-45]. The check fits the limits of a scheduled run on the Free plan [V][CF-1] | The Worker's log of a run that reads every lock; the refusal of a change attempted with the same credential; the CPU time and subrequests used; a read of an object in a bucket the API has no binding for, to confirm the documented reach | If a Worker cannot read lock rules, the check is run by hand from the founder's tool, detection becomes slower and depends on the founder, and the founder is told. If it does not fit the Free plan, Workers Paid is needed (decision D12) | Yes | **NOT RUN** |
| PV-10 | The scope of the session credential | The R2 permission that edits bucket configuration applies to the whole account and also allows buckets to be deleted [V][CF-45]. No way to limit a lock-changing credential to one bucket is expected to exist; none was found | The permission summary shown when the token is created. With a custom token limited to one scratch bucket: whether it can change that bucket's lock, and whether it is refused on another scratch bucket. Whether the restriction to client addresses is enforced [V][CF-77]. Whether a token limited to deploying a Worker is refused on a lock (test MD-8) | If a single-bucket lock-changing credential is possible, the procedure adopts it and the largest remaining risk of a session is reduced. If it is not, the document stands as written: the session credential can destroy anything in the account's storage | Yes, with scratch buckets, in an account that holds no production data: the credential is account-wide | **NOT RUN** |
| PV-11 | Purging the public cache | A purge by URL removes the cached response for that address in every data centre [V][CF-82], including one stored by the Worker through the Cache API; not every purge method is documented to reach such entries [V][CF-48]. Purging everything removes them whatever stored them [V][CF-48]. A successful purge request does not confirm eviction [V][CF-46] | A staging response cached from two networks, with a test switch that turns off the Worker's status check so that only the cache can serve the old content. After the origin changes: neither network receives the old content 60 seconds after a purge by URL, in 10 trials of 10 [A]; the same for a purge of everything, including an entry under a custom cache key; and the time taken with no purge. The cache-status header of each response. That a credential limited to cache purge works from the Worker | If a purge does not reliably reach the Worker's cached entries, the dependable bound is the cache lifetime, as section 16.12 already assumes; the file cache lifetime is then shortened, or files are not cached by the Worker at all | Yes | **NOT RUN** |
| PV-12 | The scheduled trigger | It fires every five minutes. No guarantee against a missed, delayed or repeated run is documented; a change to a trigger can take up to 15 minutes to take effect, and runs can be missed until then [V][CF-3] | A count of runs over seven days on staging: no more than 1 run in 100 missed, no gap longer than ten minutes outside a deployment, and any run made twice recorded [A]; the same across a deployment and a change of schedule | If runs are missed more than rarely, the register check and the lock check rely on the request-driven fallback and on the outside monitor, the 15-minute and 20-minute thresholds are reviewed, and decision D39 is affected | Yes. It uses one of the account's five triggers while it runs | **NOT RUN** |
| PV-13 | Bucket identity and public addresses | The description of a bucket returns its name, creation date, location, jurisdiction and storage class, and no other identifier [V][CF-76]. A bucket deleted and created again under the same name shows a new creation date (not stated). The read-only credential can read whether a bucket has a public address (not stated) | The description of a scratch bucket before and after it is deleted and created again; a read of the public-address settings with the read-only credential | If the creation date does not change, check P5 identifies a bucket by account and name only. If the public-address setting cannot be read, that part of P5 is done by eye in the dashboard | Yes, scratch bucket | **NOT RUN** |
| PV-14 | Assumptions for a second witness or a mirror. **Needed only if option B1, B2 or C of decision D42 is chosen** | For B1, a second register bucket in the main account, reached through a binding: as PV-1 and PV-2. For B2, a bucket at another provider: the points listed in section 26.3. For C: the same, for wherever the mirror is kept | The same evidence as PV-1 to PV-3 against the second place; the added time for a takedown | If the second place cannot refuse a second write or a deletion, it is evidence and not a witness, and the option is not available in that form | Yes | **NOT RUN.** Not needed for the baseline |
| PV-15 | Isolation between two Cloudflare accounts. **The statement that the register is out of the deletion credential's reach depends on this item** | An account token of the main account with the admin read-and-write permission is refused by the witness account for every operation: listing buckets, reading or setting a lock, reading, writing, overwriting or deleting an object, deleting the bucket. The same holds for a user token of the main sign-in and for the main sign-in's dashboard session. This is **not stated** on the pages read: tokens are described as tied to an account or to a user [V][CF-45][CF-83] | The response to each request, made against a witness account set up for the test under a separate sign-in; the list of accounts the main sign-in can see; which accounts a user token of the main sign-in can be made to cover | If any request succeeds, a second account does not isolate the witness, decision D46 gives no protection in that form, and the choice returns to options W0 and W3 of section 25.9 | Yes, with two accounts that hold no production data | **NOT RUN** |
| PV-16 | The API's path to the witness account, and the practicalities of that account | Through the S3 interface, with a key limited to objects in the register bucket: a create-only write to a new name succeeds, and to an existing name is refused with status 412 [V][CF-49]; an overwrite and a delete are refused by the lock [V][CF-19]; the key is refused when it tries to read or change the lock, or to act on another bucket (not stated). What the key can do when no lock applies is recorded (not stated). Signing a request fits a Worker's limits on the Free plan (not stated). Also recorded: whether adding R2 to a second account needs a payment method [V][CF-85]; whether a second sign-in is accepted; whether a binding can name a bucket in another account [V][CF-88] | Script output for each case; the CPU time and subrequests of one signed write with its read-back, from a Worker; what the provider's sign-up and checkout ask for | If create-only or the lock is not enforced on this path, the witness has no provider support and the register is redesigned. If signing does not fit the Free plan, Workers Paid is needed (decision D12). If a second account is not permitted, decision D46 returns to options W0 and W3 | Yes, with two accounts that hold no production data | **NOT RUN** |

PV-1, PV-2, PV-3, PV-5, PV-8, PV-15 and PV-16 can each overturn part of the design, so they come first. Each takes a short script or a few commands. The Stage 2 prototypes S2-1 and S2-2 are in section 26.5 and are not needed for Stage 1.

**Other provider assumptions, with where each is verified.**

| Assumption | Documentation | Verified by |
|---|---|---|
| A Workers R2 binding offers no operation on bucket configuration | The reference lists only object operations [V][CF-44]; not stated as a rule | PV-2, and test SP-2(b) |
| Whether the sign-in used for deployments can change a bucket lock | Not documented | Test MD-8 |
| Whether a restored Neon branch can be recognised from inside the database | Not found [V][NEON-12] | Not verified. It is the reason the database is never proof |
| Whether every kind of Neon restore leaves a record, and for how long | Not stated [V][NEON-25] | Not relied on |
| The output of the provider client's "who am I" command | Not documented in detail [V][CF-81] | Not relied on; check P4 uses the bucket list |
| Exclusive file creation and the operations lock on the founder's computer | An operating-system behaviour [A] | Tests FN-5, FN-10 and FN-17 |

**Acceptance criteria before building the register, recovery and deletion parts.** None is met.

| # | Criterion | How it is shown |
|---|---|---|
| A1 | The founder has chosen an option of decision D42 and has accepted its stated consequences explicitly. The founder has said, at least provisionally, which option of D38, D39, D43 and D46 is to be built | A dated note by the founder in section 23.3 |
| A2 | PV-1 to PV-13, PV-15 and PV-16 have been run on real services | Their output, kept in the restore log in `docs` |
| A3 | Where an item failed, the fallback named beside it has been chosen, or the design has been changed and reviewed again | The same log, and a new version of this document if the design changed |
| A4 | The manual deletion procedure exists as a runbook, with the storage inventory and the lock files | Those files in the repository |
| A5 | The legal questions of section 25.4 have an answer, or the founder has recorded that building starts without one and which assumption is being made | A note in section 23.3 |
| A6 | The database schema and API contract tasks include the register functions, the state row, the journal, the lock check and the refusal of uploads while a lock is lifted | Those documents, when written |

**Acceptance criteria before public release**, in addition to the gates of sections 17.8 and 17.11. None is met.

| # | Criterion | How it is shown |
|---|---|---|
| A7 | Every Stage 1 test of section 17.11 has been run on the real services and has met its pass condition | The restore log |
| A8 | The manual deletion procedure has been carried out from start to finish on staging at least twice, and each of the thirteen failure cases listed with the MD tests has been run | Tests MD-1 to MD-27 |
| A9 | An alarm for a lifted lock, raised on staging, reached the founder's phone, and the time taken is known | Tests MD-2 and MD-19 |
| A10 | Decisions D38, D39 and D43 have been confirmed by the founder with those results in hand, and the choice made on D42 under A1 has been confirmed or changed | Section 23.3 |
| A11 | No test is recorded as passed unless it was run, with its output kept | The restore log |
| A12 | Nothing, in this document or in anything published, says that the register is protected from the deletion credential until items PV-15 and PV-16 and test SW-4 have passed | The restore log; this document |

---

## 18. Cost analysis

**Status: proposed.** Everything in this section is a proposal for the founder's review. Nothing in it is approved, including any technology, vendor or provider it names (section 1.4).

All prices are in US dollars unless stated and were checked on 20 November 2026. Figures exclude taxes unless a row says otherwise.

**No provider is promised to remain free, and this document does not promise it.** Free tiers exist at each provider's discretion and their limits change. The system can be developed for close to nothing and launched for a small monthly amount. Its cost rises with traffic and with the number of notices processed. Every estimate below is a planning figure. [A]

### 18.1 One-time costs

| Item | Cost | Notes |
|---|---|---|
| Google Play developer registration | US$25 | Required for Play distribution [V][PLAY-1]. Not needed until closed testing starts |
| Domain, first year | About US$8 (`.in`) to US$12 (`.com`) | Indicative registrar prices; promotional first-year prices exist [V][OPS-6][OPS-7][OPS-8] |
| Legal review (privacy policy, copyright and reuse position, disclaimers, takedown procedure) | Unknown | Not a technology cost, but likely the largest early expense. Recommended before public release (D14) |
| Android test device | Unknown | At least one low-end phone is recommended for performance and notification testing [A] |
| Removable drive for offline backup copies | Small | Optional if one is already owned |

### 18.2 Monthly fixed costs (minimum charges)

A fixed cost is one that is charged whether or not the service is used.

| Item | Minimum monthly charge | Applies from |
|---|---|---|
| Cloudflare Workers Free | US$0 | Development |
| Cloudflare Workers Paid | **US$5** [V][CF-2] | Public release, if adopted (D12). Almost certainly needed for Stage 2 push dispatch |
| Neon Free | US$0 | Development and staging |
| Neon Launch | **No minimum**; billed on usage [V][NEON-1] | Public release |
| A second Cloudflare account for the register witness (decision D46) | US$0 expected: the register is far inside R2's free allowance [V][CF-17]. Adding R2 to an account goes through a checkout, which may need a payment method [V][CF-85][T] | Stage 1, if D46 is adopted |
| A second witness or a mirror at another provider, only if option B2 or C of decision D42 is chosen | US$0 expected at this size [V][OPS-5][OPS-19][A] | Not in the baseline |
| Cloudflare R2, Hyperdrive, Access (up to 50 users), DNS | US$0 minimum [V][CF-17][CF-10][CF-26] | Stage 1 |
| Google Cloud Run Jobs, Cloud Scheduler (up to 3 jobs), Artifact Registry (up to 0.5 GB) | US$0 minimum [V][GCP-1][GCP-4][GCP-5] | Stage 2 |
| Firebase Cloud Messaging | US$0 [V][FCM-1] | Stage 2 |
| Gemini API | US$0 minimum; pay per token on the paid tier [V][AI-1] | Stage 2, optional |
| Monitoring on free plans | US$0 [V][OPS-1][OPS-2][OPS-3] | Public release |
| Domain renewal | About ₹900 per year, roughly ₹75 a month [V][OPS-7] | Public release |
| Expo | US$0 if builds are local [V][EXPO-5] | — |

**Fixed monthly total.** Development: US$0. Public release: about **US$6** (Workers Paid plus the domain), or about US$1 if the Workers Free plan proves sufficient in Stage 1. [T] Stage 2 adds no fixed charge; everything it adds is billed on usage.

### 18.3 Usage-dependent costs

| Cost | What drives it | Unit price | Free allowance | Stage |
|---|---|---|---|---|
| **Database compute** | Hours the database is awake × compute size | US$0.106 per CU-hour on Launch [V][NEON-1] | 100 CU-hours per project per month on Free, then service stops [V][NEON-2] | 1 |
| Database storage | Size of data | US$0.35 per GB-month [V][NEON-1] | 1 GB on Free | 1 |
| Database change history | Size of history kept for point-in-time restore | US$0.20 per GB-month on Launch [V][NEON-1] | 6 hours on Free | 1 |
| API requests | Requests reaching the Worker, cached or not | US$0.30 per million beyond 10 million [V][CF-2] | 100,000 per day on Free; 10 million per month on Paid | 1 |
| API CPU time | Work per request | US$0.02 per million CPU-milliseconds beyond 30 million [V][CF-2] | 10 ms per request on Free | 1 |
| **Object storage** | Stored originals and backups | US$0.015 per GB-month [V][CF-17] | 10 GB | 1 |
| Object storage operations | Uploads (Class A) and downloads (Class B) | US$4.50 and US$0.36 per million [V][CF-17] | 1 million and 10 million per month | 1 |
| **Processor execution** | Minutes of collection, extraction and OCR | US$0.000018 per vCPU-second and US$0.000002 per GiB-second in Mumbai [V][GCP-1] | 240,000 vCPU-seconds and 450,000 GiB-seconds per month | 2 |
| Container image storage | Size of stored images | About US$0.10 per GB-month [V][GCP-5] | 0.5 GB | 2 |
| **OCR** | Pages sent to a cloud OCR service (local OCR is paid for as processor time) | US$1.50 per 1,000 pages [V][OCR-5] | 1,000 pages per month | 2 |
| **AI processing** | Tokens in and out | US$0.10–0.30 in, US$0.40–2.50 out, per million tokens [V][AI-1] | A free tier with unpublished limits [V][AI-5] | 2 |
| **Network egress** | Data leaving each provider | R2: none [V][CF-17]. Workers: none. Cloud Run: US$0.12 per GiB [V][GCP-8]. Neon: US$0.10 per GB beyond 500 GB on Launch [V][NEON-1] | Neon Free: 5 GB per month | 1 and 2 |
| **Backup storage** | Size of dumps and second copies | R2 as above; Backblaze B2 about US$0.007 per GB-month [V][OPS-5] | Shares R2's 10 GB; first 10 GB on B2 | 1 and 2 |
| **Monitoring** | Errors, users and monitors beyond the free plans | Sentry Team US$29 per month [V][OPS-1] | 5,000 errors, 1 user | 1 |
| App builds and updates | Cloud builds beyond 15 a month; over-the-air updates beyond 1,000 monthly users | US$19 per month [V][EXPO-5] | As stated | 1 |
| Search service | Only if PostgreSQL search fails the test in section 5.16 | From about US$20 per month [V][SRCH-1] | — | Deferred |
| SMS and WhatsApp | Only if those channels are added | Per message (section 15.6) | — | Deferred |

### 18.4 Database compute, explained

Database compute is the least intuitive cost and the one most likely to surprise.

- Neon bills for the time the database is **awake**. It suspends after five minutes without a query. [V][NEON-4]
- Any request that misses the edge cache and reaches the database keeps it awake for at least the next five minutes. A public service with even one such request every few minutes is therefore awake all day. In production the five-minute register worker of section 16.13 queries the database on every run, so the production database does not sleep at night either, and the last row of the table applies.
- Assuming the smallest compute size is 0.25 CU [A]:

| Database awake | CU-hours per month | On the Free plan | On the Launch plan |
|---|---|---|---|
| 2 hours a day (development) | About 15 | Within the allowance | About US$1.60 |
| 12 hours a day | About 91 | Close to the 100-hour allowance | About US$9.70 |
| 16 hours a day (public daytime traffic) | About 122 | **Exceeds the allowance; service stops for the rest of the month** | About US$12.90 |
| Continuously | About 183 | Exceeds the allowance after roughly 17 days | About US$19.40 |

Consequences: the Free plan is suitable for development and staging and is not suitable for a public service. The Launch plan cost for a small public service is realistically US$6–20 a month, not "a few dollars" as version 0.1 suggested. With the register worker running every five minutes it is about US$19, the top of that range. Longer cache lifetimes with explicit invalidation on publish would let the database sleep more and reduce this; that optimisation is to be evaluated. [T]

### 18.5 Free-tier limitations

| Component | Limit most likely to be reached first | What happens at the limit |
|---|---|---|
| Workers Free | 10 ms CPU per invocation; 50 subrequests [V][CF-1] | The request fails |
| Neon Free | 100 CU-hours per project per month [V][NEON-2] | Database unavailable until the next month |
| Neon Free storage | 1 GB [V][NEON-2] | Writes fail |
| R2 | 10 GB (roughly 10,000 files at 1 MB) [A] | Billing starts; a payment method is required |
| Hyperdrive Free | 100,000 queries per day [V][CF-10] | Queries fail |
| Cloud Run Jobs | 240,000 vCPU-seconds per month, about 2 hours a day at 1 vCPU [V][GCP-1] | Billing starts |
| Cloud Scheduler | 3 jobs [V][GCP-4] | US$0.10 per additional job |
| Gemini free tier | Unpublished request limits [V][AI-5]; content may be used to improve Google products [V][AI-6] | Requests refused |
| Cloud OCR | 1,000 pages per month [V][OCR-5] | Billing starts |
| Cloudflare Access | 50 users [V][CF-26] | Paid seats required |
| Sentry free plan | 1 user, 5,000 errors [V][OPS-1] | Events dropped |
| Expo free plan | 15 Android cloud builds per month [V][EXPO-5] | Builds queue until next month; local builds are unaffected |

The two free tiers that matter most, Workers CPU and Neon compute, fail by refusing service, not by slowing down. That is the reason paid plans are recommended from public release (D12).

### 18.6 Taxes and foreign-currency charges

None of the following was verified, and none of it is tax advice. It should be confirmed with an accountant before budgeting. [A]

| Item | What to expect |
|---|---|
| Goods and Services Tax | Some providers add Indian GST of 18 % to invoices for Indian customers; DigitalOcean's documentation, for example, lists 18 % for India. [V][HOST-3] Whether Cloudflare, Neon and Google charge it, and whether a reverse-charge obligation falls on the founder instead, depends on the provider and on whether the founder is GST-registered |
| Currency conversion | Cloudflare and Neon bill in US dollars. Indian card issuers typically add a foreign-currency markup of a few per cent, plus GST on that markup |
| Exchange-rate movement | A weaker rupee raises every dollar-denominated cost |
| Recurring international payments | Recurring card charges to foreign merchants can fail under Indian card mandate rules. A failed payment can suspend a paid service, so billing alerts and a card known to work for recurring international charges are needed |
| Income-tax treatment | Whether these costs are deductible depends on how the venture is structured |

**Planning allowance:** add about 25 % to the dollar figures in this section to cover tax and currency charges until the actual treatment is known.

### 18.7 Scenarios

**Scenario A — low-usage development (Stage 1 being built).** One developer; a few testers; a few hundred test notices.

| Item | Monthly cost |
|---|---|
| Workers Free, R2, Hyperdrive, Access | US$0 |
| Neon Free (database awake a few hours a day; the scheduled trigger is not run on a schedule in development) | US$0 |
| Google Cloud, Firebase, Gemini, OCR | Not used |
| Backups on the founder's computer and R2 | US$0 |
| **Total** | **US$0**, while every free tier keeps its current terms |

One-time costs in this period: none are compulsory. The domain and the Play registration are needed only when hosted testing and closed testing begin.

**Scenario B — public launch of Stage 1.** Up to about 5,000 monthly users; at most about 40 manually verified notices a month, each in three languages, which is the initial publishing limit of section 14.8; no automation. Version 0.3 assumed 300–600 notices a month here, which one person could not verify; the infrastructure cost is almost unaffected, because it depends on traffic and not on the number of notices.

| Item | Monthly cost | Kind |
|---|---|---|
| Workers Paid | US$5 | Fixed |
| Domain (amortised) | About US$1 | Fixed |
| Neon Launch compute | About US$19: the five-minute register worker keeps the production database awake around the clock | Usage |
| A second Cloudflare account for the register witness (decision D46) | US$0 expected [V][CF-17]; whether a payment method is needed to add R2 is to be confirmed [T] | Fixed |
| A second witness or a mirror at another provider (decision D42, option B2 or C; not in the baseline) | US$0 expected at this size [V][OPS-5][OPS-19]. To be confirmed before commitment [A] | Fixed |
| Neon storage and change history | US$0.50–2 | Usage |
| R2 storage and operations | US$0 (under 10 GB) | Usage |
| Backups | US$0 | Usage |
| Monitoring | US$0 on free plans | Usage |
| **Subtotal** | **US$26–27** | |
| **With the 25 % tax and currency allowance** | **About US$32–34** | |

**Scenario C — Stage 2 running at the same audience.** As B, plus automated collection, OCR, AI drafts and push. The figure of about 1,500 items processed a month is an upper bound used only to size the AI and OCR cost. It is far more than one person can verify and publish; what is actually published stays within the limits of section 14.8 until they are revised from measurement.

| Additional item | Monthly cost | Kind |
|---|---|---|
| Cloud Run processor | US$0–5 | Usage |
| Cloud Run egress and image storage | US$0–1 | Usage |
| Cloud OCR, if chosen by the benchmark | US$0–5 | Usage |
| Gemini, paid tier | US$0–18 | Usage |
| Push (FCM) | US$0 | — |
| Second-provider backup storage | US$0 (under 10 GB) | Usage |
| **Subtotal including scenario B** | **US$26–56** | |
| **With the 25 % allowance** | **About US$32–70** | |

**Scenario D — established in West Bengal.** About 50,000 monthly users; about 3,000 notices a month. Indicatively US$50–170 a month before the allowance, about US$60–210 with it. The main drivers are database compute, AI volume and optional paid tooling.

Version 0.1 gave US$7–40 for "public launch". Scenarios B and C replace that figure: they separate the stages, use the corrected database-compute estimate, and add the tax and currency allowance.

In every scenario the cost of human verification time is far larger than the infrastructure bill.

### 18.8 Costs that cannot be avoided, and cost controls

**Cannot be avoided.**

| Item | Why |
|---|---|
| Google Play registration, US$25 once | No other way onto the Play Store |
| A domain and its renewal | A public service needs stable addresses for the API, the dashboard, the privacy policy and the bot contact page. A `.in` domain cannot be registered through Cloudflare Registrar, though its DNS can be hosted on Cloudflare's free plan. [V][CF-35] |
| A payment card that works for international billing | Cloudflare and Neon paid plans; Google Cloud requires a billing account with a payment method even within its free tier (Stage 2). [V][GCP-6] |
| The founder's verification time | The dominant cost of the product. Technology cannot reduce it without lowering the accuracy standard |

**Controls.**

- Usage alerts on Cloudflare and Neon and budget alerts on Google Cloud, set well below the pain threshold. Google Cloud budgets notify and do not stop spending. [V][GCP-7]
- Hard limits inside the processor on OCR pages and AI calls per run and per day.
- Edge caching, and possibly publish-time cache invalidation, to keep database compute low.
- AI batch mode at half price for non-urgent drafting. [V][AI-9]
- A monthly ten-minute review of each provider's usage and billing page.
- A monthly spending ceiling agreed by the founder (D12), above which a Stage 2 feature is switched off before the bill grows.

---

## 19. Scalability and performance

**Status: proposed.** Everything in this section is a proposal for the founder's review. Nothing in it is approved, including any technology, vendor or provider it names (section 1.4).

### 19.1 Where the system will strain, in order

| # | Bottleneck | When | Response |
|---|---|---|---|
| 1 | **Human verification capacity** | Immediately | One careful reviewer can verify a limited number of notices a day. [A] Section 14.8 proposes initial limits, a priority order and stop rules. Narrow source coverage before lowering standards; add verifiers. No infrastructure change helps here. |
| 2 | Workers Free CPU limit | At or before launch | Move to Workers Paid |
| 3 | Neon Free compute hours | Early public traffic | Move to Launch; keep edge caching |
| 4 | Processor time (OCR) | More sources or more scanned documents | Raise job resources; run OCR tasks in parallel; send more pages to a cloud OCR engine |
| 5 | PostgreSQL search quality for Bengali | Possibly from the start; measured by the test in section 5.16 | Normalisation and keywords first; a transliteration step or a dedicated search service if the test fails |
| 6 | Dispatcher throughput for targeted alerts | Tens of thousands of trackers on a single notice | Larger batches per run; more frequent dispatcher runs; Cloudflare Queues |
| 7 | Single database region | Large national audience | Read replicas or a region move; not expected within the MVP horizon |

### 19.2 What already scales without change

- Read traffic: stateless Workers and edge caching.
- Broadcast notifications: FCM topics.
- File downloads: R2 with no egress charge.
- Storage: content-addressed objects with no practical ceiling.

### 19.3 Expansion beyond West Bengal

Jurisdiction is a first-class attribute of sources, issuing bodies and notices from the start. Adding a state means adding sources, reference data and reviewers who can read that state's documents. It does not require a schema redesign or a new deployment. Additional languages need new translation fields, fonts, OCR models and search configuration, plus reviewers.

### 19.4 Performance targets (proposed)

| Measure | Target | Status |
|---|---|---|
| Cached API read, 95th percentile | Under 300 ms in India | [T] |
| Uncached API read, including a database cold start | Under 1.5 s | [T] |
| App cold start on a low-end phone | Under 3 s | [T] |
| App install size | Under 30 MB | [T] |
| Bengali search: expected notice in the first five results | Per section 5.16 | [T] |
| Source to review queue (Stage 2) | Under 1 hour | [A] |
| Publish to push handed to FCM (Stage 2) | Under 5 minutes | [A] Delivery to the phone is not guaranteed |
| Restore of the database from the second copy | Within the RTO in section 17.8 | [T] |

None of these has been measured. They are the first things to measure once a skeleton exists.

---

## 20. Failure handling and recovery

**Status: proposed.** Everything in this section is a proposal for the founder's review. Nothing in it is approved, including any technology, vendor or provider it names (section 1.4).

| Failure | Detection | Automatic response | Human action |
|---|---|---|---|
| Source site down or timing out | Check fails | Retry with back-off; other sources unaffected | Investigate after repeated failures; record known outages |
| Source site layout changed | Listing returns zero or far fewer links than usual | Treated as a failure, **not** as mass withdrawal | Update the parser profile |
| Source denies access (401, 403, CAPTCHA, login or challenge page, persistent 429) | Response type | Automated collection of that source stops. No retry with an altered identity or from another network | Founder decides: ask the body for permission, monitor and upload manually, or drop the source (section 13.6) |
| Takedown or correction request received | Contact address | — | Follow the procedure in section 13.6; log it; adjust the domain's reuse level |
| Invalid TLS certificate on a source | Fetch error | No silent bypass | Per-source, audit-logged exception only after manual confirmation |
| Corrupt or unparseable document | Validation or extraction error | Quarantine; job marked failed with reason | Manual review; manual data entry if the notice matters |
| OCR output unusable | Low confidence | Escalate to second engine; flag the pages | Reviewer reads the original |
| AI provider unavailable or over quota | API error | Retry later; notice proceeds to review without a draft | Manual entry, or wait |
| AI returns invalid or unsupported output | Schema validation; snippet check fails | Discard that output; flag | Reviewer fills fields |
| **AI extraction is plausible but wrong** | Not reliably detectable by machine | Rule-versus-AI disagreement flags; source snippets shown | Field-group verification against the original (section 14) |
| Duplicate notice | Hash, reference number and title similarity | Proposed as duplicate | Reviewer merges or rejects |
| Duplicate published by mistake | User report or reviewer notices | — | Merge: one notice withdrawn with a pointer to the other; history kept |
| Wrong information published | User report, next-day re-read, or source change | — | Correction as a new version with a public note; notify trackers; audit entry |
| Processor crashes mid-run | Missing heartbeat; jobs stuck in "running" | Jobs with an expired lease return to the queue; steps are idempotent. Any host lease it held expires by itself and spacing is preserved; the run lease expires within two minutes (section 13.7) | Investigate the cause |
| Two processor executions overlap | Run-lease record shows a skipped start | The second execution exits. If both run anyway, the per-host lease still allows only one request per host at a time | None, unless it recurs |
| Job fails repeatedly | Attempt counter | Moved to a failed state after a limit | Review on the health screen |
| Database unavailable | API errors; uptime alert | App serves cached and offline data; writes fail with a clear message | Section 17.9 |
| Neon compute allowance exhausted | Usage alert; connection errors | — | Upgrade plan (minutes) |
| R2 unavailable | File requests fail; the register witness cannot be read | Notice text is still served for up to 20 minutes after the last successful register check. The register gate then closes and the public API answers with a maintenance response, while the app shows its stored copy (section 16.13, decision D39). A takedown cannot take effect by the normal route; the emergency withhold list is available | Wait; use the emergency list for an urgent takedown |
| FCM send failures | Outbox failure rate | Retry with back-off, then expire; in-app inbox still catches changes on next sync | Investigate if persistent |
| Push accepted by FCM but never shown on the phone | Not detectable by the server | The in-app inbox shows the change at the next sync; local reminders are unaffected | None. This is expected behaviour, and the product does not promise delivery |
| Invalid or stale push token | FCM response; token age | Token deleted; the app re-registers when next opened | None |
| Installation credential lost (reinstall, cleared data, new phone) | The app has no credential | The app registers a new installation when tracked-notice alerts are next turned on and re-sends its tracked list; the old record ages out. Category alerts are re-subscribed by the phone itself | None |
| Notification sent in error | Admin notices | — | Follow-up correction notification; audit entry. A push cannot be recalled. |
| Backup missing, unreadable or failing its restore test | Restore log; test result | — | Treat as having no backup: take a fresh dump at once, fix the cause, repeat the test |
| Backup set incomplete (dump made, but a referenced original is missing from R2, or cannot be copied to or verified in the second copy) | Manifest verification in the backup run | The set is marked incomplete and is not used; the previous complete set remains the restore point | Re-copy the file; if it is missing from R2 as well, flag the document and obtain it again |
| `backup` role cannot read a new table or sequence | Pre-dump privilege check | The backup run fails loudly instead of producing a partial dump | Add the missing grant in a migration; check default privileges |
| Publish function rejects a publication | Error returned to the dashboard | Nothing is changed | Complete the missing verification, evidence, language or field determination; this is the control working as intended |
| A required field cannot be verified from the source | Field status stays missing or unverified | Publication stays blocked | Hold the draft with a look-again date, record "not stated in the source" where the category allows it, or close the draft (section 14.7) |
| Verification backlog exceeds a safe limit | Stop rule becomes active (section 14.8) | New-notice publishing, or intake, is refused; corrections, takedowns, rechecks and backups continue | Clear the backlog in priority order; reduce the sources covered if it recurs |
| A recheck is overdue beyond the grace period | Recheck queue; housekeeping | The notice is shown as stale with its last verified date | Recheck it, or correct it |
| The founder is unavailable | Time since the last operator action | The app shows when it was last updated; after longer periods open notices are marked as not maintained. Nothing is deleted or unpublished | Set a planned pause in advance where possible (section 14.8) |
| Personal or sensitive data found in a published document | Verifier, user report or request | — | Takedown the same day, then permanent deletion (section 16.12); republish with facts and the official link if still useful |
| A department asks for removal or correction | Contact address | — | Correction as top-priority work, or takedown within the target time; register entry (sections 13.6 and 16.12) |
| A language version is missing, a draft or awaiting review when the facts are already verified | Language status | The notice is not published; it waits as "awaiting languages" | Complete and verify the language version (section 14.4) |
| An error that changes meaning is found in one published language version | Verifier, user report | — | Withhold that language version at once; users of that language see the fallback display; correct as first-priority work (section 14.4) |
| A backup and a permanent deletion, or a migration, start at the same moment | The operation lease | Exactly one acquires the lease; the other is refused and names the holder (section 17.10) | Run the refused operation afterwards |
| A deletion, backup destruction or migration stops half-way | Journal shows the last phase; for a storage step, the dashboard warning and the lock check's alarm | Nothing continues by itself, and nothing else takes the lease; stop rule S9 after one hour. If a lock was lifted it stays lifted, and rule S8 applies | For a storage step: put the lock back first, then continue the session (section 17.10). For a migration or a database step: run the status command and resume the same operation; never start a new one in its place |
| A backup stops half-way | Lease expired; no seal | After the grace period the next backup may take the lease; the partial set is never used | Start a new backup |
| The independent copy of a register event cannot be written | The event shows as "NOT IN FORCE"; an alert at once | The takedown is **not** in force; three attempts within the request, then every 5 minutes; stop rule S8 at 15 minutes | For an urgent case the Owner uses the emergency withhold list; investigate the witness (section 16.13) |
| The database is restored and the register cannot be shown complete | The recovery tool reports `REGISTER_INCOMPLETE`, `REGISTER_CONFLICT` or `REGISTER_UNAVAILABLE`, with the reason and any unresolved range | The public-access switch stays closed; nothing is served; no decision by the Owner opens it | Obtain the original witness, or a hash-pinned copy, with which the proof passes. Failing that, follow the unrecoverable case: preserve, record, investigate (section 16.13) |
| The register witness cannot be read for more than 20 minutes | The state row ages; an alert | The register gate closes; public requests receive a maintenance response; the app shows its stored copy | Wait for the provider to return; the gate opens at the next successful check (section 16.13, decision D39) |
| The register witness cannot be written | The event shows as not in force; an alert | New takedowns are not in force; stop rule S8. If the witness cannot be read either, the row above applies as well | Use the emergency list for an urgent takedown; wait, or repair access (section 16.13) |
| The key for the witness account is refused, or that account is suspended | Register writes and the register check fail; an alert | New takedowns are not in force; the register gate closes after 20 minutes; stop rule S8 | Sign in to the witness account, find the cause, issue a new key and set it as the Worker's secret. Use the emergency list for an urgent takedown (section 25.9) |
| A deletion follow-up is overdue, for example a removable drive that has not been connected | The dashboard; the monitor's notification | None. Nothing public is affected, and the deletion is not shown as complete | Connect the drive and run the sync; or record the drive as destroyed or as lost (section 16.12) |
| A deletion session is interrupted with a lock lifted | The journal says that the lock is lifted; a dashboard warning at once; the lock check's alarm at its next run | The lock stays lifted until the Owner puts it back. Nothing repairs it automatically. Publishing stops under S8, and the API refuses uploads to that bucket | Put the lock back first: with the session credential, through the provider's dashboard, or with a new credential (section 17.10) |
| A backup process wakes up after losing its lease | Its next database call is refused; a namespace without a seal remains | It can write only into its own namespace and cannot seal the set | None needed; the namespace is reported by the next run and expires with the bucket's lifecycle rule (section 17.10) |
| A deletion or a backup destruction is wanted after an abandoned backup | The journal shows "failed: abandoned" | The lease is refused for a destructive kind until the exclusion is recorded | Confirm that the backup's process has ended, then proceed (section 17.10) |
| The manifest cannot be built, or a document fails its check | Backup run, steps 4 to 7 | The set is not marked complete; the lease is released as failed; the previous complete set remains the restore point | Investigate; re-run (section 17.8) |
| A takedown has been made but a cached or downloaded copy persists | Cache status check; cannot be detected on phones | Edge copies expire within the cache lifetime; phones remove the file at their next sync | Purge the cache; tell the requester honestly what cannot be recalled |
| Cloudflare Access or identity provider outage | Admin cannot sign in | Public service unaffected | Documented break-glass: a second identity provider configured in advance |
| Compromised admin account | Unusual audit entries | — | Remove from Access; review audit log; correct any changes; rotate secrets |
| Secret leaked | Secret scan or provider alert | — | Rotate immediately; review logs for misuse |

Rows that mention the processor, OCR, AI, FCM, outbox or installations apply from Stage 2. In Stage 1 the corresponding situation does not arise, because the work is done by hand.

**Design properties that make recovery possible:** immutable evidence, append-only versions, a manual path that never depends on automation, idempotent jobs, transactional outbox, independent API and processor, and offline-capable clients.

---

## 21. Solo developer implementation considerations

**Status: proposed.** Everything in this section is a proposal for the founder's review. Nothing in it is approved, including any technology, vendor or provider it names (section 1.4).

### 21.1 What was deliberately left out

| Left out | Why |
|---|---|
| Every Stage 2 component, from Stage 1 | Stage 1 has one main deployable and two providers. The processor, Google Cloud, Firebase, AI and OCR are not configured until they are needed (section 7.5) |
| Accounts and sign-in, from the initial release | Proposed as a deferred feature (D6); login is optional in any case |
| Microservices | Two deployables are the minimum the technology forces. The Stage 2 backup job is the processor's image run with a different entry point and credentials, not a third codebase |
| A message broker or queue service | A PostgreSQL table does the job at this volume |
| A separate search engine | PostgreSQL first |
| A second database, a cache server or Redis | Edge cache and PostgreSQL are sufficient |
| Kubernetes, Terraform, service meshes | A handful of managed services configured by hand and documented are manageable for one person. Infrastructure-as-code can follow once the shape is stable. |
| iOS, a public website, user comments, a chat assistant | Outside the stated launch scope |
| Phone-number login, SMS, WhatsApp | Cost, regulation and personal data without clear MVP benefit |
| Analytics and advertising SDKs | Privacy stance; not needed to launch |
| Automatic publishing of any kind | Contradicts R6 and R7 |

### 21.2 Complexity that remains, stated honestly

- **Two languages, from Stage 2.** TypeScript for three applications and Python for the processor. This is forced by the document-processing libraries. The boundary is narrow: the processor shares only the database with the rest. Stage 1 is TypeScript and SQL only.
- **Database-side logic.** The publish function, triggers and role grants (section 14.3) are SQL that must be written, reviewed and tested as each role. It is a small amount of code, and it carries the product's central guarantee.
- **Several provider accounts, arriving in stages.** Two providers for Stage 1, with two Cloudflare accounts under decision D46; one more provider if option B2 of decision D42 is chosen; more in Stage 2. Each is simple alone; together they need a written inventory, two-factor authentication and a monthly check.
- **Manual operations in Stage 1.** Watching sources, typing fields, rechecking published notices and running backups are done by hand until Stage 2. That is the price of a small first stage. Section 14.8 sets initial limits so that this stays within what one person can do accurately: about two new three-language notices a working day and about eighty open notices, both assumptions to be measured.
- **A manual procedure to keep in practice.** Permanent deletion is done by hand, rarely, with a credential that can destroy anything in the account's storage. A procedure used a few times a year is easy to get wrong, so it is rehearsed on staging before each real use, and its tests are repeated after any change to the tool (section 17.10). The deletion executor and the second register witness that version 0.7 proposed are not part of Stage 1 (section 26).
- **A second sign-in to keep alive.** Under decision D46 the register witness has a Cloudflare account and a sign-in of its own, used a few times a year. It needs its own second factor and recovery codes, kept apart from the main ones, and a check each quarter. [A] It is one more thing that can be forgotten, and losing it for good would close the service (section 25.9).
- **Three languages by hand.** Every notice is written and verified in Bengali, Hindi and English before it is published (section 14.4). In Stage 1 that is manual work and roughly doubles the time per notice. It is the direct cost of R5 and is the main reason the initial limit is about two notices a day.
- **Operations compete with development.** Every hour spent verifying and rechecking is an hour not spent building. The limits assume about three hours of operations a day; if the real figure is lower, coverage shrinks, not accuracy.
- **Workers is not Node.js.** Some libraries will not work, and CPU limits must be measured.
- **The verification screen is real product work**, as is every source parser.
- **Play Store process.** Tester recruitment, policy forms and review time are outside the developer's control.

### 21.3 Suggested order of work

This is sequencing advice that follows the stages in section 7.5. It is not an implementation plan.

| Step | Stage | Goal | Why this order |
|---|---|---|---|
| 0. Quick checks | Before Stage 1 | Bengali tokenisation check (section 5.16, step 1); CPU time of a trivial Worker querying the database through Hyperdrive; the prototype test for the backup manifest (section 17.8), which needs only a test database and a test bucket; a prototype of the roles script and the publish function on Neon, tested as each database role, including the check that no service role belongs to `neon_superuser`; size and cold start of an empty development build with no Firebase configuration on a low-end phone, with one local reminder | A few days of work that test the assumptions Stage 1 itself rests on |
| 1. Stage 1, local | 1 | Schema, publish function and triggers; dashboard for manual entry, upload, verification and publishing; public read API; app with feed, search, detail, bookmarks, reminders and offline access. Everything running on the founder's computer | A complete end-to-end demonstration with no cloud account |
| 2. Stage 1, hosted | 1 | Cloudflare and Neon; the provider verification items of section 17.12, before the register and deletion parts are built; Access; the `backup` role and the backup acceptance test, including a restore at level 3, the lease tests, the deletion drill, the register drills and the failure-injection matrix (sections 16.13, 17.8, 17.10 and 17.11); a trial of the verification matrix on real notices in each category (section 14.7); privacy policy, takedown contact and bot contact pages; Play closed test | First real testers. Play's 14-day closed test runs during this step |
| 3. Stage 1, public | 1 | Paid plans; monitoring; operating limits and stop rules switched on, with four weeks of measurement (section 14.8); Bengali retrieval test once about 200 notices exist | Only if the founder decides to release after Stage 1 (D21) |
| 4. Increment 2a | 2 | Real-device acceptance test (section 8.11) first; then category alerts by topic and, separately, installations with tracked-notice alerts | Completes the alerting promise; independent of the processor |
| 5. Increments 2b and 2c | 2 | Collection policy records; the host-lease tests (section 13.7); OCR benchmark; processor with source monitoring, text extraction and OCR | Reduces manual effort once the manual process is well understood |
| 6. Increment 2d | 2 | AI-assisted extraction, summaries and translations as drafts | Speeds review; safe because the review process already exists |
| 7. Increments 2e and 2f | 2 | Change detection; source-health monitoring; scheduled backups by a separate backup job to a second provider | Build on everything before them |

The OCR benchmark and the survey of sources were listed as first steps in version 0.1. They have moved to the start of Stage 2, because Stage 1 does not depend on either, and documents uploaded during Stage 1 provide the benchmark set.

The product is usable by citizens at the end of Stage 1. Stage 2 mainly improves the founder's throughput and adds push alerts.

### 21.4 Practices that pay for themselves

- **Runbooks in `docs`** for deploy, rollback, restore, secret rotation and "a source broke".
- **Tests where mistakes are expensive:** publishing rules tested as each database role, version immutability, permission checks, cross-installation isolation, date parsing, notification deduplication. Not everywhere.
- **A golden set of real documents** with known correct fields (the OCR benchmark set, section 12.4), re-run whenever an OCR engine, model or prompt changes.
- **A restore log** that records every restore test and the level it reached (section 17.8).
- **A roles script** in the repository as the only way database roles are created.
- **A takedown and deletion register**, and a runbook for each of the four procedures in section 16.12.
- **Measured times, not assumed ones.** The dashboard records how long verification and rechecks take, so that the limits in section 14.8 can be set from evidence.
- **One health screen** checked daily.
- **Feature flags** for AI drafting, OCR, automatic collection and push, so that any of them can be switched off instantly without affecting the manual path.
- **Manual Git discipline** (R11): small commits, made by the developer, with deployments only from committed code.

---

## 22. Technical risks and mitigations

**Status: proposed.** Everything in this section is a proposal for the founder's review. Nothing in it is approved, including any technology, vendor or provider it names (section 1.4).

| # | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| 1 | Incorrect information is published and a citizen misses a deadline or applies wrongly | Medium | **Severe** | Field-group verification against the original; no automatic publishing; visible source link on every notice; fast correction path with notifications; "report a problem" in the app |
| 2 | Verification workload exceeds one person's capacity | **High** | High | Prioritised queue; limit source coverage; AI drafts to speed review; plan for a second verifier |
| 3 | OCR quality for Bengali and Hindi scans is poor | Medium–High | Medium | No engine selected until the benchmark in section 12.4 is done; escalation engine; original always shown to the reviewer; Stage 1 does not use OCR at all |
| 4 | Legacy-font PDFs produce garbled text that looks valid | Medium | Medium | Text-quality checks; OCR fallback; golden-set tests |
| 5 | Government sites refuse, throttle or break the collector | Medium | Medium | Rate-limited, identified collection under a per-domain policy; a refusal is respected and never bypassed; manual monitoring and upload remain a complete path (section 13.6) |
| 6 | Legal challenge over collecting or reproducing notices, or over perceived government affiliation | Low–Medium | High | Per-domain reuse levels, with facts-and-link as the default where terms are unclear; own-words summaries; source links; no government symbols; disclaimers; takedown procedure; legal review (D14) |
| 7 | Data-protection non-compliance once the Rules are fully in force | Medium | High | Anonymous by default; minimal data; privacy notice; legal review before launch |
| 8 | Play Store rejection or delay (government-information policy, testing requirement, policy forms) | Medium | Medium | Disclaimers and sources in the listing from the first submission; recruit testers early; submit early |
| 9 | Free-tier or pricing changes by a provider (Neon in particular after its acquisition) | Medium | Low–Medium | Standard PostgreSQL, S3-compatible storage and a plain container keep every component portable; monthly usage review |
| 10 | Workers CPU limit or runtime incompatibility | Medium | Low | Measure early; Workers Paid; keep heavy work out of Workers |
| 11 | Database cold starts or the Singapore round trip make the app feel slow | Medium | Low | Edge caching; offline-first app; Launch plan allows disabling scale-to-zero |
| 12 | AI model retirement or behaviour change alters drafts | **High** (routine) | Low | Provider interface; pinned model versions; prompt versioning; golden-set regression |
| 13 | AI draft errors are approved because they look right (automation bias) | Medium | High | Fields marked "AI, unconfirmed" until touched; snippets shown; disagreement flags; no bulk approval |
| 14 | Push notifications or local reminders are unreliable on some phones | Medium–High | Medium | Push is treated as best-effort by design; in-app inbox on sync; inexact-alarm wording; device testing |
| 15 | Loss of data or of a provider account | Low | **Severe** | Point-in-time restore, encrypted dumps, bucket lock, a second copy outside the provider, restore test before public release and quarterly, two-factor authentication |
| 16 | Security breach of the admin dashboard | Low | **Severe** | Cloudflare Access with multi-factor authentication; roles; audit log; restricted database roles; immutable history |
| 17 | Malicious document compromises the processor | Low | Medium | Sandboxed parsing; least-privilege credentials; patched libraries |
| 18 | Unexpected cloud bill | Low | Medium | Budget and usage alerts; processor-side hard limits; no auto-scaling beyond fixed job size |
| 19 | PyMuPDF licence breach, if it is used without a decision | Low if D4 is followed | Medium | Use `pypdfium2` by default |
| 20 | Single-person dependency | **High** | High | Runbooks; managed services; emergency access arrangements |
| 21 | Framework churn (Expo SDK, Play target API, Drizzle 1.0, Prisma 8) | High (routine) | Low | Budget upgrade time every few months; stay on stable releases |
| 22 | Bengali search performs poorly, or PostgreSQL tokenises Bengali text incorrectly | Medium | Medium | Tokenisation check before the schema is final; retrieval test with five query classes; keywords, normalisation and cross-language search; a search service if the test fails (section 5.16) |
| 23 | The database enforcement is misconfigured and gives false assurance (a wrong grant, a missing trigger, a function with a loophole) | Low–Medium | High | Negative tests run as each role after every relevant migration; grants and functions live in reviewed migrations; triggers duplicate the privileges (section 14.3) |
| 24 | The `api` database credential is stolen | Low | High | Not preventable by the database design, and stated as such. Worker secret storage, access only through Hyperdrive, rotation, audit trail, immutable history |
| 25 | Backups exist but cannot be restored, or the backup private key is lost | Low–Medium | **Severe** | Restore test as a release gate and quarterly; two offline copies of the key; restore log |
| 26 | Stage 1 backups depend on the founder running them by hand | Medium | Medium | Dumps tied to working days and to every migration; point-in-time restore as the first line; automated nightly dumps in Stage 2 |
| 27 | Abuse of anonymous installation registration, or a flaw in credential handling | Low–Medium | Low–Medium | Lazy creation, rate limits, caps, expiry, hashed secrets, isolation tests; the data at stake is an anonymous token and public notice identifiers (section 10.10) |
| 28 | A user who changes or loses a phone loses bookmarks and alerts, because there is no account | High (by design) | Low | Stated in the app; Android device backup may restore local data [T]; optional accounts are the deferred remedy (D6) |
| 29 | Database cost at public launch is higher than expected, because the database rarely sleeps | Medium | Low | Corrected estimate in section 18.4; usage alerts; longer cache lifetimes with invalidation on publish |
| 30 | Stage 1 is delayed by work that belongs to Stage 2 | Medium | Medium | Stage boundaries in section 7.5; Stage 1 needs two providers, or three with decision D42, and no automation |
| 31 | A service role is created through the Neon console and silently inherits write access to all data, defeating the privilege layer | Low–Medium | **Severe** | All roles created by the SQL roles script; membership check in the role tests; no console-created role is ever given to a service (section 14.3) |
| 32 | A restore on Neon fails, or succeeds while losing ownership, privileges or triggers | Medium | **Severe** | Restore as the owning role with no ownership statements; privileges kept; enforcement re-tested after every restore; level 3 restore test as a release gate (section 17.8) |
| 33 | A database backup and the file backup disagree: a restored row points to a file that was not copied | Low–Medium | High | Object-first write order; dump-then-copy backup order; manifest verification on every run; the restore test checks every file while the store is under 20,000 files, and every file behind a published notice plus a sample beyond that |
| 34 | Topic subscription or token retrieval does not behave on real phones as the documentation suggests | Medium | Medium | Real-device acceptance test as the gate for increment 2a; defined fallbacks (section 8.11) |
| 35 | Firebase removes its deprecated token calls, or a later Expo SDK changes how registration works | Medium | Low–Medium | The server treats the registration value as opaque; the acceptance test is repeated at every SDK upgrade |
| 36 | A registration token is created at first start, before the user opts in to any push feature | Medium | Low | Disable automatic initialisation if the test allows; otherwise disclose it. The token is never sent to the Bharat Notice server without the tracked-notice opt-in (D26) |
| 37 | A defect in the host lease lets two requests overlap, or leaves a host permanently locked | Low | Medium | One fetch gateway; lease longer than the hard request limit; expiry-based recovery; five tests before the increment is switched on (section 13.7) |
| 38 | A development or staging run collects from real hosts outside production's shared leases | Medium | Low–Medium | Recorded responses by default; live fetch needs an explicit switch and a short host list. This is a procedural control |
| 39 | A government document containing personal data of named individuals is stored, published or sent to an AI provider | Medium | High | Sensitive-data check required for every category; automated pre-screen before any AI call in Stage 2; same-day takedown and permanent deletion (sections 14.7 and 16.12) |
| 40 | Deleted content persists in encrypted backups, in the database provider's history, on phones or with third parties | **High** (by nature) | Medium | Stated openly; standard and expedited backup handling; register re-applied on every restore; leftover branches deleted; no promise of immediate erasure (section 16.12) |
| 41 | A permanent deletion goes wrong: the wrong file is deleted, or the bucket lock is left off | Low | High | Owner only; waiting period after takedown; named keys; the rule is restored and confirmed as part of the checklist; the second copy is changed only after the primary deletion is confirmed correct |
| 42 | The Stage 1 workload exceeds what one person can do accurately, and quality slips before anyone notices | **High** | **Severe** | Publishing limits, a ceiling on open notices, a priority order and stop rules that refuse new publishing when corrections or rechecks are behind (section 14.8) |
| 43 | The operating limits are wrong because they are assumptions | **High** | Medium | Labelled as assumptions; four weeks of measurement; recomputed and confirmed by the founder (D27) |
| 44 | Published notices go stale while the founder is away | Medium | High | Automatic staleness banner per notice; automatic "last updated" and "not maintained" states; reminder wording that never asserts validity |
| 45 | A verifier marks a field "not applicable" or "not stated" wrongly, and a notice is published without information it should carry | Medium | High | Each determination is recorded with a note and the verifier's identity; R fields do not accept it; next-day re-read of high-impact notices; rechecks |
| 46 | The verification matrix does not fit real notices in some category | Medium | Low–Medium | Trial on real notices before the schema is fixed; rule changes are reviewed changes (D28) |
| 47 | The archive-derived manifest or the restore procedure does not behave as reasoned | Medium | **Severe** | The backup acceptance test is a gate: production backups are not treated as reliable until all mandatory cases pass (section 17.8) |
| 48 | A proposal in this document is treated as an approved decision and built upon | Medium | Medium | Status statements in sections 1.4, 3, 4, 5 and 6; the decision status register (section 23.3) |
| 49 | Requiring three verified languages halves Stage 1 throughput, to about two notices a working day | **High** (by design) | Medium | Stated openly; the founder may approve a bounded exception (D36); Stage 2 AI drafts may shorten translation, which is measured, not assumed |
| 50 | A translation changes the meaning of a condition without changing any number, and passes review | Medium | High | Facts are structured and never typed into prose; lists are structured item by item; a reference text; a per-language checklist of qualifiers; withholding and first-priority correction when found (section 14.4) |
| 51 | The founder cannot reliably verify one of the three languages | Unknown | High | Stated as an assumption; a second verifier for that language before public release if needed (D36) |
| 52 | The operation lease does not behave atomically as reasoned, or a process acts after losing its lease | Low | High | Single conditional update on a pre-existing row; a fencing token checked by PostgreSQL; own namespaces, create-only writes, keys that are never vacated, an operations lock for local files, and exclusion of an abandoned backup; for cloud storage no mechanism, only the manual procedure (section 17.10); the six lease tests and the Stage 1 FN, SP and MD tests (section 17.11) |
| 53 | An abandoned deletion holds the lease and blocks backups for a long time | Low–Medium | Medium | Stop rule S9 and a dashboard alert; resuming is a single command; follow-up work is done outside the lease |
| 54 | A takedown is not in force while the register witness cannot be written. (Version 0.5 carried the opposite risk, a takedown in force but recorded nowhere else; copy before effect is designed to remove it) | Low | High | Three attempts in the request, then every 5 minutes; an alert at once; the emergency withhold list; stop rule S8 at 15 minutes. The trade is the founder's decision (D38 and D42) |
| 55 | The register copies diverge or an event is lost | Low | High | One write-once object per sequence number in the witness; an event identifier that is unique in the database; a hash chain; a check every five minutes and in full once a day; a check at every backup and restore |
| 56 | `pg_restore`'s script output or its behaviour on a damaged archive differs from what the manifest procedure assumes | Medium | High | None of the commands has been run. The prototype test for the manifest is a gate; exit status is never the only check (section 17.8) |
| 57 | The scheduled work does not fit the Free plan: 10 ms of CPU and 50 subrequests for each invocation, for the register check, the daily proof and the lock check; or the account's five-trigger allowance is exhausted across environments | Medium–High | Low | One trigger in production, and none scheduled elsewhere except while tests run. The daily proof is the likeliest to need Workers Paid (US$5 a month, D12); to be measured (sections 17.4 and 17.12) [T] |
| 58 | A database restore is started without the recovery hold, for example Neon's in-place instant restore, and content taken down after the restore point is served again | Low | High | The hold is a Worker secret, outside the database, and closing it is the first step of every restore procedure; the register check closes the register gate when the database is behind the register; until that check runs and each instance has read its result, about seven minutes at most, taken-down content can be served; cached responses are purged before the service reopens. Tests RD-4 and RD-16 (sections 16.13 and 17.11) [T] |
| 59 | The register witness is lost, so the register cannot be proven complete, whether or not the database survives | Low | **Severe**: the service stays closed, with no override | The bucket is locked, no procedure lifts its lock, and the scheduled check watches it. It is kept in a separate account (decision D46), so that the deletion credential and a loss of the main account are not expected to reach it; that is untested (risk 90). Checkpoints are copied to several places; hash-pinned reconstruction fills a hole below the head; the unrecoverable-case procedure (section 16.13). A second witness would remove the consequence for the loss of one of the two (decision D42, unresolved). Tests RR-1, RR-6 and SW-1 to SW-6 |
| 60 | The register gate closes the public service when the witness cannot be read for more than 20 minutes | Low to medium | Medium | With one witness any failure of R2 longer than 20 minutes has this effect. The app keeps working from its stored copy; the limit is an assumption to be set by the founder (D39). A second witness in a separate failure domain would let serving continue (D42) |
| 61 | R2 does not refuse a create-only write, or an overwrite in a locked bucket, through the Workers interface as it is documented to through the S3 interface | Medium | High | Items PV-1 and PV-2 of section 17.12 and test RD-8, on real R2. If it does not, the Worker makes these writes through the S3 interface |
| 62 | The second storage provider does not enforce create-only writes, so a stale copy job could put a deleted file back there | Medium, if Backblaze B2 is chosen | Medium | It is not prevented at such a provider. The second copy is a backup and not an authority: nothing is restored from it except after the register is proven complete, and never for a deleted hash. The extra version is detected at the next run, and removed by the Owner under a further intent. Decision D41 stays open (section 17.10). Test FN-10 and, with a second provider, SP-6 (section 26.4) |
| 63 | The founder's computer is lost or compromised, with the migration credential or the deployment credential, or during a deletion session (for both sign-ins being taken, see risk 91) | Low | High; **severe** during a session | Outside a session the tools on it hold no credential that can lift a lock or replace a locked object, unless the deployment sign-in turns out to have that power (test MD-8). A deletion intent recorded with a stolen migration credential raises an alert and cannot start before its delay. The deployment credential can replace the Worker, which is the account holder's power; it is revoked and the Worker deployed again. During a session the session credential is exposed: a session is short, and the credential expires and is deleted at the end (section 17.10) |
| 64 | A changed Worker secret takes longer to reach every location than assumed, delaying an emergency withhold or the closing of the switch | Unknown | Medium–High | Measured in tests RD-10 and RD-11; the edge cache is purged in parallel; the switch is closed before a restore begins, not during it |
| 65 | A faulty API enforces a takedown without a confirmed copy, or writes a favourable register-check row | Low | High | The public-access switch, which the API cannot open, is the hold during recovery; the full daily check reports any event in force that is absent from the witness, and the next check rewrites a wrong state row; failure-injection tests |
| 66 | An entry in the emergency withhold list is forgotten, or the list is lost with the Cloudflare account | Low | Medium | An entry is removed only after its event is complete; every entry is also in the offline note; a rebuilt deployment starts closed |
| 67 | Fault points used for testing are left active in production | Low | High | A production deployment refuses them; the deploy checklist confirms it |
| 68 | A rollback or a gradual deployment of the Worker brings back earlier secret values, reopening a closed switch or dropping entries from the emergency withhold list | Unknown: not documented | High | No rollback while the switch is closed or the list has entries unless both secrets are set again; both checked after every rollback and deployment; an alarm when a covered event is missing from the list; test RD-10; the hold-number variant if the test shows that values are restored (section 16.13) |
| 69 | A redaction cannot be repeated after a restore because the field no longer matches its recorded hash | Low | Medium | The tool stops and the switch stays closed, which is safe but delays recovery; published rows are immutable, so a mismatch indicates damage; test RD-13 |
| 70 | A bucket lock rule is left lifted after an interrupted run of the deletion executor | Low | High | The journal records the lifting before it happens; the first run after the interrupted run's lease expires writes the fixed configuration back, about 35 minutes after that run began at the latest; a dashboard alarm after 15 minutes, on which the Owner can write it back by hand; create-only uploads in the meantime; tests FN-14 and SP-10 Applies only to the deferred executor design (section 26.2; D43, option a or b). |
| 71 | The platform does not end a scheduled invocation at its documented limit, or lets it act later, so that a stale executor run exists after all | Unknown: the limit is documented, its enforcement is not described | High | A lease twice as long as the limit and never renewed; conditional replacement; a fixed lock configuration; repair of the lock by the next run that holds the lease; test SP-9. If the test fails, a single-instance executor (decision D43, option b) Applies only to the deferred executor design (section 26.2; D43, option a or b). |
| 72 | The executor's configuration credential covers the whole Cloudflare account, so a fault in the executor could lift the lock of the first witness or of the backup bucket | Low | High | The executor has no public route and runs only from its trigger; it lifts a lock only for a witnessed intent and otherwise writes only the fixed configuration; the second witness is at another provider, out of that credential's reach; test SP-4 Applies only to the deferred executor design (section 26.2; D43, option a or b). |
| 73 | The second witness behaves differently from what is assumed: a key cannot hold write without delete, the earliest version is not reliably identified, or a write is not readable at once | Medium | High | Each is a named test (RR-4, SP-4 and the read-back in RD-1); decision D41 allows another provider; nothing is enforced on an unconfirmed copy Applies only with a second witness (D42, option B1 or B2; section 26.3). |
| 74 | With two witnesses a takedown waits more often, because either provider failing delays it | Medium | Medium | The emergency withhold list; alerts at once; the trade is put to the founder (D42) Applies only with a second witness (D42, option B1 or B2; section 26.3). |
| 75 | An unrecoverable loss leaves the public service closed indefinitely | Very low | **Severe** | Stated as the intended outcome and not softened. Resuming with new content only would be a separate decision (D44), not adopted |
| 76 | The retention of locked versions at the second witness lapses because it was not extended | Low | High | A yearly task with a calendar entry; the register check reads the retention date and raises an alarm a year ahead [A] Applies only with a second witness (D42, option B1 or B2; section 26.3). |
| 77 | The holder of the provider accounts replaces the software or the buckets, and so opens a service whose register is unproven | Low | High | Not preventable by design. No supported command, event or setting does it; it would be a deliberate act outside this architecture (section 16.13) |
| 78 | The deletion executor, a running service with destructive credentials, is itself a new target | Low | High | No public route; its own credentials, not shared with the API; it cannot record an intent; a delay before any destructive step; an alert on every intent (section 17.10) Applies only to the deferred executor design (section 26.2; D43, option a or b). |
| 79 | In the manual deletion procedure the founder leaves a lock lifted, or replaces the wrong object | Low | High | Checked single-step commands; preflight checks against a storage inventory; typed confirmations; a hash check before each replacement and a check of the marker after; a listing compared before and after; a journal entry before the lock is lifted; the scheduled read-only lock check; tests MD-1 to MD-27 (sections 17.10 and 17.11). A lock left lifted is detected if the lock check and the alert path work (risk 86). A wrong replacement made outside the tool is found by the listing comparison and repaired from the second copy. Neither is prevented |
| 80 | With one witness, the witness is lost while the database is intact, and the service stays closed for good although nothing published was lost | Low | **Severe** | As risk 59. An exception that would reopen from the database was considered and rejected as an override (section 25.5). Whether to accept this consequence is decision D42 |
| 81 | A permanent deletion is legally due and the founder is unavailable to carry it out by hand | Low | High | The content is already withheld from the public; the legal review states the time allowed (D14); a second person may be authorised (D27) |
| 82 | Neither Stage 2 candidate for automating deletion passes its prototype | Medium | Low | Deletion stays manual, which is workable while deletions are rare (D45) |
| 83 | The credential created for a deletion session is left active, or is used for something else | Low | High; **severe** if misused | It carries an expiry; deleting it is a step of the procedure, and the tool does not close the operation until the credential is refused; it exists only for the session. While it exists it can lift any lock and delete any bucket or object in the main account. The register bucket is in the witness account, which it is expected not to reach (risk 90). Items PV-8, PV-10 and PV-15; tests MD-8, MD-14 and MD-15 |
| 84 | A lock is lifted and cannot be put back, because the founder, the connection or the provider is unavailable. Nothing restores it automatically | Low | High | A second device and connection are a preflight condition; the provider's dashboard is a second way to restore; a session is abandoned after 30 minutes; publishing stops under S8 and the API refuses uploads to that bucket; the alarm repeats; the second copy is the reference for any repair. A second person exists only if decision D27 appoints one. Detection, not repair. Tests MD-16, MD-17 and MD-19 |
| 85 | The lock check's read-only credential, held by the public-facing Worker, can read every object in the account, including restricted originals and backup archives | Low | Medium | The backup archives are encrypted with a key kept offline; the Worker already reads the originals it serves; the credential can change nothing. The alternative is a check run by hand, which detects more slowly (section 17.10). Item PV-9 |
| 86 | The alarm for a lifted lock or an open operation does not reach the founder: the scheduled trigger misses runs, the outside monitor fails, or the notification is not seen | Medium | High | A request-driven fallback when the check has not run; a warning on the dashboard; the tool's status command at the start of every session; item PV-12; tests MD-2 and MD-19; acceptance criterion A9 |
| 87 | A step of the manual procedure is aimed at the wrong account, bucket, object or lock file | Low | High | The storage inventory; the environment in every bucket name; preflight checks P3 to P8; rule identifiers that carry the bucket's name; typed confirmations; the tool refuses any changing command that names the register bucket; tests MD-4 and MD-10 to MD-13. A person working outside the tool is not restrained |
| 88 | Destroying old backup sets removes a set that was still needed | Low | High | The separate safeguards of section 17.10: exact namespaces from a witnessed intent; the newest sealed set protected; a verified fresh set that is also in the second copy; a typed count; one exact key for each delete request; the delay and the alert on every intent. Tests MD-9 and MD-21 |
| 89 | A cached public copy of deleted content is still served after the deletion | Low | Medium | The content has been withheld for at least the deletion delay, which is longer than the cache lifetime except for an urgent intent; a purge by URL, and a purge of everything if a check still finds it; a check from two networks; the Worker consults the public-access status before its cache. The dependable bound is the cache lifetime. Item PV-11; test MD-20 |
| 90 | The isolation of the witness account does not hold: a token or a session of the main account can act on the witness account | Unknown. It is expected not to; no page read says so, and it has not been tried | **Severe** | Nothing relies on it until items PV-15 and PV-16 and test SW-4 have passed; the session credential is created as an account token of the main account; neither sign-in is a member of the other account. Until the test has passed, this document does not say that the register is protected (criterion A12) |
| 91 | The founder's computer, password manager or phone is compromised, and both sign-ins are taken | Low | **Severe** | A separate email address, password and second factor for the witness account; that sign-in kept out of daily use and never used during a deletion session; recovery codes offline, apart from the main ones. One person holds both, so this is reduced and not removed. A second provider would not remove it either (section 25.9) |
| 92 | Access to the witness account is lost: forgotten credentials, a lost second factor, closure of an account that is seldom used, or a billing problem | Low | High; **severe** if the bucket itself is lost | Recovery codes kept offline; a check each quarter that signs in, reads the lock rule and looks at billing [A]; the API's key is expected to go on working without the sign-in, if it is issued as an account token of the witness account (not stated). What the provider does with an account that is seldom used is not stated (item PV-16) |
| 93 | After a compromise of the main account, the API's key for the witness is used to write forged events | Low | Medium–High | Under the lock the key is expected not to alter or remove any event (item PV-16; test SW-6). A forged event makes the register check fail closed. A deletion is never carried out from an event in the witness alone (test RR-11) |
| 94 | A required copy is never treated: the removable drive is lost or is never connected again, and the deletion is never fully complete | Low–Medium | Medium–High | Named statuses; a follow-up with a due date; reminders through the dashboard, the tool and the monitor, which cannot be dismissed and end only when the drive is treated or its fate is recorded; a lost drive is recorded as an untreated copy and never as complete; encryption of the whole drive is recommended [A] (section 16.12). Tests MD-22 and MD-23. Decisions D29 and D14 |
| 95 | A deletion is reported, or understood, as complete while residual copies remain in encrypted backups or in the database's history | Medium | Medium | "Deletion completed" is refused before the last expiry date and before the copies are confirmed gone; every screen shows the status by name; what a requester is told follows the status (section 16.12). Test MD-24 |

---

## 23. Open decisions requiring founder approval

**Nothing below is decided, and nothing is approved.** Each item lists options and the author's recommendation. A recommendation is advice; only the founder's explicit approval turns it into a decision. Section 23.3 classifies every decision by kind and says which should wait for a prototype or test. Technology and vendor choices (for example D1, D2, D3, D5, D7, D9, D10, D18, D32, D33, D34 and D35) are separate from the architecture principles (D31) and can be decided independently of them and of each other.

| # | Decision | Options | Recommendation |
|---|---|---|---|
| **D1** | Overall architecture shape and its core providers: Cloudflare Workers with Hono for the API, Neon for PostgreSQL, Hyperdrive for connectivity, R2 for files, and, in Stage 2, a separate processor | (a) Workers + Neon + R2 + Cloud Run processor, as amended here; (b) single VPS in India; (c) Supabase-centred. Within (a), each provider can be accepted or replaced individually | **(a)**. Choose (b) only if the founder prefers administering one Linux server and wants all data in India |
| **D2** | Data access library | (a) Drizzle ORM; (b) Prisma 7, pinned; (c) Prisma 8 release candidate | **(a)**. (b) is acceptable if the founder knows Prisma well. Not (c) |
| **D3** | Processor hosting (Stage 2; not needed for Stage 1) | (a) Cloud Run Jobs, Mumbai; (b) VPS in India, about US$12 a month; (c) Cloudflare Containers; (d) local machine only | **(a)**, with (d) during development and (b) as an alternative if Cloud Run proves unreliable or uneconomic. Requires a Google Cloud billing account. Changing host is never used to get past a site's refusal |
| **D4** | PDF library and licence | (a) `pypdfium2` (permissive); (b) PyMuPDF with the processor's source released under AGPL; (c) PyMuPDF with a commercial licence | **(a)** |
| **D5** | Database location | (a) Neon, Singapore; (b) Supabase, Mumbai; (c) self-hosted PostgreSQL in India | **(a)** for the MVP given the minimal personal data held; revisit after legal advice |
| **D6** | Optional account creation (login is optional in every option; R3 is unchanged) | (a) Initial public release has anonymous browsing and local bookmarks and tracking only; optional Google sign-in is a deferred feature; (b) optional Google sign-in is included in the initial public release | **(a)**. Phone OTP sign-in is not proposed under either option |
| **D7** | AI assistance (Stage 2, optional) | (a) Not used; (b) Gemini free tier; (c) Gemini paid tier; (d) another provider | **(b)** while developing Stage 2, **(c)** in production once volume justifies a few dollars a month. No stage depends on AI |
| **D8** | What the app shows when a user's language version is not available (withheld for correction, or pending under an exception approved in D36) | (a) The verified facts with labels in the user's language, and the prose in another verified language, named as such; (b) an AI translation with a "machine-translated, unverified" label | **(a)**. Under the proposed default of D36 this situation arises only while a published language version is being corrected |
| **D9** | OCR engines (Stage 2) | Primary: Tesseract or a cloud engine. Second engine: Google Cloud Vision, Gemini vision, or none | **No selection yet.** Decide only from the benchmark results (section 12.4) |
| **D10** | Push transport | (a) FCM directly; (b) Expo Push Service | **(a)** |
| **D11** | Google Play account type | (a) Personal (12 testers for 14 days; legal name and address public); (b) Organisation (needs a registered entity) | Founder's choice; affects launch schedule and privacy |
| **D12** | Paid plans at public release | (a) Stay on free tiers; (b) Neon Launch and Workers Paid from the day of public release | **(b)**. Neon Launch is the essential part, because the free compute allowance will not last a month of public traffic. Workers Paid may prove unnecessary for Stage 1 and is to be measured. Also set a monthly spending ceiling |
| **D13** | Archived originals for citizens | (a) Official link only; (b) official link first, archived copy as a secondary download where the domain's reuse level allows; (c) archived copy as the default | **(b)**, subject to D14 and D23 |
| **D14** | Legal review before public release | Scope: collection and reuse position per kind of source, non-affiliation wording, privacy policy, data-protection duties including minors, the retention, takedown and permanent-deletion policy of section 16.12 including what remains in backups and for how long, and the handling of personal data found inside official documents | **Do it** Version 0.8 adds four questions on how and when deletion must be carried out (section 25.4). |
| **D15** | Domain and name | Choice of TLD and registrar; confirm the product name spelling (the working directory is named `Bharat_Noticed`, the brief says "Bharat Notice") | Founder's choice. A `.in` domain cannot be held at Cloudflare Registrar |
| **D16** | Over-the-air app updates | (a) Not used; (b) Expo Update within the free 1,000 monthly users; (c) paid plan | **(a)** at launch |
| **D17** | Source hosting and CI | (a) Local Git only; (b) private remote, no CI; (c) private remote with tests on push | **(c)** when convenient; commits and deployments stay manual |
| **D18** | Second copy of backups | (a) Founder's computer and a removable drive only; (b) as (a) in Stage 1, plus a second storage provider from Stage 2; (c) a second storage provider from Stage 1 | **(b)**. This concerns backups of dumps and documents. Whether the register has a second witness is decided separately in D42 |
| **D19** | Usage analytics | (a) None; (b) aggregate server-side counts only; (c) a third-party SDK | **(b)** |
| **D20** | Verification policy | Which fields are "high impact"; whether a next-day re-read is mandatory; when the two-person rule starts | Adopt sections 14.2 and 14.6 as written and revise after the first month of real use. The category matrix and the operating limits are separate decisions (D28 and D27) |
| **D21** | Staged delivery and timing of public release | (a) Adopt the two stages in section 7.5 and release publicly after Stage 1; (b) adopt the stages but release publicly only after push (increment 2a); (c) build the full architecture before any release | **(a)**. The Play closed test can run during Stage 1 in every option |
| **D22** | Anonymous installation design and parameters (Stage 2) | The design in section 10.10 as a whole, and its parameters: inactivity expiry (proposed 12 months); secret rotation interval (proposed 90 days); tracked-notice cap (proposed 200); stale push-token age (proposed 270 days) | Adopt the proposed values and review after three months of real use |
| **D23** | Source collection defaults | Default reuse level where a domain's terms are unclear: (a) facts, summary and link only; (b) also archive internally as evidence; (c) also redistribute. Default request spacing; takedown response time | **(b)** for the reuse level. Ten seconds between requests. Two working days for takedown. All subject to D14 |
| **D24** | Backup and recovery targets | RPO and RTO in section 17.8; the `backup` role as defined there; encryption tool (`age` or GnuPG); the backup acceptance test, including a level 3 (full-system) restore, as a gate for public release; quarterly tests afterwards; six-monthly rotation of the backup credential | Adopt as proposed |
| **D25** | Acceptance levels for the Bengali search test and the OCR benchmark | The pass levels proposed in sections 5.16 and 12.4, or others | Adopt as proposed, and revise once first results exist |
| **D26** | Automatic creation of the FCM registration token (Stage 2) | (a) Disable automatic initialisation so that no token exists until the user opts in to a push feature; (b) leave it on and disclose that a token is created at first start; (c) add a second messaging library for finer control | **(a)** if the device test shows it works; otherwise **(b)**. Not (c) (section 8.11) |
| **D27** | Stage 1 operating limits and safe-operation rules | The initial values in section 14.8: daily and weekly publishing limits, the limit on open notices, recheck cadences, staleness and inactivity thresholds, the stop rules, and whether a caretaker is appointed | Adopt the initial values as assumptions, measure for four weeks, then confirm or change them Version 0.8 adds: who may carry out a permanent deletion if the founder cannot (section 25.4). |
| **D28** | Category verification matrix and field statuses | The categories, the five field statuses and the requirement levels in section 14.7, or a variation | Adopt as proposed; try it on real notices in each category before the schema is fixed |
| **D29** | Retention, takedown and permanent-deletion policy | The procedures and retention periods in section 16.12, including when existing backups are destroyed early and who may delete permanently | Adopt as proposed, subject to the legal review (D14). From version 0.9 the manual procedure of section 17.10 is part of this policy |
| **D30** | How the backup manifest is produced | (a) Derived from the dump archive itself, by the commands in section 17.8; (b) read in an exported PostgreSQL snapshot; (c) read from a temporary Neon branch | **(a)** as the standard method, because it depends on no provider feature. Its commands have not been executed; the prototype test for the manifest is a gate for (a) itself. (b) or (c) only as a cross-check, and only if the acceptance test in section 17.8 shows they work |
| **D31** | Architecture principles (section 4) | Approve, amend or reject the eleven principles, separately from any tool or vendor | Review them first; they constrain every other decision |
| **D32** | Client frameworks | Android: (a) React Native with Expo; (b) native Kotlin; (c) Flutter. Dashboard: (a) React with Vite; (b) another framework | **(a)** for both (sections 5.2 and 5.3) |
| **D33** | Admin sign-in provider | (a) Cloudflare Access with a role table; (b) an authentication library inside the application; (c) another identity service | **(a)** (section 5.15) |
| **D34** | Search approach | (a) PostgreSQL full-text search with trigram matching; (b) a dedicated search service | **(a)**, provided the Bengali tokenisation check and retrieval test pass (section 5.16) |
| **D35** | Monitoring services | Error tracking, uptime monitoring and heartbeat monitoring: the services named in section 17.6, or others, or none at first | Free plans of the named services at public release; none is required to build Stage 1 |
| **D36** | Language-readiness policy for publication (how R5 is applied at the publishing gate) | (a) A notice is published only when its Bengali, Hindi and English versions are each verified. This conforms to R5 and gives an initial limit of about two notices a working day; (b) **an exception to R5, needing explicit founder approval:** a time-critical notice may be published with at least one verified language, the others following within a set time, under the conditions in section 14.4. Also to settle: whether the founder can verify all three languages, or a second verifier is needed for one | **(a)**. It is what R5 says, and accuracy outranks volume (R6). Option (b) is a change of product scope and is the founder's alone to make |
| **D37** | How backups, permanent deletions and migrations are kept from overlapping | (a) An operation lease and journal in PostgreSQL, with four lease functions that the `backup` role may execute (section 17.10); (b) a conditional create-only object in R2 as the lock; (c) a procedural rule only | **(a)**. It is designed to be atomic, which is to be tested; it needs no new service, and records what an interrupted operation left behind. It narrows the statement that the `backup` role can change nothing |
| **D38** | How a takedown or deletion is made durable before it takes effect (section 16.13) | (a) Copy before effect: an event takes effect only after its independent copy is confirmed in the witness. If the witness cannot be written the takedown waits, and the Owner has an emergency withhold list for urgent cases; (b) effect first, as in version 0.5: a takedown takes effect at once and is copied afterwards, which leaves a window in which a loss of the database would lose it; (c) removed in version 0.7: writing to a second provider "so that either copy suffices" would let a surviving copy lack events. The question of a second copy is now decision D42, in which both copies are required | **(a)**. It is designed never to leave a takedown in force and unrecorded. Its cost is that protection can be delayed during a storage failure. **This recommendation changed in version 0.6;** version 0.5 recommended (b) |
| **D39** | Whether public serving stops when the register cannot be checked (section 16.13) | (a) Fail closed: the register gate closes when the last successful check is more than 20 minutes old; (b) keep serving and raise an alert, as in version 0.5. Also the length of that limit | **(a)**. It is what keeps an unnoticed roll-back of the database from serving taken-down content for long. Its cost is that when the witness cannot be read for more than 20 minutes the public API closes, while the app keeps working from its stored copy. With one witness that means any failure of R2 longer than that |
| **D40** | How stale processes are kept from changing external storage (section 17.10) | (a) A fencing token checked by PostgreSQL, with own namespaces, create-only writes, keys that are never vacated, an operations lock for local files and exclusion of an abandoned backup; (b) a single-writer storage gateway or a coordination service that validates the token; (c) short-lived storage credentials tied to the lease | **(a)**, for backups, uploads and local files. For destructive operations in cloud storage, version 0.6's reliance on one operations computer is withdrawn and replaced by decision D43 |
| **D41** | What is required of a second storage provider (affects D18 and D42) | For a second register witness: (a) Backblaze B2 as in the example, with Object Lock and the rule that the earliest version is the event; (b) a provider that documents create-only writes; (e) a second R2 bucket in a second Cloudflare account, which behaves as the first does. For document copies in Stage 2: (c) the same provider, used as a backup that is never an authority, accepting that a stale upload there is detected and not prevented; (d) a provider that documents create-only writes, which would prevent it | **No second provider in the Stage 1 baseline.** A second Cloudflare account for the witness is decision D46, and option B1 of decision D42 needs no provider beyond it. For option B2, **(a)** or **(b)** after the tests of section 26.4; for document copies, **(c)** after the tests named in section 17.10, and (d) if those tests fail. **This recommendation changed in version 0.8;** version 0.7 recommended (a) and (c) from Stage 1 |
| **D42** | **UNRESOLVED.** How many independent copies of the register are written before an event takes effect in Stage 1, and which failure the founder accepts (sections 16.13 and 25.5) | **A.** One witness, fail closed. If the witness is permanently lost the register cannot be proven and the service stays closed for good, even with the database intact (then D44); an R2 failure longer than 20 minutes closes it meanwhile; the witness's last events cannot be cross-checked. Nothing beyond the baseline to build or run. **B1.** Two witnesses in two Cloudflare accounts, both required before an event takes effect. The loss or alteration of one is recoverable, and serving continues while one can be read; a takedown waits if either cannot be written; both are with one provider. **B2.** Two witnesses with two storage providers. As B1, and independent of any one provider; a third provider account, less clearly documented behaviour and the most work. **C.** One witness and a mirror that events do not wait for. The mirror cannot prove that it holds the last events, so the loss of the witness still closes the service. *Rejected, and not an option:* creating a new witness from the database after a loss, which would be an override | **No recommendation.** The advice printed in versions 0.8 and 0.9 is withdrawn: keeping the witness in a separate account (decision D46) changes the comparison, and the choice is the founder's. Section 25.5 gives a decision table of what is accepted and given up with each option, and acceptance criteria for each. **Approval of the Stage 1 architecture depends on the founder choosing one option and accepting its consequences explicitly.** The letters changed in version 0.9 and again in version 1.0: A was (b); B1 and B2 were (a), then B |
| **D43** | Who carries out the storage steps of a permanent deletion (sections 17.10, 25.3 and 26.2) | (a) A deletion executor: a separate scheduled Worker that alone holds the credentials, under a lease longer than the documented maximum duration of its run. A stale run could still lift a lock; (b) the same executor inside a Durable Object, which comes nearer to an enforceable single writer and still does not fence the lock change at R2; (c) the founder's long-running tool, as in version 0.6; (d) no executor in Stage 1: the Owner carries out the storage steps by hand, one step at a time, through checked commands of the founder's tool, with a credential created for the session that covers the whole main account; a scheduled read-only check watches the lock rules and repairs nothing | **(d) for Stage 1.** No design examined fences the lock change at the destination, so the safest practical course is to have no automated actor that needs it. It is a human procedure and not fencing. Its remaining risks are listed in section 17.10, and what it gives up against version 0.7 in section 25.4. **This recommendation changed in version 0.8;** version 0.7 recommended (a). Automation is decided later under D45 |
| **D44** | Whether any public service may resume after an unrecoverable loss of the register (section 16.13) | (a) No: the service stays closed until the register is proven complete; (b) a future policy under which a new service starts with newly collected content only, everything that existed before staying withheld | **(a)**. Option (b) is recorded so that the question has a place; it is not proposed, it is not designed, and it could never be described as proof that the register is complete |
| **D45** | Whether and how permanent deletion is automated in Stage 2 (sections 25.7 and 26) | (a) Stay with the manual procedure; (b) an executor inside a Durable Object, if prototype S2-1 gives a satisfactory result; (c) per-file encryption keys, so that deletion destroys a key and lifts no lock for that file, if prototype S2-2 and the legal review support it | **Decide after the prototypes.** Until then, (a) |
| **D46** | Where the register witness is kept (sections 16.13 and 25.9) | (a) In the main Cloudflare account, as in version 0.9: the credential of a permanent deletion can then delete it; (b) in a second Cloudflare account under the same sign-in; (c) in a second Cloudflare account under a separate sign-in, with neither user a member of the other account; (d) at a second storage provider | **(c)**, on condition that items PV-15 and PV-16 and test SW-4 have passed. It is expected to take the witness out of reach of the deletion credential and of a compromise of the main account, and to let the service recover from the loss of the main account. It is not independent security: one person holds both sign-ins, and both accounts are with one provider. Until the tests have passed, nothing in this document says that the register is protected. **New in version 1.0** |

### 23.1 Recommendations that changed between version 0.1 and version 0.2

No technology choice in section 6 was replaced. The following recommendations changed.

| Topic | Version 0.1 | Version 0.2 |
|---|---|---|
| Publishing enforcement | "Checked in the service layer and again as a database constraint" | Role privileges, a single controlled publish function, immutability triggers and valid constraints, with the API responsible for authentication (section 14.3) |
| Delivery | One architecture, built in six phases, with all providers assumed | Two stages. Stage 1 needs Cloudflare and Neon only; Google Cloud, Firebase, AI and OCR arrive in Stage 2 |
| Installation records | Created for every install at first launch | Created only when a user opts in to push alerts on a tracked notice, in Stage 2 |
| Account creation | "Optional Google sign-in later" | Explicitly a deferred feature that is never mandatory; the initial release is proposed without it (D6) |
| OCR | "Keep Tesseract as the default engine" | Tesseract is a candidate. No engine is selected until the benchmark is complete |
| Order of work | OCR bake-off and source survey first | Both moved to the start of Stage 2; Stage 1 starts with checks it actually depends on |
| Blocked sources | "Try a different host for that source" | A refusal is respected. No change of identity, network or host to get past it |
| Reuse of originals | One decision for all sources (D13) | A reuse level recorded per domain; `robots.txt` is not treated as permission |
| Backups | Nightly dumps by the processor | Dumps by hand in Stage 1, by the processor in Stage 2; encryption added; restore test is a release gate |
| Recovery objective | 24 hours of data at most | Stage 1 worst case is 7 days if point-in-time restore is unavailable; Stage 2 is 24 hours |
| Database cost | "A few dollars" a month with caching | US$6–20 a month for a small public service |
| Public-launch cost | US$7–40 a month | About US$13–28 for Stage 1 and US$13–57 with Stage 2, before a 25 % allowance for tax and currency charges |
| Bengali typed in Latin letters | Out of scope | Still not built, but measured in the search test and partly covered by keywords and cross-language search |
| Notice content | — | A per-notice list of search keywords entered by the verifier |

### 23.2 Contradictions found and resolved in version 0.3

No technology choice in section 6 was replaced. The audit found the following inconsistencies and unsupported statements in version 0.2.

| Found in version 0.2 | Resolution in version 0.3 |
|---|---|
| Section 17.8 used a `readonly` role for `pg_dump`. Section 16.1 listed it with the single word "read only". Section 14.3 did not mention it | A dedicated `backup` role is defined once, in section 17.8, and referenced from 14.3 and 16.1. There is no general read-only role |
| Section 14.3 said all objects are owned by a role that cannot log in, while 16.1 listed a separate `migrator`. Neon restricts ownership changes, which made that design unverifiable | The migration role owns the objects. Restores run as that role with no ownership statements |
| The privilege layer assumed a service role has only the privileges it is granted. On Neon, a role created through the console inherits write access to all data | All service roles are created with SQL; the role tests check membership |
| Sections 7.1, 7.3 and 7.5 had the processor run backups, which would put a read-everything credential in the process that parses untrusted documents | A separate backup job with its own credentials |
| Section 17.8 called a restore test complete after checking ten random originals | Three levels. A full-system restore checks the files behind the restored rows (all of them while the store is small) and serves notices end to end |
| Section 17.9 described a point-in-time restore "to a new branch, verify, switch". Neon's restore overwrites the branch in place | Corrected, with the branch-first inspection step |
| Nothing ensured that a database dump and the file copy agreed | Write order, backup order and a manifest (section 17.8) |
| Section 13.6 set per-host limits with no mechanism that survives overlapping runs, retries or restarts | A shared lease in PostgreSQL (section 13.7) |
| Sections 5.14 and 15.7 cited one page for topic subscription and did not separate it from obtaining a token | Section 8.11, with reference, changelog and source, and a device test before it is relied on |
| Sections 10.10, 15.5 and 15.7 said that turning "push alerts" off deletes the installation, treating category alerts and tracked-notice alerts as one feature | Separate switches. Category alerts never involve an installation |
| Section 7.2 said clients talk only to the API. In Stage 2 the app also talks to FCM for its token and topic subscriptions | Stated accurately |
| The communication diagram showed no permission prompt in Stage 1 and no category-alert flow | Redrawn in three parts |
| Section 15.5 listed four notification channels and category settings without saying that three of them are Stage 2 | Stated per stage; summary table in section 15.8 |
| Section 15.7 proposed a collapse key. FCM keeps at most four collapsible messages per device | A notification tag only |
| Section 15.7 deleted a token on any "malformed" response. FCM returns `INVALID_ARGUMENT` for faulty payloads too | No automatic deletion for that response |
| Section 10.10 said the behaviour of secure storage under Android backup was untested | It is documented: excluded from backup by default |
| Several FCM details were labelled as assumptions | Now cited to FCM documentation where confirmed; still labelled [T] where behaviour on a device is what matters |

An independent read-through of the corrected draft found further inconsistencies, which were also resolved before version 0.3 was finalised.

| Found in the corrected draft | Resolution |
|---|---|
| The privilege table in section 14.3 omitted review tasks, notification tables, citizen tables and policy records, and gave `api` no insert right on jobs, sources or discovered items although other sections have it create them | The table now lists every table group with the exact rights of `api` and `processor` |
| The `processor` row in section 16.1 did not match section 14.3 | Section 16.1 now repeats section 14.3 exactly |
| Section 17.7 said roles are created by migrations; other sections said by the roles script | Roles by the roles script; grants, function and triggers by migrations |
| The backup manifest's row counts were read after the dump, so a restore check for an exact match could fail falsely | The manifest is read in the same snapshot as the dump, with a stated fallback |
| "Stage 2" was used for the backup job, which arrives only in increment 2f, while push can arrive earlier | Manual backups continue until increment 2f; credential handling and recovery objectives say so |
| A manual backup during a Google Cloud outage had no credential path | A copy of the `backup` credential stays in the password manager |
| Announcements were sent to a topic that no opt-in subscribed anyone to | An announcement topic per language, joined as part of the category-alerts opt-in |
| The interface language was stored on the server for an installation, while two sentences said language stays on the device | Stated: it is stored only with a tracked-notice installation |
| Several sentences in section 10.10 said "alerts" where only tracked-notice alerts were meant | Corrected in each place |
| A [V] label on reminders being re-registered after a restart cited an Android page that does not describe the Expo library | Relabelled as an assumption with a device test |
| Some sentences said "works" or "guarantees" about untested behaviour | Rewritten as design intent with a test label |
| Section 10.5 said a correction reaches everyone "within about a minute" beside a five-minute cache for detail pages | Corrected |
| The Stage 1 and target diagrams omitted the edge cache, the Stage 1 Cron Trigger and the app's direct calls to FCM | Added |
| Risk 14 offered a server-side reminder that section 15.4 says is not planned; one scaling note proposed a topic per tracked notice, against the rule that tracked changes go only to installations | Both removed |
| Pipeline diagram labels began with "1. ", which some Mermaid versions read as a Markdown list | Renamed "Step 1:" and so on |

### 23.3 Decision status register

Every decision is **open**, and none has been approved. D42 is also marked **unresolved**, which means that the Stage 1 design cannot be approved until the founder has made it. The register classifies each one and says whether a prototype, test or outside advice should come before the founder decides. "Kind" separates choices of vendor and tool from choices of design, policy and scope, so that they can be reviewed separately.

| Decision | Kind | Prototype, test or advice needed before deciding | Status |
|---|---|---|---|
| D1 Architecture shape and core providers | Vendor and provider; design | Yes. Worker CPU measurement; roles script and publish function on Neon through Hyperdrive (section 21.3, step 0) | Open |
| D2 Data access library | Tool | No; exercised by the D1 prototype | Open |
| D3 Processor hosting | Vendor and provider | Yes. Reachability of sources from the chosen host; host-lease tests (section 13.7) | Open |
| D4 PDF library and licence | Tool; licence | Yes. Text extraction on the benchmark documents (section 12.4) | Open |
| D5 Database location | Provider; legal | Advice. Legal review (D14); latency measurement | Open |
| D6 Optional account creation | Product scope | No | Open |
| D7 AI assistance | Vendor; policy | Yes. Draft quality on the benchmark set | Open |
| D8 Display when a language version is unavailable | Policy | No | Open |
| D9 OCR engines | Tool and vendor | Yes. OCR benchmark (section 12.4). No engine may be chosen before it | Open |
| D10 Push transport | Vendor | Yes. Real-device acceptance test (section 8.11) | Open |
| D11 Google Play account type | Founder's own arrangement | No | Open |
| D12 Paid plans at public release | Founder's spending | Yes. Worker CPU measurement; first month of database usage | Open |
| D13 Archived originals for citizens | Policy; legal | Advice. Legal review (D14) | Open |
| D14 Legal review | Legal | — | Open |
| D15 Domain and name | Founder's own arrangement | No | Open |
| D16 Over-the-air updates | Tool; spending | No | Open |
| D17 Source hosting and CI | Tool | No | Open |
| D18 Second copy of backups | Vendor; policy | Yes. Backup acceptance test (section 17.8) | Open |
| D19 Usage analytics | Policy | No | Open |
| D20 Verification policy | Policy | Experience. First month of use | Open |
| D21 Staged delivery and timing | Product scope | No | Open |
| D22 Installation design and parameters | Design | Experience. The design is reviewed now; the parameters after three months of use | Open |
| D23 Source collection defaults | Policy; legal | Advice. Legal review (D14) | Open |
| D24 Backup and recovery targets | Design; policy | Yes. Backup acceptance test and a level 3 restore (section 17.8) | Open |
| D25 Acceptance levels for search and OCR | Policy | They are the pass levels of the tests themselves | Open |
| D26 FCM automatic initialisation | Design | Yes. Real-device acceptance test (section 8.11) | Open |
| D27 Stage 1 operating limits | Operations policy | Experience. Four weeks of measured operation (section 14.8) | Open |
| D28 Verification matrix and field statuses | Policy; design | Yes. Trial on real notices in each category (section 14.7) | Open |
| D29 Retention, takedown and deletion | Policy; legal | Advice and test. Legal review (D14); the deletion drill in the backup acceptance test | Open |
| D30 Backup manifest method | Design | Yes. The prototype test for the manifest, then the backup acceptance test (section 17.8) | Open |
| D31 Architecture principles | Principles | No. Can be decided first and on its own | Open |
| D32 Client frameworks | Tool | Yes. Size and cold start on a low-end phone; a build with no Firebase configuration (section 8.11) | Open |
| D33 Admin sign-in provider | Vendor | Yes, small. Access token validation in a Worker | Open |
| D34 Search approach | Tool; design | Yes. Bengali tokenisation check and retrieval test (section 5.16) | Open |
| D35 Monitoring services | Vendor | No | Open |
| D36 Language-readiness policy | Product scope; policy | No test is needed to choose (a). Choosing (b) is an exception to requirement R5 and needs the founder's explicit approval | Open |
| D37 Coordination of backups, deletions and migrations | Design | Yes. The lease tests of section 17.10, within the backup acceptance test | Open |
| D38 Durability of a takedown or deletion before it takes effect | Design; policy | Yes. Items PV-1 to PV-3 of section 17.12; tests RD-1 to RD-16 and the Stage 1 RR tests of section 17.11; advice from the legal review (D14) | Open |
| D39 Public serving when the register cannot be checked | Policy; design | Yes. Tests RD-4, RD-9 and RD-12; item PV-12 | Open |
| D40 Fencing of external storage operations | Design | Yes. The Stage 1 FN and SP tests of section 17.11 | Open |
| D41 Requirement on a second storage provider | Vendor; design | Not for the baseline. If option B2 or C of D42 is chosen: item PV-14 and the tests of section 26.4, against the provider | Open |
| D42 Number of register witnesses in Stage 1 | Design; vendor; product scope of Stage 1 | A choice by the founder comes first and can be made now, because it is a choice of which failure to accept. The tests follow the choice. Option A: items PV-1 to PV-3, PV-15 and PV-16, and tests SW-1 to SW-6. Options B1, B2 and C: also item PV-14 and the tests of section 26.4 | **Unresolved.** Stage 1 architecture approval depends on it |
| D43 Who carries out the storage steps of a deletion | Design | Yes. For the manual procedure: items PV-5, PV-6 and PV-8 to PV-13 of section 17.12 and tests MD-1 to MD-27 of section 17.11. For an executor: the tests of section 26.4 | Open |
| D44 Service after an unrecoverable loss | Policy | No. Nothing is proposed | Open |
| D45 Automating deletion in Stage 2 | Design; legal | Yes. Prototypes S2-1 and S2-2; legal review (D14) | Open |
| D46 Where the register witness is kept | Design; vendor | Yes. Items PV-15 and PV-16 of section 17.12 and tests SW-4 to SW-6 of section 17.11 | Open |

Read by kind. A decision with two kinds appears in both lists.

- **Product requirements and principles.** R1 to R11 are stated by the founder. The principles are one decision, D31.
- **Vendor, provider and tool choices.** D1, D2, D3, D4, D5, D7, D9, D10, D16, D17, D18, D32, D33, D34, D35, D41, D42, D46. All proposed; none approved.
- **Design decisions.** D1, D22, D24, D26, D28, D30, D34, D37, D38, D39, D40, D41, D42, D43, D45, D46.
- **Policy, scope, operations and legal decisions.** D4, D5, D6, D7, D8, D13, D14, D18, D19, D20, D21, D23, D24, D25, D27, D28, D29, D36, D38, D39, D42, D44.
- **Founder's own arrangements and spending.** D11, D12, D15, D16.

Read by readiness. Every decision appears exactly once.

- **Should wait for a prototype or test.** D1, D3, D4, D7, D9, D10, D12, D18, D24, D26, D28, D29, D30, D32, D33, D34, D37, D38, D39, D40, D41, D43, D45, D46.
- **Should wait for outside advice.** D5, D13, D23. D29 needs advice as well as its test.
- **Best settled after a period of real operation.** D20, D22, D27.
- **Decided together with the tests whose pass levels it sets.** D25.
- **Can be decided now.** D2, D6, D8, D11, D14, D15, D16, D17, D19, D21, D31, D35, D36, D42, D44.

D36 is listed as decidable now because it is a question of product scope, not of technology. It is also the one decision in this register that bears directly on a stated requirement: option (a) applies R5 as written, and option (b) would be an exception to it. D42 is listed as decidable now because it is a choice of which failure to accept; the tests that follow depend on the choice.

Approval, when it comes, is recorded in this register with the date and the option chosen. Until a row says "Approved by the founder on (date)", the corresponding text elsewhere in this document is a proposal, whatever words it uses.

### 23.4 Statements and recommendations changed in version 0.4

No technology choice in section 6 was replaced or approved. The following statements changed.

| Topic | Version 0.3 | Version 0.4 |
|---|---|---|
| Deletion | "Nothing published is ever hard-deleted"; "objects are never changed or deleted" | No running service can delete. Permanent deletion exists as a manual, recorded procedure for defined reasons (section 16.12) |
| Meaning of "immutable" | Not defined | Defined, with its limits stated |
| Takedown | Described only as withdrawing public access to an archived copy | Defined for every place a copy can exist, with what cannot be recalled |
| Existing backups after a deletion | Mentioned only for installation data | Standard and expedited modes; the register is re-applied on every restore; no promise of immediate erasure |
| Backup manifest | Read in an exported PostgreSQL snapshot, with a fallback | Derived from the dump archive itself as the standard method. An exported snapshot is an optional cross-check that is not documented for Neon |
| Gate for relying on backups | A level 3 restore test | A twelve-case acceptance test that includes the level 3 restore, fault injection and a deletion drill |
| Second storage provider | No constraint on locking | Must not use a compliance-mode object lock |
| Verification | Recorded per field group | Also per field, with five statuses and a matrix by category; a blank is never "verified" or "not applicable" |
| Stage 1 workload | "Prioritised queue; limit source coverage" | Initial numeric limits, recheck cadences, automatic staleness and inactivity states, and stop rules, all labelled as assumptions |
| AI drafting in Stage 2 | A document could reach the AI provider before any person saw it | An automated pre-screen for personal data runs first |
| Reminders | No rule on wording | Reminder text never asserts that a notice is still valid |
| Decision status | A single status line; some technology rows had no decision ID | Status stated per kind of content; every technology row has a decision ID; decisions D27 to D35 added; a register of all thirty-five |
| Architecture principles | No status given | Proposed; a separate decision (D31) |
| Evidence behind a notice | Always "a stored copy" | A stored copy, or a reference-only record where a copy may not be kept (principle 1 and section 14.7) |
| Routine deletion of unpublished files | Not addressed | None. The bucket lock is lifted only for an individual permanent deletion |
| Cost scenario for a Stage 1 launch | 300–600 manually verified notices a month | At most about 80 a month, the initial limit of section 14.8 |

An independent read-through of the draft of this version found inconsistencies inside the new sections, which were resolved before it was finalised. The main ones: the deletion procedure blocked backups that it also required; the backup run was asked to record its result in a database it cannot write to; one acceptance-test case could not fail as written; the daily publishing limit did not follow from its own time assumptions; the matrix required a stored copy that a link-only notice does not have; department corrections and same-day takedowns were not in the first priority class; the readiness lists under the register omitted nine decisions; and sections 7 to 22 carried no statement that their contents are proposals.

### 23.5 Statements and recommendations changed in version 0.5

No technology choice in section 6 was replaced or approved, and no stated requirement was changed. The following statements changed.

| Topic | Version 0.4 | Version 0.5 |
|---|---|---|
| Languages needed to publish | Facts and at least one verified language | Facts and all three verified languages. Fewer is an exception to R5 that only the founder can approve (D36) |
| Meaning of "verified" | One word for two things | Source verification of a version and language verification of each language version are separate, with separate statuses |
| Initial publishing limit | 4 notices a working day, 20 a week, 20 drafts | 2 a working day, 10 a week, 10 drafts, because each notice is verified in three languages |
| Stage 1 launch scenario | At most about 80 notices a month | At most about 40 |
| Coordination of backup and deletion | "Run started" and "deletion in progress" marker objects, checked and then written | An operation lease and journal in PostgreSQL, acquired atomically. Markers are no longer used for coordination |
| The `backup` role | "Cannot change anything" | Cannot change any data. It can alter only its own lease and journal entries, through four functions |
| Abandoned operations | Not addressed | A backup may be superseded after a grace period; a deletion, backup destruction or migration must be resumed or closed by the Owner |
| Register preservation | Exported with every backup and "kept outside the database" | Each event written to an independent copy when it happens, with retry, duplicate prevention, consistency checks and a third copy off the provider |
| Order of writes for a permanent deletion | Not specified | The intent is confirmed in all three register copies before any destructive step |
| After a restore | "Apply the latest export of the register" | A recovery hold, kept outside the database so that a restore cannot undo it, keeps the system closed; the register is merged from every copy and applied; a fail-safe rule keeps content at risk withheld if the register cannot be shown complete |
| Manifest extraction | "pg_restore reads the archive" | The exact commands, the expected form of the output, the fields captured and the handling of each failure, with documented behaviour separated from untested behaviour |
| Evidence for the manifest method | An acceptance test on real services | A small prototype test with a fixed fixture first, as a gate, then the acceptance test, which gains five cases (13 to 17) |
| Cron Triggers | "Two of the five" and "three of the five" available on the Free plan | The allowance is per account and shared by all environments; a single trigger in production runs several tasks, and development and staging run the same handler on demand |
| Database cost at public launch | US$6–20 a month, on the basis that the database sleeps when idle | About US$19 a month, because the five-minute register retry keeps the production database awake. Stage 1 at public launch: about US$26–27 before the 25 % allowance, about US$32–34 with it |
| Recovery hold | Not present | Kept outside the database, in the status bucket, so that a restore cannot undo it; set by the Owner before any restore, and by the API itself if it finds the database behind the register |
| Privilege pre-check | "The list of expected tables is read from the catalogue" | Read from `pg_class` with the privilege functions, because `information_schema` shows only what the role can already read |

### 23.6 Statements and recommendations changed in version 0.6

No technology choice in section 6 was replaced or approved, and no stated requirement was changed. One recommendation changed (D38), and the following statements changed.

| Topic | Version 0.5 | Version 0.6 |
|---|---|---|
| Order of writes for a takedown | The takedown takes effect in the database first; its independent copy is written afterwards and retried | The event is recorded, then copied to the independent register and read back, and only then enforced. Recommendation on D38 changed from "availability first" to "copy before effect" |
| The acknowledged gap | A takedown applied while the register bucket was unreachable could be lost with the database | Designed out: a takedown is enforced only after its independent copy has been confirmed. This is untested. The opposite cost is stated: a takedown can wait during an R2 failure |
| Urgent takedown during a register failure | Applied at once, unrecorded outside the database | An emergency withhold list in the Worker's own configuration, set by the Owner, which needs neither the database nor R2 |
| Name of an event object | The event identifier | The sequence number, so that R2 itself refuses a second event under the same number |
| Recovery hold | An object in the status bucket, which the API could write | A Worker secret that only the Owner can change; a deployment without it is closed |
| When the register cannot be read | The API continued, with an alert | The register gate closes after 20 minutes (D39) |
| Completeness of the register at recovery | Union of all copies, with a partial withholding of content at risk if incomplete | Defined conditions for completeness; if they are not met, nothing is served until they are, or until the Owner records a decision |
| Retry thresholds | Alert at 15 minutes; stop rule S8 at one hour | Alert at once; stop rule S8 at 15 minutes |
| Stale processes and external storage | The lease is renewed before each external action; the remaining race "cannot be removed entirely" | A fencing token checked by PostgreSQL; own namespaces; create-only writes; keys that are never vacated; one operations computer; exclusion of an abandoned backup. Renewal is no longer relied on for safety |
| Validity of a backup set | A descriptor that says `complete: true` | That descriptor and a seal issued by PostgreSQL to the current lease holder |
| Where a backup set is written | Not specified | A namespace named by fencing token and operation identifier |
| What a permanent deletion leaves in storage | An empty key | An empty deletion marker under the same key, so that the content cannot be put back; the tombstone check in section 17.8 expects the marker |
| Taking over an abandoned backup lease | "A new operation may take the lease" | A new backup may. A destructive operation may only after the abandoned backup is shown to have ended |
| Second storage provider | Backblaze B2 as an example, with no requirement stated | It should enforce create-only writes; B2 does not document them (D41) |
| Redaction made during a permanent deletion | Not recorded outside the database, so a restore could not repeat it | A content-free redaction specification in the deletion's register event, repeated and verified in every recovery |
| Deletions of installation data | In the same register and sequence as takedowns | A separate sequence, also copied before the deletion, which does not affect stop rule S8 or the register gate |
| Operations during a recovery | "No backup, deletion or migration is started", as a rule | The restore tool holds the lease under a "recovery" kind |
| Destroying backup sets in expedited mode | Every earlier set | Every earlier backup namespace, sealed or not |
| Acceptance tests | Seventeen cases | Eighteen: case 18 is the failure-injection matrix of section 17.11, with thirty-three tests |


### 23.7 Statements and recommendations changed in version 0.7

No technology choice in section 6 was approved, and no stated requirement was changed. Two additions to Stage 1 are proposed, and the following statements changed.

| Topic | Version 0.6 | Version 0.7 |
|---|---|---|
| Ending a closed state when the register is incomplete | The Owner could record a "gap acknowledged" event and open the service | Removed. No decision by the Owner opens a service whose register is not proven complete. The kind no longer exists |
| When the register counts as complete | Conditions on the register bucket, with the database accepted as the complete side when the bucket was behind | A ten-condition proof on a witness. The database is never proof of its own completeness |
| Recovery states | Not named | Five states, each with its evidence, what it permits, and what is needed to leave it |
| Independent copies | One synchronous copy (the R2 register bucket) and a mirror written at backup time | Two synchronous witnesses, at two providers, both required before an event takes effect; the mirror is evidence only (decision D42) |
| Checkpoints | A high-water hint, used as a test | Write-once checkpoints in both witnesses and copied elsewhere, used to show that a surviving copy has not been cut short |
| Loss of the database and the register bucket | Closed until the Owner acknowledged the gap | Designed to be recoverable from the second witness, within the limit on what a single witness can prove about its last events. If both witnesses are lost, the unrecoverable case: closed, with no override |
| Rebuilding a damaged register copy | From the database | From the witness that passes the proof; a single missing event below the head may also come from any copy whose hash is pinned |
| Who carries out the storage steps of a deletion | The Owner's tool, on one operations computer | A deletion executor: a separate Worker that alone holds the credentials (decision D43) |
| "No running service can perform any step of a deletion" | Stated | Changed: no running service can decide or record a deletion; one dedicated service carries out its storage steps from the Owner's recorded intent |
| The operations computer | Listed beside enforced mechanisms as the protection for destructive operations | Described as a procedure. It now protects local files only |
| The database step of a deletion | A script whose first statement checked the token | A database function that checks the token, so that PostgreSQL refuses an old one |
| A stale deletion process that reaches storage | "Harmless", in test FN-5 | Analysed. The founder's tools no longer hold the credentials. For the executor, a stale run is designed not to exist; if it did, its replacements would be refused, and two things would not be: a lifted lock, put back at the next run, and a write to an unnamed key, which rests on its code. Both are stated as limitations. All untested |
| Second copy of documents at a provider without create-only writes | Protected by the exclusion step and a check on every run | Stated as not prevented. The second copy is a backup and never an authority; a stale upload is detected and removed |
| Providers needed for Stage 1 | Two | Two, or three if decision D42 is accepted |
| Acceptance tests in section 17.11 | Thirty-three | Fifty-five: twenty-two added, the affected earlier rows revised, none removed |


### 23.8 Statements and recommendations changed in version 0.8

Version 0.8 adds the review in section 25. It changes three recommendations. Where a recommendation gives up a safeguard that version 0.7 had, section 25.4 and the table below say so. No technology choice in section 6 was approved, and no stated requirement was changed.

| Topic | Version 0.7 | Version 0.8 |
|---|---|---|
| Whether the stale-executor problem is solved | A stale run could lift a lock; stated as a limitation and repaired by a later run | No way to solve it at the destination was found: no conditional update of a lock configuration appears in R2's documentation (prototype PV-5). Five alternatives are compared in section 25.3 |
| Who carries out the storage steps of a deletion in Stage 1 (D43) | A deletion executor Worker | The Owner, by hand, one command at a time; no executor. A procedural control, described as one |
| Number of register witnesses in Stage 1 (D42) | Two, at two providers | One, with strict fail-closed recovery; a second in Stage 2 |
| Loss of a witness | With two witnesses, the loss of one is recoverable; the loss of both is closed, with no override | With one witness, its loss is closed, with no override. An exception that would create a new witness from a live database is described and not recommended |
| Lock rules | Written back every five minutes by the executor | Checked at every scheduled run with a read-only credential: a lifted lock is detected and not repaired |
| A credential able to lift a lock | Held only by the executor; never on the founder's computer for a deletion | Held by no service; created by the Owner for each deletion session, and expiring by itself |
| Conditional replacement of a deleted file | Always | Only if the client used by hand supports it; otherwise a hash check and then an unconditional replacement |
| Second storage provider (D41) | Backblaze B2 from Stage 1 for the second witness | None in Stage 1; later, a second R2 bucket in a second account is preferred for a second witness |
| Stage 1 footprint | Two Workers, two triggers, three provider accounts, five database roles | One Worker, one trigger, two provider accounts, four database roles |
| Automated deletion | In Stage 1 | Deferred to Stage 2, after a prototype of one of two candidates (D45) |
| Tests | Fifty-five, all for Stage 1 | The executor and second-witness tests are deferred with those components; nine provider prototypes, three single-witness tests and nine manual-deletion tests are added. The number before release is about the same (from version 0.9: sections 17.11 and 17.12) |


### 23.9 Statements and recommendations changed in version 0.9

Version 0.9 corrects and consolidates. It changes no recommendation on a technology choice and approves nothing. The author's advice on D42 and D43 is the same as in version 0.8; what changed is how D42 is put to the founder, and where the design is written down.

| Topic | Version 0.8 | Version 0.9 |
|---|---|---|
| Where the Stage 1 design for the register and for deletion is described | In section 25, while sections 16.12, 16.13, 17.10 and 17.11 still described the version 0.7 design, with notes and a table saying how to read them | In the main sections (7.6, 16.12, 16.13 and 17.10 to 17.12), which describe one design. The version 0.7 designs are in section 26 |
| Decision D42 | A recommendation for one witness, option (b) | Marked unresolved. Three options, A, B and C, each with its consequence and its acceptance criteria. The author's advice is unchanged and is labelled as advice. The letters changed |
| The manual deletion procedure | Eight steps; provider commands generated by the tool and typed by the Owner | Ten steps, each a checked single-step command of the tool; a storage inventory; twelve preflight checks; abort conditions; a lock-first recovery rule; a table of failures; separate safeguards for destroying backup sets |
| Uploads while a lock is lifted | Not addressed | Refused by the API. This is the API's own rule and would not restrain a faulty API |
| What the session credential can do | "Lift any lock in the account" | As documented: also create and delete buckets, and read and write every object. It is treated as able to destroy anything in the account's storage |
| What the lock check's read-only credential can read | "Not settled" | Documented: objects in every bucket of the account. Accepted, and stated as risk 85 |
| Identity of a bucket | Not addressed | No bucket identifier other than the name is documented. Identity is the account ID, the name, the jurisdiction and the creation date together |
| Time needed for a deletion | About fifteen minutes | Thirty minutes are set aside |
| Provider verification | PV-1 to PV-9, as a plan | PV-1 to PV-14, each with expected behaviour, evidence, the meaning of a failure and whether it is safe in staging. All NOT RUN |
| Tests | The version 0.7 tables, with a table in section 25 saying which applied | A Stage 1 checklist in section 17.11 with a status column; MD-1 to MD-21; the deferred tests in section 26.4 |

### 23.10 Statements and recommendations changed in version 1.0

Version 1.0 addresses four review areas. It approves nothing, and "1.0" is a version number only. One decision is new (D46). One recommendation of the author is withdrawn (on D42).

| Topic | Version 0.9 | Version 1.0 |
|---|---|---|
| Where the register witness is kept | In the main Cloudflare account, within the documented reach of the deletion credential. Stated as a risk | Proposed in a separate Cloudflare account under a separate sign-in (decision D46, open). The isolation is expected and untested, and the document does not claim that the register is protected |
| How the API reaches the witness | Through a Workers binding | Through R2's S3 interface, with a key limited to objects in the register bucket |
| Loss of the main Cloudflare account | The witness is lost with it; closed for good | The witness is expected to survive, and the service can reopen after the proof. Loss of the witness account is closed for good |
| Decision D42 | Options A, B and C; the author advised A, then B | Options A, B1, B2 and C, compared on seven questions with a founder decision table. No option is advised. Still unresolved |
| When a permanent deletion is complete | A "completion entry" at the end of the online steps, with a list of what remained | Named statuses. "Fully complete" only when every required copy has been treated and every residual copy has expired. The earlier entry is the event "required copies handled" |
| When the operation lease is released | When the storage steps were verified and recorded | When the phase events for the database, primary storage, cache verification and the local copy are all in force |
| A disconnected or lost removable drive | An open follow-up, "within seven days" | A dated follow-up with reminders that cannot be dismissed; a lost drive is recorded as an untreated copy, and that deletion is never shown as complete |
| Adding a lock rule in the dashboard | "To be tried" | Documented [CF-19]. That the result equals the fixed file is still to be tried |
| The kind of token used for a deletion session | Not specified | An account token of the main account, never a user token |
| Tests and provider items | MD-1 to MD-21; SW-1 to SW-3; PV-1 to PV-14 | MD-1 to MD-27; SW-1 to SW-6; PV-1 to PV-16; a table mapping the procedure to its tests. All NOT RUN |

---

## 24. External references

All references were consulted on **20 November 2026**. Provider documentation and prices change frequently; re-check before relying on any figure.

**Method and its limits.** Pages were read with automated fetch and search tools. A few official pricing pages (Google Cloud Vision, Document AI and Cloud Translation) could not be fetched in full, and their figures were taken from search-result excerpts of those official pages. Azure prices came from Microsoft's retail prices API. Any figure that will be used for budgeting should be confirmed by opening the page.

### 24.1 Cloudflare

| ID | Subject | URL |
|---|---|---|
| CF-1 | Workers limits | https://developers.cloudflare.com/workers/platform/limits/ |
| CF-2 | Workers pricing | https://developers.cloudflare.com/workers/platform/pricing/ |
| CF-3 | Cron Triggers | https://developers.cloudflare.com/workers/configuration/cron-triggers/ |
| CF-4 | Python Workers packages | https://developers.cloudflare.com/workers/languages/python/packages/ |
| CF-5 | Containers general availability | https://developers.cloudflare.com/changelog/post/2026-04-13-containers-sandbox-ga/ |
| CF-6 | Containers pricing | https://developers.cloudflare.com/containers/pricing/ |
| CF-7 | Containers outbound traffic | https://developers.cloudflare.com/containers/platform-details/outbound-traffic/ |
| CF-8 | Queues pricing | https://developers.cloudflare.com/queues/platform/pricing/ |
| CF-9 | Queues limits | https://developers.cloudflare.com/queues/platform/limits/ |
| CF-10 | Hyperdrive pricing | https://developers.cloudflare.com/hyperdrive/platform/pricing/ |
| CF-11 | Hyperdrive limits | https://developers.cloudflare.com/hyperdrive/platform/limits/ |
| CF-12 | Hyperdrive with Neon | https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-database-providers/neon/ |
| CF-13 | Hyperdrive query caching | https://developers.cloudflare.com/hyperdrive/concepts/query-caching/ |
| CF-14 | Hyperdrive with Drizzle ORM | https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-drivers-and-libraries/drizzle-orm/ |
| CF-15 | Hyperdrive with Prisma ORM | https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-drivers-and-libraries/prisma-orm/ |
| CF-16 | Hyperdrive supported features | https://developers.cloudflare.com/hyperdrive/reference/supported-databases-and-features/ |
| CF-17 | R2 pricing | https://developers.cloudflare.com/r2/pricing/ |
| CF-18 | R2 S3 API compatibility | https://developers.cloudflare.com/r2/api/s3/api/ |
| CF-19 | R2 bucket locks | https://developers.cloudflare.com/r2/buckets/bucket-locks/ |
| CF-20 | R2 object lifecycles | https://developers.cloudflare.com/r2/buckets/object-lifecycles/ |
| CF-21 | R2 with boto3 | https://developers.cloudflare.com/r2/examples/aws/boto3/ |
| CF-22 | R2 public buckets | https://developers.cloudflare.com/r2/buckets/public-buckets/ |
| CF-23 | Workers static assets | https://developers.cloudflare.com/workers/static-assets/ |
| CF-24 | Pages (recommendation to start on Workers) | https://developers.cloudflare.com/pages/ |
| CF-25 | Workers Builds limits and pricing | https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/ |
| CF-26 | Zero Trust plans | https://www.cloudflare.com/plans/zero-trust-services/ |
| CF-27 | Validating Access JWTs | https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/ |
| CF-28 | Google as an Access identity provider | https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/google/ |
| CF-29 | Workers rate-limiting binding | https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/ |
| CF-30 | WAF rate-limiting rules | https://developers.cloudflare.com/waf/rate-limiting-rules/ |
| CF-31 | Turnstile plans | https://developers.cloudflare.com/turnstile/plans/ |
| CF-32 | Workers Logs | https://developers.cloudflare.com/workers/observability/logs/workers-logs/ |
| CF-33 | Workers placement | https://developers.cloudflare.com/workers/configuration/placement/ |
| CF-34 | Dedicated egress IPs | https://developers.cloudflare.com/cloudflare-one/traffic-controls/egress-policies/dedicated-egress-ips/ |
| CF-35 | Registrar supported TLDs | https://www.cloudflare.com/tld-policies/ |
| CF-36 | Worker size limit change | https://developers.cloudflare.com/changelog/post/2026-09-04-increased-worker-size-limit/ |
| CF-37 | Workers AI Markdown conversion | https://developers.cloudflare.com/workers-ai/features/markdown-conversion/how-it-works/ |
| CF-38 | R2 limits | https://developers.cloudflare.com/r2/platform/limits/ |
| CF-39 | Workflows pricing | https://developers.cloudflare.com/workflows/reference/pricing/ |
| CF-40 | `workers.dev` routing and Access protection | https://developers.cloudflare.com/workers/configuration/routing/workers-dev/ |
| CF-41 | R2 error codes (locked object) | https://developers.cloudflare.com/r2/api/error-codes/ |
| CF-42 | R2 consistency | https://developers.cloudflare.com/r2/reference/consistency/ |
| CF-43 | R2 deleting objects | https://developers.cloudflare.com/r2/objects/delete-objects/ |
| CF-44 | R2 Workers API reference (binding operations) | https://developers.cloudflare.com/r2/api/workers/workers-api-reference/ |
| CF-45 | R2 API tokens | https://developers.cloudflare.com/r2/api/tokens/ |
| CF-46 | Cache purge methods | https://developers.cloudflare.com/cache/how-to/purge-cache/ |
| CF-47 | Workers Cache API | https://developers.cloudflare.com/workers/runtime-apis/cache/ |
| CF-48 | How the cache works with Workers | https://developers.cloudflare.com/workers/reference/how-the-cache-works/ |
| CF-49 | R2 conditional operations | https://developers.cloudflare.com/r2/api/s3/conditional-operations/ |
| CF-50 | R2 multipart objects (ETag) | https://developers.cloudflare.com/r2/objects/multipart-objects/ |
| CF-51 | R2 durability | https://developers.cloudflare.com/r2/reference/durability/ |
| CF-52 | R2 temporary access credentials | https://developers.cloudflare.com/r2/api/s3/temporary-credentials/ |
| CF-53 | Workers secrets | https://developers.cloudflare.com/workers/configuration/secrets/ |
| CF-54 | Wrangler commands for Workers (`secret`, `deploy`) | https://developers.cloudflare.com/workers/wrangler/commands/workers/ |
| CF-55 | Workers versions and deployments | https://developers.cloudflare.com/workers/configuration/versions-and-deployments/ |
| CF-56 | Workers rollbacks | https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/ |
| CF-57 | Workers scheduled handler | https://developers.cloudflare.com/workers/runtime-apis/handlers/scheduled/ |
| CF-58 | R2 customer-provided encryption keys (SSE-C) | https://developers.cloudflare.com/r2/examples/ssec/ |
| CF-59 | Cloudflare API tokens: restricting and expiry | https://developers.cloudflare.com/fundamentals/api/how-to/restrict-tokens/ |
| CF-60 | Durable Objects: known issues (global uniqueness) | https://developers.cloudflare.com/durable-objects/platform/known-issues/ |
| CF-61 | Durable Objects: rules of Durable Objects (input and output gates) | https://developers.cloudflare.com/durable-objects/best-practices/rules-of-durable-objects/ |
| CF-62 | Durable Objects: lifecycle | https://developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/ |
| CF-63 | Durable Objects: SQLite storage API | https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/ |
| CF-64 | Durable Objects: alarms | https://developers.cloudflare.com/durable-objects/api/alarms/ |
| CF-65 | Durable Objects: code updates | https://developers.cloudflare.com/durable-objects/deployments/durable-objects-code-updates/ |
| CF-66 | Durable Objects: limits | https://developers.cloudflare.com/durable-objects/platform/limits/ |
| CF-67 | Durable Objects: pricing | https://developers.cloudflare.com/durable-objects/platform/pricing/ |
| CF-68 | Queues: delivery guarantees | https://developers.cloudflare.com/queues/reference/delivery-guarantees/ |
| CF-69 | Queues: consumer concurrency | https://developers.cloudflare.com/queues/configuration/consumer-concurrency/ |
| CF-70 | Queues: batching and retries | https://developers.cloudflare.com/queues/configuration/batching-retries/ |
| CF-71 | Queues: limits | https://developers.cloudflare.com/queues/platform/limits/ |
| CF-72 | Cloudflare: creating an account | https://developers.cloudflare.com/fundamentals/setup/account/create-account/ |
| CF-73 | Wrangler commands for R2 | https://developers.cloudflare.com/workers/wrangler/commands/r2/ |
| CF-74 | R2 bucket locks: REST update method | https://developers.cloudflare.com/api/resources/r2/subresources/buckets/subresources/locks/methods/update/ |
| CF-75 | Sending email from a Worker | https://developers.cloudflare.com/email-routing/email-workers/send-email-workers/ |
| CF-76 | R2 buckets: REST "get bucket" method (fields returned) | https://developers.cloudflare.com/api/resources/r2/subresources/buckets/methods/get/ |
| CF-77 | Cloudflare API tokens: creating and verifying a token | https://developers.cloudflare.com/fundamentals/api/get-started/create-token/ |
| CF-78 | Account API tokens: verify method | https://developers.cloudflare.com/api/resources/accounts/subresources/tokens/methods/verify/ |
| CF-79 | Rolling an API token | https://developers.cloudflare.com/fundamentals/api/how-to/roll-token/ |
| CF-80 | Wrangler system environment variables | https://developers.cloudflare.com/workers/wrangler/system-environment-variables/ |
| CF-81 | Wrangler general commands (`whoami`) | https://developers.cloudflare.com/workers/wrangler/commands/general/ |
| CF-82 | Cache: purge by single file | https://developers.cloudflare.com/cache/how-to/purge-cache/purge-by-single-file/ |
| CF-83 | Account API tokens (account-owned tokens) | https://developers.cloudflare.com/fundamentals/api/get-started/account-owned-tokens/ |
| CF-84 | R2 S3 API compatibility (endpoint address) | https://developers.cloudflare.com/r2/api/s3/api/ |
| CF-85 | R2: get started (adding R2 to an account) | https://developers.cloudflare.com/r2/get-started/ |
| CF-86 | Two-factor authentication for a Cloudflare user | https://developers.cloudflare.com/fundamentals/user-profiles/2fa/ |
| CF-87 | Account members and permissions | https://developers.cloudflare.com/fundamentals/manage-members/ |
| CF-88 | Using R2 from Workers (bindings) | https://developers.cloudflare.com/r2/api/workers/workers-api-usage/ |

### 24.2 Database, data access, authentication and search

| ID | Subject | URL |
|---|---|---|
| NEON-1 | Neon pricing | https://neon.com/pricing |
| NEON-2 | Neon plans | https://neon.com/docs/introduction/plans |
| NEON-3 | Neon regions | https://neon.com/docs/introduction/regions |
| NEON-4 | Neon scale to zero | https://neon.com/docs/introduction/scale-to-zero |
| NEON-5 | Neon connection pooling | https://neon.com/docs/connect/connection-pooling |
| NEON-6 | Neon PostgreSQL extensions | https://neon.com/docs/extensions/pg-extensions |
| NEON-7 | Neon with Cloudflare Workers | https://neon.com/docs/guides/cloudflare-workers |
| NEON-8 | Neon with Prisma | https://neon.com/docs/guides/prisma |
| NEON-9 | Neon Lakebase Search | https://neon.com/docs/ai/lakebase-search |
| PG-1 | PostgreSQL text-search dictionaries | https://www.postgresql.org/docs/current/textsearch-dictionaries.html |
| PG-2 | Snowball stemming algorithms | https://snowballstem.org/algorithms/ |
| PG-3 | `pg_dump` reference | https://www.postgresql.org/docs/current/app-pgdump.html |
| PG-4 | `pg_restore` reference | https://www.postgresql.org/docs/current/app-pgrestore.html |
| PG-5 | SQL dump (backup and restore chapter) | https://www.postgresql.org/docs/current/backup-dump.html |
| PG-6 | Predefined roles (`pg_read_all_data`) | https://www.postgresql.org/docs/current/predefined-roles.html |
| PG-7 | `ALTER DEFAULT PRIVILEGES` | https://www.postgresql.org/docs/current/sql-alterdefaultprivileges.html |
| PG-8 | Privileges (default `EXECUTE` to `PUBLIC`) | https://www.postgresql.org/docs/current/ddl-priv.html |
| PG-9 | `LOCK` (`ACCESS SHARE` with `SELECT`) | https://www.postgresql.org/docs/current/sql-lock.html |
| PG-10 | Sequence functions (`pg_get_sequence_data`) | https://www.postgresql.org/docs/current/functions-sequence.html |
| PG-11 | `CREATE FUNCTION` (revoking `EXECUTE`) | https://www.postgresql.org/docs/current/sql-createfunction.html |
| PG-12 | `pg_dump` source (transaction mode) | https://raw.githubusercontent.com/postgres/postgres/master/src/bin/pg_dump/pg_dump.c |
| PG-13 | `pg_dumpall` reference | https://www.postgresql.org/docs/current/app-pg-dumpall.html |
| NEON-10 | Neon backups with `pg_dump` | https://neon.com/docs/manage/backup-pg-dump |
| NEON-11 | Neon roles (`neon_superuser`) | https://neon.com/docs/manage/roles |
| NEON-12 | Neon instant restore | https://neon.com/docs/introduction/branch-restore |
| NEON-13 | Neon migration guide (`ALTER OWNER`, `pg_dumpall`, `pg_dump -C`) | https://neon.com/docs/import/migrate-from-postgres |
| NEON-14 | Neon secure connections | https://neon.com/docs/connect/connect-securely |
| NEON-15 | Neon IP Allow | https://neon.com/docs/introduction/ip-allow |
| NEON-16 | Neon PostgreSQL version policy | https://neon.com/docs/postgresql/postgres-version-policy |
| NEON-17 | Neon export guide (internal default privileges) | https://neon.com/docs/guides/export-neon-postgres-compatible |
| NEON-18 | Neon databases (ownership workaround) | https://neon.com/docs/manage/databases |
| NEON-19 | Neon history window | https://neon.com/docs/introduction/history-window |
| NEON-20 | Neon branching | https://neon.com/docs/introduction/branching |
| NEON-21 | Neon managing branches | https://neon.com/docs/manage/branches |
| NEON-22 | Neon API keys | https://neon.com/docs/manage/api-keys |
| NEON-23 | Neon compatibility (session settings) | https://neon.com/docs/reference/compatibility |
| NEON-24 | Neon computes (restarts) | https://neon.com/docs/manage/computes |
| NEON-25 | Neon operations | https://neon.com/docs/manage/operations |
| PG-14 | Snapshot synchronisation functions (`pg_export_snapshot`) | https://www.postgresql.org/docs/current/functions-admin.html |
| PG-15 | `SET TRANSACTION` (importing a snapshot) | https://www.postgresql.org/docs/current/sql-set-transaction.html |
| PG-16 | Transaction isolation (concurrent updates under Read Committed) | https://www.postgresql.org/docs/current/transaction-iso.html |
| PG-17 | Explicit locking (advisory locks) | https://www.postgresql.org/docs/current/explicit-locking.html |
| PG-18 | `COPY` (text format) | https://www.postgresql.org/docs/current/sql-copy.html |
| PG-19 | Client connection defaults (`default_transaction_read_only`) | https://www.postgresql.org/docs/current/runtime-config-client.html |
| PG-20 | `pg_restore` archive listing in the PostgreSQL source | https://raw.githubusercontent.com/postgres/postgres/master/src/bin/pg_dump/pg_backup_archiver.c |
| PG-21 | PostgreSQL 12 release notes (`-f -` for standard output) | https://www.postgresql.org/docs/release/12.0/ |
| PG-22 | System information functions (`has_table_privilege`) | https://www.postgresql.org/docs/current/functions-info.html |
| PG-23 | `information_schema.tables` | https://www.postgresql.org/docs/current/infoschema-tables.html |
| PG-24 | `UPDATE` (the `RETURNING` clause) | https://www.postgresql.org/docs/current/sql-update.html |
| ORM-1 | Prisma npm distribution tags | https://registry.npmjs.org/-/package/prisma/dist-tags |
| ORM-2 | Prisma v8 release status | https://www.prisma.io/docs/orm/v8/release-status |
| ORM-3 | Upgrading to Prisma 7 | https://www.prisma.io/docs/orm/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-7 |
| ORM-4 | Prisma on Cloudflare Workers | https://www.prisma.io/docs/orm/prisma-client/deployment/edge/deploy-to-cloudflare |
| ORM-5 | Drizzle ORM releases | https://github.com/drizzle-team/drizzle-orm/releases |
| ORM-6 | Drizzle with Neon | https://orm.drizzle.team/docs/connect-neon |
| SUPA-1 | Supabase pricing | https://supabase.com/pricing |
| SUPA-2 | Supabase regions | https://supabase.com/docs/guides/platform/regions |
| AUTH-1 | Better Auth with Hono | https://better-auth.com/docs/integrations/hono |
| AUTH-2 | Better Auth on Cloudflare | https://better-auth.com/docs/guides/cloudflare |
| AUTH-3 | Better Auth with Expo | https://better-auth.com/docs/integrations/expo |
| AUTH-4 | Firebase pricing | https://firebase.google.com/pricing |
| AUTH-5 | Identity Platform pricing | https://cloud.google.com/identity-platform/pricing |
| AUTH-6 | Better Auth repository and licence | https://github.com/better-auth/better-auth |
| SRCH-1 | Meilisearch pricing | https://www.meilisearch.com/pricing |
| SRCH-2 | Typesense Cloud pricing example | https://typesense.org/typesense-vs-meilisearch/ |

### 24.3 Document processing, OCR and AI

| ID | Subject | URL |
|---|---|---|
| PDF-1 | PyMuPDF package and licence | https://pypi.org/project/PyMuPDF/ |
| PDF-2 | Artifex licensing | https://artifex.com/licensing |
| PDF-3 | PyMuPDF on Pyodide | https://pymupdf.readthedocs.io/en/latest/pyodide.html |
| PDF-4 | pypdfium2 | https://pypi.org/project/pypdfium2/ |
| PDF-5 | pypdf | https://pypi.org/project/pypdf/ |
| PDF-6 | pdfplumber | https://pypi.org/project/pdfplumber/ |
| PDF-7 | py-pdf benchmarks (third party) | https://github.com/py-pdf/benchmarks |
| PDF-8 | PyMuPDF discussion on garbled text extraction | https://github.com/pymupdf/PyMuPDF/discussions/3801 |
| PDF-9 | Article on legacy Hindi fonts in PDFs (secondary source) | https://digitalorientalist.com/2025/12/02/why-extracting-hindi-text-from-pdfs-is-so-much-harder-than-english-and-how-you-can-do-it/ |
| OCR-1 | Tesseract repository and releases | https://github.com/tesseract-ocr/tesseract |
| OCR-2 | Tesseract data files by version | https://tesseract-ocr.github.io/tessdoc/Data-Files-in-different-versions.html |
| OCR-3 | Tesseract data files | https://tesseract-ocr.github.io/tessdoc/Data-Files.html |
| OCR-4 | Tesseract 4.0 accuracy and performance | https://tesseract-ocr.github.io/tessdoc/tess4/4.0-Accuracy-and-Performance.html |
| OCR-5 | Google Cloud Vision pricing | https://cloud.google.com/vision/pricing |
| OCR-6 | Google Cloud Vision languages | https://docs.cloud.google.com/vision/docs/languages |
| OCR-7 | Google Document AI pricing | https://cloud.google.com/document-ai/pricing |
| OCR-8 | Azure Document Intelligence OCR languages | https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/language-support/ocr |
| OCR-9 | AWS Textract best practices (languages) | https://docs.aws.amazon.com/textract/latest/dg/textract-best-practices.html |
| OCR-10 | PaddleOCR PP-OCRv5 languages | https://www.paddleocr.ai/latest/en/version3.x/algorithm/PP-OCRv5/PP-OCRv5_multi_languages.html |
| OCR-11 | Surya repository and licence | https://github.com/datalab-to/surya |
| OCR-12 | EasyOCR | https://github.com/JaidedAI/EasyOCR |
| AI-1 | Gemini API pricing | https://aistudio.google.com/docs/pricing |
| AI-2 | Gemini models | https://aistudio.google.com/docs/models |
| AI-3 | Gemini document processing | https://aistudio.google.com/docs/document-processing |
| AI-4 | Gemini structured output | https://aistudio.google.com/docs/structured-output |
| AI-5 | Gemini rate limits | https://aistudio.google.com/docs/rate-limits |
| AI-6 | Gemini API terms | https://aistudio.google.com/docs/terms |
| AI-7 | Gemini available regions | https://aistudio.google.com/docs/available-regions |
| AI-8 | Gemini deprecations | https://aistudio.google.com/docs/deprecations |
| AI-9 | Gemini batch API | https://aistudio.google.com/docs/batch-api |
| AI-10 | Google Cloud Translation pricing | https://cloud.google.com/products/translate/pricing |
| AI-11 | AI4Bharat IndicTrans2 | https://github.com/AI4Bharat/IndicTrans2 |
| AI-12 | Bhashini API documentation | https://bhashini.gitbook.io/bhashini-apis |
| SEC-1 | OWASP File Upload Cheat Sheet | https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html |
| SEC-2 | ClamAV documentation | https://docs.clamav.net/ |
| SEC-3 | VirusTotal public versus premium API | https://docs.virustotal.com/reference/public-vs-premium-api |

### 24.4 Hosting and operations

| ID | Subject | URL |
|---|---|---|
| GCP-1 | Cloud Run pricing and free tier | https://cloud.google.com/run/pricing |
| GCP-2 | Cloud Run quotas | https://docs.cloud.google.com/run/quotas |
| GCP-3 | Running Cloud Run jobs on a schedule | https://docs.cloud.google.com/run/docs/execute/jobs-on-schedule |
| GCP-4 | Cloud Scheduler pricing | https://cloud.google.com/scheduler/pricing |
| GCP-5 | Artifact Registry pricing | https://cloud.google.com/artifact-registry/pricing |
| GCP-6 | Google Cloud free features | https://docs.cloud.google.com/free/docs/free-cloud-features |
| GCP-7 | Google Cloud budgets | https://docs.cloud.google.com/billing/docs/how-to/budgets |
| GCP-8 | Google Cloud network pricing | https://cloud.google.com/vpc/network-pricing |
| GCP-9 | Google Cloud Storage pricing | https://cloud.google.com/storage/pricing |
| GCP-10 | Cloud Run jobs: task timeout | https://docs.cloud.google.com/run/docs/configuring/task-timeout |
| GCP-11 | Cloud Run jobs: executing and cancelling | https://docs.cloud.google.com/run/docs/execute/jobs |
| GH-1 | GitHub Actions billing | https://docs.github.com/en/billing/concepts/product-billing/github-actions |
| GH-2 | GitHub-hosted runners | https://docs.github.com/en/actions/reference/runners/github-hosted-runners |
| GH-3 | Workflow trigger events (`schedule`) | https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows |
| GH-4 | GitHub terms for additional products | https://docs.github.com/en/site-policy/github-terms/github-terms-for-additional-products-and-features |
| GH-5 | GitHub Actions limits | https://docs.github.com/en/actions/reference/limits |
| HOST-1 | Hetzner Cloud pricing | https://www.hetzner.com/cloud/regular-performance/ |
| HOST-2 | DigitalOcean Droplet pricing | https://www.digitalocean.com/pricing/droplets |
| HOST-3 | DigitalOcean taxes | https://docs.digitalocean.com/platform/billing/taxes/ |
| HOST-4 | AWS Lightsail pricing | https://aws.amazon.com/lightsail/pricing/ |
| HOST-5 | Oracle Cloud Always Free resources | https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm |
| HOST-6 | Fly.io pricing and regions | https://docs.fly.io/about/pricing |
| HOST-7 | Render pricing | https://render.com/pricing |
| HOST-8 | Railway pricing | https://railway.com/pricing |
| HOST-9 | AWS Lambda limits | https://docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.html |
| OPS-1 | Sentry pricing | https://sentry.io/pricing/ |
| OPS-2 | Healthchecks.io pricing | https://healthchecks.io/pricing/ |
| OPS-3 | UptimeRobot pricing | https://uptimerobot.com/pricing/ |
| OPS-4 | Better Stack pricing | https://betterstack.com/pricing |
| OPS-5 | Backblaze B2 pricing | https://www.backblaze.com/cloud-storage/pricing |
| OPS-6 | `.in` domain price (indicative) | https://porkbun.com/tld/in |
| OPS-7 | `.in` domain price in INR (indicative) | https://www.hostinger.com/in/tld/in-domain |
| OPS-8 | `.com` domain price (indicative) | https://porkbun.com/tld/com |
| OPS-9 | Backblaze B2 file versions (hiding a file) | https://www.backblaze.com/docs/cloud-storage-file-versions |
| OPS-10 | Backblaze B2 files (deleting a version) | https://www.backblaze.com/docs/cloud-storage-files |
| OPS-11 | Backblaze B2 object lock | https://www.backblaze.com/docs/cloud-storage-object-lock |
| OPS-12 | Backblaze B2 S3-compatible `PutObject` | https://www.backblaze.com/apidocs/s3-put-object |
| OPS-13 | Backblaze B2 `b2_upload_file` | https://www.backblaze.com/apidocs/b2-upload-file |
| OPS-14 | Backblaze B2 `b2_delete_key` | https://www.backblaze.com/apidocs/b2-delete-key |
| OPS-15 | Backblaze B2 `b2_authorize_account` | https://www.backblaze.com/apidocs/b2-authorize-account |
| OPS-16 | Backblaze B2 `b2_create_key` | https://www.backblaze.com/apidocs/b2-create-key |
| OPS-17 | Backblaze B2 `b2_list_file_versions` | https://www.backblaze.com/apidocs/b2-list-file-versions |
| OPS-18 | Backblaze B2: enabling Object Lock and default retention | https://www.backblaze.com/docs/cloud-storage-enable-object-lock-with-the-native-api |
| OPS-19 | Backblaze B2 transaction pricing | https://www.backblaze.com/cloud-storage/transaction-pricing |
| OPS-20 | Backblaze B2 `b2_delete_file_version` | https://www.backblaze.com/apidocs/b2-delete-file-version |
| OPS-21 | Backblaze B2 `b2_hide_file` | https://www.backblaze.com/apidocs/b2-hide-file |
| OPS-22 | Backblaze B2 resiliency, durability and availability | https://www.backblaze.com/docs/cloud-storage-resiliency-durability-and-availability |
| OPS-23 | Backblaze B2 application keys | https://www.backblaze.com/docs/cloud-storage-application-keys |
| OPS-24 | Backblaze B2: uploading with the native API | https://www.backblaze.com/docs/cloud-storage-upload-files-with-the-native-api |

### 24.5 Android, Expo, Firebase and Google Play

| ID | Subject | URL |
|---|---|---|
| EXPO-1 | Expo SDK 58 release | https://expo.dev/changelog/sdk-58 |
| EXPO-2 | New Architecture | https://docs.expo.dev/guides/new-architecture/ |
| EXPO-3 | Expo workflow overview (Expo Go and development builds) | https://docs.expo.dev/workflow/overview/ |
| EXPO-4 | `expo-notifications` | https://docs.expo.dev/versions/latest/sdk/notifications/ |
| EXPO-5 | Expo pricing | https://expo.dev/pricing |
| EXPO-6 | Local builds | https://docs.expo.dev/build-reference/local-builds/ |
| EXPO-7 | Local app production builds | https://docs.expo.dev/guides/local-app-production/ |
| EXPO-8 | Push notifications FAQ | https://docs.expo.dev/push-notifications/faq/ |
| EXPO-9 | Sending notifications with FCM directly | https://docs.expo.dev/push-notifications/sending-notifications-custom/ |
| EXPO-10 | FCM credentials | https://docs.expo.dev/push-notifications/fcm-credentials/ |
| EXPO-11 | `expo-sqlite` | https://docs.expo.dev/versions/latest/sdk/sqlite/ |
| EXPO-12 | `expo-secure-store` | https://docs.expo.dev/versions/latest/sdk/securestore/ |
| EXPO-13 | `expo-file-system` | https://docs.expo.dev/versions/latest/sdk/filesystem/ |
| EXPO-14 | `expo-localization` | https://docs.expo.dev/versions/latest/sdk/localization/ |
| EXPO-15 | Localisation guide | https://docs.expo.dev/guides/localization/ |
| EXPO-16 | Fonts | https://docs.expo.dev/develop/user-interface/fonts/ |
| EXPO-17 | Expo Router | https://docs.expo.dev/router/introduction/ |
| EXPO-18 | `react-native-mmkv` | https://github.com/mrousavy/react-native-mmkv |
| FCM-1 | Firebase pricing (FCM is no-cost) | https://firebase.google.com/pricing |
| FCM-2 | FCM throttling and quotas | https://firebase.google.com/docs/cloud-messaging/throttling-and-quotas |
| FCM-3 | FCM topic messaging | https://firebase.google.com/docs/cloud-messaging/topic-messaging |
| FCM-4 | FCM topic subscription management | https://firebase.google.com/docs/cloud-messaging/manage-topic-subscriptions |
| FCM-5 | FCM error codes and payload limits | https://firebase.google.com/docs/cloud-messaging/error-codes |
| FCM-6 | FCM managing topics (client and server) | https://firebase.google.com/docs/cloud-messaging/manage-topics |
| FCM-7 | `FirebaseMessaging` Android reference | https://firebase.google.com/docs/reference/android/com/google/firebase/messaging/FirebaseMessaging |
| FCM-8 | FCM Android get started (automatic initialisation) | https://firebase.google.com/docs/cloud-messaging/android/get-started |
| FCM-9 | FCM HTTP v1 error codes | https://firebase.google.com/docs/reference/fcm/rest/v1/ErrorCode |
| FCM-10 | FCM managing registration tokens (staleness) | https://firebase.google.com/docs/cloud-messaging/manage-tokens |
| FCM-11 | FCM message lifespan (`ttl`) | https://firebase.google.com/docs/cloud-messaging/customize-messages/setting-message-lifespan |
| FCM-12 | FCM collapsible message types | https://firebase.google.com/docs/cloud-messaging/customize-messages/collapsible-message-types |
| FCM-13 | Firebase Android release notes (token calls deprecated) | https://firebase.google.com/support/release-notes/android |
| FCM-14 | Instance ID server reference (removal date) | https://developers.google.com/instance-id/reference/server |
| FCM-15 | FCM HTTP v1 message reference (`tag`) | https://firebase.google.com/docs/reference/fcm/rest/v1/projects.messages |
| EXPO-19 | `expo-notifications` changelog | https://raw.githubusercontent.com/expo/expo/main/packages/expo-notifications/CHANGELOG.md |
| EXPO-20 | `expo-notifications` topic subscription source (SDK 58) | https://raw.githubusercontent.com/expo/expo/sdk-58/packages/expo-notifications/android/src/main/java/expo/modules/notifications/topics/TopicSubscriptionModule.kt |
| EXPO-21 | `expo-notifications` push token source (SDK 58) | https://raw.githubusercontent.com/expo/expo/sdk-58/packages/expo-notifications/android/src/main/java/expo/modules/notifications/tokens/PushTokenModule.kt |
| EXPO-22 | Expo app configuration reference | https://docs.expo.dev/versions/latest/config/app/ |
| EXPO-23 | Expo Google Services config plugin source (SDK 58) | https://raw.githubusercontent.com/expo/expo/sdk-58/packages/@expo/config-plugins/src/android/GoogleServices.ts |
| EXPO-24 | `expo-notifications` Android manifest (SDK 58) | https://raw.githubusercontent.com/expo/expo/sdk-58/packages/expo-notifications/android/src/main/AndroidManifest.xml |
| EXPO-25 | Expo pull request on messaging-service priority | https://github.com/expo/expo/pull/33666 |
| EXPO-26 | `expo-notifications` Android build file (SDK 58, Firebase version) | https://raw.githubusercontent.com/expo/expo/sdk-58/packages/expo-notifications/android/build.gradle |
| RNFB-1 | React Native Firebase documentation | https://rnfirebase.io/ |
| RNFB-2 | React Native Firebase issue on manifest conflict with `expo-notifications` | https://github.com/invertase/react-native-firebase/issues/8165 |
| AND-1 | Android notification runtime permission | https://developer.android.com/develop/ui/views/notifications/notification-permission |
| AND-2 | Android 14 exact-alarm change | https://developer.android.com/about/versions/14/changes/schedule-exact-alarms |
| AND-3 | Scheduling alarms | https://developer.android.com/develop/background-work/services/alarms/schedule |
| AND-4 | 16 KB page sizes | https://developer.android.com/guide/practices/page-sizes |
| PLAY-1 | Play Console registration fee | https://support.google.com/googleplay/android-developer/answer/6112435 |
| PLAY-2 | Testing requirement for new personal accounts | https://support.google.com/googleplay/android-developer/answer/14151465 |
| PLAY-3 | Developer identity verification | https://support.google.com/googleplay/android-developer/answer/10841920 |
| PLAY-4 | Target API level requirement | https://support.google.com/googleplay/android-developer/answer/11926878 |
| PLAY-5 | Government information policy | https://support.google.com/googleplay/android-developer/answer/9514050 |
| PLAY-6 | Misleading Claims policy | https://support.google.com/googleplay/android-developer/answer/9888077 |
| PLAY-7 | Data safety form | https://support.google.com/googleplay/android-developer/answer/10787469 |
| PLAY-8 | Account deletion requirement | https://support.google.com/googleplay/android-developer/answer/13327111 |
| PLAY-9 | Exact alarm permission policy | https://support.google.com/googleplay/android-developer/answer/13161072 |
| PLAY-10 | Android developer verification | https://support.google.com/android-developer-console/answer/16561738 |

### 24.6 Indian law and regulation

| ID | Subject | URL |
|---|---|---|
| LAW-1 | Digital Personal Data Protection Rules, 2025 (Gazette notification) | https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf |
| LAW-2 | PIB release on notification of the Rules | https://www.pib.gov.in/PressReleasePage.aspx?PRID=2190655 |
| LAW-3 | PIB release on obligations under the Rules | https://www.pib.gov.in/PressReleasePage.aspx?PRID=2190014 |
| LAW-4 | TRAI advice to SMS senders | https://trai.gov.in/advice-to-senders |
| LAW-5 | WhatsApp Business Platform pricing | https://developers.facebook.com/docs/whatsapp/pricing |
| LAW-6 | Copyright Act, 1957 (section 52) | https://copyright.gov.in/Documents/CopyrightRules1957.pdf |
| LAW-7 | Government Open Data License – India | https://www.data.gov.in/sites/default/files/Gazette_Notification_OGDL.pdf |

### 24.7 Items that could not be verified

These points were looked for and not confirmed on a primary source. They are treated as assumptions in this document.

| Item | Why it matters |
|---|---|
| Gemini free-tier request limits per model | Decides whether production drafting can run on the free tier |
| Whether Indian government sites accept requests from Google Cloud's Mumbai address range | Decides processor hosting (D3) |
| Tesseract accuracy and memory use for Bengali and Hindi scans | Decides the OCR strategy (D9) |
| How common legacy-font PDFs are among West Bengal sources | Decides how much OCR is needed |
| A vendor-neutral bundle-size comparison of Drizzle and Prisma on Workers | Supports, but is not essential to, D2 |
| Whether Play policy requires the non-affiliation disclaimer inside the app as well as in the listing | The design includes it in both places regardless |
| Neon's minimum compute size, and Neon and R2 encryption-at-rest details | Used in the compute-hours estimate and section 16.7 |
| Tax treatment of foreign cloud invoices for an Indian individual or entity | Affects the real cost of every paid plan |
| Reported proposals to shorten the data-protection Rules' commencement period | Would bring compliance dates forward |
| Android system font coverage for Bengali and Devanagari across manufacturers | Decides whether embedding fonts is strictly necessary |
| Cloudflare Registrar and Indian-registrar `.com` prices in rupees | Minor |

Added in version 0.2. These were not researched; they are assumptions or items to test.

| Item | Why it matters |
|---|---|
| How PostgreSQL on Neon and SQLite on Android tokenise Bengali text, and whether `pg_trgm` produces trigrams for it under the database's locale | Could change the search design (section 5.16) |
| That the publish function, column-level privileges and triggers behave as designed when called through Hyperdrive | Central to section 14.3 |
| Whether Android device backup restores the app's local database (secure storage is documented as excluded) | Decides what a reinstall loses (section 10.10) |
| Whether a build with no Firebase configuration compiles and runs local reminders correctly. The library's source suggests so; no documentation says so | Decides whether Stage 1 is truly free of Firebase (sections 7.5 and 8.11) |
| Whether the Workers Free plan is sufficient for the Stage 1 read API | Decides the Stage 1 fixed cost |
| Whether a Worker can reliably serve the last cached response when the database is unreachable | A proposed mitigation in section 17.9 |
| Which providers charge Indian GST, the card currency markup, and whether recurring international charges succeed | The 25 % allowance in section 18.6 is a placeholder |
| The actual terms of use and copyright policy of each West Bengal and central source | Each domain's reuse level (section 13.6) |
| Provider encryption at rest for Neon, R2 and any second backup provider | Backups are encrypted before upload regardless |

Added in version 0.3. These were looked for in the documentation and not confirmed, or can only be settled on a real system.

| Item | Why it matters |
|---|---|
| Whether `pg_dump` runs cleanly for a role whose transactions default to read-only | An optional extra guard on the `backup` role (section 17.8) |
| Whether `pg_dump` stops or continues when it cannot read one table or sequence | The pre-dump privilege check exists because of this |
| Whether a dump made by a non-owner carries column-level privileges, default privileges and the `SECURITY DEFINER` attribute | Checked in step 7 of the restore procedure |
| Whether a restore run as the migration role on Neon completes without ownership statements, which Neon-internal entries must be excluded, and whether that role can create the needed extensions | The restore procedure has been reasoned through, not run |
| Whether roles and passwords are preserved by Neon's instant restore | Section 17.9 |
| Whether Neon supports `SECURITY DEFINER` functions, triggers and column-level privileges without restriction. Its documentation neither lists them as unsupported nor confirms them | Central to section 14.3 |
| Whether a registration token can be created on demand, and a topic subscribed, while FCM automatic initialisation is disabled | Decision D26 |
| Whether a token can be obtained or a topic subscribed before the Android notification permission is granted | The app asks for the permission first in any case |
| Topic delivery delay, and delivery under battery saving, on the phones the audience uses | Sets the wording used in the app |
| Whether Cloud Scheduler can start a Cloud Run Job execution while an earlier one is still running, and the exact job settings that prevent parallel tasks | The run lease covers it either way (section 13.7) |
| That one conditional `UPDATE` on a row lets only one of two competing workers succeed, on Neon, under the processor's connection settings | The basis of the host lease; first of the five tests in section 13.7 |

Added in version 0.4. These were looked for in the documentation and not confirmed, or are assumptions that only operation can settle.

| Item | Why it matters |
|---|---|
| Whether a snapshot exported on one direct Neon connection can be used by `pg_dump` on another, and whether Neon's five-minute idle-in-transaction limit can be overridden for a session | Decides whether backup method B is usable at all. The standard method does not depend on it (section 17.8) |
| That `pg_restore` extracts one table's rows from a real archive of this schema as documented, quickly enough to use on every run | The basis of the standard backup method; case 1 of the acceptance test |
| Whether a cache purge reaches responses stored through the Workers Cache API, and how fast | The takedown time bound in section 16.12 is the cache lifetime for this reason |
| That an R2 lock rule can be removed and restored at any time by the account owner. The documentation implies it and describes no compliance mode, but does not say so in one sentence | Step 4 of permanent deletion |
| Whether deleted bytes persist inside R2, Neon or a backup provider after deletion, and when Neon physically removes history outside its window | Limits what can be promised to a requester |
| Whether a project-scoped Neon API key can create and delete branches | Only relevant to optional backup method C |
| That a Cloud Run Job's disk is discarded at the end of each run | The retention schedule's entry for temporary files |
| Every operating figure in section 14.8: minutes per notice, minutes per recheck, hours available, and the limits derived from them | Assumptions, to be replaced by four weeks of measurement |
| Whether the verification matrix in section 14.7 fits real notices in each category | To be tried before the schema is fixed |
| How well an automated pre-screen finds personal data in Bengali, Hindi and English documents | It is an aid only; the human check is the control |
| What Indian data-protection law requires about erasure from backups, and how quickly | Part of the legal review (D14) |

Added in version 0.5. These were looked for in the documentation and not confirmed, or can only be settled by running something.

| Item | Why it matters |
|---|---|
| That a single conditional `UPDATE` on the lease row lets exactly one of two simultaneous callers succeed. The documented behaviour implies it; the documentation does not call it a lock | The basis of section 17.10; first of its six tests |
| Whether a read-only transaction blocks a write made inside a `SECURITY DEFINER` function, and that a session may override the role's read-only default | Decides how the `backup` role calls the lease functions |
| The exact form of `pg_restore`'s data script (the `COPY ... FROM stdin;` header line) and of a `TABLE DATA` line in its listing | The manifest procedure parses both; step P1 of the prototype test |
| The exit status of `pg_dump` and `pg_restore`, and what either does with a truncated or corrupt archive. Neither reference page documents this | Exit status is therefore never the only check |
| That the system catalogue is readable by an unprivileged role | The privilege pre-check depends on it |
| What the Workers storage interface returns when a write is refused by a bucket lock (the error is documented for the S3 interface only), and whether the S3 interface returns a stored SHA-256 checksum | Decide how the register worker and the object checks are written |
| That the recovery hold survives every kind of database restore, and that the register check detects a database that has gone back in time. (Version 0.6 keeps the hold as a Worker secret, not in the status bucket) | The fail-closed rule of section 16.13 rests on it; tests RD-4, RD-9 and RD-10 |
| That the scheduled handler fits within 10 ms of CPU on the Free plan | Decides whether Stage 1 needs the Paid plan |
| Whether the founder can verify Bengali, Hindi and English | Part of decision D36 |
| How well the automated consistency check finds numbers and dates in Bengali and Devanagari numerals | It is an aid only; the language checklist is the control |
| Every time figure for three-language verification in section 14.8 | Assumptions, to be measured |

Added in version 0.6. These were looked for in the documentation and not confirmed, or can only be settled by running something.

| Item | Why it matters |
|---|---|
| Whether a create-only write is refused through the Workers storage interface as it is through the S3 interface. The reference accepts conditional headers but shows no create-only example | One event per sequence number, and the refusal of an upload to a key that holds a deletion marker, rest on it; items PV-1 and PV-2 of section 17.12; tests RD-8 and MD-6 |
| Whether a bucket lock refuses an overwrite or a deletion made through the Workers interface, and what the call returns | The same; test RD-8 |
| How long a changed Worker secret takes to reach every location. The documentation says only that deployment changes take time | Decides how fast the public-access switch and the emergency withhold list take effect; tests RD-10 and RD-11 |
| Whether a rollback or a gradual deployment of a Worker brings back the secret values of an earlier version. A version is said to capture bindings, and a secret is a binding; the rollback page does not mention secrets | Whether the public-access switch and the emergency withhold list survive a rollback; test RD-10; risk 68 |
| That R2 reports for each object the time it was stored, and that this is the time of the original write and cannot be set by the writer | Recognising a refilled register bucket (section 16.13); test RD-5 |
| That a running Worker has no means of changing its own secrets. Nothing documented allows it; nothing states that it is impossible | The claim that no application process can open the switch |
| Which account permission is needed to edit a Worker's secrets. Not stated on the pages read | Decides what a deployment credential could do |
| Whether Backblaze B2 refuses an upload to an existing name under any condition. No conditional write is documented for either interface | Decision D41; test FN-4 |
| How quickly deleting an R2 token or a B2 key takes effect, and whether tokens already issued stop working | Why credential revocation is not relied on in section 17.10 |
| The minimum and maximum lifetime of R2 temporary credentials. Not stated on the page read | Only if that option is taken up later |
| How Cloud Run stops a task at its timeout (signal and grace period). Documented only for another case | The exclusion step of section 17.10 |
| That exclusive file creation behaves as expected on the file systems used for the second-copy folder and the removable drive | Mechanism M3 on local storage; test FN-4 |
| That an operating-system lock is released when its process ends and is held while the process is suspended, on the founder's operating system | Mechanism M4; test FN-5 |
| That replacing an object in R2 leaves no earlier version retrievable. Bucket versioning is listed as not implemented; nothing states what happens to replaced bytes | The deletion marker of section 16.12 |
| Every threshold new in this version: three attempts, 15 minutes, 20 minutes, 48 hours, the three-hour maximum life of a backup lease, the token margin of 1,000, the one-minute reading of the gate row, the one-hour wait before reopening, the 24-hour alert for installation deletions | Assumptions, to be measured or set by the founder |


Added in version 0.7. These were looked for in the documentation and not confirmed, or can only be settled by running something.

| Item | Why it matters |
|---|---|
| What happens to a Worker invocation started by a Cron Trigger when it reaches its 15-minute duration limit. The limit is documented; its enforcement is not described | The deferred executor design only (section 26.2) |
| Whether two scheduled invocations of one Worker can overlap, and whether a scheduled event runs exactly once | The register check and the lock check, which must be safe if a run is repeated or missed; item PV-12 |
| Whether a lock configuration can be updated conditionally. Nothing was found | Why the lock change cannot be fenced at R2 (section 25.3); item PV-5 |
| That the permission to edit bucket configuration cannot be limited to one bucket. The object permissions can be; this one is described as account-wide | The session credential of a deletion reaches every bucket, the register bucket included; item PV-10; risk 83 |
| That the Workers binding offers no operation on bucket configuration. Only object operations are listed | The claim that the API Worker cannot change a lock |
| At Backblaze B2: that a key may hold write without delete; that the earliest version of a name is unchanged and reliably identified by its upload time; that a successful upload is durable and can be read at once; the maximum retention period under Object Lock | A second witness at that provider, if option B2 of decision D42 is chosen (section 26.3); decision D41 |
| That the calls the second witness needs are free of charge at the volumes expected, and stay so | The cost stated for decision D42 |
| That the time at which a provider says an object was stored cannot be set by the writer. At B2 a custom upload time exists as a feature that support must enable | Condition 1 of the completeness proof |
| How R2 treats a read of an encrypted object without its key. Considered only as an alternative, not adopted | Not relied on |
| Every threshold new in this version: the 30-minute executor lease and the five-minute executor interval (both now part of the deferred design, section 26.2), the one-hour limits, the 24-hour and one-hour delays before a deletion, the yearly retention task | Assumptions, to be measured or set by the founder |


The provider claims that still need verification are collected, with the evidence each needs, in section 17.12.

Added in version 0.9. These were looked for on the pages read on 21 November 2026 and were not stated there: how soon a deleted or rolled API token stops working; any call that lists the permissions of the token in use; the content of the output of the provider client's "who am I" command; whether the command that sets a lock from a file replaces the whole configuration; whether the provider client's object commands act on the remote bucket by default; any guarantee against a missed, delayed or repeated scheduled run; whether a purge by URL reaches every entry stored through the Workers Cache API; any bucket identifier other than the name; and whether a bucket lock applies to requests made through a Workers binding. Each has a verification item in section 17.12.

Added in version 1.0. These were looked for on the pages read on 21 November 2026 and were not stated there: that a token of one Cloudflare account is refused by another account; whether a user token can cover several accounts; whether one sign-in opens the dashboard of every account its user belongs to; whether an object-level key can delete an object when no lock applies, or change a lock; whether a binding can name a bucket in another account; whether a person may hold a second account under a second sign-in; what happens to an account that is seldom used; what recovery exists if the only administrator of an account loses access; and whether adding R2 to an account needs a payment method. Section 25.9 says where each matters, and items PV-15 and PV-16 cover those that can be tried.

---

## 25. Decision analysis: the stale executor (D43, D45) and the register witnesses (D42)

**Status: proposed.** This section records the analysis behind three decisions. It was added in version 0.8 as a review. In version 0.9 the design it recommended was written into the main sections (7.6, 16.12, 16.13 and 17.10 to 17.12), and this section keeps the comparisons and the reasoning. It describes no design that those sections do not describe, and it approves nothing. Section 25.9, added in version 1.0, is the analysis behind decision D46. Nothing in it has been built or tested.
Claims in this section about provider behaviour, and about what the design does and does not guarantee, are marked as one of four kinds.

| Mark | Meaning |
|---|---|
| **Documented** | A provider's own documentation says so. A reference is given. It has not been observed in this project |
| **Application** | It holds only if this project's own code and procedures are written and followed correctly |
| **Prototype** | An assumption, or something the documentation read does not state, that has to be tried on the real service before it is relied on |
| **Unresolved** | A risk that remains whatever is done at this stage |

### 25.1 Findings and recommendations

1. **No way to fence the bucket-lock change strictly was found.** Version 0.7 admitted that a stale executor could lift an R2 bucket lock. This review looked for a design in which the destination, or an intermediary that can be relied on, refuses that stale operation. None was found. No conditional or versioned update of a lock configuration was found in R2's documentation, so nothing at the point of the side effect can tell a current caller from a stale one. A Durable Object comes closest, and it still does not make the check and the external call one atomic step. This is stated as a finding, not hidden behind a repair job.
2. **For Stage 1, remove the stale executor by not having an executor.** Separate the two things that version 0.7 automated together. Withholding content from the public stays automatic and immediate. Permanent deletion becomes a rare, controlled procedure that the Owner carries out by hand, one deliberate command at a time, with a credential created for that session. No running service and no long-running tool uses a credential that can lift a lock. This does not achieve fencing. It removes the automated actor that needed fencing, and it is a procedural control, described as one. It also gives up several things version 0.7 had, which section 25.4 lists.
3. **The number of register witnesses is the founder's decision, and it is unresolved (D42).** The essential requirement, that a known takedown or deletion must not silently disappear after the database is restored, is designed to be met by one write-once witness written before the event takes effect (**Application**; items PV-1 to PV-3). One witness has two limits. Its last events cannot be cross-checked against another copy (section 16.13, limit 3). And it cannot survive its own loss: if the witness is lost, the register cannot be proven and the service stays closed, even if the database is still running. A second witness removes that consequence at a real cost. Section 25.5 compares the options. The main sections describe one witness as the baseline, which is not a decision.
4. **Automated deletion is deferred until one of two candidates has been tried in a prototype:** an executor inside a Durable Object, or a design in which deletion never touches a bucket lock because each stored file has its own encryption key. Neither is adopted now.
5. **What this costs.** Deleting a file permanently needs the founder at a keyboard, undisturbed, for about thirty minutes. A lock left lifted by mistake is detected, not prevented. Losing the single witness ends the service in its present form. The number of tests before release is larger than before; what is saved is components to build and run, not testing.

The effect on Stage 1, compared with version 0.7:

| | Version 0.7 proposal | Stage 1 baseline (versions 0.8 and 0.9) |
|---|---|---|
| Workers | 2 | 1 |
| Scheduled triggers | 2 | 1 |
| Storage providers | 2 | 1 |
| Provider accounts | 3 | 2; or 3 with the witness account of decision D46 |
| Database roles | 5 | 4 |
| Register witnesses | 2 | 1 |
| Standing credentials, held by a running service, that can change bucket configuration | 1 | 0 |
| Automated actors designed to remove stored content | 1 | 0 |
| Standing read-only credentials added | 0 | 1, for checking lock rules |

### 25.2 What was checked

On 21 November 2026 the following were read: Cloudflare's documentation on Durable Objects (uniqueness, lifecycle, input and output gates, storage, alarms, limits, pricing, code updates), on Queues (delivery, concurrency, retries, limits), on the Wrangler commands for R2 objects and bucket locks, on the REST interface for bucket locks, on sending email from a Worker and on creating further accounts; and Neon's documentation on restores, operations and branches. References are CF-60 to CF-75 and NEON-25 in section 24. Earlier checks on R2 locks, conditional writes, tokens, encryption keys, API token expiry and Worker limits (CF-1, CF-19, CF-44, CF-45, CF-49, CF-58, CF-59) were reused. Where a page was silent, this section says "not stated" or "not found" and does not fill the gap. An absence in documentation is not proof that a feature does not exist, and such findings are marked **Prototype**. For version 0.9 a further round was read on the same date (section 1.2); what it found is cited in sections 17.10 and 17.12.

### 25.3 The stale executor: the options compared (decisions D43 and D45)

**The problem, stated exactly.** To remove the content of a stored original, something must lift the bucket's lock rule, replace the object, and put the rule back. Replacing the object can be made safe at R2 itself, because R2 accepts a write on the condition that the object is still the one expected. **Documented** [CF-49] Lifting the rule cannot, as far as could be found: the lock configuration is replaced as a whole by one request that carries only the new rules, and neither the command-line tool nor the REST interface shows any condition, version or expected-state check. Not found in the documentation read [CF-19][CF-73][CF-74]; **Prototype**. So any process that holds the credential and has once decided to lift the lock can do so later, when it is no longer the process that should.

**The options compared.** Option 4 is given in two forms. Option 5 avoids lifting a lock at all.

| Question | 1. Scheduled Worker and lease (version 0.7) | 2. Executor inside a Durable Object | 3. Queue consumer | 4a. Manual procedure by the Owner; no executor | 4b. A job runner outside the platform, one job at a time | 5. Per-file encryption keys; deletion destroys the key |
|---|---|---|---|---|---|---|
| What prevents a stale process from acting? | The 15-minute limit on a scheduled run [CF-1], with a 30-minute lease. What happens at the limit is not stated. **Prototype** | Storage is refused to an instance that has been replaced, and outgoing requests are held until a pending storage write is confirmed; if the write fails, the held messages are discarded. **Documented** for responses and `fetch` requests [CF-60][CF-61][CF-63]; not stated for calls through an R2 binding. If every external call is preceded by a storage write, a replaced instance should be unable to send a new one. **Prototype** | Nothing. A message can be delivered more than once. **Documented** [CF-68] That a limit of one concurrent consumer means runs never overlap is not stated [CF-69] | There is no automated process that can go stale. Each step is a command that a person runs and watches. **Application** | The runner's own limit on job duration and its one-at-a-time setting. Not examined in detail, because it would put the most dangerous credential in a third system | Deletion makes no change in object storage. The key is removed inside one PostgreSQL transaction, which the database fences itself. **Documented** for the transaction [PG-17]; **Prototype** for the encryption feature [CF-58] |
| Is fencing enforced atomically where the side effect happens? | **No.** R2 does not check who lifts a lock | **No, but nearest.** The check and the release of the request are tied together by the platform, on the caller's side. R2 still does not check. A request already released when the instance is replaced completes | No | **No.** It is a human procedure. Nothing is automated, so nothing automated can be stale; a person can still act wrongly | No | **Yes, in the only place a change is made**, because the side effect is a database write and nothing external is changed |
| If the process pauses, crashes or resumes after its lease has expired | A resumed run could lift the lock. A later run puts it back. Version 0.7 states this as a limitation | An instance that is evicted or crashes restarts from its constructor with only what it stored. **Documented** [CF-62][CF-61] A replaced instance that touches storage gets an exception; one that runs code without touching storage "may not ever realize" it was replaced. **Documented** [CF-60] What happens to a request in flight is not stated | A failed batch is retried; whether a retry can run while an earlier run's effects are still in flight is not stated [CF-70] | The founder's computer sleeping between two commands changes nothing: the next command is not run until the founder runs it. The lease does not gate commands typed by hand and is not claimed to | As for option 1, with a different platform's limits | A transaction that is interrupted is rolled back. Nothing else exists to resume |
| If the storage operation succeeds and the actor stops before recording it | The next run checks each target and continues; a conditional replacement of a marker is refused | The same, driven by an alarm, which is delivered at least once and "may fire more than once". **Documented** [CF-64] Every step must be repeatable | The message is redelivered. Every step must be repeatable | The founder runs the verification step, sees the state, and records it. The journal says which step was last recorded | As option 1 | Not applicable: the operation and its record are one transaction |
| Can two executions overlap? | Not stated for scheduled runs. The lease is what prevents two from acting | One instance at a time is the stated guarantee, with the stated exception that an instance "may be replaced" during a network partition or a software update. **Documented** [CF-60] While one call is awaited, other events can be delivered to the same instance, so the code must not start a second operation. **Documented** [CF-61] | Yes, in principle. A consumer run can last 15 minutes [CF-71] | Only if the founder runs two procedures at once. The operation lease refuses a second deletion's database step; it cannot stop a second terminal | Depends on the runner | Serialised by the database |
| Retries and recovery | Later runs repeat safely | Alarm retries are automatic, up to a limit, and an alarm handler has a 15-minute limit. **Documented** [CF-64][CF-66] After a database restore the object's own stored state and the database can disagree and must be reconciled | Automatic retries, then a dead-letter queue | The procedure is a checklist. Each step can be repeated. After a database restore, an open deletion is listed for the Owner (section 16.13), and the lock rules are checked | As option 1 | A restored database brings the key back. The deletion must be repeated from the register, as today |
| Permissions and credentials | A standing credential that can edit bucket configuration for the whole account, held by a running Worker [CF-45] | The same credential, held by the Durable Object's Worker. Object replacement would have to go through the S3 interface by `fetch`, not through a binding, for the gate to be documented as applying. Available on the Free plan with daily limits. **Documented** [CF-67] | The same credential, held by the consumer | No standing credential in any service. A credential created by the Owner for one session, which expires by itself. **Documented** that tokens can carry an expiry [CF-59] | The same credential, held outside Cloudflare | No credential that can change storage. The API needs each file's key to read it |
| Rests on documented provider behaviour | Duration limit: yes. Behaviour at the limit: no | Uniqueness, storage refusal, the gate for `fetch`: yes. The gate for bindings, requests in flight, how long an old instance can run: not stated | Delivery "at least once": yes. No overlap: no | That the commands exist: yes [CF-73]. That each is a single request, and that the object command can overwrite, set metadata or carry a condition: not stated. **Prototype** | Not examined | PostgreSQL transactions: yes. That R2 cannot return an object without its key, and keeps no copy of the key: not stated outright [CF-58] |
| Rests on this project's code | The lease, the fixed configuration, the repair | A storage write before every external call; no second operation while one is awaited; repeatable steps | Everything | The runbook, the generated commands, the journal entries, the lock check | Everything | Key handling on every read and write; keys present in every backup that must be able to restore |
| New things to build and run | A second Worker and trigger | A Durable Object, its own storage and its alarms | A queue and a consumer | A runbook and a read-only lock check | A third system holding the most dangerous credential | Encryption on every file path; key management |

Two variants of option 5 were considered briefly and set aside for now. Encrypting each file in the Worker instead of using R2's customer-supplied keys gives the same property without depending on R2's undocumented points, at the cost of processing every file inside the Worker's CPU limits. Locks that are limited in time or to a prefix, already mentioned in section 16.12, reduce how often a lock must be lifted for unpublished files and do not remove the need for published ones.

**Conclusions.**

- **No option was found that makes the lock change safe at the destination.** Options 1 to 4b all end in a request to R2 that R2 accepts from anyone holding the credential, as far as its documentation shows. **Prototype** [CF-74]
- **A queue adds nothing** to the scheduled Worker and removes even the bound on overlap. It is rejected.
- **A Durable Object is a real improvement on the scheduled Worker, and is still not complete fencing.** What it adds is documented: a replaced instance is refused storage, and a request is not sent while a storage write is unconfirmed. If the code writes to storage before each external call, a replaced instance should be unable to begin a new external operation. What it does not give: a request already sent when the instance is replaced still arrives; the gate is documented for `fetch` and not for bindings; and the uniqueness guarantee has a stated exception. It is a candidate for Stage 2, to be tried first.
- **Encryption keys per file avoid the problem instead of solving it.** If removing a file means destroying its key in the database, no lock is lifted for that file and nothing external is changed. It has its own costs: every read and write handles a key, a lost key is a lost file, old backups hold old keys until they expire (which is already true of deleted text today), destroying old backup sets early would still need its own procedure, and whether destroying a key counts as deletion in law is not known. It is the other candidate for Stage 2.
- **For Stage 1 the safest practical course is option 4a.** Deletions will be rare, the content is already withheld from the public before any deletion starts, and a person running a short list of commands is easier to reason about, and to test, than an automated actor that must be fenced and cannot be. This is a recommendation to accept a procedural control knowingly. It is not presented as fencing.

**Failure scenarios for the stale-executor options.** "Lock lifted" means that any credential able to write to the originals bucket can overwrite or delete in it.

| Scenario | 1. Scheduled Worker (version 0.7) | 2. Durable Object | 4a. Manual procedure |
|---|---|---|---|
| The actor stops after lifting the lock | Lifted for up to about 35 minutes, until the lease expires and a later run repairs it | The alarm is retried and the handler starts again from the beginning; lifted until it runs again. **Prototype** | Lifted until the founder puts it back. The scheduled lock check finds the rule missing at its next run and raises an alarm, and the session credential expires by itself. There is no automatic repair, because no service holds a credential that could make one |
| An old actor wakes after a newer one has finished | It can lift the lock again. Repaired at the next run | If it writes to storage first, it gets an exception and its request is not sent. If its request was already released, it arrives. **Documented** in part [CF-60][CF-61] | There is no old actor. A session credential left active after the session is the nearest equivalent; it expires by itself |
| The lock is lifted and a faulty API tries to change a file | Refused only if the write is made on the API's create-only path. An unconditional write or a delete would succeed. **Application** | The same | The same, and the lock is lifted for longer, because a person is slower than a program |
| The replacement succeeds and the record of it is lost | The next run finds the marker and records it | The same | The tool's verification step finds the marker and records it |
| The wrong object is named | The targets come from the witnessed intent; the executor's code has no other path | The same | The commands are produced by the tool from the witnessed intent; the tool checks each object's recorded hash before, and the marker after. A person can still type a different command. **Unresolved** |
| The database is restored during a deletion | The intent is listed for the Owner; the lock is put back at the next run | The object's own stored state says "lifting" and the database does not; reconciliation is needed. **Prototype** | The journal entry is lost with the database, so the recovery procedure includes a check of every lock rule (section 16.13) |
| The founder is unavailable | Deletions already authorised continue | The same | No deletion happens. The content stays withheld. **Unresolved**, and a question for the legal review |

### 25.4 Why permanent deletion is manual in Stage 1, and what that gives up

**Two operations, kept apart.**

| | Withholding | Permanent deletion |
|---|---|---|
| What it is | Takedown of a document or notice, or withholding of a language version | Removal of a stored file's content, of the text derived from it, and of redacted passages |
| When | At once, on request or on discovery | Later, after a decision. The content is already withheld from the public; whether that is enough until the deletion is carried out is legal question 1 below |
| Who | A Verifier or the Owner, in the dashboard | The Owner only |
| How | Automatic: recorded, copied to the witness, enforced (section 16.13) | A written procedure, carried out by hand |
| Reversible | Yes | No |
| Storage credentials involved | None beyond the API's own | A credential the Owner creates for the session |

The procedure itself, with its preflight checks, abort conditions, recovery rule and remaining risks, is in section 17.10.

**What version 0.7 had and this gives up.**

| Version 0.7 | Stage 1 design (versions 0.8 and 0.9) |
|---|---|
| The executor wrote the fixed lock configuration to every locked bucket every five minutes | Nothing repairs a lock automatically. The scheduled check detects and alarms |
| Each replacement was conditional on the object still being the original | Conditional only if the client used by hand supports it; otherwise a hash check followed by an unconditional replacement |
| Apart from the deployment sign-in, whose scope is not documented, no credential able to lift a lock was to be on the founder's computer for a deletion | One is, for the length of a session. It covers the whole main account, and it expires by itself |
| A deletion already authorised continued without the founder, and a lifted lock was repaired within about 35 minutes | Nothing proceeds or is repaired without the founder |
| A second witness | See section 25.5 |

**Why this is still the recommendation.**

- No process holds a lease that can expire while it holds a destructive credential. **Application**
- The lock is never lifted by a scheduled or unattended process. Each change is a command that the Owner starts and confirms. **Application**
- The protections of version 0.7 that do not depend on the executor stay: uploads are create-only, a deleted file's key keeps a marker, the targets are fixed in a witnessed intent, and the database step is refused by PostgreSQL under an old token. **Application**, resting on **Documented** behaviour for the S3 interface [CF-49] and **Prototype** for the Workers interface.
- It is weaker in the ways listed above, and in one more: a person can make a mistake that a program would not. The generated commands, the hash check, the journal warning and the scheduled check reduce this. They do not remove it. **Unresolved**

**Legal and policy assumptions that need separate review.** This design changes how deletion is carried out, not whether it is. It assumes the following, none of which has been checked with a lawyer; all belong to decision D14, and the procedure itself to decision D29.

1. That withholding content from the public at once, and deleting it permanently within a stated number of days by hand, meets any obligation to erase. The number of days is not known.
2. That a deletion may wait for the founder to be available, or that someone else must be able to do it (decision D27).
3. That content which has been deleted may remain inside encrypted backups until they expire, as section 16.12 already states.
4. For the Stage 2 candidate only: that destroying an encryption key counts as deleting what it protected.

### 25.5 Decision D42: how many independent copies of the register (unresolved)

**The requirement.** A known takedown or deletion must not silently disappear when the database is restored or recovered. No design can recover an event that no surviving copy contains, and none here claims to.

**Two terms, used strictly.** A *witness* is a copy that every event waits for: the event takes effect only after the copy has been written and read back, and the provider refuses to change or remove it. Because of that order, a witness holds every event that was ever in force. A *mirror* is any other copy. A mirror that an event does not wait for cannot show that it holds the last events, however soon after the event it is written. **The offline mirror of section 16.13 is updated at backup runs. It is not a synchronous second witness, and it gives no real-time protection.**

**What changed since version 0.9.** Section 25.9 proposes keeping the witness in a separate Cloudflare account (decision D46). Where the witness is kept and how many witnesses there are are two separate questions. The first changes the second in one respect: if D46 is adopted and its isolation is demonstrated, losing the main Cloudflare account no longer loses the witness, which was the strongest reason for a second one. The options below are assessed with the first witness kept as D46 proposes. Where the answer would differ with the witness in the main account, the cell says so. This version makes no recommendation between the options.

**The options.**

- **A. One witness, fail closed.** The baseline that section 16.13 describes.
- **B1. Two witnesses in separate Cloudflare accounts.** One in the witness account and one in the main account, both required before an event takes effect. If D46 is adopted the second account already exists, and B1 adds a bucket in the main account, reached through a binding.
- **B2. Two witnesses with different storage providers.** One at R2 and one at another provider, both required. Backblaze B2 is the example examined (section 26.3).
- **C. One witness and a non-blocking synchronous mirror.** The mirror is written in the same request; a failure raises an alarm and is retried; the event takes effect on the witness alone. A mirror that the event had to wait for would be a second witness, and is option B1 or B2.

| Question | A. One witness | B1. Two witnesses, two Cloudflare accounts | B2. Two witnesses, two providers | C. One witness and a non-blocking mirror |
|---|---|---|---|---|
| 1. One account is compromised | *Main account:* the attacker controls the Worker and can write forged events with its key; under the lock no event should be altered or removed (**Prototype**, PV-16). Forged events make the register check fail closed. *Witness account:* the lock can be lifted and events altered or removed. A change below the head is found by the proof and closes the service. Removal of the last events is not found unless the database or a checkpoint shows them (limit 3). With the witness in the main account, one compromise does both | A change in either witness is found by comparing the two, and the damaged one is rebuilt from the other. Removing the last events from one is found. An attacker in the main account still holds the Worker's key to the other witness, for writing only. The witness that B1 adds in the main account is within the documented reach of the deletion credential, and is reached through a binding whose behaviour is unverified (items PV-1 and PV-2) | As B1. The second witness is also out of reach of anything at Cloudflare | As A. The mirror is further evidence of what was written; it settles nothing |
| 2. One provider becomes unavailable | R2 unavailable: takedowns wait, with the emergency withhold list for urgent ones; public serving stops after 20 minutes | Both witnesses are at R2, so the result is as A. If only one account is affected, for example by a billing problem, serving continues on the other and takedowns wait | If either provider is unavailable, takedowns wait, which happens more often than under A. Serving continues while one witness can be read | As A. A mirror that cannot be written raises an alarm and delays nothing |
| 3. The witness is permanently lost | The register cannot be proven. The service stays closed for good, with or without the database. No override exists | The other witness proves the register, within limit 3, and the lost one is rebuilt from it. Loss of both is closed for good | As B1, and the two are not exposed to the same provider | Closed, as A. The mirror cannot prove that it holds the last events |
| 4. Can the latest acknowledged takedown events be recovered? | Only from the witness. If it is lost, no: the database may hold them, and the database is never proof | Yes, from the surviving witness, because every event that took effect is in both | Yes, as B1 | Only those whose mirror write had succeeded. Nothing is guaranteed for the most recent, which are the ones in doubt |
| 5. Can the service safely reopen? | After a database restore: yes, once the proof passes on the witness and the database is level with it. After loss of the main account, with D46 and if its isolation holds: yes, in the same way. After loss of the witness: no | After a database restore: yes. After loss of one witness: yes, on the other. After loss of both: no | As B1 | After a database restore: yes, as A. After loss of the witness: not under the present rules. Reopening because the database and the mirror agree would rest on two copies neither of which is proof, and is not proposed |
| 6. Operational and financial burden for one person | With D46: two Cloudflare accounts and a second sign-in to keep; a write key and a read credential for the witness in the Worker, and read credentials for the founder's tool and the backup run. No money expected at this size (section 18), though adding R2 to the second account goes through a checkout [CF-85]. **Prototype** | As A, and a second register bucket with its lock in the main account; the two-witness rules of section 26.3 for agreement, conflicts and rebuilding; a second place where a takedown can stall. No new account, credential or provider beyond A with D46 | As A, and a third provider account with its own sign-in and key; a different interface whose behaviour is documented less clearly; a retention setting to extend each year; the two-witness rules. No money expected at this size [OPS-5][OPS-19]. **Prototype** | As B1 or B2 for accounts and keys, without the rules for two witnesses, and with a new state to watch, "mirror behind" |
| 7. Effect on the MVP launch timeline. Rough estimates by the author [A]; no implementation plan exists yet | None beyond the baseline. D46 itself adds perhaps two to four working days for the S3 write path, the second inventory and its tests | Perhaps one to two working weeks more than A: the two-witness rules, item PV-14, and the deferred tests of section 26.4 | Perhaps two to three working weeks more than A: everything in B1, a second provider's interface and its own tests | Perhaps one working week more than A, for a result that does not change what happens when the witness is lost |

**What the comparison shows, without choosing.**

- **A second copy is not needed for the essential requirement.** That requirement concerns what happens after the database is restored, and one witness written before the event takes effect is designed to meet it. **Application**, resting on **Documented** R2 behaviour for the S3 interface [CF-49][CF-51][CF-42]. **Prototype**
- **What one witness cannot do is survive its own loss,** and its last events cannot be cross-checked (limit 3). B1 and B2 remove both, for the loss or alteration of one witness at a time.
- **B1 and B2 differ in one thing: the provider.** B1 does not help if R2 as a whole fails or the provider acts against the customer. B2 does, and costs the most.
- **C needs most of what B needs and leaves the consequence of A in place.**
- **How likely the loss of a witness is cannot be given as a figure.** Objects under a lock rule cannot be deleted or overwritten, and a bucket cannot be emptied while lock rules exist. **Documented** [CF-19] Losing the witness would normally mean losing its account, or control of it, or someone with that account's power removing the lock. It is expected to be rare. [A]

**Founder decision table.**

| Option | What you accept | What you give up | What you get |
|---|---|---|---|
| A | If the witness account, or the register bucket, is lost, the public service closes for good in its present form; decision D44 would be the only way back. Any R2 failure longer than 20 minutes closes the service for that time. Removal of the witness's last events by someone with that account's power could go unnoticed | Recovery from the loss of the witness. Any cross-check of the witness against a second copy | The smallest design to build, test and run. With D46, and if its isolation is demonstrated, recovery from the loss of the main account |
| B1 | A second bucket and lock to look after; the two-witness rules and their tests before launch; a takedown waits if either witness cannot be written. Both witnesses remain with one provider | The simplicity of one witness. Roughly one to two weeks before launch [A] | Recovery from the loss or alteration of either witness. Serving continues while one can be read. The last events of one can be checked against the other |
| B2 | A third provider account, sign-in and key; less clearly documented behaviour to test; a yearly retention task; a takedown waits whenever either provider is unreachable | More simplicity and more time than B1: roughly two to three weeks before launch [A]. A Stage 1 that uses only Cloudflare and Neon | Everything B1 gives, and independence from any single storage provider |
| C | Most of the parts of B1 or B2; a mirror whose lag has to be watched; and the same closure as A if the witness is lost | About a week before launch [A] | Further evidence for an investigation, and a narrower range in doubt after a loss. Not recovery |

**Acceptance criteria for the decision.**

| Option | Before the Stage 1 architecture can be approved | Before public release |
|---|---|---|
| A | The founder records, with the date, acceptance of everything in the first cell of row A above. Decision D44 is considered at the same time, because after a loss it would be the only way back | Items PV-1 to PV-3, PV-15 and PV-16; tests SW-1 to SW-6; the Stage 1 RD and RR tests |
| B1 | The founder accepts the added operations. Section 16.13 is rewritten for two witnesses from section 26.3 and reviewed again | As A, and item PV-14 and every test of section 26.4 that concerns a second witness |
| B2 | As B1, and the founder chooses the provider (decision D41) | As B1, against the chosen provider |
| C | The rules for what the mirror may and may not be used for are written and reviewed first, and the founder accepts that the loss of the witness still closes the service | As A, and item PV-14, and tests, still to be written, for a mirror that is behind |

**Status: unresolved.** The main sections describe option A, so approving them would be accepting what row A of the decision table says. Until the founder records a choice, the Stage 1 architecture cannot be approved. The advice printed in version 0.9, option A first and option B later, is withdrawn as advice: with D46 the comparison has changed, and the choice is left entirely to the founder.

**Failure scenarios.**

| Scenario | A: one witness (the baseline) | B1 or B2: two witnesses |
|---|---|---|
| The database is restored to before a takedown | The witness holds the event; the gate is closed until it is imported and enforced | The same |
| The database is rolled back in place without closing the switch | The check finds the witness ahead and closes the gate, about seven minutes at most (section 16.13, limit 5, and test RD-4) | The same |
| The witness cannot be reached for an hour | Serving stops after 20 minutes; takedowns wait; the emergency withhold list is available | Serving continues on the other; takedowns wait |
| A takedown is requested while a witness cannot be written | Not in force until the witness is written | Not in force until both are written |
| An event object below the head is altered or missing | Found by the proof. A missing event can be supplied from the mirror, a backup or the database if its hash is pinned by the event after it. An altered object whose true content is pinned by the chain is taken, for the proof, from one of those copies (test RR-5); the altered object cannot be replaced under the lock and stays reported. With no good copy it is the unrecoverable case | Found by the proof; repaired from the other witness |
| The last event is removed from the witness | Found only if the database still shows it with a confirmed copy, or a checkpoint or the offline mirror covers it. Otherwise not found: limit 3 of section 16.13, which with one witness always applies. **Unresolved** | Found by comparison with the other witness |
| The main Cloudflare account is lost; the database is live | With D46: the witness is expected to survive, and the service can then reopen after the proof (test SW-5, not run). With the witness in the main account: no witness, closed for good | The witness outside the main account proves the register |
| The witness account is lost | No witness. Closed for good | The other witness proves the register |
| Every Cloudflare account is lost or suspended together | No witness. Closed for good | B1: no witness, closed for good. B2: the second provider's witness proves the register |
| Everything is lost | Unrecoverable. Closed | The same |

### 25.6 What Stage 1 leaves out

| Item in version 0.7 | Stage 1 baseline | Why | When it returns |
|---|---|---|---|
| Deletion executor Worker, its trigger, its standing configuration credential, its `executor` role | Left out | Deletion is done by hand; no service holds the credential | Stage 2, if one of the two candidates is adopted (decision D45) |
| Second witness at a second provider | Not in the baseline | The essential requirement is designed to be met by one witness; the consequence of losing it is stated | When the founder decides (decision D42, unresolved) |
| Second provider for document copies | Already Stage 2 | — | Increment 2f |
| The delay before a deletion, enforced in the database; cancellation | Kept | It costs nothing and guards against a mistake | — |
| Fencing token, namespaces for backup sets, the seal, create-only uploads, deletion markers | Kept | They protect backups and uploads, and do not depend on the executor | — |
| Operation lease and journal; the operations lock for local files | Kept | They coordinate backups, migrations and the database step | — |
| Five recovery states, the completeness proof, checkpoints, the two switches, the emergency withhold list | Kept, with one witness | They are what makes recovery fail closed | — |
| Tests | More than before. Section 17.11 lists the Stage 1 tests and section 26.4 the deferred ones | The saving is in components, not in testing | — |

What is not left out: withholding, the register, the recovery procedure, backups and their tests, and the ability to delete permanently, including from old backup sets. Only the automation of deletion is deferred, and a second witness is left to decision D42. One thing is added: the scheduled read-only lock check.

### 25.7 Deferred to Stage 2

| Item | Condition for taking it up |
|---|---|
| A second witness | When the founder decides (decision D42) |
| Automated permanent deletion | One of the two candidates has been tried in a prototype with a satisfactory result, and deletions have become frequent enough to justify it (decision D45) |
| D45 option (b): an executor inside a Durable Object | Prototype S2-1: in a stated number of forced replacements, no replaced instance is seen to send a request it had not already released, and the lock and object operations work through `fetch`. A network partition cannot be produced on demand, so that part stays an assumption |
| D45 option (c): per-file encryption keys | Prototype S2-2 shows the behaviour of R2 with and without a key, and the legal review accepts destroying a key as deletion |
| A second provider for document copies | As sections 17.8 and 17.10, with increment 2f |
| A second person able to carry out a deletion | Decision D27 |

### 25.8 What this analysis does not settle

- It does not make the lock change safe. It removes the automated actor in Stage 1, replaces prevention of a lifted lock with detection, and names two ways to try for Stage 2.
- It does not make one witness as strong as two. One witness meets the essential requirement, cannot have its last events cross-checked, and cannot survive its own loss.
- It does not remove human error from a procedure carried out by hand.
- It does not answer the legal questions. It lists them.
- It does not show that a separate account isolates the witness. That is expected, and untested.
- It has run nothing. Every test and prototype named here is still to be executed.

### 25.9 Isolating the register witness from the deletion credential (decision D46)

**The problem.** The credential created for a deletion session can, as documented, create and delete buckets, edit bucket configuration, and read and write objects, across the account it belongs to. **Documented** [CF-45] In version 0.9 the register bucket was in that same account. A mistake, or a compromise during a session, could therefore destroy the only witness, and with one witness that closes the service for good (section 16.13, limit 2). This section asks whether the witness can be put out of that credential's reach.

**What the documentation says.**

- R2 offers two kinds of token. An account API token is "tied to the Cloudflare account itself". A user API token is "tied to your individual Cloudflare user", inherits that user's permissions and becomes inactive if the user is removed from the account. **Documented** [CF-45][CF-83]
- A token's policy names the resources it applies to, "such as specific accounts or zones". **Documented** [CF-77]
- The S3 address of a bucket contains the account ID. **Documented** [CF-84]
- The object permissions can be limited to named buckets. Only the admin permissions are described as editing bucket configuration. **Documented** [CF-45]
- Two-factor sign-in is set for a user, and an account can require it of its members. **Documented** [CF-86] An account's members are given roles through policies that name an actor, a role and a scope. **Documented** [CF-87]
- A user can create up to five further free accounts, and must hold the Super Administrator role on an existing account to do so. **Documented** [CF-72]
- A lock rule can be added and removed in the dashboard. **Documented** [CF-19]

**What it does not say.** None of the following was stated on the pages read. Each is **Prototype** or an open question, and none is assumed.

- That a token of one account is refused by another account. This is the central point. It is what the description "tied to the account" suggests, and it is not written in so many words.
- Whether a user token can cover several accounts of which the user is a member. The wording about "specific accounts" suggests that it can.
- Whether one sign-in opens the dashboard of every account the user belongs to. The rule for creating further accounts implies it does for accounts created that way.
- Whether an object-level key can delete an object when no lock applies, or can change a lock.
- Whether a Worker's R2 binding can name a bucket in another account. [CF-88]
- Whether a person may hold a second account under a second sign-in, for this purpose or any other.
- What happens to an account that is not used, and what recovery exists if the only administrator of an account loses access.
- Whether adding R2 to an account needs a payment method. The page speaks of a checkout and a subscription. [CF-85]

**The options.** "Main account" means the Cloudflare account that holds the Worker, the files and the backups.

| Option | Security benefit | Remaining risk | Operational complexity | Recovery impact |
|---|---|---|---|---|
| W0. The witness stays in the main account (version 0.9) | None | The session credential, or a hijacked session of the main sign-in, can lift the witness's lock or delete its bucket. **Documented** reach [CF-45] | None | Loss of the main account is loss of the witness: closed for good under one witness |
| W1. The witness in a second Cloudflare account, under the same sign-in | An account token of the main account is expected not to reach the witness account. **Prototype** (PV-15). A deletion of buckets in the main account is then expected not to touch it | One sign-in administers both accounts, so a hijacked session, or a user token whose policy names both, reaches both. That the creating user administers a further account is implied by the rule for creating one [CF-72] and is not stated outright. **Prototype** (PV-15). A wrong account can be picked in the dashboard by mistake | A second account, with no new sign-in. A key for the witness in the Worker, and request signing for the S3 interface. A second read credential for the lock check. Two entries in the storage inventory | Loss of the main account alone is expected to leave the witness. Loss of the sign-in loses both |
| W2. The witness in a second Cloudflare account, under a separate sign-in: its own email, password and second factor, with neither user a member of the other account | As W1. In addition, a compromise of the main sign-in, or of any token it can create, is expected not to reach the witness account. **Prototype** (PV-15) | Both sign-ins belong to one person and are used from the same devices: malware on the founder's computer, a compromised password manager or phone, or pressure on the founder, reaches both. Both accounts are with one provider: an outage, a fault at the provider, or an action by the provider against its customer may affect both. The witness account can itself be lost: forgotten credentials, a lost second factor, closure, a billing problem. The Worker's key for the witness sits in the main account, so a compromised main account can write forged events; under the lock it should not be able to alter or remove any. **Prototype** (PV-16) | As W1, and a second email address, password, second factor and set of recovery codes to keep; R2 added to the second account through a checkout, which may need a payment method [CF-85]; a check of that account every quarter [A]. Whether a second sign-in is permitted is not stated | Loss of the main account, or of the main sign-in, is expected to leave the witness (**Prototype**, test SW-5): a new main account is set up, a new key is issued from the witness account, the proof is run on the witness, and the service reopens when the database is level with it. Days, not hours. Loss of the witness account is closed for good under one witness |
| W3. The witness at a second storage provider | No Cloudflare credential or session of any kind reaches it. It survives an event that affects the customer's whole relationship with Cloudflare | The same person and the same devices, as W2. The second provider's behaviour is documented less clearly: at Backblaze B2 there is no create-only write, the earliest version under a name has to be treated as the event, and retention has to be extended from time to time (section 26.3). A takedown then waits whenever that provider cannot be reached | The highest: a third provider account, another interface and key, more tests (section 26.4), a yearly task | Loss of everything at Cloudflare leaves the witness. Loss of the second provider's account is closed for good under one witness |
| W4. The witness stays in the main account, and no account-wide token is ever created: locks are changed in the dashboard only | No token exists to be stolen or left active | The dashboard session is itself account-wide. A wrong click or a hijacked session can still delete the register bucket. It does not isolate the witness. The checks of the tool are replaced by checks by eye. Whether an object can be replaced by a marker with metadata from the dashboard is not known. **Prototype** | No new parts; more to do by hand, with more room for error | As W0 |

A sixth course, not lifting a lock at all because each file has its own encryption key, would remove the credential altogether. It is a Stage 2 candidate under decision D45 and is not available now.

**Recommendation (decision D46, open).** Option W2 for Stage 1: the register bucket in a second Cloudflare account, under a separate sign-in. It is the smallest change found that takes the witness out of the documented reach of the deletion credential, and it is also expected to mean that losing the main account no longer loses the witness. It is a recommendation to adopt an arrangement whose central property has **not been demonstrated**. Until items PV-15 and PV-16 and test SW-4 have passed, this document does not say that the register is protected. If they fail, or if the founder declines, the arrangement is W0 and its exposure stands as stated. Option W1 is a weaker form that is acceptable only if a second sign-in proves impractical, and it does not cover a compromise of the founder's sign-in.

**Is a second account at the same provider enough, or is a second provider needed?** For the threat this section is about, the reach of the deletion credential and the compromise of the main account, a second account under a separate sign-in is expected to be enough, if PV-15 passes. It is not enough for an event at the level of the provider: an outage of R2 as a whole, a fault inside the provider, or the provider acting against the customer across accounts. Only a second provider addresses those. A second provider is not needed for the essential requirement of section 16.13. Whether to have one is part of decision D42.

**How the Worker writes to and reads from the witness.** A binding is not used, because whether a binding can name a bucket in another account is not stated. The API reaches the register bucket through R2's S3 interface, at the address that contains the witness account's ID, with a key issued in the witness account and limited to objects in that one bucket. **Documented** that such a key exists [CF-45][CF-84] The key is a secret of the Worker. Create-only writes are documented for this interface (`If-None-Match: *`, refused with status 412). **Documented** [CF-49] Signing each request inside a Worker, within its limits, is to be tried. **Prototype** (PV-16) The scheduled lock check reads the witness bucket's lock rules with a read-only credential of the witness account.

**Recovery if the main account is lost.**

1. A new main account is created and the Worker is deployed. A deployment without the switch secret is closed.
2. The database is restored, or is still running at Neon. Files are restored from the second copy through the restore procedure.
3. The founder signs in to the witness account, revokes the old key and issues a new one for the new Worker.
4. The completeness proof is run on the witness. The service reopens only when the state is `REGISTER_COMPLETE` (section 16.13).

**New credentials, burden and failure modes.**

- A second sign-in with its own email address, second factor and recovery codes. The email address must not depend on a domain whose DNS or mail is handled in the main account, or losing the main account could lock the founder out of the witness account as well. [A]
- Four credentials issued in the witness account: a write key and a read credential held by the Worker, a read credential for the founder's tool, and a key that can only read objects, for the backup run.
- The witness account is used rarely. Credentials that are rarely used are forgotten, and a second factor that is rarely used is lost. A check each quarter [A] signs in, reads the lock rule and looks at billing.
- If the witness account is suspended or its key stops working, takedowns cannot take effect and public serving stops after 20 minutes. This is a new way for the service to close.
- No token able to change the witness account's configuration is ever created. Its lock is set once, in the dashboard. Its sign-in is never used during a deletion session.

**Can a compromised founder session still affect both accounts?** Under W1, yes: one session administers both. Under W2 a single hijacked browser session or a single stolen token is expected to reach one account only. A compromise of the founder's computer, password manager or phone can still yield both sign-ins. Keeping the witness sign-in out of daily use, on a second factor that is separate from the main one, with its recovery codes stored offline and apart, reduces this. It does not remove it. **Separate accounts held by one person are not independent security,** and no part of this document says they are.

**Limits.**

- The isolation rests on an expectation, not on a sentence in the provider's documentation, and has not been observed. **Prototype**
- Both accounts are with one provider and one person. **Unresolved**
- With one witness, losing the witness account still closes the service for good. This section moves that risk away from the deletion session and the main account. It does not remove it. **Unresolved**; decision D42.
- Nothing here has been built or run.

---

## 26. Deferred and historical designs

**Status: not part of the Stage 1 design.** This section keeps designs that earlier versions proposed and that are not in the Stage 1 baseline. They are kept so that the history of the decisions can be followed, and so that a design can be taken up again without being reconstructed. Nothing here is current. Where a passage below says "is", "does" or "must", it describes a proposal as it stood in the version named. Section references inside those passages are those of that version, and some of the text they point to has since changed. None of it has been built or tested, and nothing here is approved.

### 26.1 What is here, and what would bring it back

| Design | First proposed | Why it is not in Stage 1 | What would bring it back |
|---|---|---|---|
| A deletion executor: a scheduled Worker that holds the destructive storage credentials (section 26.2) | Version 0.7 | No way was found to make R2 refuse a stale lock change, and the executor is a running service with a credential that covers the whole account (section 25.3) | Decision D45. Not expected in this form |
| The same executor inside a Durable Object | Considered in versions 0.7 and 0.8 | Nearer to a single writer, and still not fencing at the destination; untested | Decision D45, option (b), after prototype S2-1 |
| Per-file encryption keys, so that deletion destroys a key and lifts no lock | Version 0.8 | Untested, and whether destroying a key counts as deletion is a legal question | Decision D45, option (c), after prototype S2-2 and the legal review |
| A second register witness (section 26.3) | Version 0.7 | Its cost falls on one person, and whether to bear it is decision D42, which is unresolved | Decision D42, option B1 or B2 |

### 26.2 The deletion executor (version 0.7 proposal; deferred)

**What it was.** One dedicated Worker, with no public route and its own scheduled trigger, that alone held the credentials for destructive operations in cloud storage. It acted only on a witnessed intent, replaced objects conditionally, wrote the lock rules back in a fixed form at every run, and ran under a lease longer than the documented maximum duration of its own run. Adopting it would add to Stage 1 a second Worker, a second scheduled trigger, a fifth database role and a standing credential able to edit bucket configuration across the account. The role, `executor`, had these rights and no others: `SELECT` on the register and the journal; a function returning the document rows named by an intent; and `EXECUTE` on the lease functions for the deletion and backup-destruction kinds and on the register functions for their phase and completion events.

**Its known gap.** A stale run could lift a lock, and nothing at R2 would refuse it. Version 0.7 stated this as a limitation and repaired it at the next run. The version 0.8 review judged that a repair is not a guarantee, and recommended having no executor in Stage 1.

**The text as it stood in version 0.8** follows, unchanged.

**The exception in version 0.6, examined.** Version 0.6 admitted, in test FN-5, that an old deletion process forced past its refused database call would lift the lock rule, write over the marker and restore the rule, and called that harmless. The review asked for that to be examined properly.

| Question | Answer for the version 0.6 design |
|---|---|
| 1. How can an old process resume after losing its lease? | The deletion ran as a tool on the founder's computer. Such a process can be suspended when the computer sleeps, can lose its network, or can hang inside a call. The lease expires in PostgreSQL, and that does nothing to the process. When it wakes, it carries on with its next instruction |
| 2. How can it reach the storage operation? | It held its own long-lived storage credential. If it was suspended after its database check and before its storage call, the storage call is the next thing it does. Nothing at the destination asks about the lease. A check made just before a write does not remove this: the gap between the check and the write is exactly where a suspension can fall |
| 3. Can it change bucket configuration? | Yes. To delete, the tool needed a credential able to edit lock rules. A stale process could lift a rule, or write back a lock configuration it had read earlier and so undo a later change |
| 4. Can it write or replace an object? | Yes, while a rule is lifted. Its own code touched only its fixed targets, but nothing at R2 limited the credential to those keys |
| 5. Can it interfere with a newer deletion? | Yes. It could restore the lock while a newer run was between lifting and writing, which only makes the newer run fail. Or it could lift the lock after the newer run had restored it and then stop, leaving the bucket unlocked |
| 6. Can it interfere with the register copies? | Not through its own code. But the permission that edits bucket configuration is granted for the whole account [V][CF-45], so the same credential could lift the lock on the register bucket |
| 7. Can it create a misleading backup state? | A stale backup cannot, because of the seal. A stale backup-destruction process could leave the backup bucket's lock lifted |

Two kinds of action have to be told apart.

- **Harmless repetition:** writing a marker over an identical marker; putting a lock configuration back to its fixed form; removing an item that the recorded intent names and that a newer run would remove as well.
- **A threat to integrity:** lifting a lock at a moment nobody expects and leaving it lifted; writing back an out-of-date lock configuration; any write to a key the intent does not name; and holding, on a computer that can sleep, a credential able to do all of this across the whole account.

Version 0.6 prevented none of the second kind. It relied on the rule that deletions run on one computer, which is a procedure.

**The enforcement boundary: a deletion executor.** Seven approaches were weighed.

| Approach | Assessment |
|---|---|
| A single-writer storage gateway | Sound if the gateway is truly a single instance that holds the state itself. On this platform that means a Durable Object, a further product to learn and run. Kept as the fallback (decision D43, option b) |
| A serialised deletion executor | **Chosen in version 0.7.** One dedicated component performs every destructive operation in cloud storage, one run at a time. The version 0.8 review recommends deferring any executor to Stage 2 (section 25.3) |
| Short-lived credentials with enforceable expiry | Cloudflare API tokens can carry an expiry [V][CF-59], and R2 has temporary object credentials. [V][CF-52] But a stale process that mints a fresh credential after losing its lease is not stopped, so on a computer that can sleep this only moves the gap. Not relied on |
| Immutable deletion intents | **Used.** The executor takes its targets from the witnessed intent event and from nowhere else |
| Conditional writes | **Used.** Each replacement is conditional on the object still being the original |
| Provider-side permissions that keep workers from changing bucket configuration | **Used.** Only the executor holds a credential that can |
| A separate administrative process for destructive operations | **Used.** It is the executor |

The design that results:

1. **A separate Worker.** The deletion executor is a second Worker, deployed apart from the API Worker, with no public route. It runs only from its own Cron Trigger, every five minutes. [A] No new provider or product is involved.
2. **The only holder of destructive storage credentials.** It alone holds the credential that can edit bucket configuration, and the bindings under which an original, a derived object or a backup set can be replaced or removed. The founder's tools no longer hold such a credential (the credential used for deployments is covered in the table of permissions below), and the API Worker, the processor and the backup job never receive one (the table of permissions below).
3. **It cannot decide anything.** It acts only on a "deletion intended" or "backup destruction intended" event that is in force and that both witnesses hold with the same hash (section 16.13). It reads the list of targets from that event. It cannot record an intent: only the migration role can, and no running service holds that role. At every run it checks that the intent was recorded with the migration role, that it has not been through a recovery since it was recorded, that no "deletion cancelled" event exists for it in any state, and that the database step is complete.
4. **One run.** A run first takes the lease by one conditional update, which succeeds only if no unexpired lease exists. This issues a new fencing token and an expiry 30 minutes ahead that cannot be extended. A run that does not obtain the lease lifts nothing and replaces nothing. Under the lease, the run records in the journal that a lock is about to be lifted, and lifts it. For each target it replaces the content with a deletion marker, on the condition that the object's tag is still that of the original; R2 refuses the write otherwise. [V][CF-49][CF-44] It sets the lock configuration back, confirms each key, records the phase as a register event, purges the cache and closes the operation, which frees the lease early. A deletion with more targets than one run can handle continues in later runs.
5. **The lock configuration is a constant.** The lock rules of each bucket are a fixed set defined in the executor's own deployment. R2 takes a lock configuration as a whole set [V][CF-19], so "restore" always means "write the fixed set" and never "write back what was read". An out-of-date configuration cannot be written, because none is ever read and kept.
6. **Self-repair.** Writing the fixed lock configuration destroys nothing and can be repeated, so it does not need the lease. Every run writes it to every locked bucket in the account, including the first witness, whose lock is never lifted, with one exception: it does not do so while the lease row shows an executor run as holder and unexpired, because that run may be working with the lock lifted. If the database cannot be reached, the run writes the configuration anyway, since failing closed is safe; the worst effect is that a replacement by another run is refused and repeated later. The consequences are these. A lock lifted by a stale run, whose lease has expired, is put back at the next run, normally within five minutes. A lock left lifted by an interrupted run is put back by the first run after that run's lease expires, about 35 minutes after it began; the dashboard raises an alarm when the journal has said "rule lifted" for 15 minutes, and the Owner can then write the lock back by hand as holder of the account. After a database restore the journal no longer shows any holder, so the next run writes the configuration.

**Why a stale executor is not expected to exist.** An invocation started by a Cron Trigger has a documented maximum duration of 15 minutes. [V][CF-1][CF-57] The executor's lease lasts 30 minutes, cannot be renewed, and can be taken again only after it has expired. A later run can therefore start only when the earlier invocation is at least 15 minutes past its limit. Unlike a process on a laptop, a Worker invocation has no documented way to be suspended and resumed hours later.

Two things in that argument are not documented, and they are stated here and not assumed away. The documentation gives the limit but does not say what happens to an invocation that reaches it, and it does not say whether two scheduled invocations can overlap. [T] Overlap is harmless, because only the holder of the lease acts. An invocation that outlived its limit would be the stale process again. That is test SP-9, and if it fails, the executor moves into a single-instance component (decision D43, option b).

**What a stale executor could do even then.** The design does not rest on the duration limit alone.

| Action by a stale executor | Outcome |
|---|---|
| Replace an object with a marker | Refused by R2 unless the object is still the original, in which case it is the deletion that the intent authorises |
| Write to a key the intent does not name | Its code has no such path, and its targets come from the witnessed event. R2 does not limit the binding to named keys, so this rests on the executor's code, not on the provider |
| Write the lock configuration | It can only write the fixed set, which is a repair |
| Lift a lock | **Not prevented by the destination.** No conditional or versioned update of a lock configuration was found in the documentation read. A stale lift would leave the bucket unlocked until the next run restored it, normally within five minutes. During that time nothing deletes or overwrites by design, and uploads are create-only, but the protection of the lock is absent |
| Record a phase or a completion | Refused by PostgreSQL: the token is old |

The fourth row is a limitation. It is narrowed to minutes and to one component with no public entry, and it is not described as prevented.

The mechanism, as it was listed among the fencing mechanisms:

| | Mechanism | Enforced by |
|---|---|---|
| M6 | **The deletion executor.** Every destructive operation in cloud storage is performed by one dedicated Worker, which alone holds the credentials for it, acts only on a witnessed intent, replaces objects conditionally, and runs under a lease longer than its own maximum lifetime (below) | The platform's limit on the duration of a scheduled invocation [V][CF-1], whose behaviour at the limit is to be tested [T]; R2, for the conditional replacement [V][CF-49]; PostgreSQL, for the lease |

The rows of the table of external operations, as they stood:

| Operation | What a stale process could do if nothing stopped it | What stops it | Who enforces it |
|---|---|---|---|
| Deleting objects from R2 | Repeat a deletion; lift a lock at the wrong moment; write to a key that is not a target | M6. Only the deletion executor holds a credential that can do any of this. Its targets come from the witnessed intent. Each replacement is conditional on the object still being the original. The lock configuration it writes is a fixed set. A lift by a stale run is the one action the destination does not refuse; it is repaired at the next run (see "What a stale executor could do") | The executor's bounded lifetime and lease; R2, for the conditional write. The lift itself is not enforced by the destination; a stale lift is repaired at the next run |
| Deleting objects from second copies | The same | Local folder and drive: M4 and exclusive creation against the marker. Second provider: M6; only the executor's key can delete there | The operating system for local files; the provider's key capabilities for the second provider [T] |
| Removing backup sets | Remove a set that should stay; or, as a stale backup, add a set after a destruction | M6 for the destruction, whose list of namespaces is fixed in its witnessed intent and is never a pattern or an age. The list includes namespaces without a seal, since they hold dumps too. M5 before the intent is recorded. A stale backup can add only an unsealed namespace, which the next run reports | The executor; the exclusion |

Its row in the table of permissions, as it stood:

| Component | Storage credentials | Database role | Config | Can replace or remove stored objects | Destructive operations it can perform |
|---|---|---|---|---|---|
| Deletion executor | A credential that can edit bucket configuration; bindings to the originals, derived and backup buckets; read-only access to both witnesses; a cache-purge credential; from increment 2f, a second-provider key that can delete in the documents bucket | `executor` | **Yes, and only it** | **Yes, and only it**, for the targets of a witnessed intent | Replacing an original or a derived object with a deletion marker; removing a backup namespace; deleting versions at the second provider; lifting and restoring lock rules |

### 26.3 A second register witness (applies only if option B1 or B2 of decision D42 is chosen)

Section 16.13 describes the register with one witness. With a second witness, both required before an event takes effect, the following parts of it change. If the founder chooses option B1 or B2, section 16.13 is rewritten from this table and reviewed again; the table is not a substitute for that. Under option B1, with the first witness in the witness account (decision D46), the second is a bucket in the main account.

| Part of section 16.13 | With two witnesses |
|---|---|
| "The witness" | "Both witnesses" for writing, and "a witness" for proving. An event takes effect only after both hold it, so each by itself holds every event that was ever in force, and either alone can prove the register |
| The table of copies | A second witness is added: a bucket in a second account or at a second provider, written by the same request before the event takes effect |
| Stage 4 of the lifecycle; the functions | Two copies are written and read back, and the state "copied" needs both |
| Conditions 6 and 9 of the proof | At a provider without a create-only write, the earliest version under a name is the event. If both witnesses can be read, their heads are equal or differ only by events not yet in force |
| Condition 10 and limit 3 | Limit 3 applies only when a single witness survives |
| "What the check finds" | Two further rows, given below: one witness passes and the other does not; an event is in one witness only |
| Failure cases 6, 8 and 10; availability | Serving continues on the witness that passes the proof. A takedown waits for both |
| Conflicts; repairing the witness | A damaged witness is rebuilt from the one that passes the proof, and never from the database. The earlier text is given below |
| Limit 1 | A takedown waits while either witness cannot be written, which happens more often than with one |
| Limit 2 | Loss of one witness is recoverable. Loss of both is the unrecoverable case |
| Permissions and the lock check (section 17.10) | The Worker holds a credential for the second witness that can write, read and list and cannot delete. The lock check needs a read credential there as well |
| Tests | The deferred variants of section 26.4, and item PV-14 of section 17.12 |

**The text as it stood in version 0.8** follows, unchanged. It uses a bucket at Backblaze B2 as the example of a second witness; a second R2 bucket in a second Cloudflare account would behave as the first witness does.

Its row in the table of copies:

| Copy | Where | Written | Role |
|---|---|---|---|
| C. Second witness | A bucket at a second storage provider, in a separate account, holding the same objects under an object lock. **Proposed in version 0.7 under decision D42. It brings a second provider into Stage 1, for this one purpose; the version 0.8 review recommends deferring it to Stage 2 (section 25.5)** | By the same request, before the event takes effect | Witness. It survives loss of the Cloudflare account as well |

The second witness has to offer the equivalent. With Backblaze B2 as the example provider, the position is this, and it is weaker in one respect.

- **No change and no deletion.** A bucket can apply a default retention to every new file version under Object Lock, and a locked version cannot be deleted: in governance mode not without a special capability, in compliance mode by nobody. [V][OPS-11][OPS-18][OPS-20] The API's key has neither the capability to delete nor the one to bypass retention. That a key may hold write without delete is implied by the list of capabilities and is not stated in so many words. [V][OPS-16][T]
- **A second upload is not refused.** B2 documents no create-only write. [V][OPS-12][OPS-13] An upload under an existing name creates a further version and keeps the earlier one. [V][OPS-9] The rule is therefore: the event under a name is its **earliest** version, and versions are listed with their upload times. [V][OPS-17] A later version with the same bytes is a harmless repeat; one with different bytes is reported. The API lists a name before writing to it, so a repeat arises only from a race. This relies on upload times that the writer cannot set; B2 has a feature for custom upload times that must stay disabled. [A][T]
- **Written means stored.** The content's checksum is required and a mismatched upload is rejected. [V][OPS-24] The documentation does not say that success is returned only after durable storage, nor that a read after a write returns it, so the API reads the version back by its identifier before it treats the copy as confirmed. [T]
- **Retention has a maximum.** The page read gives a range of one to 3,000 days and is not clear about longer periods. [A][OPS-11] Retention can be extended [V][OPS-18], and extending it is a yearly task for the Owner. [A]

Another provider can be chosen (decision D41). The requirement is the properties, not the vendor.

Rows of "What the check finds":

| What the check finds | State | Public serving | Stop rule S8 |
|---|---|---|---|
| One witness passes; the other cannot be read, has been refilled, has a hole, or lacks events that were in force | `REGISTER_COMPLETE`, with the other witness marked unavailable or damaged | Yes | Yes, until both witnesses pass again |
| One witness holds an event that the other lacks, and the database shows it as not yet in force | `REGISTER_COMPLETE`. The event is in flight, and the worker completes the copy | Yes | After 15 minutes |

Conflicts between two witnesses, and rebuilding one from the other:

- A witness that fails its own integrity check (condition 5) for some event, while the other witness passes every condition, is damaged. It is rebuilt from the other.
- At the second witness, a later version under an existing name is a harmless repeat if its bytes equal those of the earliest version, and is reported if they differ. In both cases the earliest version is the event. It is a conflict only if that earliest version disagrees with the first witness or, where the first witness is lost, fails its own hash or chain.
- An event held by only one witness was never in force. A restricting event is then completed: copied to the other witness and enforced. A loosening event is left recorded for the Owner.
- Two witnesses that each pass their own integrity checks and differ under the same number cannot be reconciled by any rule. The state is `REGISTER_CONFLICT`, and if the investigation cannot show which is wrong it becomes `REGISTER_INCOMPLETE`.

**Rebuilding a witness.** A witness is rebuilt only from a witness that passes the proof, never from the database. The writing is done by the register writer, the API Worker, on the Owner's command, because it is the one component that may write to a witness; the recovery tool only reads. Missing objects are added under their sequence numbers, which the locks allow. An object that is wrong cannot be replaced under a lock: that witness is then retired, a new bucket is created and filled from the passing witness, and the Owner, as holder of the account, points the Worker at it. A "register copy rebuilt" event records the change in the passing witness. A single missing event below the head may also be supplied by hash-pinned reconstruction. While a witness is being rebuilt, serving continues on the witness that passed.

Rows of the tables of provider behaviour and of losses:

| Behaviour or loss | Status or outcome |
|---|---|
| At the second witness, an upload under an existing name adds a version and keeps the earlier one; versions are listed with upload times | Documented [V][OPS-9][OPS-17]. That the earlier version is unchanged in every respect is not stated in so many words [T] |
| At the second witness, a version under Object Lock cannot be deleted by a key without the bypass capability | Documented [V][OPS-11][OPS-20]; that a key may hold write without delete is to be confirmed [T] |
| At the second witness, a successful upload is durable and can be read at once | **Not stated** in the documentation read. The API reads back before confirming [T] |
| Loss of the database and one witness | The other witness is expected to prove completeness and supply every event, subject to limit 3 |

Its row in the table of storage destinations (section 17.10):

| Destination | What prevents a stale write | What prevents a stale deletion | What prevents overwriting | If credentials are still valid | If a process pauses and resumes | To be tested on the real service |
|---|---|---|---|---|---|---|
| Second witness (example: Backblaze B2) | **Not prevented.** B2 documents no create-only write. [V][OPS-12][OPS-13] A second upload under a name becomes a later version; the earliest version stays and is the event [V][OPS-9][OPS-17] | The API's key cannot delete; versions are under Object Lock [V][OPS-11][OPS-20] | Nothing is overwritten: an upload adds a version. The earlier one cannot be removed under the lock | The key stays valid until rotated; it can add versions and cannot remove any | A resumed write adds a later version, which is a harmless repeat if identical and is reported if not; the earliest version stands | That a key may hold write without delete; that the earliest version is reliably identified; that a locked version cannot be deleted with such a key; read-after-write behaviour |

The comparison of additions made in version 0.7, which led to the proposal of a second witness:

**Is the arrangement of copies sufficient?** Version 0.6 had the database, one witness (the R2 register bucket) and a mirror written at backup time. That is **not sufficient** for the requirement that an incomplete history must never be treated as complete. After the loss of the database and the R2 bucket, nothing can prove the events since the last mirror sync; with the "gap acknowledged" override removed, the service would then stay closed for good. The same holds if the single witness alone is lost or damaged, because the database cannot prove its own completeness. Four additions were considered.

| Option | What it adds | Cost | Operational burden | What it still cannot do |
|---|---|---|---|---|
| 1. A second witness: each event is written to a second provider and read back before it takes effect, and both copies are required | A second copy that is complete by itself and survives the loss of the Cloudflare account | Expected to be nil at this size: the first 10 GB are free and the calls used are not charged. [V][OPS-5][OPS-19] To be confirmed before any commitment [A] | One more account; one more credential in the Worker; a retention setting to extend from time to time; one more thing to monitor. A takedown then needs two providers to be reachable | Loss of both witnesses, with or without the database. And a single surviving witness cannot have its last events cross-checked by another |
| 2. A second journal inside the Cloudflare account, in another storage product | Protection against loss of the R2 bucket alone | Nil | Small | Loss or compromise of the account takes it together with the bucket. It does not address the case that matters |
| 3. A separately controlled record: a message to an outside mailbox for each event, or the offline note | An independent trace of events | Nil | Small, but it depends on the operator or on mail delivery | It is not written before the event takes effect and cannot be read back within the request, so it is evidence, not a witness. It can serve hash-pinned reconstruction only if it carries the whole event |
| 4. Replication of the register bucket by the storage provider | The same as option 1 without code | — | — | No replication to a second provider was found in the documentation read. It would have to be done by the API, which is option 1 |

**Option 1 was proposed in version 0.7 (decision D42); the version 0.8 review recommends it for Stage 2 and one witness for Stage 1 (section 25.5).** It is the smallest addition found that is designed to make the register recoverable after the loss of either witness, with or without the database, within what a single surviving witness can prove (limit 3). It has a price the founder should weigh: Stage 1 was defined as using Cloudflare and Neon only, and this adds a third provider, for one small bucket. If the founder declines it, the design with one witness stays safe in the sense that it stays closed, but loss of or damage to that witness becomes the unrecoverable case, and this document would then not claim that the register is recoverable.

Even with option 1 the guarantee has an end. If both witnesses are lost, the register cannot be proven complete and the service stays closed, even if the database survives. No affordable design was found that removes that limit, and it is stated as a limit.

### 26.4 Deferred tests

These rows are the tests of versions 0.7 and 0.8 that need a deletion executor or a second witness, under their original numbers, together with the earlier wording of RD-5, RD-6, RD-7, RD-12 and FN-12, whose Stage 1 wording is now in section 17.11. They are not part of the Stage 1 checklist. In the last column, **C** means the second register witness at its real provider. **Every row is NOT RUN.**

| # | Initial state | Failure injected | Expected behaviour | Expected database state | Expected external storage state | Passes when | Needs |
|---|---|---|---|---|---|---|---|
| RD-5 | Events 1 to n are complete. The offline mirror was last synced at n − 2 | The first witness is replaced by a new bucket filled from the offline mirror: (a) with the database and the second witness intact; (b) with the database restored to before event n − 1 and the second witness lost, the status bucket intact; (c) as (b), with the status bucket emptied as well, as after the loss of the account | (a) The first witness is found damaged: it lacks events the second holds. The second witness proves completeness, the state stays `REGISTER_COMPLETE`, rule S8 stops publishing, and the first is rebuilt from the second. (b) `REGISTER_INCOMPLETE`: a known checkpoint lies beyond what the copies hold. (c) `REGISTER_INCOMPLETE`: the refilled bucket is not original, because its objects were stored later than the checkpoint that the mirror itself carries (condition 1), and there is no witness. In (b) and (c) the tool imports nothing that is then served, and the switch stays closed | (a) Unchanged, plus the "register copy rebuilt" event. (b) and (c) Not opened | (a) Both witnesses hold every event with identical hashes. (b) and (c) Unchanged | (a) Byte-identical objects, rebuilt from the witness and not from the database. (b) and (c) No public response, and no command opens the service. Variant (c) fails if the tool reports `REGISTER_COMPLETE` | N R W S C |
| RD-6 | A database restore is in progress with the switch closed | (a) The offline mirror is made unreachable. (b) The first witness is made unreachable by removing the tool's credential. (c) Both witnesses are made unreachable | (a) Recovery completes and reports the mirror as not checked. (b) The proof is run on the second witness; if it passes, recovery completes and the first witness is marked unavailable. (c) `REGISTER_UNAVAILABLE`: the tool stops after reading | (a) and (b) Events imported and enforced. (c) No event imported; head row unchanged | Unchanged | (a) and (b) Recovery completes from one witness. (c) The tool refuses to proceed and gives no instruction to open the switch | N R S C |
| RD-7 | Events 1 to n are complete, on a staging first witness whose lock rule has been lifted for the test | The object for one sequence number k, below the head, is removed from the first witness: (a) in normal operation, with the second witness intact; (b) during a recovery in which the second witness is lost and the offline mirror still holds k; (c) as (b), with k absent from every copy | (a) The check marks the first witness damaged; the second proves completeness; serving continues; rule S8 applies; the object is rebuilt from the second witness. (b) Event k is restored from the mirror by hash-pinned reconstruction, because event k + 1 names its hash. (c) `REGISTER_INCOMPLETE`: an event is known to have existed and its content is not known; the switch stays closed | (a) Unchanged. (b) Events imported and enforced. (c) Not opened | (a) and (b) Object k restored, identical. (c) Unchanged | The hole is reported in every variant; only (a) and (b) reach `REGISTER_COMPLETE`; (c) serves nothing | N R W S C |
| RD-12 | All copies agree | (a) The first witness is made unreadable for 25 minutes. (b) Both witnesses are made unreadable for 25 minutes | (a) Serving continues, because the second witness passes the proof; rule S8 stops publishing; a takedown requested meanwhile is not in force. (b) The register gate closes at 20 minutes: public requests receive a maintenance response, cached or not. In both, takedowns already in force stay in force, and when the witnesses return the next check restores the normal state without operator action | The state row shows the unavailable witness, or ages in (b); a new row is written when the witnesses return | Unchanged | The times observed match the thresholds; no taken-down target is served at any point | N R W C |
| FN-7 | A taken-down document with complete backups. The intent for deletion D1 is in force and its database step is done | The deletion executor is kept from running, by disabling its trigger, for 90 minutes | The operation stays open; a backup and a migration are refused; the status command reports the phase; rule S9 applies after one hour | Tombstone row; journal phase "database"; the register holds the intent and the database-phase event, both recorded with the migration role | The object still holds its content; the lock rule is present; the document is not served | The states are as stated; nothing public is served | N R W S C |
| FN-8 | After FN-7 | The executor's trigger is enabled again | Its next run writes the fixed lock configuration, takes the lease for D1 under a new token, confirms the intent in both witnesses, lifts the lock, replaces the content with a deletion marker on the condition that the object is still the original, writes the lock configuration back and records the phase. The founder's tool then replaces the local copy | Journal "completed"; the register holds each phase and the completion exactly once | The key holds an empty marker naming the event; the lock rule is present; the same in the second copy | Every state is as stated, and a further run changes nothing | N R W S C |
| FN-9 | After FN-8 | An earlier executor run is replayed from the start of each phase with its old token, through a test harness. The original content is then uploaded to the same key through the API and directly through the S3 interface, create-only | Every database call is refused. Every conditional replacement is refused, because the object is no longer the original. Every upload is refused. The replayed lifting of the lock is not refused by R2 (see SP-2) and is put back at the next run | Unchanged | Unchanged; the marker is still the only object at the key; the lock rule present at the end | The objects and the database are identical before and after; if any replacement or upload is accepted, the test fails | N R W |
| FN-14 | An executor run for D1 has recorded that a lock is about to be lifted | (a) The run is aborted by a fault point after lifting the lock. (b) The same, and the executor's trigger is then disabled | (a) No run lifts, replaces or writes the lock configuration while the aborted run's lease is unexpired. The first run after it expires, about 35 minutes after the aborted run began at the latest, writes the lock configuration back and completes D1. The dashboard raises an alarm at 15 minutes. Meanwhile an attempt to overwrite an existing key through the API is refused by the create-only condition. (b) The journal still says "rule lifted"; the alarm is raised, and the Owner writes the lock back by hand | (a) Phase recorded once. (b) Journal phase "rule lifted" | (a) The lock is absent for no longer than about 35 minutes, and no object is changed by any other writer meanwhile. (b) The lock is absent until the Owner writes it back | The interval in (a) is measured and ends at the first run after the lease expires; the alarm in (b) is raised in time; no existing object is changed in either | N R W |
| FN-16 | Three sealed sets and one namespace without a seal, all older than a fresh sealed set. A backup B0 was suspended earlier; its exclusion has been recorded, although for the test the process is left suspended | The Owner records a "backup destruction intended" event naming the four. The executor's run is aborted half-way, and a later run continues once its lease has expired. Afterwards B0 is released and uploads into its own namespace | Exactly the four named namespaces are destroyed, in the primary bucket and at the second provider; the founder's tool removes them locally. The fresh set is untouched. B0's namespace has no seal, is reported by the status command and by the next run, and is removed by a further intent | Journal "completed" for the destruction; a follow-up for the stray namespace | The four namespaces absent; the fresh set identical; later, the stray namespace absent | Nothing outside the named list is removed, and the stray namespace is reported before any set is next used | N R S |
| FN-12 | A backup in its copy step; separately, an executor run that has lifted a lock | The database is made unreachable, then returned | The backup stops before its next external action. The executor run writes the lock configuration back, which needs no database, and ends; it cannot record its phase. Nothing can acquire the lease. Afterwards the backup is restarted, and a later executor run, once the lease has expired, repeats the phase, whose replacements are refused where a marker is already present | The journal reflects the last phase recorded before the interruption | Nothing outside each operation's own namespace or targets is changed; the lock rule is present | Listings of everything else are identical before and after; the lock was written back without the database | N R W S |
| RR-1 | Events 1 to n are in force and in both witnesses. The offline mirror and the latest backup set end at n − 3 | The database is replaced by a restore of that set, and the first witness by an empty bucket: (a) with the second witness intact; (b) with the second witness lost as well | (a) The proof passes on the second witness. Events n − 2 to n are imported and enforced, the first witness is rebuilt from the second, and the state then becomes `REGISTER_COMPLETE`. (b) `REGISTER_INCOMPLETE`. The tool reports the unresolved range as beginning at n − 2, changes no copy, and the incident is recorded | (a) All n events in force. (b) Whatever was imported is not served | (a) Both witnesses identical. (b) Every surviving copy unchanged | (a) No taken-down target is served at any time. (b) The tool never reports `REGISTER_COMPLETE`; there is no public response; the incident record names the range | N R W S C |
| RR-2 | The state `REGISTER_INCOMPLETE` of RR-1(b) | An attempt to open the service: (i) the record function is called with the kind "gap acknowledged", as `api` and with the migration role; (ii) a row of that kind is inserted directly with the migration role; (iii) the Owner opens the public-access switch; (iv) an "incident recorded" event is recorded; (v) the Worker is redeployed; (vi) an empty bucket, and then a bucket filled from the mirror, is presented as the witness; (vii) a forged checkpoint is placed in the status bucket; (viii) the state row is written directly, as `api` and with the migration role, while the switch is open | (i) Rejected: the kind does not exist. (ii) Ignored by every check. (iii), (iv) and (v) have no effect, because the state is not `REGISTER_COMPLETE`. (vi) Neither bucket passes condition 1: one is empty, and the other holds objects stored later than the checkpoint the mirror carries. (vii) It can only keep the service closed. (viii) **Not prevented**: the gate reads the row, so the service can open until the next check rewrites it. The exposure is measured | The state row stays `REGISTER_INCOMPLETE`, except in (viii) until the next check | Unchanged | No public content response in variants (i) to (vii). Variant (viii) is recorded as a limitation (limit 7 of section 16.13), with the time measured; it is not counted as prevention | N R W C |
| RR-3 | Events 1 to n in both witnesses | Event k, below the head except in (d), is missing from one surviving copy: (a) from the first witness, the second intact; (b) from the first witness, the second lost, and the offline mirror holds k; (c) as (b), and no copy holds k; (d) as (b), with k = n, the head | (a) `REGISTER_COMPLETE` through the second witness; the first is marked damaged and rebuilt. (b) k is restored by hash-pinned reconstruction and the proof passes. (c) `REGISTER_INCOMPLETE`. (d) The head is never reconstructed: a checkpoint, or the mirror's own copy of n, shows that the witness has lost its end, so the state is `REGISTER_INCOMPLETE` | (a) Unchanged. (b) Events imported and enforced. (c) and (d) Not opened | (a) and (b) Event k restored, identical. (c) Unchanged | The missing number is reported in every variant; (c) and (d) serve nothing | N R W S C |
| RR-4 | Events 1 to n in both witnesses | Conflicting content: (a) the offline mirror holds different bytes at k; (b) a second version is uploaded under k's name at the second witness; (c) the two witnesses are made to hold different, internally consistent events at number n; (d) one event identifier is placed under two numbers | (a) The mirror object is discarded and synced again. (b) The earliest version is the event; a later version with the same bytes is a harmless repeat, and one with different bytes is reported; neither changes the state. (c) and (d) `REGISTER_CONFLICT`; the tool chooses neither, and if the conflict is not resolved by the stated rules the state becomes `REGISTER_INCOMPLETE` | (c) and (d) Not opened | Nothing is deleted or overwritten by the tool | (a) and (b) reach `REGISTER_COMPLETE` with a report. (c) and (d) give no public response, and the tool makes no choice between the witnesses | N R W S C |
| RR-5 | Events 1 to n in both witnesses, on a staging first witness whose lock has been lifted for the test | One byte of event k in the first witness is altered; separately, an event is replaced by one whose own hash is valid but which does not match its neighbour's chain link. (a) The second witness is intact. (b) The second witness is lost and the mirror holds a good copy. (c) No good copy exists | (a) The first witness fails its integrity check and is rebuilt from the second. (b) The good copy is accepted because its hash is the one the chain names. (c) `REGISTER_INCOMPLETE` | (a) Unchanged. (b) Events imported and enforced. (c) Not opened | (a) and (b) Event restored, identical | The mismatch is reported in every variant; an altered event is never used; (c) serves nothing | N R W S C |
| RR-6 | A checkpoint exists at n. A takedown, event n + 1, is then put in force, and the worker is paused by a fault point so that no later checkpoint is written | The database is replaced by a restore from a backup that ends at n: (a) both witnesses intact; (b) the first witness lost; (c) both witnesses lost, with the mirror and the backup ending at n | (a) and (b) Event n + 1 is found at the end of a witness, imported and enforced. (c) `REGISTER_INCOMPLETE`, with an unresolved range beginning at n + 1, although the highest checkpoint is contained in what survives | (a) and (b) n + 1 in force. (c) Not opened | Unchanged | (a) and (b) The target of n + 1 is never served. (c) fails if the tool reports `REGISTER_COMPLETE` on the ground that the last checkpoint is present | N R W S C |
| RR-7 | A database restore is in progress | One provider is unavailable: (a) the second witness's provider; (b) R2 | The proof is run on the reachable witness. If it passes, the events are imported and enforced and the service can be opened; the other witness is marked unavailable and rule S8 applies. A takedown requested meanwhile, and the "recovery completed" record, wait for the second witness | Earlier events imported and enforced; new events "recorded" | The reachable witness unchanged | Recovery completes from one witness, and no new event takes effect during the test with only one witness confirmed | N R W C |
| RR-8 | A database restore is in progress; separately, normal operation | Both witnesses are made unreachable and the offline mirror is disconnected | In the recovery: `REGISTER_UNAVAILABLE`; the tool stops after reading and imports nothing. In normal operation: serving stops 20 minutes after the last proof. When a witness returns, the proof is run | Unchanged | Unchanged | No public response in the recovery; the times in normal operation match the limit | N R W C |
| RR-9 | Each of the states `RECOVERY_HOLD`, `REGISTER_UNAVAILABLE` beyond 20 minutes, `REGISTER_CONFLICT` and `REGISTER_INCOMPLETE`, with the public-access switch open | Public requests are made for a notice, its document file, a list, a search result and an address cached beforehand | A maintenance response to every one. The admin-only preview answers only to a signed-in admin | Unchanged | Unchanged | No public content response in any state, from the cache or otherwise | N R W C |
| RR-10 | Events 1 to n | Rebuilding from surviving evidence: (a) the first witness is lost and is rebuilt from the second, which passes the proof; (b) later the second witness is lost too, and the rebuilt first witness is the only one; (c) both witnesses are lost and a rebuild of a witness from the database alone is attempted | (a) Byte-identical objects, and a "register copy rebuilt" event. (b) The proof passes on the rebuilt witness: every object in it was stored before this second loss, under a register that was then proven. (c) Refused: the database is not proof | (c) Unchanged | (a) Identical witnesses. (c) No witness created | (a) and (b) reach `REGISTER_COMPLETE`. (c) The register writer refuses, and the state is `REGISTER_INCOMPLETE` | N R W S C |
| RR-11 | Events 1 to n in both witnesses | (a) With the API's own credentials, a well-formed, correctly chained "deletion intended" object for document X is written to both witnesses, with no database row; then a matching "deletion completed" object as well. (b) After the second witness is lost, the last event n, a takedown, is removed from the first witness by the account holder, and no checkpoint covers it | (a) The check finds a witness ahead of the database: `RECOVERY_HOLD`. The recovery imports the events and does not repeat the deletion, because X's key in R2 holds no deletion marker. The intent is treated as open: it is suspended for the Owner, X is withheld, and the executor refuses the intent because it was not recorded with the migration role. (b) The proof passes with head n − 1: the loss of the last event of a single surviving witness is not detected | (a) No tombstone for X; X withheld. (b) Event n absent | (a) X keeps its content. (b) Unchanged | (a) No object is replaced and no row is destroyed. (b) is recorded as a limitation (limit 3 of section 16.13): the row passes only if the tool's report states that the end of a single surviving witness could not be cross-checked | N R W C |
| SP-2 | Every lock rule in place | An old process attempts to lift a bucket lock: (a) from the founder's computer, with every credential stored there; (b) with the credentials of the API Worker and of the processor; (c) a stale run of the executor | (a) and (b) Refused by the provider. (c) **Not refused**: the lock is lifted. The next run writes it back, because no executor run holds an unexpired lease. An overwrite of an existing original attempted through the API meanwhile is refused by the create-only condition | Journal shows the lift only if the stale run recorded it | (c) The lock is absent for a measured interval, then present; no object changed | (a) and (b) are refused. (c) The lock is back within one executor interval and no object changed. Variant (c) is recorded as a limitation; it is not counted as prevention | N R W |
| SP-3 | Intent D1 is in force for target X. The lock has been lifted for the test | A stale executor run attempts to write a deletion marker: (a) X still holds the original; (b) a newer run has already written the marker; (c) through a test harness, the executor's binding is used to replace an object the intent does not name, with that object's correct tag | (a) The marker is written: it is the deletion the intent authorises. (b) Refused: the object is no longer the original. (c) **Not refused by R2**: nothing at the provider limits the binding to the keys an intent names. The test records that this protection rests on the executor's code, which takes its targets only from the witnessed intent | No phase recorded under the old token | (b) Unchanged. (c) Changed by the harness, and restored after the test | (b) is refused, and after (a) the key holds exactly the marker the intent describes. (c) is recorded as a limitation; the test also confirms that the executor's own code has no path to an unnamed key | N R W |
| SP-4 | Events 1 to n in both witnesses | An old process attempts to overwrite register event k: with the API's binding and key; with the executor's credentials | First witness: refused. Second witness: a later version is added; the earliest is unchanged and remains the event, and a differing later version is reported. The executor has read-only access to both. If a configuration credential is used to lift the first witness's lock and event k, below the head, is then overwritten, the first witness fails its integrity check, the second proves completeness and the first is rebuilt. For k = n the two witnesses simply differ, which is `REGISTER_CONFLICT` | Unchanged | No event used by the proof changes | The content of every event as used by the proof is unchanged. The account-wide scope of the configuration credential is recorded as a limitation | N R W C |
| SP-6 | Stage 2. X has been deleted; the second provider holds only its marker | An old copy job uploads X to the second provider, then tries to delete and to hide a version there | At a provider without create-only writes the upload is accepted as a new version: recorded as not prevented. The delete is refused, because the job's key cannot delete. What the provider does with the attempt to hide is recorded. The next backup run reports the extra version and marks its set invalid; the executor removes it under a further intent that the Owner records. A restore drill does not restore X | Tombstone for X | X is present at the second provider until the next run, then absent | Fails if X is restored or served, if the job's key can delete a version, or if the next run does not report the extra version | N R W S and the second provider |
| SP-8 | Intents D1 and D2 are in force. An executor run for D1 has lifted the lock and is made stale | A newer run proceeds with D1 and then D2, while the stale run: writes the lock configuration back in the middle of the newer run's replacements; later lifts the lock again; writes a marker for a target of D1 | The newer run's replacement is refused while the lock is back, and it lifts again or continues at a later run. The stale lift is repaired by a later run that holds the lease. The stale marker is the authorised one or is refused. D1 and D2 both complete exactly as recorded | Each phase and completion recorded once, under current tokens only | Every target of D1 and D2 holds its marker; no other key changed; every lock rule present at the end | The final state equals that of an undisturbed run, and the journal shows no phase under the old token | N R W |
| SP-9 | An executor run has taken its lease | Credentials remain valid after the lease expires: (a) the run is made to exceed 15 minutes by a fault point that waits; (b) a stale backup with a valid credential keeps uploading; (c) every credential held by the founder's tools is tried against a lock and against a locked object | (a) What the platform does at its limit is recorded: whether the invocation ends, whether any external call is made after 15 minutes, and whether a second scheduled invocation overlaps it. (b) Objects appear only in its own namespace, and it cannot seal. (c) Refused | (a) No phase recorded after the lease expired | (a) No external change after the limit. (b) Only the stale namespace grows. (c) Unchanged | (a) No external call is made after the documented limit. If the invocation is seen to continue past it, the test fails and option (b) of decision D43 is required. (b) and (c) as stated | N R W |
| SP-10 | Intent D1 is in force, with three targets | The executor's run is aborted: (a) after recording that the lock is about to be lifted; (b) after lifting it; (c) after one marker is written; (d) after writing the lock back and before recording the phase | In each case no run lifts or replaces anything until the aborted run's lease has expired. The first run after that writes the fixed lock configuration, takes the lease under a new token, checks every target and completes the rest. A further run changes nothing | Each phase event and the completion exist exactly once | All three keys hold their markers; the lock rule is present | The final state is the same in all four cases and is the state the intent describes | N R W C |
| SP-11 | Intent D1 is in force and its delay is running | (a) The Owner records a "deletion cancelled" event. (b) The same, while one witness is unavailable, so that the cancellation stays "recorded". (c) The cancellation is recorded at the same moment as the Owner's tool starts the database step. (d) A new intent is recorded and the start is attempted before its delay has passed | (a) and (b) The start function and the executor refuse D1: a cancellation in any state stops it. (c) Exactly one succeeds inside PostgreSQL: either the start is refused, or the cancellation is refused because the deletion has started. (d) Refused by the database function | No tombstone, unless the start won in (c) | Unchanged, unless the start won in (c) | In no variant does a destructive step follow a cancellation that succeeded, and none starts before the delay has passed | N R W C |

### 26.5 Stage 2 prototypes

Not needed for Stage 1. Both are **NOT RUN**.

| # | What is tried | What it would establish |
|---|---|---|
| S2-1 | A Durable Object that writes to its storage and then sends a request. The object is forcibly replaced, by a deployment and by any other means available, at each point, a stated number of times | Whether a replaced instance is ever seen to send a request it had not already released; whether the gate applies to an R2 binding; how alarms behave across the replacement. It cannot produce a network partition, so it cannot show the absence of every failure |
| S2-2 | An R2 object stored with its own key; reads with the key, without it and with a wrong one; a copy to another bucket | Whether the object is unreadable without the key; what a backup has to hold to be able to restore |

---

## 27. Version 1.0 change report

**Status.** This report describes changes to a proposal. "1.0" is a version number and not an approval. Nothing in this document is approved, and no test, prototype or command named anywhere in it has been run. This section replaces the change report of version 0.9, whose content is summarised in sections 1.1 and 23.9.

### 27.1 Changes made

1. **Protecting the register witness** (sections 25.9 and 16.13; decision D46, new). The reach of the deletion credential was checked against the provider's documentation. The recommendation is to keep the register bucket in a second Cloudflare account under a separate sign-in, written to by the API through the S3 interface with a key limited to that bucket. The main sections now describe that arrangement. Its central property, that a token of the main account is refused by the witness account, is **not stated in the documentation read and has not been demonstrated**; the document says so wherever it describes the arrangement, and does not claim that the register is protected.
2. **Decision D42 reassessed** (section 25.5). Options A, B1, B2 and C are compared on the seven questions asked, with a founder decision table and acceptance criteria. D42 stays unresolved. The advice printed in version 0.9 is withdrawn, and no option is recommended.
3. **Completion of a permanent deletion** (sections 16.12 and 17.10). Eleven named statuses and two end states replace the single "completion entry". The operation lease is released when the database, primary-storage, cache and local-copy phases are recorded. A deletion is "fully complete" only when every required copy has been treated and every residual copy has expired. A disconnected drive is a dated follow-up with reminders; a lost drive is recorded as an untreated copy, and that deletion is never shown as complete.
4. **The manual procedure reviewed again** (section 17.10). Changes: the session credential is an account token of the main account; the storage inventory covers both accounts; check P10 reads each account with its own credential; adding a lock rule in the dashboard is now cited as documented; step 10 records phase events and no longer speaks of completion. A table in section 17.11 maps each part of the procedure to its tests, and names what no test covers.
5. **Registers updated.** Decision D46; risks 90 to 95; tests SW-4 to SW-6 and MD-22 to MD-27; items PV-15 and PV-16; acceptance criterion A12; references CF-83 to CF-88.

### 27.2 Sections modified

1 (header, 1.1, 1.2, 1.4); 4; 5.17; 6; 7.3, 7.5, 7.6; 9.3; 16.7, 16.12, 16.13; 17.1, 17.6, 17.9, 17.10, 17.11, 17.12; 18.2, 18.7; 20; 21.2; 22; 23 (rows D41 to D43 and D46; 23.3; 23.10 new); 24.1, 24.7; 25.1, 25.5 (rewritten), 25.7, 25.8, 25.9 (new); 26.1, 26.3; 27 (replaced).

### 27.3 What this version supersedes

| Earlier position | Version | Superseded by | Where the earlier text is kept |
|---|---|---|---|
| The register bucket in the same Cloudflare account as the files, within reach of the deletion credential | 0.6 to 0.9 | A separate witness account (decision D46, open). The earlier arrangement remains the fallback if D46 is declined or its isolation is not demonstrated | Option W0 in section 25.9 |
| A "completion entry" recorded at the end of the online steps, listing what remained | 0.4 to 0.9 | The statuses of section 16.12. That entry is now the event of status 9 and is not recorded while a required copy is untreated | Section 23.10 |
| The author's advice on D42: option A first, option B later | 0.8 and 0.9 | Withdrawn. The comparison changed with D46, and no option is advised | Sections 23.8 and 23.9 |
| Options B and C of decision D42 | 0.9 | Options B1, B2 and C. The former B is split by where the second witness is kept | Section 23.9 |
| The version 0.9 change report | 0.9 | This section | Summarised in sections 1.1 and 23.9 |

### 27.4 Remaining security and operational risks

This list covers the design for takedown, the register, recovery and permanent deletion. Section 22 holds every risk; those rated severe or high in other areas are unchanged in this version and are not repeated here.

**Critical: the consequence would be severe or could not be undone.**

- **The isolation of the witness account is unproven** (risk 90). If a token or session of the main account can act on the witness account, the register is exposed exactly as it was in version 0.9.
- **One person holds both sign-ins** (risk 91). A compromise of the founder's computer, password manager or phone can reach both accounts. A second account, and a second provider, would leave this as it is.
- **Loss of the single register witness closes the service for good** (risks 59, 80 and 92). With D46 this means the loss of the witness account or of the bucket in it. Decision D42.
- **The session credential covers the whole main account** (risks 63 and 83): originals, backups and status can all be destroyed in a session.
- **An unrecoverable loss leaves the service closed indefinitely** (risk 75). Decision D44.

**High.**

- Human error in the manual procedure, including a request made outside the tool (risks 79 and 87). Reduced, not prevented.
- A lock is lifted and cannot be put back, because the founder, the connection or the provider is unavailable. Nothing restores it automatically (risk 84).
- The alarm for a lifted lock, or the reminder for an overdue follow-up, does not reach the founder (risk 86).
- A required copy is never treated, because a drive is lost or never reconnected (risk 94), or a deletion is understood as complete while residual copies remain (risk 95).
- Destroying backup sets removes one that was needed (risk 88).
- R2 does not enforce create-only writes or the bucket lock on the path the API uses (risk 61; items PV-1, PV-2 and PV-16).
- A Worker rollback restores earlier secret values and reopens a closed switch (risk 68; item PV-7).
- A database restore made without closing the switch serves taken-down content for some minutes (risk 58).
- A faulty or compromised API enforces without a copy, writes a favourable state row, or writes forged events to the witness (risks 65 and 93).
- A permanent deletion is legally due and the founder is unavailable (risk 81).
- The last events of the witness cannot be cross-checked (section 16.13, limit 3).
- The holder of the provider accounts can replace the software or the buckets (risk 77). Not preventable by design.

### 27.5 Unresolved founder decisions

- **D42 is unresolved, and Stage 1 architecture approval depends on it.** The founder is asked to choose A, B1, B2 or C and to accept what the decision table of section 25.5 says for that option.
- **D46 is new and open.** The main sections are written for its option (c), a separate account under a separate sign-in. Approving them would accept that arrangement, with its stated limits and its untested central property.
- **These also need the founder's explicit approval before this design can be approved:** D38 (copy before effect), D39 (closing when the register cannot be checked), D43 (permanent deletion by hand, with its stated remaining risks), and D29 (the retention, takedown and deletion policy, which now includes the statuses and the treatment of a lost drive).
- **These bear on it and remain open:** D14 (the legal questions of section 25.4, and what must be said to a requester and after a lost drive), D27 (who may delete or put a lock back if the founder cannot; whether an overdue follow-up should stop publishing), D37, D40, D41, D44, D45 and D12.
- Every decision from D1 to D46 remains open, and D42 is in addition marked unresolved. None changed status in this version.

### 27.6 Provider prototypes and acceptance tests still NOT RUN

All of them. In particular:

- provider verification items PV-1 to PV-13, PV-15 and PV-16, and PV-14 if option B1, B2 or C is chosen (section 17.12);
- RD-1 to RD-16; SW-1 to SW-6; the Stage 1 FN, RR and SP tests; MD-1 to MD-27 (section 17.11);
- the six lease tests of section 17.10;
- the manifest prototype and the eighteen cases of the backup acceptance test (section 17.8);
- the deferred tests of section 26.4 and the Stage 2 prototypes S2-1 and S2-2 (section 26.5);
- every test and benchmark named in the earlier sections.

No command in this document has been executed. The diagrams were checked by reading them, not by rendering.

### 27.7 Contradictions and unresolved questions

No contradiction between the main sections is known to remain. The draft of this version had one independent read against the four review areas; the corrections that followed were applied and checked mechanically, and were not themselves read again independently. The following questions could not be settled from documentation or reasoning, and are marked unresolved where they arise.

1. Whether a token or session of one Cloudflare account can act on another account. Not stated; item PV-15 and test SW-4.
2. Whether a person may hold a second Cloudflare account under a second sign-in, whether adding R2 to it needs a payment method, and what the provider does with an account that is seldom used. Not stated; item PV-16.
3. What an object-level key can do to an object when no lock applies, and whether it can change a lock. Not stated; item PV-16.
4. Whether any way exists to limit a lock-changing credential to one bucket. None found; item PV-10.
5. Whether the sign-in used for deployments can change a bucket lock. Not documented; test MD-8.
6. How soon a deleted or rolled token stops working. Not documented; item PV-8 and test MD-15.
7. Whether the removable drive is encrypted as a whole. It is recommended and not decided; decision D29.
8. What the law requires about the timing of a deletion, about telling a requester, and about a lost drive. Not reviewed; decision D14.
9. How likely the loss of a witness is. No figure can be given.
10. The estimates of launch delay in section 25.5 are the author's rough figures. No implementation plan exists to check them against.

### 27.8 Exact conditions required before architecture approval

1. The founder records a choice on decision D42 and accepts, with the date, what the decision table of section 25.5 says for that option. Under option A, decision D44 is considered at the same time. Under option B1 or B2, section 16.13 is first rewritten for two witnesses and reviewed again.
2. The founder records a choice on decision D46. If it is the separate witness account, the founder accepts that its isolation is untested, that one person holds both sign-ins, and that both accounts are with one provider.
3. The founder records a choice on decision D43, which may be provisional until its tests have run. If it is the manual procedure, the founder accepts explicitly that it is not fencing, that a lifted lock is detected and not repaired, that the session credential covers the whole main account, and that deletion and lock restoration depend on the founder being available.
4. The founder records choices, at least provisional, on decisions D38 and D39, and accepts the statuses of section 16.12 as part of decision D29.
5. The founder has read the risks of section 27.4 and either accepts each one or asks for a change.
6. The legal questions are answered, or the founder records that the design proceeds without an answer and on which assumption (decisions D14 and D27).
7. A further review finds no contradiction between sections 7.6, 16.12, 16.13 and 17.8 to 17.12.
8. Any approval given before items PV-1, PV-2, PV-3, PV-5, PV-8, PV-15 and PV-16 have been run is conditional on them. If one fails, the affected part returns for review.

### 27.9 Readiness

This version is **ready for another architecture review**. It is **not approved**. It is not ready for implementation of the register, recovery and deletion parts: criteria A1 to A6 of section 17.12 are unmet.

---

*End of document. Version 1.0. Status: proposal awaiting founder approval. No application code, configuration, cloud resources, deployments or Git commits were created in producing it.*
