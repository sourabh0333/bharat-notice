# Bharat Notice — UQ-03: Human Security Reviewer Decision

> **DRAFT — DECISION PREPARATION ONLY — NOT APPROVED**
>
> UQ-03 remains **OPEN**. This document decides nothing, appoints nobody, and authorises no test, account, resource, script or deployment.

| Field | Value |
|---|---|
| Item | UQ-03 — Human security reviewer [Register §3.1] |
| Status | **OPEN** |
| Prepared | 24 November 2026, by the AI assistant, for the founder's decision |
| Review status | Not independently reviewed. Prepared by the same AI assistant that wrote the source documents it analyses |
| Effect | None until the founder records a decision in the Founder Decision Register. This document does not change the register, Revision 5, the UQ-04 brief or any other document |

---

## 1. Purpose and status

### 1.1 Purpose

To set out, from the sources, exactly what the human security reviewer requirement says, where it comes from, what is unresolved, and what the realistic options are, so that the founder can decide UQ-03.

### 1.2 What this document is not

- It is not a decision and not a recommendation of a final option.
- It is not a security review, and it does not claim that any human, legal, security, provider or independent review has taken place.
- It does not state or assume any reviewer's identity, qualifications, availability, cost or commitment.

### 1.3 Labels used

- **Source:** what a document explicitly states, quoted where possible.
- **Interpretation:** the assistant's reading. It is not a source statement.
- **Unspecified:** the sources do not say.
- **Conflict:** the sources differ.
- **OPEN:** needs a founder decision.

### 1.4 Four terms that are kept distinct

| Term | Meaning in this document | Where the sources use it |
|---|---|---|
| **Human reviewer** | A person, not an AI model, with the experience the sources name | R5 §9: "by a person with security and storage experience, not by another instance of the same model"; R5 §11 item 5: "A human security reviewer"; Rev, method note and §10 item 4: "A human reviewer with security and storage experience" |
| **Independent reviewer** | A reviewer who is independent of something. No source defines of what: of the author, the founder, the decisions or the operation | Register UQ-03: "Find the independent human security reviewer"; Register evidence category H: "Needs an independent human security review". **R5 and Rev do not use "independent" for the reviewer** |
| **Founder-led review** | The founder personally reviews the security arrangements | UQ-04 brief, Revision 14, Decision 7 (a founder decision in principle, not a source requirement) |
| **Reviewer formally accepted by the founder** | A reviewer, or a review, that the founder records in the register as satisfying the requirement | No source defines an acceptance procedure. The register's status values are OPEN, PROVISIONAL, DECIDED and SUPERSEDED [Register §0] |

These terms are not interchangeable. A founder-led review is a human review. Whether it is an *independent* review is not established. A review becomes *formally accepted* only when the founder records that decision.

---

## 2. Source requirements

### 2.1 Every source statement found

