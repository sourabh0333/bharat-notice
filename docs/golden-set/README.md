# Golden test set (APP-GS-01)

Status: **Checked by the founder on 5 December 2026** ("Yes, accept both"), after the independent cross-check below. Prepared 2 December 2026 by Claude (AI assistant) under the founder's decisions of 2 December 2026 (`docs/FOUNDER_DECISIONS.md` §4.1): Claude finds and the founder reviews; real public notices allowed; each PDF downloaded once, fingerprinted, read and deleted; no copies kept (decision D43 is open).

## What it is

Real official notices with their expected facts and the result Bharat Notice should give for each. It is the yardstick for Phase 2 (a real notice entered, verified in three languages and published), Phase 3 search tests and the three-language trial (MVP spec, "Task before Phase 2").

## The 12 records

| Record | Notice | Issuer | Expected result | Why it is here |
|---|---|---|---|---|
| `gs-jobs-01` | PSC Advt. No. 05/2026, Principal (DIET) | West Bengal Public Service Commission | **Publishable** | Complete state advertisement; fee exemption; online link |
| `gs-jobs-02` | Extension of gs-jobs-01's closing date | West Bengal Public Service Commission | Refused: new version, V6/V7 held | Extension of an earlier notice |
| `gs-jobs-03` | Additional Inspector (contractual), Bankura | BCW & TD district office, Bankura | **Publishable** (district office added by 0008) | District post; offline application; **notice contradicts itself on interview time**; scanned |
| `gs-jobs-04` | Cancellation of AYUSH recruitment, Bankura | CMOH, Bankura | Not a new notice: withdraws an earlier one | Cancellation; handwritten memo number |
| `gs-schemes-01` | Annapurna Yojana notification | Women and Child Development and Social Welfare Department | **Publishable** | Ongoing (no closing date); ₹3,000 a month; replaces Lakshmir Bhandar; scanned |
| `gs-schemes-02` | Journalists' pension scheme, applications invited | Information & Cultural Affairs Department | Refused: benefit not stated | Amount missing; closing date set later; blank form asks for bank details |
| `gs-schemes-03` | Last date for the journalists' pension scheme | Information & Cultural Affairs Department | Refused: new version, V6/V7 held | Closing date added by a later notice |
| `gs-scholarships-01` | SVMS application notice 2026-27 | Higher Education Department | Refused: no closing date, no benefit stated | Application by e-mail; facts in a separate guidelines document |
| `gs-scholarships-02` | UGC-NET December 2026 registration | National Testing Agency | Refused: qualification only in the Information Bulletin | Central exam; category-wise fees; exam window |
| `gs-scholarships-03` | UGC-NET closing-date extension | National Testing Agency | Refused: new version, V6/V7 held | Extension that also removes a late fee |
| `gs-scholarships-04` | JEE (Main) 2027 Session 1 | National Testing Agency | Refused: eligibility and qualification only in the Information Bulletin | Exam on non-consecutive dates; scan with imperfect OCR |
| `gs-scholarships-05` | H.S. Examinations 2027 enrolment fees | West Bengal Council of Higher Secondary Education | Out of scope (circular; founder decision) and refused by the rules | Fully scanned; fee table |

Coverage against the specification: text-layer, scanned and OCR-scanned PDFs; English and Hindi-English originals; extensions linked to earlier notices; notices with no closing date; fields "not stated"; online, e-mail and hard-copy applications. **Gaps:** no Bengali-language original (none was found among 2026 notices from these sources; the one Bengali candidate, a Krishak Bandhu SOP, predates 2026), and no health-scheme notice (none found on an official site).

## Findings for the founder

