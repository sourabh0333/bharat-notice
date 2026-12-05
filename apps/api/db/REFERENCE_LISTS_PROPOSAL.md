# Reference lists — proposal for founder review (APP-P1D-05)

Status: **Approved by the founder on 2 December 2026** (districts "Approve 23", bodies "Approve 31", domains "Add one by one"). Researched 2 December 2026 from official sources (links below). Districts and issuing bodies are loaded by migration `0006_reference_lists.sql`; official domains are **not** loaded in bulk (section 3).

---

## 1. Districts — 23 in force

**Finding.** West Bengal has **23 districts in force** on 2 December 2026. Source: the state portal's district list, https://wb.gov.in/government-district-and-localgovt.aspx, and each district's own website.

**Not included:** five districts proposed in the State Budget 2026-27 (22 June 2026): Kolkata as a full revenue district, Basirhat, Sundarban, Jangipur, Arambagh. No gazette notification, effective date or district magistrate was found. The district websites still list Basirhat, Jangipur and Arambagh as subdivisions. The Centre has asked states to freeze administrative boundaries for Census 2027 (1 January 2026 – 31 March 2027), so they may not take effect before April 2027. Sources: [ThePrint](https://theprint.in/india/governance/bjps-maiden-budget-in-west-bengal-has-big-announcement-5-new-districts-including-kolkata/2966655/), [UNI](http://www.uniindia.com/west-bengal-budget-2026-27-proposes-5-new-districts-to-strengthen-administration/east/news/3884854.html), [Business Standard on the census freeze](https://www.business-standard.com/india-news/boundaries-of-administrative-units-to-be-frozen-on-dec-31-2025-for-census-125062900361_1.html). **When a new district is notified, a reviewed migration adds it.** Wikipedia's "27 districts" is wrong and is not used.

**Names** follow each district's own website (wb.gov.in itself uses "CoochBihar", "Paschim Burdwan", "Purba Burdwan"). **Codes** are our own (no official code could be read: the Local Government Directory needs a CAPTCHA). The code rule allows only letters and underscores, so "24" is written out, as the districts' own sites do in their titles.

| # | Code | English name | Other spellings | District website |
|---|---|---|---|---|
| 1 | `alipurduar` | Alipurduar | | alipurduar.gov.in |
| 2 | `bankura` | Bankura | | bankura.gov.in |
| 3 | `birbhum` | Birbhum | | birbhum.gov.in |
| 4 | `cooch_behar` | Cooch Behar | Koch Bihar, CoochBihar | coochbehar.gov.in |
| 5 | `dakshin_dinajpur` | Dakshin Dinajpur | South Dinajpur | ddinajpur.nic.in |
| 6 | `darjeeling` | Darjeeling | Darjiling | darjeeling.gov.in |
| 7 | `hooghly` | Hooghly | Hugli | hooghly.nic.in |
| 8 | `howrah` | Howrah | Haora | howrah.gov.in |
| 9 | `jalpaiguri` | Jalpaiguri | | jalpaiguri.gov.in |
| 10 | `jhargram` | Jhargram | | jhargram.gov.in |
| 11 | `kalimpong` | Kalimpong | | kalimpong.gov.in |
| 12 | `kolkata` | Kolkata | | kolkatacollectorate.wb.gov.in |
| 13 | `malda` | Malda | Maldah | malda.gov.in |
| 14 | `murshidabad` | Murshidabad | | murshidabad.gov.in |
| 15 | `nadia` | Nadia | | nadia.gov.in |
| 16 | `north_twenty_four_parganas` | North 24 Parganas | | north24parganas.gov.in |
| 17 | `paschim_bardhaman` | Paschim Bardhaman | Paschim Burdwan | paschimbardhaman.gov.in |
| 18 | `paschim_medinipur` | Paschim Medinipur | | paschimmedinipur.gov.in |
| 19 | `purba_bardhaman` | Purba Bardhaman | Purba Burdwan | purbabardhaman.nic.in |
| 20 | `purba_medinipur` | Purba Medinipur | | purbamedinipur.gov.in |
| 21 | `purulia` | Purulia | Puruliya | purulia.gov.in |
| 22 | `south_twenty_four_parganas` | South 24 Parganas | | s24pgs.gov.in |
| 23 | `uttar_dinajpur` | Uttar Dinajpur | | uttardinajpur.gov.in |

"State-wide" and "all India" are **not** rows here: they belong in a notice's "where it applies" field, which can name the whole state or particular districts. Bengali and Hindi district names come with the fixed phrases (APP-P1D-06).

---

## 2. Issuing bodies — 31 approved

Chosen for the three launch categories. Names as the body or the state portal (wb.gov.in, 54 departments) gives them. More bodies are added by migration when a notice from a new body arrives.

**Context:** a new state government took office on 9 May 2026 and has renamed several schemes (for example Lakshmir Bhandar → Annapurna Yojana, from 1 June 2026, per wcdsw.wb.gov.in). Scheme names change; the departments that issue them are more stable, so the list holds departments, not schemes.

### West Bengal (`west_bengal`) — 23

| # | Name | Category |
|---|---|---|
| 1 | West Bengal Public Service Commission | Jobs |
| 2 | West Bengal Central School Service Commission | Jobs |
| 3 | West Bengal Board of Primary Education | Jobs |
| 4 | West Bengal College Service Commission | Jobs |
| 5 | West Bengal Police Recruitment Board | Jobs |
| 6 | Kolkata Police | Jobs |
| 7 | West Bengal Health Recruitment Board | Jobs |
| 8 | Municipal Service Commission, West Bengal | Jobs |
| 9 | Women and Child Development and Social Welfare Department | Schemes, scholarships |
| 10 | Finance Department | Schemes |
| 11 | Food and Supplies Department | Schemes |
| 12 | Panchayats and Rural Development Department | Schemes, jobs |
| 13 | Labour Department | Schemes |
| 14 | Agriculture Department | Schemes |
| 15 | Minority Affairs and Madrasah Education Department | Schemes, scholarships |
| 16 | Backward Classes Welfare Department | Schemes, scholarships |
| 17 | Tribal Development Department | Schemes, scholarships |
| 18 | Higher Education Department | Scholarships |
| 19 | School Education Department | Scholarships, jobs |
| 20 | West Bengal Minorities' Development and Finance Corporation | Scholarships |
| 21 | West Bengal Board of Secondary Education | Education |
| 22 | West Bengal Council of Higher Secondary Education | Education |
| 23 | West Bengal Joint Entrance Examinations Board | Education |

### Central (`central`) — 8

| # | Name | Category |
|---|---|---|
| 1 | Union Public Service Commission | Jobs |
| 2 | Staff Selection Commission | Jobs |
| 3 | Railway Recruitment Boards | Jobs |
| 4 | Institute of Banking Personnel Selection | Jobs |
| 5 | Department of Posts | Jobs |
| 6 | National Testing Agency | Education |
| 7 | Ministry of Education | Scholarships |
| 8 | Ministry of Rural Development | Schemes |

**Held back:** "West Bengal Staff Selection Commission" (its website refused connections; nothing official links it; its abbreviation clashes with the School Service Commission).

---

## 3. Official domains — candidate list, not loaded in bulk

The architecture's source policy (§13.6) requires, for every domain, a policy record made by a person who has read that site's terms: reuse basis, reuse level (0, 1 or 2), collection mode. The `official_domain` table also records who added it. So domains are **added one by one through the dashboard** (Phase 5) by you, after reading each site's terms; until then, verifiers check sources by hand. This list is the starting point.

**Type (i): government-reserved domains** (gov.in, nic.in): psc.wb.gov.in, pscwbonline.gov.in, prb.wb.gov.in, kolkatapolice.gov.in, hrb.wb.gov.in, wcdsw.wb.gov.in, wbkanyashree.gov.in, socialregistry.wb.gov.in, food.wb.gov.in, wbfss.wb.gov.in, wbprd.gov.in, labour.wb.gov.in, wblabour.gov.in, krishakbandhu.wb.gov.in, matirkatha.wb.gov.in, wbminorityaffairs.gov.in, anagrasarkalyan.gov.in, oasis.wb.gov.in, adibasikalyan.gov.in, banglaruchchashiksha.wb.gov.in, svmcm.wb.gov.in, banglarshiksha.wb.gov.in, wbbse.wb.gov.in, wbchse.wb.gov.in, wbjeeb.nic.in, wb.gov.in; upsc.gov.in, upsconline.nic.in, ssc.gov.in, rrb.indianrailways.gov.in, rrbapply.gov.in, indiapost.gov.in, scholarships.gov.in, rural.gov.in, pmayg.nic.in, myscheme.gov.in; and the 23 district websites above.

**Type (ii): official, but not on a government domain — each needs a deliberate decision:**

| Domain | Body | Evidence it is official |
|---|---|---|
| westbengalssc.com | Central School Service Commission | Linked from banglarshiksha.wb.gov.in |
| wbbpe.org | Board of Primary Education | Linked from the School Education Department (press also cites wbbpe.wb.gov.in: unresolved) |
| wbmdfc.org | Minorities' Development and Finance Corporation | Listed on india.gov.in and howrah.gov.in |
| wbcap.in | Higher Education Department (admissions portal) | Linked from banglaruchchashiksha.wb.gov.in |
| nta.ac.in | National Testing Agency | Cited in Government of India press releases |
| ibps.in | IBPS | Weak: one state-government library page |
| pscwb.ucanapply.com, document.pscwb.co.in | Public Service Commission (vendor portals) | Linked from psc.wb.gov.in |
| recruitment.kolkatapolice.org | Kolkata Police | Named in its own August 2025 notice |
| wbcsconline.in, mscwb.org, wbjeeb.in | College Service Commission, Municipal Service Commission, JEE Board | **Unverified** — no government page links them |

**Never trust:** look-alike or third-party sites, for example `rbcec.in/wbhed.gov.in/…` (a mirror posing as the Higher Education Department), `oasis.gov.in` (the real one is oasis.wb.gov.in), `wbjeeb.co.in`, `westbengalssc.gov.in`, and job/scheme aggregators (sarkariyojana.com, wbxpress.com, freejobalert.com, adda247.com, buddy4study.com and similar). They disagree on dates and links.

**Could not verify:** the Government of India directory igod.gov.in (certificate error), the Local Government Directory (CAPTCHA), and whether renamed schemes (Kanyaratna, the Krishak Bandhu change, SVMS replacing SVMCM) are official.