| # | Source and location | Exact wording (quoted) | Scope named | Qualities named |
|---|---|---|---|---|
| S1 | **R5 §9**, "Human review needed" | "**Human review needed** (by a person with security and storage experience, not by another instance of the same model) [Rev §10]: the copy path and its restriction (section 4.1); the register policy and rollback table (section 5); the epoch design (section 4.2); the compromise procedure; the deletion design, before it is ever built." | Five items, listed in the quote | A person; security **and** storage experience; not an AI instance of the same model |
| S2 | **R5 §11 item 5** (a prerequisite before writing Version 1.1) | "A human security reviewer reads sections 4.1, 4.2 and 5, including the caretaker closure (5.5) and the authenticity rule (4.2 b)." | R5 sections 4.1, 4.2, 5, 5.5, 4.2 (b) | Human; security |
| S3 | **R5 §12 Q17** | "**Human review.** Who will review the copy path, the register policy and the epoch design?" | Copy path, register policy, epoch design | None stated |
| S4 | **R5 §2 item 5** | "A new witness prefix (an 'epoch') instead of renumbering slots in place. This is a candidate design and needs a human security review [Rev §9]." | Epoch design | Human; security |
| S5 | **R5 §4, SIM-3 row** | "**Human security review required before adoption**" | Epoch design | Human; security. Timing: before adoption |
| S6 | **R5 §4.2** | "Every step marked 'unproven' depends on the human review." | Epoch recovery sequences | — |
| S7 | **R5 §5** | "If the human review (section 9) finds a case that still needs a marker, it is an **unresolved** item for the correction pass, not something to reintroduce silently." | Register policy | — |
| S8 | **R5 §1** | "**Not an independent external security audit**: every source document and this plan were written by the same AI assistant, and the reviews behind them were internal reviews by instances of the same model" | The whole plan | Describes what R5 is not |
| S9 | **Rev, "How this review was done"** | "They share the author's training, and they may share its blind spots. A human reviewer with security and storage experience should look at the critical findings before the founder relies on them." | The review's critical findings | Human; security and storage experience. Timing: "before the founder relies on them" |
| S10 | **Rev §10 item 4** | "**A human reviewer** with security and storage experience reads the register rules before they are approved, because three rounds of review by instances of the same model kept finding new edge cases." | Register rules | Human; security and storage experience. Timing: before approval |
| S11 | **Rev §9**, epoch row | "To be evaluated, not assumed" | Epoch design | No reviewer named |
| S12 | **Register §3.1, UQ-03 row** | Source: "§12 Q17; §9; §11 item 5". Question: "Who will review the copy path, the register policy and the epoch design?" Needs: "Find the independent human security reviewer". Evidence category: "F (choose a person)". Depends on: "None". Status: "OPEN" | As Q17 | **Independent**; human; security |
| S13 | **Register, evidence categories** | Category definition: "H" = "Needs an independent human security review". §4 heading row "H — Independent human security review", listing: "R-POL; D42 (witness design); D54 (option (a) ...); D27 (caretaker closure); UQ-02 [R5 §9; §11 item 5]" | Those decisions | **Independent**; human; security |
| S14 | **Register §5, Phase 0** | "**0. Enablers** — UQ-04 ...; UQ-03 (find the reviewer); D14 ..." | — | — |
| S15 | **Register, D54 entry and ISS-13** | D54: "H: for option (a), the required copy-path review is identified [R5 §9 'Human review needed'; §11 item 5; §4.1 C2]. For options (b), (c) and (d), the required human-review scope is not specified in the sources and remains unresolved (ISS-13)" | D54 options | — |
| S16 | **Register ISS-18** | "All documents were produced by the same AI assistant and are not an independent audit" | All documents | — |
| S17 | **Audit, "Independence"** | "This audit was produced by the same assistant that drafted Version 1.0 of the architecture. It is therefore not a third-party audit." | The audit | — |
| S18 | **R5 §8.1** (notice verification, not security review) | "When the same person does both, this is **two review passes, not independent verification**." / "It does not mean independently verified, and the publish record must not say so unless a different person did the check." | Notice fact-checking | Shows how R5 itself uses "independent": a **different person** |
| S19 | **UQ-04 brief, Revision 14** (chat only; see section 10) | Decision 7: the founder "will personally review the security arrangements"; "No external security reviewer has been appointed at this stage." §20: completing the founder-led review alone "has not been established or formally accepted as satisfying UQ-03 or the human security-review requirement" | Staging-test security arrangements | — |
| S20 | **V1.0** (`TECHNICAL_ARCHITECTURE.md`) | No human *security* reviewer requirement was found. V1.0's "R7 High-impact information requires human review" concerns publishing content, not security review | — | — |

### 2.2 Answers to the five questions

**1. The exact wording of UQ-03.** Question: "Who will review the copy path, the register policy and the epoch design?" Needs: "Find the independent human security reviewer" [S12]. The question repeats R5 §12 Q17 word for word [S3]. The word "independent" appears only in the register's "Needs" column.

