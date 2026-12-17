---
name: nonprofit-voter-engagement
description: "Designs nonpartisan voter registration, voter education, candidate forums and get-out-the-vote (GOTV) activities that stay within the 501(c)(3) ban on candidate and party intervention. Use when asked 'plan a voter registration drive at our center,' 'can we host a mayoral candidate forum,' 'build a nonpartisan voter guide,' or 'what can staff say about the election.' Not for bill or regulation advocacy (use nonprofit-legislative-advocacy or nonprofit-policy-analysis), non-election action alerts (use nonprofit-grassroots-mobilization), or a c4 entity for candidate work (use nonprofit-c3-c4-structure)."
license: MIT
metadata:
  supervision: "expert-required"
  supervision_note: "501(c)(3) electioneering rules; a partisan slip can cost exempt status."
  date_added: "2026-09-07"
  date_added_source: "git:1860ed47a83901ff5e6d45abc4a2ef05be8fd4cd"
  last_reviewed: "2026-11-18"
---

# Nonprofit Voter Engagement

## Boundaries

Every activity that touches elections or voting runs through a strict nonpartisan lens, including
pre-publication review of social posts, newsletters and event descriptions.

- Advocacy on a specific bill or regulation (not tied to a candidate election) → `nonprofit-legislative-advocacy`
  for direct engagement or `nonprofit-policy-analysis` for the underlying research
- A general (non-election) action alert or petition campaign → `nonprofit-grassroots-mobilization`
- Structuring a 501(c)(4) sister entity specifically to engage in activity a (c)(3) legally cannot
  (e.g., candidate endorsement) → `nonprofit-c3-c4-structure`
- Classifying and logging ballot-measure advocacy as lobbying day to day → `nonprofit-legislative-advocacy`;
  whether to make the 501(h) election, the annual lobbying limits, and Form 5768 → `nonprofit-c3-c4-structure`

## The Core Compliance Rule

Under IRC 501(c)(3), an organization is **absolutely prohibited** — with no expenditure test, no
election, no exception — from participating or intervening in any political campaign on behalf of or
in opposition to any candidate for public office. This is a categorically different (and stricter)
rule than the 501(h) lobbying expenditure limits that apply to legislative advocacy: there is no
dollar threshold here — a single clearly partisan act can jeopardize exempt status. Every activity
under this skill must be designed against that absolute bar, not a "limit."

Beyond loss of exemption, IRC 4955 imposes an excise tax on any political expenditure: 10% of the amount
on the organization, and 2.5% on any manager who knowingly agreed to it, with larger second-tier taxes
if the expenditure is not corrected. The ban also applies to churches. A proposed 2025 IRS consent
judgment in National Religious Broadcasters v. Long would have let two named churches speak on
candidates to their congregations, but the court dismissed the case on March 31, 2026, and the
settlement never took effect. An appeal is pending, so check the current status before advising a
house of worship.

## The Nonpartisanship Test — Apply to Every Activity

Before running any voter engagement activity, check it against these IRS-recognized factors (drawn
from the facts-and-circumstances test the IRS actually uses):

1. **Even-handedness across candidates/parties** — invite or cover all qualified candidates/parties
   equally; never limit an activity to one candidate or party
2. **No statements of approval/disapproval of any candidate** — before, during, or in connection with
   the activity, from staff acting in their organizational capacity
3. **Timing and scope not tied to one candidate or election** — a registration drive run in the same
   pattern every cycle (not suddenly ramped up only in a district with one favored candidate) reads
   as genuinely nonpartisan
4. **Broad, not targeted, audience** — registration/GOTV efforts should target underregistered
   populations generally (by geography, age, community served) rather than lists correlated with
   predicted support for one candidate/party
5. **Neutral, factual content only** — voter guides must present candidates' own statements/records
   side by side without editorializing, rating, or scoring in a way that implies endorsement

Any single activity can pass or fail this test on its own facts — there is no safe harbor from
volume or good intentions; document the even-handedness of each activity (invitation lists, materials
used) in case of audit. Record the check per activity before launch:

| Activity: [name, date] | Pass? | Evidence kept (file/location) |
|---|---|---|
| 1. Even-handed across all qualified candidates/parties | [ ] | [invitation list, dated sends] |
| 2. No approval/disapproval of any candidate | [ ] | [scripts, content reviewed] |
| 3. Timing and scope match prior cycles, not one race | [ ] | [prior-cycle calendar] |
| 4. Broad audience, not partisan-targeted | [ ] | [targeting criteria] |
| 5. Neutral, factual content; disclaimer present | [ ] | [final materials] |
| Pre-clearance by designated reviewer or counsel | [ ] | [name, date] |

## Standard Activity Designs

1. **Voter registration drive:**
   - Identify target population by non-partisan criteria (unregistered clients/community members
     generally, new adult program participants, etc.) — never a list segmented by likely political
     support
   - Use the nonpartisan National Voter Registration Form or state equivalent only; never a
     party-branded registration form. North Dakota has no voter registration, Wyoming does not accept
     the national form, and New Hampshire and Wisconsin accept it only as a request for their own
     process, so use the state form or online system there
   - Check state rules for third-party voter registration drives before launch: some states require
     drive registration, volunteer training, and return of completed forms within a set number of
     days, with penalties for late returns. Confirm with the state election office
   - Train volunteers with a scripted, neutral pitch: register-to-vote only, no discussion of
     candidates or issues at the registration table
   - Track only registration-activity metrics (forms distributed/collected), not who registered with
     which party — collecting that data creates its own risk of appearing to build a targeting list

