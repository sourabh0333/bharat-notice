# Bharat Notice — database (Phase 1 publishing core)

Status: **Phase 1, implemented under the re-grant of 2 December 2026** (`docs/FOUNDER_DECISIONS.md` §4.1). **Accepted by the founder on 2 December 2026** ("Accept the core"), with the nine design choices below. PostgreSQL 18.

## Files and run order

| Order | File | Run as | Purpose |
|---|---|---|---|
| 1 | `roles.sql` | administrative role | Roles `migrator`, `api`, `backup` (NOLOGIN until a password is set) |
| 2 | `setup-database.sql` | administrative role | Database `bharat_notice`, schema `app`, `public` locked down |
| 3 | `migrations/0001_core_schema.sql` | `migrator` | Tables, types and constraints |
| 4 | `migrations/0002_guards.sql` | `migrator` | Immutability and draft-only (PUB-1) triggers |
| 5 | `migrations/0003_functions.sql` | `migrator` | Publish, withdraw, lifecycle, correction, language verification, admin functions |
| 6 | `migrations/0004_privileges.sql` | `migrator` | Privilege matrix (who may do what) |
| 7 | `migrations/0005_launch_categories.sql` | `migrator` | The three launch categories and their field rules (§14.7 columns approved by the founder, 2 Dec 2026) |
| 8 | `migrations/0006_reference_lists.sql` | `migrator` | 23 districts and 31 issuing bodies (approved 2 Dec 2026; sources in `REFERENCE_LISTS_PROPOSAL.md`). No official domains: added one by one after terms review |
| 9 | `migrations/0007_corrections.sql` | `migrator` | Corrections and later versions (V6/V7): `start_correction`, `abandon_correction`, supersede inside `publish_notice_version` (approved 5 Dec 2026) |
| 10 | `migrations/0008_issuing_offices.sql` | `migrator` | District issuing offices (linked to district and parent department) and two missing departments (approved 5 Dec 2026) |
| 11 | `migrations/0009_idempotency.sql` | `migrator` | Idempotency keys for admin API changes (MVP S12; Phase 2) |

Migrations are **hand-written SQL** (founder decision: Drizzle Kit is not used). Each file is applied once, in order, in its own transaction.

The Drizzle schema in `apps/api/src/db/schema.ts` is a typed **mirror** of these migrations for the API's queries; it never creates or changes anything. The role test "the Drizzle schema mirrors the migrations" checks every table, column, type, nullability, default and enum value against the migrated database.

## Sources and decisions followed

| Topic | Source |
|---|---|
| Entities and structural rules | Architecture §11 (proposed); MVP spec §6.2 (draft) |
| Five enforcement layers; publish function steps 1–7 | Architecture §14.3 (proposed) |
| Language readiness, language verification and hash | Architecture §14.4; founder decision: **three stored statuses** (draft, verified, withheld) |
| Field statuses and R/D/O rules | Architecture §14.7 |
| Draft-only inserts and child-table triggers (PUB-1) | Correction proposal PUB-1 |
| Second check before publishing | Founder decision MVP-D4: **re-check the next day, before publishing** |
| Corrections | Founder decision FD-11: **automatic "under correction" marker**; languages re-checked |
| Launch categories | Founder decision FD-9; field rules in `0005` approved 2 Dec 2026: jobs = "Recruitment and jobs", schemes = "Welfare schemes", scholarships = "Scholarships" columns of §14.7 |

## Design choices made in this implementation (for founder review)

1. **Corrections and later versions (decided 5 Dec 2026, migration 0007).** A later version is started only by `app.start_correction` (Editor, Verifier or Owner; reason and error source required): it copies the published facts, texts and evidence into a draft, resets every field status to unverified, sets the "under correction" marker and the lifecycle "update_pending". `app.publish_notice_version` then runs every check again (next-day re-check included), marks the old version "superseded" (the only change ever allowed to a published row, and only by the function), moves the pointer, clears the marker and writes the audit row. `app.abandon_correction` (Owner, with a reason) locks a mistaken draft and removes the marker. Replaces the earlier rule:
2. **Languages on later versions (decided 5 Dec 2026):** if any key fact changes (`app.key_facts`: issuing body, dates, apply link, age, fees, benefits, later key dates, where it applies, category facts, list-item structure), Bengali, Hindi and English are all re-checked; otherwise a language whose text is identical to the published version carries its verification forward, and only changed languages are re-checked. Replaces the earlier note:
3. **Second check = one `second_pass` verification record per version**, recorded on a later calendar day (India time) than the latest first reading of every field group.
4. **Server time only.** The `api` role cannot set verification times; they default to the database clock, so "next day" cannot be faked by the API.
5. **Language text hash** (TDP L3a) is computed in the database (`app.language_text_hash`): SHA-256 over a versioned, unambiguous serialisation (`bn-text-v1`) of the language's title, summary, details, search keywords and every list item's text, each Unicode-NFC normalised. The API never supplies the hash.
6. **Takedown** is a `public_access` column on `notice` with no write path yet (TDP P3); the switch approved for testing (MVP-D1) is built in Phase 5. The "under correction" marker table exists with no write path yet (TDP matrix row 24).
7. **Withheld** is one of the three stored language statuses (founder decision), but no withholding path is built: published translation rows stay fully immutable (TDP L2).
8. **Privileges** follow the TDP Rev 2 §5 matrix. Rows the TDP marked DERIVED, ARCH or OPEN carry a `PROVISIONAL` comment in `0004_privileges.sql`.
9. **Lifecycle transitions** implemented: TDP group A (1, 2, 4, 5, 6, 7, 10, 11, 12) and the publish function (3). Group B (provisional), C, D (takedown) and E (M-11 reverse paths) are not built. Publish needs a Verifier or Owner; every other transition needs the Owner (TDP row 32).