**2. Where the requirement originates.**
- **Source:** the final review recommends a human reviewer with security and storage experience. It says so in its method note, for the critical findings [S9], and in §10 item 4, for the register rules [S10]. The reason it gives: internal reviews were by instances of the same model, which "share the author's training".
- **Source:** Revision 5 carries the requirement forward in three places:
  - §9 widens the scope to five items, citing Rev §10 [S1];
  - §11 item 5 makes it a prerequisite before Version 1.1, naming R5 sections [S2];
  - §12 Q17 asks who will do it [S3].
- **Source:** the register records it as UQ-03 [S12] and as evidence category H [S13].

**3. The relationship between R5 §11 item 5, the human security-review requirement, and "independent".**
- R5 §11 item 5 is the **prerequisite step**: "A human security reviewer reads sections 4.1, 4.2 and 5 ..." [S2].
- R5 §9 is the **requirement with its qualities and scope**: "by a person with security and storage experience, not by another instance of the same model" [S1].
- **Neither uses "independent".** The word enters only in the register, in UQ-03's "Needs" column and in category H [S12, S13]. The register cites R5 §9 and §11 item 5 as its sources.
- **Conflict (recorded, not resolved):** the register's wording adds a quality ("independent") that its cited sources don't state.
- **Interpretation:** the sources' concern is independence from the **AI author**: "not by another instance of the same model" [S1]; reviewers who "share the author's training" [S9]. Rev's phrase "before the founder relies on them" [S9] *may* also imply a person other than the founder, but it doesn't say so. In R5's own usage elsewhere, "independent" means "a different person did the check" [S18]. That passage is about notice checking, not security review, so it is context only.
- **Interpretation:** the register was prepared by the same AI assistant during this project. Its use of "independent" is an editorial choice in a planning document, not a requirement traced to R5 or Rev. Whether the founder wishes to keep it is a founder decision.

**4. Whether any document says the founder can or cannot satisfy the requirement.** **No source says either.**
- R5 and Rev require a person with security and storage experience who is not an AI instance [S1, S9, S10]. They neither name nor exclude the founder.
- The register requires an "independent" reviewer [S12] without defining what the reviewer must be independent of.
- The UQ-04 brief (Revision 14) states that sufficiency has "not been established or formally accepted" and remains OPEN [S19].

**5. What remains unresolved and why.** See section 3. In short:
- the meaning and status of "independent";
- whether the founder has the required experience (security **and** storage);
- which of four different scope statements governs;
- timing;
- what evidence counts as completion;
- whether the staging-test "security review" for PV-9 is the same review as R5 §9's.

None can be settled from the sources; each needs a founder decision.

---

## 3. Existing unresolved points

| # | Point | Sources | Why it is unresolved | Type |
|---|---|---|---|---|
| U1 | **"Independent" appears only in the register** | S1, S2, S10 versus S12, S13 | R5 and Rev require a human with security and storage experience. The register adds "independent" and defines no meaning for it | **Conflict.** OPEN |
| U2 | **Whether the founder can be the reviewer** | S1 to S3, S9, S10, S12, S19 | No source names or excludes the founder. Rev's "before the founder relies on them" can be read either way | **Unspecified.** OPEN |
| U3 | **Required experience: security *and* storage** | S1, S9, S10 | The founder has stated being a security professional (UQ-04 brief, Decision 7). No statement about storage experience was found. The sources set no way of evidencing either | **Unspecified.** OPEN |
| U4 | **Four different scope statements** | S1, S2, S3, S10 | Rev §10 item 4: "the register rules". R5 §9: five items, including the compromise procedure and "the deletion design, before it is ever built". R5 §11 item 5: "sections 4.1, 4.2 and 5, including the caretaker closure (5.5) and the authenticity rule (4.2 b)". Q17 and UQ-03: three items. The register's D54 entry adds that the scope for D54 options (b), (c) and (d) "is not specified" (ISS-13) | **Conflict in scope.** OPEN |
| U5 | **Timing** | S2, S5, S1, S10 | R5 §11 item 5 comes before Version 1.1. SIM-3 says "before adoption". The deletion design is reviewed "before it is ever built". Rev §10 item 4 says register rules are reviewed "before they are approved". No single milestone is set | **Unspecified.** OPEN |
| U6 | **Evidence of completion** | All | No source states what record proves the review was done, by whom, of which document versions, or how findings are handled (S7 only says findings needing a marker go to the correction pass) | **Unspecified.** OPEN |
| U7 | **Relationship to the staging-test "security review"** | S19; UQ-04 brief §16, §19.8, §20 | PV-9's exclusion "pending security review" comes from the founder's own selection (UQ-04 brief, §17.1). R5 §9's scope does **not** list staging-test credentials or the PV-9 read-only credential. The UQ-04 brief (Revision 13 and 14) linked PV-9's and PV-13 part B's security-review condition to the formal resolution of UQ-03. That linkage is the brief's own proposal, not a source requirement. Whether the PV-9 credential review falls within the UQ-03 reviewer's scope is not stated | **Unspecified.** OPEN |
| U8 | **Citation nuance on the epoch review** | S4, S11 | R5 §2 item 5 attributes "needs a human security review" to Rev §9. Rev §9's epoch row says "To be evaluated, not assumed" and names no reviewer. Rev's explicit human-reviewer statements are in its method note (S9) and §10 item 4 (S10). The requirement for the epoch design does stand in R5 itself (S4, S5) | **Conflict** (citation only). Recorded |
| U9 | **What "formally accepted" requires** | Register §0 | No acceptance procedure is defined beyond recording a status in the register | **Unspecified.** OPEN |