1. **Real notices often put key facts in a second document** (an Information Bulletin or scheme guidelines). Under the approved field rules, the notice alone is then refused. The verifier can link the second document as more evidence (a version may have several), but the field rules do not say so.
2. **The approved issuing-body list has no district offices** (district magistrates, district welfare and health officers) and no Information & Cultural Affairs or Health & Family Welfare Department. Three of the twelve records come from such offices.
3. **Extensions and corrections are common** (three of twelve). They are refused today because new versions are held (V6/V7, design choice 1). This is the strongest reason to decide V6/V7 before Phase 2.
4. **Administrative circulars** (gs-scholarships-05) do not fit the scholarships and education rules. Either they are out of scope or they need their own rule set.
5. **Notices can contradict themselves** (gs-jobs-03). The record keeps both readings; the verifier must not pick one.

## Decisions on the findings (5 December 2026)

- Findings 2 and 3: district offices are listed as issuers with their district and parent department, and the two missing departments are added (migration 0008); later versions are built (migration 0007), so the three extensions now publish as corrections.
- Finding 4: administrative circulars are out of scope at launch.

## Independent cross-check (5 December 2026)

Every record was checked against sources other than the PDF itself: the official listing pages, other official pages, and secondary sources such as newspapers and established job and education news sites. No PDF was opened again. Each record now carries a `cross_check` entry with its sources.

- **Agrees:** every recorded fact that could be checked agrees with at least one independent source.
- **Corrected:** gs-jobs-03's age rule was incomplete ("or the date of joining after selection, whichever is later" was missing).
- **Later notices found and noted:** UGC-NET exam dates were changed on 19 Nov 2026 to 14–18 and 21 December (gs-scholarships-02); further NTA notices for UGC-NET and JEE Main; a later journalists' pension notice of 5 Oct 2026 (secondary sources give Rs 5,000 a month); Annapurna's portal and in-person application route on wb.gov.in.
- **Conflict resolved:** two job sites give 3 July for gs-jobs-02's new closing date; the official PDF prints 03/06/2026, which the edit window confirms.

## Format

One JSON file per notice in `records/` (`"schema": "golden-notice-v1"`):

- `source`: listing page, file link, retrieval date, SHA-256, size, page count (null where it could not be determined), text layer (`text`, `scanned`, `scanned_with_ocr`, `mixed`) and languages.
- `issuing_body`: as printed, the matching name in the approved list (`list_match`, or null when there is none) and jurisdiction.
- `fields`: every field of the §14.7 matrix, with `status` (`verified`, `not_stated`, `not_applicable`), the value, the text as printed and its page.
- `expected`: whether the version should publish and which fields block it, with the reason.
- `kind`: `notice`, `extension` (a new version of another record) or `cancellation`.

Facts are transcribed as printed. Dates are `YYYY-MM-DD`; amounts are rupees. Where the notice is unclear or self-contradictory, the record says so.

## Rules

- Only official sources. Documents that list private individuals are excluded; signing officers named by office are acceptable.
- No copies are kept. The fingerprint (SHA-256) lets anyone confirm later that the official file has not changed.
- Prepared by Claude and checked by the founder; `checked_by` records the founder's words.
- The test `apps/api/test/publishing-core.test.mts` ("golden test set") checks every record against the database: category, issuing-body list, field names, statuses, and that the expected result matches what the approved field rules give.

## Rejected candidates

| Candidate | Reason |
|---|---|
| "Pension enhanced" (wb.gov.in, 7 Sep 2026) | Publicity poster with photographs, no number or date: not an official order |
| PSC Advt. 06/2026, Veterinary Pharmacist | 14 pages; could not be read without a PDF tool. Kept as a candidate |
| SVMS guidelines (27 pages) | Same reason; would supply the SVMS benefit amount |
| UPSC Advt. 12/2026; RRB CEN 01/2026 | Official listing pages refused access (403, certificate errors) |
| Results, merit lists, panels, answer keys | Name individuals |

## Review status

| Record | Prepared by | Checked by |
|---|---|---|
| All 12 | Claude, 2 Dec 2026; cross-checked 5 Dec 2026 | Founder, 5 Dec 2026 ("Yes, accept both") |
