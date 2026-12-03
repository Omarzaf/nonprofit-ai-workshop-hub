# Sample nonprofit kit: A Week at Fernway (self-paced course)

Use these files for the self-paced course "A Week at Fernway" if you would rather not bring your own organization's materials. **Fernway Institute for Community Research is fictional.** So are its donors, partners, staff, school district and every name and email address in these files (emails use the reserved example.org domain). The NSF award data is real public data.

| File | Use it in | What it is |
|---|---|---|
| `AI_Use_Policy_Starter.docx` | Session 1: AI use policy | A fill-in policy template with an interview prompt for your AI assistant |
| `Fernway_HumanityAI_Draft_Proposal.docx` | Lab 2: grant proposal | A 5-page draft responding to the real (now closed) Humanity AI open call. It contains deliberate problems for you and your AI assistant to find. |
| `grant-editor.zip` | Lab 3: skills | A working example skill: SKILL.md, a house style guide, a pass/fail rubric, a funder requirements template and a word-count script |
| `fernway_donors_export_2026-11-03.csv` | Lab 4: lapsed donors | 322 constituents exported from a fictional CRM, with lifetime, last-year and year-to-date giving. Includes a few realistic data problems. |
| `fernway_gifts_export_2026-11-03.csv` | Lab 4 and Lab 6 | 1,987 gift transactions, including 10 recent unacknowledged gifts for the weekly acknowledgment task |
| `nsf_science_of_science_awards.csv` | Lab 5: impact report | 674 real NSF awards from Science of Science: Discovery, Communication and Impact (SoS:DCI, program element 125Y00) and its predecessor SciSIP, pulled from the NSF Award API on Nov 3, 2026 |
| `sosdci_linkedin_analytics_SYNTHETIC_2026-01-01_2026-10-31.xlsx` | Lab 5: impact report | **Synthetic** LinkedIn analytics export for a hypothetical SoS:DCI program page, Jan 1 to Oct 31, 2026: 43 posts that feature real awards, daily impressions and engagements, followers and audience demographics |
| `nsf-search-practice.csv` | Funder desk | Two frozen December 2, 2026 first-page NSF search exports with record IDs and awardee names. |
| `staff-pilot-brief.md` | Team assignment | Editable worksheet for a reviewer, evidence check and decision to continue, change or stop. |

## Donor export columns

`constituent_id`, name and household, contact fields, `communication_restrictions` (Do not email, Do not solicit, Mail only), `deceased`, first/last/largest gift, `lifetime_giving`, `last_year_giving_2025`, `ytd_giving_2026`, `gift_count`, `recurring_flag`, `engagement_level`, `primary_fund`, `last_campaign`, `notes`.

Definitions you may want: **LYBUNT** = gave last year but not this year. **SYBUNT** = gave in some earlier year but not this year. Bloomerang suggests not using the word "lapsed" in messages to donors.

Known data problems, on purpose: two duplicate constituents, three deceased constituents, one invalid email, one missing ZIP code, and donors with contact restrictions. A good workflow catches all of them before drafting any email.

**One more mismatch, not on purpose.** The donor export does not include the 10 newest gifts (October 27 to November 2, 2026) that appear in the gift export. Join by constituent ID and check the latest matched date before creating a draft. As a result, four donors look like LYBUNT or SYBUNT when they have just given. One of them gave $2,500 in stock on October 29. An AI assistant generated these sample files and introduced this mismatch by accident. Nobody noticed until the assistant later ran Lab 4 itself and checked one file against the other. We left it in on purpose: it shows why AI-generated work needs checking, and why you compare exports before acting on either one.

## Gift export columns

`gift_id`, `constituent_id`, `gift_date`, `amount`, `fund`, `campaign`, `appeal`, `method`, `goods_services_fmv` (fair market value of anything the donor received, such as a gala dinner), `acknowledged`.

For U.S. deduction substantiation at $250 or above, the donor needs a written acknowledgment with the organization’s name and the relevant goods-or-services statement. State the cash amount for cash contributions. For property, describe the item and omit its value. For an applicable quid pro quo payment over $75, state the deduction limit and a good-faith estimate of the benefit. In this practice queue, finance reviews the draft and stewardship checks the channel. [IRS acknowledgment requirements](https://www.irs.gov/charities-non-profits/charitable-organizations/charitable-contributions-written-acknowledgments) · [IRS quid pro quo disclosure](https://www.irs.gov/charities-non-profits/charitable-organizations/charitable-contributions-quid-pro-quo-contributions)

## NSF data columns and caveats

`id`, `program_group` (SoS:DCI or SciSIP family), `title`, awardee name, city and state, `fundsObligatedAmt`, `estimatedTotalAmt`, `startDate`, `expDate`, `start_year`, PI name, `fundProgramName`, `progEleCode`, `transType`, `poName`, `has_outcomes_report`, `n_publications`, `outcomes_report_text_first4000chars`, `award_url`.

- Obligated amounts are for the whole award, including co-funding from other programs.
- The API cuts Project Outcomes Reports at about 4,000 characters. Follow `award_url` for the full text.
- The SciSIP totals include 9 contracts and interagency agreements (for example a 2002 Census agreement of $25.4M) that inflate dollar totals.
- Source: NSF Award Search API, https://api.nsf.gov/services/v1/awards.json

## LinkedIn analytics export (synthetic)

**Every number in this file is invented for this course.** It is not real NSF or LinkedIn data. Its layout copies a real LinkedIn analytics export so you can practice with one; the posts it lists point to real SoS:DCI awards and their findings.

Sheets: `DISCOVERY` (total impressions and members reached), `ENGAGEMENT` (daily impressions and engagements), `TOP POSTS` (two side-by-side lists, top posts by engagements and by impressions), `FOLLOWERS` (total followers, then new followers per day), `AUDIENCE DEMOGRAPHICS` and `CONTENT DEMOGRAPHICS` (company, job title, location, industry, seniority and company size, as percentages).

Quirks that real exports share, so check for them:
- Numbers and dates are stored as text, and dates are m/d/yyyy.
- A post's topic appears only in its URL. Post URLs use the placeholder domain linkedin.example.org.
- One day (June 30) is missing from the daily sheets, so the daily rows do not add up to the DISCOVERY total.
- Small demographic shares appear as "< 1%".

## Links

- Humanity AI open call and application questions: https://humanityai.ai/open-call/
- NSF Impacts: https://www.nsf.gov/impacts
- NSF TIP 2024 Annual Impact Report: https://nsf-gov-resources.nsf.gov/files/NSF_TIP_2024_Annual_Impact_Report.pdf