---

## 4. Decision options

**Options not supported by the sources** (recorded so they are not mistaken for options):
- **An AI review alone**, including the ChatGPT script review in UQ-04 Decision 4, or further internal reviews by the same model. R5 §9 requires "a person". The sources' stated reason for a human reviewer is that model reviews "share the author's training" [S9] and "kept finding new edge cases" [S10]. An AI review can support a human reviewer but can't be the human review.
- **No human security review.** R5 §11 item 5 makes it a prerequisite before Version 1.1 [S2], and SIM-3 requires it "before adoption" [S5]. Dropping it would amend R5, which is outside UQ-03's scope.

### Option A — Founder-led review

| Aspect | Analysis |
|---|---|
| **In practice** | The founder personally reviews the scope agreed under question Q3 (section 8), records findings and their disposition, and signs the record |
| **Requirements it can satisfy** | **"A person ... not by another instance of the same model"** [S1]: yes; the founder is a person. **"Security and storage experience"** [S1, S9, S10]: only if the founder has both. Security is stated (UQ-04 Decision 7); storage is not stated (U3). **R5 §11 item 5's "A human security reviewer"** [S2]: its wording doesn't exclude the founder (interpretation). **UQ-03's "independent"** [S12]: not in R5's own sense of "a different person" [S18]. The founder is the decision-maker, script approver and test operator. **Interpretation:** the founder *is* independent of the design's author, which was the AI assistant, and that is the concern the sources actually give [S1, S9]. Whether that is enough is a founder decision. **Rev's "before the founder relies on them"** [S9]: may imply someone other than the founder. Not established either way |
| **Formal decision still needed** | A founder decision recorded in the register that: (1) states the founder's security and storage experience; (2) either removes or redefines "independent" in UQ-03, or records that it is not required. This is a register change, not a change to R5; (3) accepts the founder-led review as satisfying R5 §9 and §11 item 5 for a stated scope; (4) fixes timing and evidence |
| **Evidence of completion** | A dated, signed written review record giving:<ul><li>the documents and versions reviewed (for example by file hash);</li><li>each scope item checked;</li><li>findings, and the disposition of each;</li><li>unresolved items sent to the correction pass [S7];</li><li>the founder's statement of experience.</li></ul>Its location is OPEN |
| **Risks and limitations** | <ul><li>**No second perspective.** The founder reviews designs that underpin the founder's own decisions.</li><li>Rev §10 item 4's stated reason, repeated new edge cases, may not be addressed by one reviewer.</li><li>If storage experience is lacking, R5 §9's stated quality isn't met.</li><li>R5 §1 and ISS-18 record that no independent audit has occurred; Option A doesn't change that.</li><li>Option A may be read by others as self-certification.</li></ul> |
| **PV-9 and PV-13 part B** | A formal decision under Option A could satisfy UQ-04 brief condition (2a) for PV-9, and the review could satisfy (2b), **if** the decision's scope includes the PV-9 read-only credential (U7). PV-9 would **still** need condition (1), the P6 Worker-code permission, and (2c), a separate written founder decision to add it. PV-13 part B would still need its own separate written founder decision, and isn't added with PV-9. **Neither test is authorised by the UQ-03 decision**, and UQ-04 stays OPEN |

