# Bharat Notice — Founder Decisions

| Field | Value |
|---|---|
| Status | Record of founder decisions. Each decision below is quoted in the founder's exact wording |
| Date of decisions | 25 November 2026 |
| Decided by | The founder |
| Prepared by | The AI assistant (Claude), at the founder's instruction. The assistant did not draft, alter or interpret the wording of any decision |
| Source of the decision options | The Founder Decision Document (final version, including the revised FD-7b verification check 6), prepared in conversation on 24–25 November 2026. That document is not a project file |
| Relation to other documents | This file does not modify `docs/FOUNDER_DECISION_REGISTER_STAGE_1.md` or any other project document |

---

## 1. Decisions recorded on 25 November 2026

**FD-1a**
> Phase 0 work acknowledged as reported. This is neither acceptance of outputs nor acceptance of any action.

**FD-1b**
> Phase 0 outputs accepted with the limitations stated in the Founder Decision Document. This does not validate AI-generated conclusions or authorise Phase 1.

**FD-2**
> Phase 0 closed per the proposed closure record.

**FD-4**
> PostgreSQL confirmed as the database engine. The rest of D1 remains open.

**FD-5 (D2)**
> Drizzle.

**FD-3 (MVP-D0)**
> AUTHORISED for Phase 1 only, local, preparation-only mode.

**FD-3 scope clarification**
> The Phase 1 preparation-only authorisation includes exactly the scope and exclusions specified under FD-3, 'Preparation-only scope (a)', in the final Bharat Notice Founder Decision Document reviewed on 25 November 2026.
> This includes the specified category-independent entities, lifecycle, PUB-1, S1–S5 and the schema part of S11, subject to all the stated exclusions and execution restrictions.
> Migration files may be generated only if the process makes no database connection.
> This clarification does not authorise database connections, SQL execution, migration execution, additional npm dependencies, excluded FD-9/FD-10/FD-11 work, or Phase 2 and later work.

**npm dependencies (FD-3)**
> No additional npm dependencies are authorised at this stage. If a dependency is required, stop and request approval with the exact package name and reason.

**Restrictions (stated with these decisions)**
> - No database connections, including PGlite.
> - No migration execution, PostgreSQL integration tests or SQL execution.
> - No software installation outside an explicitly approved dependency list.
> - FD-9, FD-10 and FD-11 remain undecided.
> - No Phase 2 or later work.
> - All Git commits remain manual and require my explicit authorisation.

**Documentation decision**
> I approve creating `docs/FOUNDER_DECISIONS.md` to record these decisions, using my exact wording. Do not modify the existing decision register or any other project documents.

---

## 2. Decisions not yet recorded or approved as of 25 November 2026

| ID | Item | Status |
|---|---|---|
| FD-1c | Record of the historical procedural exception | No decision recorded |
| FD-1d | Post-hoc acceptance of individual actions | No decision recorded; optional |
| FD-6 | Target PostgreSQL major version | No decision recorded |
| FD-7 | Local database environment | No decision recorded |
| FD-7b | Environment trial | Not approved; dependent on FD-7 |
| FD-8 | Recording the Docker deviation | No decision recorded; conditional on FD-7 |
| FD-9 | MVP-D2: categories | Explicitly left undecided |
| FD-10 | MVP-D3: language templates | Explicitly left undecided |
| FD-11 | MVP-D5: correction rules | Explicitly left undecided |
| MM-1 | PostgreSQL 18.6 → 18.7 update | No decision recorded; separate machine maintenance |

The items in `docs/FOUNDER_DECISION_REGISTER_STAGE_1.md` keep the status recorded there.

---

## 3. History

| # | Date | Change | Recorded by |
|---|---|---|---|
| 1 | 25 Nov 2026 | File created with the decisions in section 1 | Prepared by the AI assistant at the founder's instruction; wording by the founder |