2. **Candidate forum:**
   - Invite every legally qualified candidate for the race in writing, with equal advance notice
   - Use a neutral, pre-announced, identical question set for every candidate, prepared and
     presented by an independent nonpartisan panel or collected from the audience and screened
     neutrally, covering a broad range of issues the office handles (not only the org's issues)
   - Do not ask candidates to agree or disagree with the org's own positions, agenda or platform
   - Equal opportunity covers the setting too: do not give one candidate the annual gala and another
     a sparsely attended weekday meeting
   - If a candidate declines or doesn't attend, note their empty podium/seat neutrally rather than
     filling their time with commentary
   - Neutral moderator (not a staff member who has made public statements about the race)

3. **Voter guide / ballot measure explainer:**
   - Present each candidate's or side's own words/positions verbatim or via direct citation, not the
     org's paraphrase or scoring
   - For ballot measures (not candidates), the org MAY take a position. 501(c)(3)s can support or
     oppose ballot measures because this is lobbying on legislation, not candidate campaign
     intervention. It counts against lobbying limits: for a 501(h)-electing org, a communication to
     the public that refers to and takes a view on a ballot measure is direct lobbying, because the
     voters are treated as the legislature (Treas. Reg. 56.4911-2(b)(1)(iii)); a non-electing org
     counts it under the substantial part test. Log it with `nonprofit-legislative-advocacy`; send
     501(h) election and annual-limit questions to `nonprofit-c3-c4-structure`
   - Ballot-measure spending can also trigger state campaign-finance registration or reporting as a
     ballot-measure committee or contributor; check state law before spending
   - Clear disclaimer: "This guide does not endorse any candidate" printed on every version. A
     disclaimer does not cure a guide whose questions, issue selection or layout favor a candidate

4. **GOTV reminders:**
   - Registration deadline, early-voting dates, and polling-place-lookup tool links — factual and
     non-candidate-specific
   - Distribute through the org's normal channels at the same relative volume as prior non-election
     communications (a sudden GOTV-only surge aimed at one demographic can raise targeting concerns)

## Common Failure Modes

- **Staff personal political activity bleeding into org channels.** A staff member's personal
  endorsement is fine on their own time/account but must never use org letterhead, logo, email
  signature, or official social account — train this distinction explicitly before every cycle.
  A well-known leader may be named with title in a personal endorsement the org does not pay for or
  publish if it states "Titles and affiliations are provided for identification purposes only"
  (Rev. Rul. 2007-41, Situation 3). The org's accounts must not share, link to or pay for it, and the
  leader must not endorse at org events or in org publications.
- **"Issue scorecards" that function as de facto endorsements.** Rating candidates on org-selected
  issues and publishing a ranked or graded scorecard is a frequent, high-risk drift from neutral
  voter guides into de facto candidate opposition/support.
- **Selectively inviting candidates.** Forums or questionnaires sent to only the incumbent or only
  one party's candidates are a clear violation even if unintentional (e.g., "we couldn't reach the
  other campaign in time" — document the equal-effort attempt).
- **Targeting registration drives by predicted partisanship.** Using voter file data to target
  registration/GOTV efforts at likely-supporter demographics rather than broadly underregistered
  populations undermines the nonpartisanship defense even if messaging stays neutral.
- **Confusing ballot-measure advocacy with candidate restrictions.** Boards sometimes wrongly assume
  the same absolute bar applies to ballot measures; it doesn't — measures are lobbying (subject to the
  501(h) expenditure test or the substantial part test, not the categorical candidate ban), while
  candidates are an absolute bar.
- **No pre-cycle staff training.** Election-cycle violations most often come from a well-meaning but
  untrained staffer's offhand social post, not a deliberate governance decision — refresh training
  every cycle, not just once.

## For advisors

- When a client wants to "do more" during an election cycle, first separate what's an absolute bar
  (candidate intervention) from what's merely capped (ballot-measure lobbying under 501(h) or the
  substantial part test) — many
  clients self-censor legitimate ballot-measure advocacy, while others under-appreciate that there's no
  safe dollar amount for candidate intervention.
- Recommend a documented pre-clearance review step for any content mentioning a candidate by name during
  an active election cycle.

## Example

**Input:** "We want to host a mayoral candidate forum and also do a voter registration push at our
community center this fall."

**Output approach:** Confirm all legally qualified mayoral candidates are invited in writing with
equal notice; build one neutral question set submitted by attendees; recruit a moderator with no
public statements on the race; design the registration drive to target all unregistered community
center visitors generally (not filtered by any predicted political lean), using the standard
nonpartisan registration form and a scripted neutral volunteer pitch; add the "does not endorse any
candidate" disclaimer to all forum and registration materials; schedule a 30-minute staff/volunteer
training on the nonpartisanship rules before the drive launches.