### Option B — External independent reviewer

| Aspect | Analysis |
|---|---|
| **In practice** | A separate, qualified person, not the founder and not involved in writing or deciding the designs, reviews the agreed scope and delivers a written report. The founder records the findings' disposition |
| **Requirements it can satisfy** | R5 §9 [S1], R5 §11 item 5 [S2], Rev's method note and §10 item 4 [S9, S10], **if** the person has security and storage experience. UQ-03's "independent" [S12], **if** the independence criteria the founder sets are met (the sources define none). R5's own sense of "a different person" [S18] |
| **Formal decision still needed** | A founder decision recorded in the register that: (1) chooses Option B; (2) defines the required qualities (security and storage experience) and independence criteria; (3) defines the scope and timing; (4) records the appointment when a person is identified. **No reviewer is identified in any source** |
| **Evidence of completion** | The reviewer's written report covering each scope item, with dates and the document versions reviewed. The reviewer's own statement of qualifications and independence. The founder's recorded disposition of each finding |
| **Practical implications for a solo founder** | <ul><li>Someone has to be found. Their availability is unknown.</li><li>The design documents have to be shared, and they describe security mechanisms. How they are shared, and under what confidentiality, is OPEN.</li><li>**Cost is unknown.** No source states one. The current US$0 authorisation covers the testing and setup stage (UQ-04 brief §17.2). Any paid engagement would need a separate founder approval under that policy (item 6) (interpretation).</li><li>The timeline depends on the reviewer.</li></ul> |
| **What it would not resolve** | Provider behaviour (tests are still needed); the legal questions (D14); the P6 Worker-code question; staging permissions; UQ-04's formal authorisation. Findings may need a further correction pass [S7] |
| **Risks and limitations** | Dependence on another person; documents leaving the founder's control; findings that may reopen decisions; a reviewer covering only part of the scope if it is defined too narrowly |
| **PV-9 and PV-13 part B** | As for Option A: it could satisfy (2a) and (2b) for PV-9 if the scope includes the read-only credential. (1) and (2c) still apply. PV-13 part B needs its own separate written decision. No test is authorised by this |

### Option C — Founder-led review plus external targeted review

| Aspect | Analysis |
|---|---|
| **In practice** | The founder reviews the full scope. An external reviewer checks specifically defined high-risk areas. **Interpretation, from the sources only:** the areas the sources single out most specifically are the register rules (Rev §10 item 4 [S10]), the epoch design ("required before adoption" [S5]) and the copy path (S2, S3). Choosing the areas is the founder's decision |
| **Compatibility with the current requirements** | R5 §11 item 5 reads "**A** human security reviewer reads sections 4.1, 4.2 and 5" [S2], in the singular. Splitting the scope between two reviewers is **not stated** as acceptable or unacceptable. Option C would therefore need a **formal interpretation**, recorded by the founder, that the requirement can be met by more than one reviewer. UQ-03's "independent" would be met only for the externally reviewed part. The founder-reviewed part would need the same formal acceptance as Option A |
| **Formal decision still needed** | Everything in Option A for the founder's part, plus everything in Option B for the external part, plus a recorded division of scope stating which areas each reviewer covers, and whether the PV-9 read-only credential review falls in either part |
| **Evidence of completion** | The founder's review record (as in A) and the external report (as in B), with a scope map showing that every scope item is covered by at least one record |
| **Risks and limitations** | Gaps or overlaps at the boundary between the two scopes. Areas outside the external scope get only the founder's review. Two records to keep consistent. The external part carries Option B's practical implications (finding someone, confidentiality, unknown cost, separate approval if paid) |
| **PV-9 and PV-13 part B** | It depends on which part covers the read-only credential. If it is in neither, neither condition is met. (1) and (2c) still apply to PV-9. PV-13 part B needs its own separate written decision. No test is authorised by this |

---

## 5. Comparison table

| Criterion | Option A: founder-led | Option B: external independent | Option C: founder plus external targeted |
|---|---|---|---|
| Human, not an AI instance [S1] | Yes | Yes | Yes |
| Security and storage experience [S1, S9, S10] | Only if the founder has both. Storage experience not stated (U3) | If the chosen person has both | Both reviewers' experience is relevant to their parts |
| R5's sense of "independent": a different person [S18] | No | Yes | For the external part only |
| Register UQ-03 "independent" [S12] | Only if the founder redefines or removes the word | Yes, if the founder's independence criteria are met | Partly; needs a formal interpretation |
| Rev "before the founder relies on them" [S9] | Ambiguous; may imply another person | Consistent | Consistent for the external part |
| Covers R5 §11 item 5 as written ("A human security reviewer") [S2] | Wording doesn't exclude it (interpretation) | Yes | Needs an interpretation that the requirement can be split |
| Register change needed | Yes: UQ-03 wording and decision | Yes: decision and appointment | Yes: decision, wording and scope division |
| Depends on another person | No | Yes | Yes, for part of the scope |
| Cost | No external cost known | Unknown; separate approval if paid | Unknown for the external part; separate approval if paid |
| Main residual risk | No second perspective; possible self-certification | Availability, confidentiality, timeline | Boundary gaps; two records |
| Effect on PV-9 | Can meet (2a) and (2b) if the scope covers the credential; (1) and (2c) still needed | Same | Same, depending on which part covers the credential |
| Effect on PV-13 part B | Its own separate written decision is still needed; not added with PV-9 | Same | Same |
| Authorises any test? | **No** | **No** | **No** |

---

## 6. Impact on staging tests

Classifications and selection are as in the UQ-04 brief, Revision 14, and **are not changed here**. UQ-04 remains OPEN. **Resolving UQ-03 does not by itself authorise any test.**

| Test | Revision 14 classification | In the four-test selection? | Effect of the UQ-03 decision | Conditions that remain whatever UQ-03 decides |
|---|---|---|---|---|
| **PV-9** | CONDITIONAL | **No** (excluded pending security review) | A formal UQ-03 decision can satisfy condition (2a), if its scope includes the PV-9 read-only credential (U7). Completing the required review can satisfy (2b) | (1) the P6 Worker-code permission; (2c) a separate written founder decision to add PV-9; formal UQ-04 authorisation; every readiness condition in UQ-04 §16 |
| **PV-13 part B** | CONDITIONAL | **No** (excluded with PV-9) | Its eligibility follows the same reviewer question and security-review requirement for the read-only credential. A personal founder review alone isn't treated as an independent or formally accepted approval unless the UQ-03 decision formally accepts it | Its own separate written founder decision; **not added automatically** when PV-9's question is resolved or PV-9 is added; formal UQ-04 authorisation |
| **PV-7** | CONDITIONAL (on the P6 Worker-code permission) | Yes | **None directly.** UQ-03 doesn't decide P6 | The P6 Worker-code decision; the exposure design; the verification method; the request locations; formal UQ-04 authorisation; script and Worker-code review and approval |
| **PV-12** | CONDITIONAL (on the P6 Worker-code permission) | Yes | **None directly** | As for PV-7, minus the verification and location items; one or two Workers |
| **PV-13 part A** | AUTHORISE NOW (technical eligibility only) | Yes | **None.** Part A doesn't use the read-only credential | R2 availability without payment details (UNVERIFIED); the bucket arrangement; formal UQ-04 authorisation; NOT READY |
| **V-9** | AUTHORISE NOW (technical eligibility only) | Yes | **None** | R2 availability without payment details (UNVERIFIED); audit-log version availability; formal UQ-04 authorisation; NOT READY |

**Interpretation:** under any option, the reviewer's findings could affect how the selected tests are set up. For example, the UQ-04 brief lists reviewer questions on token scopes, the exposure design and the PV-7 verification method (UQ-04 §13). That is advice on test design, not a change to any test's classification.

---

## 7. Founder decision record

**Template. All decision fields are intentionally blank. Nothing here is decided.**

| Field | Entry |
|---|---|
| Identifier | UQ-03 — Human security reviewer |
| Decision date | |
| Decided by | |
| Selected option (A, B, C, or other, with reason) | |
| Is "independent" in UQ-03 kept, redefined or removed? If redefined: independent of what? | |
| Is a founder-led review accepted as satisfying R5 §9 and R5 §11 item 5? (Yes / No / For part of the scope only) | |
| Founder's statement of security experience | |
| Founder's statement of storage experience | |
| Is an independent (external) reviewer required? (Yes / No / For part of the scope only) | |
| Reviewer identity, or appointment status (not yet identified / identified / appointed) | |
| Reviewer's stated qualifications and independence (if external) | |
| Scope of the required review: which of R5 §9's five items, R5 §11 item 5's sections, Q17's three items and Rev §10 item 4's register rules; and whether it includes the PV-9 read-only credential and PV-13 part B | |
| Division of scope between reviewers (Option C only) | |
| Timing: the milestones each scope item must precede | |
| Required evidence of completion and where it is kept | |
| How findings are handled (for example: unresolved items go to the correction pass, per R5 §5) | |
| Conditions or exclusions | |
| Consequence for PV-9 (condition 2a): met, not met, or not applicable to this scope | |
| Consequence for PV-13 part B | |
| Effect on any other register item (R-POL, D42, D54, D27, UQ-02) | |
| Register status after recording (OPEN / PROVISIONAL / DECIDED) | |

**This decision does not authorise any test, account, resource, credential, script, Worker code or deployment.** It doesn't add PV-9 or PV-13 part B to the test selection, doesn't decide the P6 Worker-code question, and doesn't change UQ-04, which stays OPEN until separately and formally authorised.

---

## 8. Questions requiring founder answers

Only questions needed to decide UQ-03 are listed. Each is **OPEN**; the sources can't answer them.

| # | Question | Why it is needed | Status |
|---|---|---|---|
| Q1 | Which option: A (founder-led), B (external independent) or C (founder plus external targeted)? | The core of UQ-03 | OPEN |
| Q2 | Should UQ-03's word "independent" be kept, redefined or removed? If kept or redefined, independent of what: the AI author, the founder, the decisions, or the operation? | R5 and Rev don't use the word; the register does (U1) | OPEN |
| Q3 | Which scope applies? R5 §9's five items, R5 §11 item 5's sections, Q17's three items, Rev §10 item 4's register rules, or a stated combination? Does it include the PV-9 read-only credential and PV-13 part B? | Four different scope statements exist (U4), and the staging link is unspecified (U7) | OPEN |
| Q4 | If a founder-led part is chosen (A or C): do you have both the **security** and the **storage** experience that R5 §9 and Rev name? | Both are stated qualities. Storage experience hasn't been stated (U3) | OPEN |
| Q5 | If an external part is chosen (B or C): what qualities and independence criteria must the reviewer meet, and on what confidentiality terms may documents be shared? | No source defines them | OPEN |
| Q6 | If an external reviewer would be paid: will you make a separate budget decision? The current US$0 authorisation covers the testing and setup stage only | US$0 policy item 6 (UQ-04 brief §17.2) | OPEN |
| Q7 | Before which milestones must each scope item be reviewed: before Version 1.1, before the epoch design is adopted, before the deletion design is built, before register rules are approved, before PV-9 or PV-13 part B is considered? | Timing differs across the sources (U5) | OPEN |
| Q8 | What written record proves completion, and where is it kept? | No source defines it (U6) | OPEN |

---

## 9. Dependencies and next steps

### 9.1 What UQ-03 depends on

- **Source:** the register records "Depends on: None" [S12].
- **Interpretation:** an external option (B or C) depends in practice on finding a person, and possibly on a budget decision (Q6).

### 9.2 What depends on UQ-03

| Item | Dependency | Source |
|---|---|---|
| Writing Version 1.1 | R5 §11 item 5 is a prerequisite step before Version 1.1 | R5 §11 |
| Epoch design (SIM-3) | "Human security review required before adoption" | R5 §4 |
| Deletion design | Human review "before it is ever built" | R5 §9 |
| Register items in evidence category H | R-POL; D42 (witness design); D54 option (a) (options (b) to (d): scope unresolved, ISS-13); D27 (caretaker closure); UQ-02 | Register, evidence categories |
| PV-9 (staging) | Condition (2a) in the UQ-04 brief, if the scope covers the read-only credential | UQ-04 brief, Revision 14, §16 and §20 (the brief's own linkage) |
| PV-13 part B (staging) | Eligibility follows the same reviewer question; its own separate decision is still needed | UQ-04 brief, Revision 14, §16 and §19.8 |

### 9.3 Next steps (each needs the founder's direction)

1. The founder answers Q1 to Q8.
2. The decision is recorded in the Founder Decision Register, with a history row. That is a separate, founder-approved documentation task; **this document doesn't modify the register.**
3. If Option B or C is chosen, the founder identifies a reviewer. No reviewer is named or assumed here.
4. The review is carried out and recorded as the decision specifies.
5. Findings are dispositioned. Unresolved items go to the correction pass [R5 §5; §11 item 6].
6. Any later change to PV-9 or PV-13 part B follows the UQ-04 brief's conditions, including separate written founder decisions and formal UQ-04 authorisation.

---

## 10. Source references

### 10.1 Files inspected (workspace `docs/`)

| File | SHA-256 (first 16 hex) | Used for |
|---|---|---|
| `FOUNDER_DECISIONS_STAGE_1.md` (Revision 5, with the 5.1 wording change) | `53486721a5cb3a75` | S1 to S8, S18; §§1, 2, 4, 4.1, 4.2, 5, 8.1, 9, 11, 12 |
| `FOUNDER_DECISION_REGISTER_STAGE_1.md` | `1f72ebc0127d70c9` | S12 to S16 |
| `TECHNICAL_ARCHITECTURE.md` (Version 1.0; referred to by the founder as `TECHNICAL_ARCHITECTURE(9).md`) | `bef429bd051aa208` | S20 (searched; no security-reviewer requirement found) |
| `TECHNICAL_ARCHITECTURE_AUDIT_V1.0.md` | `d5f308aaeebb205d` | S17 |
| `TECHNICAL_ARCHITECTURE_V1.1_FINAL_REVIEW.md` | `39d50f932fd2ba0b` | S9 to S11 |
| `TECHNICAL_ARCHITECTURE_V1.1_CORRECTION_PROPOSAL.md` | `179a2f0cea9de0c3` | Searched. No human security reviewer requirement found; its "independent reviewers" are internal model reviews (Rev M-14 qualifies them as such) |

### 10.2 Sources not available as files

| Source | Status | How it was handled |
|---|---|---|
| **UQ-04 Staging and Provider Test Authorisation Brief, Revision 14** | **Not a file in the workspace.** It exists only in the conversation in which it was prepared | Used only for the staging-test classifications and conditions (S19; sections 6 and 9.2), as stated in Revision 14. It was not modified |
| **Founder Decision Brief** | **Not a file in the workspace.** It was prepared in conversation only | Not relied on. The register is the file-based record of the same decisions |

### 10.3 Search method

Each file was searched for "human", "reviewer", "security review", "independent", "third-party", "external review" and related terms. The relevant passages were read in context. Quotations in this document are taken from those passages.

---

*End of document. DRAFT — DECISION PREPARATION ONLY — NOT APPROVED. UQ-03 remains OPEN. No decision, appointment, test, account, resource, credential, script, deployment or Git commit was made.*
