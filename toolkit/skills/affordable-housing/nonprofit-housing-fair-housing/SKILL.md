---
name: nonprofit-housing-fair-housing
description: "Builds fair-housing compliance for nonprofit housing providers: advertising review, applicant and criminal-history screening, reasonable accommodations and assistance animals, Section 504/ADA, disparate-impact risk, limited English proficiency, steering and testing, complaint response, AFFH, and staff training. Use when a user says 'review our ad for fair housing language', 'write a reasonable accommodation procedure', 'can we deny an applicant with a criminal record', or 'HUD sent us a fair housing complaint'. Not for drafting the tenant selection plan (use nonprofit-housing-affordable-rental-operations), LIHTC file audits (use nonprofit-housing-lihtc-hud-compliance), or org-wide risk registers (use nonprofit-risk-management)."
license: MIT
metadata:
  supervision: "expert-required"
  supervision_note: "Fair-housing legal positions and complaint responses need fair-housing attorney review before adoption or filing."
  last_reviewed: "2026-09-12"
  date_added: "2026-09-12"
  date_added_source: "git:466adeb4b20092f7790a7d1d6b555af30dd69b99"
---

# Fair Housing Compliance for Nonprofit Housing Providers

## Boundaries

- Drafting the tenant selection plan itself (waitlist mechanics, income certification, rent
  setting, unit transfers) → `nonprofit-housing-affordable-rental-operations`; this skill performs
  the fair-housing legal review of that plan once drafted.
- LIHTC/HOME/ESG file certifications and monitoring readiness →
  `nonprofit-housing-lihtc-hud-compliance` (this skill supplies the nondiscrimination constraints
  those files must reflect).
- Organization-wide risk registers and insurance decisions → `nonprofit-risk-management`.
- Zoning and land-use advocacy → `nonprofit-housing-advocacy-land-use`.

**Supervision is expert-required**: every legal position this skill produces — screening policy
language, accommodation denials, complaint responses, advertising sign-offs — must be reviewed
by fair-housing counsel before adoption, filing, or denial.

## Current Federal Landscape (read first — changed materially 2025–2026)

Anchor guidance to the statute and case law, not rescinded HUD guidance. As of this skill's
review date (re-verify every dated item below in the Federal Register, on HUD.gov, and with
fair-housing counsel before relying on it; this section goes stale fastest):

- **Statute unchanged.** The Fair Housing Act (42 U.S.C. § 3604) still prohibits
  discrimination on seven protected classes — race, color, national origin, religion, sex
  (including sexual orientation and gender identity per Bostock's reasoning as HUD has applied
  it), familial status, and disability — in sale, rental, advertising, and terms/conditions.
  State and local law often protects more (notably source of income/vouchers, age, marital
  status, immigration status, survivor status).
- **HUD guidance rescissions (Sept. 17, 2025, confirmed in the Federal Register April 2026).**
  HUD withdrew FHEO 2020-01 and FHEO 2013-01 (assistance animals), the 2007 LEP guidance, the
  digital-platform advertising guidance (2024), the special-purpose credit program statement,
  and the source-of-income testing memorandum, among others; all are no longer authoritative
  and were removed from HUD.gov. Rescission changed enforcement posture, not the statute:
  obligations under the FHA, Section 504, Title VI, and the ADA remain.
- **Criminal-history screening.** HUD's 2016 OGC guidance and 2015 arrest-records notice were
  rescinded (Nov. 2025). Blanket criminal-history bans are still actionable: *Texas Dept. of
  Housing v. Inclusive Communities* (2015) recognized disparate-impact liability, private
  plaintiffs can still bring claims, and many state fair-housing acts expressly restrict
  criminal-history screening. Also check program rules: HUD-assisted programs carry their own
  statutory screening provisions (e.g., lifetime sex-offender registration bans; VAWA
  screening standards), which apply regardless of guidance rescissions.
- **Disparate impact regulation.** HUD proposed rescinding its disparate-impact rule
  (24 C.F.R. § 100.500) in January 2026; comments reopened into late 2026. The doctrine itself
  survives in case law — *Inclusive Communities* remains binding Supreme Court precedent — so
  neutral policies with discriminatory effects remain risky even as federal enforcement
  prioritizes intentional discrimination.
- **AFFH.** The 2021 AFFH rule was terminated in early 2025 and replaced with a stripped-down
  interim final rule (March 2025) that removed the assessment-tool/equity-planning framework
  but retained the statutory AFFH obligation on HUD itself. Localities and program
  participants: the certification requirement's substance shifted (see AFFH section).
- **Assistance animals.** A May 2026 FHEO enforcement memo narrows HUD's own complaint
  processing to trained service animals, and HUD rescinded its 2020-01 guidance — but the FHA
  reasonable-accommodation obligation for assistance animals (including emotional-support
  animals) as recognized by decades of case law and most state laws persists, and private
  suits remain. Advise the compliant, not the enforcement-minimum, position — and flag the
  unsettled state for counsel.

Never anchor advice to a rescinded notice many practitioners still cite; anchor to the statute, *Inclusive Communities* and circuit
precedent, Section 504/Title VI/ADA regulations, program statutes, and state/local law.

## FHA Protected Classes and Prohibited Practices

Section 3604 reaches refusals and "otherwise make unavailable" (including steering), different
terms and services, statements and advertising (including marketing plans and platform targeting,
§ 3604(c)), misrepresenting availability to testers, blockbusting, refusing disability
accommodations or modifications (§ 3604(f)), and discrimination in brokerage services.

Exemptions rarely save a nonprofit: the single-family-house exemption (42 U.S.C. § 3603(b)(1))
covers only a private individual owner of no more than three such houses who rents or sells
without a broker or agent; the "Mrs. Murphy" exemption (§ 3603(b)(2)) covers only rooms or
units in an owner-occupied building of up to four units; neither exemption permits
discriminatory advertising under § 3604(c); the 55-and-older housing exemption
requires strict occupancy policy compliance, not just an intent to serve seniors. Religious
organization and private-club exemptions apply only to housing owned by the organization —
never to nonprofit intermediaries.

## Advertising and Marketing Review

Deliverable: an ad-copy review memo clearing or rewriting each asset.

1. Describe the housing, not the tenant. Do's: describe the property, amenities, neighborhood
   amenities (factual), application process, rent. Don'ts: describe the desired resident
   ("perfect for young professionals," "family-friendly community" implying preference against
   childless or older adults — "close to playgrounds/schools" is safer as a location fact,
   still flag it).
2. Banned or high-risk terms: racial/ethnic descriptors of people or neighborhoods
   ("white neighborhood," "ethnic church nearby" — the *Jewish People's Bulletin* § 3604(c)
   line holds that naming the preferred audience is unlawful even in coded terms: "Hispanic
   neighborhood," "adult building" without a legal senior-housing basis), religion references,
   sex/familial preference ("bachelor pad," "no kids"), national-origin cues ("must speak
   English"), source-of-income cues ("no Section 8" where state or local law protects source
   of income, as Oregon's ORS 659A.421 does for vouchers), disability cues
   ("no wheelchair ramps," "no pets" without an assistance-animal carve-out).
3. "Equal Housing Opportunity" logo is good practice; disclaimers never cure discriminatory
   content.
4. Review targeting, not just copy: platform demographic targeting that screens protected
   classes out of the audience is itself § 3604(c) risk — the rescinded 2024 digital-platform
   guidance was withdrawn, not the underlying rule.
5. Audit who actually sees and answers your ads: if a channel consistently yields single-class
   applicant pools, redirect.

## Applicant Screening and Criminal-History Policy Review

Deliverable: a screening-policy review checklist with findings per criterion.

1. **Consistency**: apply identical criteria, in identical order, to every applicant; the
   same staff member or system should not have discretion to pick which criteria matter for
   whom.
2. **Written criteria published to applicants**: unwritten standards are testing bait.
3. **Income and credit**: use ability-to-pay measures (e.g., rent-to-income ratios applied
   uniformly), not credit-score cutoffs that vary by application; no "predictable income"
   exclusions that screen out benefit income where source-of-income laws apply; avoid
   requiring income far above the rent in subsidized housing where the subsidy, not the
   tenant income, guarantees payment.
4. **Rental history**: verify uniformly and evaluate like cases alike; deny on
   behavior-relevant history (evictions for cause, lease violations), not on landlord
   references that vary with enforcement bias.
5. **Criminal history — the high-risk area.** Blanket bans ("no felonies," "no criminal
   record") and arrest-based denials remain the classic disparate-impact exposure. Compliant
   architecture:
   - Exclude arrest records that did not lead to conviction from consideration.
   - Limit screening to convictions relevant to the safety of residents or property
     (violence, drug manufacture/distribution on premises, sex offenses requiring
     registration where program law compels it).
   - Use lookback windows (commonly 3–7 years for nonviolent offenses; shorter or none for
     the most serious) and require individualized assessment: what happened, how long ago,
     evidence of rehabilitation, age at offense.
   - Provide written notice and an appeal/reevaluation path.
   - Keep records of the business-justification for each criterion — the defense to a
     disparate-impact claim is proving the policy is necessary to achieve a substantial,
   legitimate, nondiscriminatory interest, and that no less-discriminatory practice achieves
   it.
6. **Program-mandated screening** (LIHTC, HOME, Housing Choice Voucher, public housing
   programs) comes from statute and program rules, not guidance — those obligations (e.g.,
   sex-offender registration bans, drug-related eviction lookbacks, VAWA protections)
   continue; route the file-compliance side to
   `nonprofit-housing-lihtc-hud-compliance`.
7. **Steering**: staff must not "help" applicants toward different buildings, floors, or
   neighborhoods by protected class, or "helpfully" discourage applications; script unit offers
   by written policy (see Steering and Testing Risk).
8. Record the completion condition: every criterion annotated compliant / revise / attorney
   flag, with citations to the specific policy paragraph.

## Reasonable Accommodations and Modifications

Deliverable: a reasonable-accommodation/modification procedure. Required elements:

1. **Multiple open request channels** — written form, email, verbal-to-staff (any staff
   member must know to log it, not judge it), through a representative. No specific words
   ("magic words") are required to trigger the duty.
2. **Interactive process with a deadline** — respond and engage within a fixed short window
   (e.g., 10 business days; 24–48 hours for urgent needs like a hospital discharge);
   document each exchange.
3. **Information an applicant/tenant must provide** — only: (a) that the person has a
   disability (needed only if not apparent — no diagnosis, no medical records), and
   (b) the nexus between the disability and the requested change. If either is not apparent,
   request reliable confirmation from a treating professional or other knowledgeable third
   party — never ask for the underlying records.
4. **Decision standard** — grant unless the accommodation imposes an undue financial and
   administrative burden or fundamentally alters the nature of the program (and for
   modifications in rentals, consider the alternative of offering to pay the tenant to
   move instead — a burden-shifting option courts accept in some circuits). Denial at this
   level should be rare and attorney-approved.
5. **Modifications** — tenant-funded in standard rentals (restore-to-original-condition
   clauses must yield to accessibility needs); owner- or program-funded where the entity is
   a 504 recipient or the program requires accessibility. In LIHTC/HUD-assisted properties,
   accessibility features are usually the owner's obligation.
6. **Assistance animals** — not pets: no pet fees, pet rules, or breed/weight limits apply to
   a legitimate assistance animal. Evaluate with case-law standards (see Current Federal
   Landscape on the 2020-01 rescission): reliable documentation
   of disability and disability-related need where not apparent; direct-threat analysis
   must be individualized (specific animal's actual conduct), never breed-based. State law
   may be more protective of emotional-support animals than current HUD enforcement.
7. **Common requests to pre-plan**: live-in aide, unit transfer to accessible unit, caregiver
   overnight exception to guest limits, reserved parking, rent-payment-date changes tied to
   benefit cycles, medication-related rent reminders (proceed carefully — competence issues
   raise other duties).
8. Completion condition: procedure names intake channels, decision-maker, timeline, appeal
   route, and a tracking log with outcomes.

Procedure skeleton (fill from the org's policies; route to counsel before adoption):

```
Reasonable Accommodation and Modification Procedure — [Organization], v[__], adopted [date]
1. Policy statement and scope (applicants, residents, program participants)
2. How to request: [form], [email], verbally to any staff, through a representative
3. Staff duty to log every request on receipt: [log location]; no "magic words" required
4. Response timeline: acknowledge within [__] business days; urgent requests within [__] hours
5. Information we may request (disability if not apparent; disability-related need) and from whom
6. Decision-maker: [title]; alternatives discussed in the interactive process
7. Denial standard (undue burden / fundamental alteration), attorney approval required
8. Assistance animals: not pets; no pet fees, breed, or weight rules; individualized review
9. Modifications: who pays under [504 / program / standard rental] rules
10. Written decision and appeal to [title not involved in the original decision], within [__] days
11. Confidentiality and record retention: [period, location]
12. Tracking log fields: date, request, decision, date decided, appeal, outcome
```

## Section 504, ADA, and Program-Level Accessibility

Deliverable: a 504/ADA compliance self-assessment.

1. **Section 504** applies to any recipient of federal financial assistance (CDBG, HOME,
   ESG, project-based Section 8 or other HUD funds, TCAP or Section 1602 Exchange funds),
   including their entire housing operations, not just the funded project. LIHTC alone is a
   tax credit and is generally not federal financial assistance for 504; a LIHTC property is
   covered when it also has HOME, CDBG, project-based assistance, or other federal funds, or
   when its regulatory agreement adopts 504. An owner is not a 504 recipient merely because it
   receives tenant-based Housing Choice Voucher payments (24 CFR 8.3). Core duties:
   accessible design in new construction (5% minimum accessible units in projects of 15+; UFAS standards), program
   accessibility in existing facilities, a designated 504 coordinator, a grievance
   procedure, and a self-evaluation on file.
2. **ADA Title II** applies if the housing is operated by or on behalf of a public entity
   (e.g., a nonprofit managing city-owned housing); Title III applies to leasing offices and
   community spaces open to the public. Service animals in those public areas follow ADA
   rules (dogs, individually trained; two permitted questions).
3. **Design standards for new construction** — the FHA's own design and construction
   requirements (covered multifamily: accessible building entrance, accessible public-use
   areas, doors, environmental controls, reinforced bathroom walls, kitchens/bathrooms
   usable for wheelchair passage) are strict-liability for buildings first occupied after
   March 1991 — this runs with the developer, not just the owner, and is a testing-enforced
   area.
4. Check the transition: if the nonprofit inherited an older noncompliant building,
   obligations arise at alteration — alterations trigger accessibility to the maximum extent
   feasible.
5. Route physical-access improvements funded through repair programs to
   `nonprofit-housing-repair-preservation` for execution; the legal obligations stay here.

## Disparate Impact and Neutral-Policy Risk

1. Apply the *Inclusive Communities* three-step frame: (a) plaintiff shows a neutral policy
   causes a discriminatory effect on a protected class (statistical disparity, or the
   policy perpetuates segregation); (b) provider proves the policy is necessary to a
   substantial, legitimate, nondiscriminatory interest; (c) plaintiff shows a
   less-discriminatory alternative the provider refused to adopt.
2. Audit every categorical policy for effect, not just intent: guest policies, occupancy
   standards (the "two-person-per-bedroom plus" Keating Memo safe harbor is rebuttable —
   compare to building/unit size), credit/income cutoffs, criminal-history screens, "no
   student ID" or "must be employed" rules, advertising channel selection, unit-offer
   algorithms.
3. Keep a data file: run periodic applicant-flow analysis by protected class (aggregate,
   de-identified for retention) to find disparities before a tester or plaintiff does and
   document your less-discriminatory alternatives analysis.
4. Even under narrowed federal enforcement, private plaintiffs and state agencies remain
   active; write policies as if the 2013-rule framework still governs your risk.

## Limited English Proficiency

1. Title VI and its regulations (national-origin discrimination) apply to federal
   funding recipients regardless of the rescinded 2007 guidance; LEP treatment as
   national-origin discrimination under the FHA also persists in case law.
2. Provide: translated key housing documents (application, lease summary, notices of
   rights), interpretation for application and lease-signing interactions, translated
   vital notices (eviction/termination, rent changes, program notices), and a language-tag
   protocol for walk-ins. Four-factor analysis (number served, frequency of contact,
   importance of service, cost) still frames reasonable effort.
3. Prohibit English-only rules in tenancy; prohibit demanding specific documents or
   immigration-related inquires in ways that target national origin.
4. Immigrant-status questions: do not ask about immigration status in non-restricted
   housing (and never beyond what a program statute requires — e.g., prorate assistance per
   program rules; route the subsidy math to
   `nonprofit-housing-lihtc-hud-compliance`).

## AFFH for Localities and Program Participants

1. The statutory duty (42 U.S.C. § 3608(d)) — administer programs and activities
   affirmatively to further fair housing — applies to HUD and, through certifications, to
   jurisdictions and program participants. The 2021 rule's assessment/planning machinery was
   replaced with a minimal 2025 interim rule; rely on neither as the last word — verify current
   certification requirements with counsel and the latest HUD program notices before drafting
   any AFFH certification.
2. For a nonprofit program participant (e.g., a locality's subrecipient, a PHA partner, a
   CoC grantee): the practical duties that survive every rule change are (a) don't site or
   concentrate programs in ways that perpetuate segregation, (b) don't site projects
   exclusively in high-poverty areas when integrated alternatives exist, (c) track and
   address access barriers, and (d) document the analysis that went into siting and outreach
   choices.
3. When advising a locality: route land-use and zoning advocacy strategy to
   `nonprofit-housing-advocacy-land-use`; the AFFH legal certification itself stays here
   (expert-required).

## Steering and Testing Risk

1. **Steering** — guiding applicants to or away from buildings, floors, neighborhoods, or
   programs based on protected class, or offering different terms/incentives to different
   classes. Countermeasure: written next-available-unit policies, scripted
   unit-tour language, rotating staff, and a log of who was offered what and when.
2. **Testing** — fair-housing organizations send matched pairs (differing only in protected
   class) to call, email, and visit. Assume every inquiry is a test: identical information,
   identical warmth, identical follow-up, identical documentation for every caller. Audit
   phone/email response logs for differential treatment (response time, units mentioned,
   specials offered). Commission paired-testing self-audits of your own properties;
   evidence of self-audit and prompt remediation both reduces liability and demonstrates
   the substantial-interest defense's good faith.

## Complaint-Response Protocol

Deliverable: an internal complaint-response protocol. Required elements:

1. **Intake and preservation (day 1)**: log the complaint; freeze relevant records
   (application, screening notes, emails, call logs, ad copy, visitor logs) under a
   litigation-hold — do not annotate, edit, or "clean up" records. Falsifying or destroying
   records converts a discrimination claim into an unwinnable case.
2. **Identify the track**: HUD/state administrative complaint (respond by the deadline in
   notice — typically 30 days for HUD; answer only what is asked, no volunteered theories),
   court suit (insurance carrier and counsel immediately), internal complaint from
   applicant/tenant (informal resolution path below).
3. **No retaliation** — against complainant, testers, witnesses, or anyone who helped them
   (FHA retaliation is independently actionable even if the underlying claim fails). Brief
   every staff member who interacts with the complainant.
4. **Internal investigation** — an independent reviewer (not the accused's chain of
   command), witness interviews documented, criterion: could the same facts have produced
   the same decision for an applicant outside the protected class? Compare against the
   written policy; pull 5–10 comparable files.
5. **Conciliation** — administrative complaints can often be resolved by conciliation
   agreement (policy change, staff training, damages); a conciliated resolution with
   proactive fixes is usually better than litigating a practice you cannot defend.
6. **Remediation**: fix the practice regardless of outcome — policy rewrite, retraining,
   file re-review for similarly affected applicants (a systemic problem means other
   affected applicants may still be able to sue).
7. **Attorney gate**: all written responses, conciliation positions, and denials are drafted
   here and signed off by fair-housing counsel.

## Staff Training Outline

Deliverable: a training outline with schedule and roster plan. Minimum curriculum:

1. **All staff, annual (60–90 min)**: protected classes; prohibited practices; "identical
   service to every inquiry" scripts; how to log an accommodation request in the moment;
   no-retaliation rule; what to do (and not say) when a tester or complainant appears;
   advertising do's/don'ts; what staff may never ask (religion, family plans, birth
   control, immigration status, disability diagnosis).
2. **Leasing/front-line staff, quarterly refresh**: steering traps; unit-offer scripts;
   criminal-history individualized assessment; LEP interactions (interpreter protocol,
   no family members as interpreters for legal documents).
3. **Property/maintenance staff**: accommodation/modification requests can arrive as
   maintenance tickets — route, don't judge; assistance animals are not pets (no
   documentation demands at the door); accessible-route and barrier complaints.
4. **Managers (2–3 hours, annual)**: complaint intake and the protocol above; disparate
   impact and comparable-file analysis; documentation standards that survive testing.
5. **Board/leadership, annual (30–60 min)**: exposure overview (uncapped punitive damages,
   attorney's fees, HUD/state penalties, program-fund liability), supervision gate (this
   skill's outputs are expert-required), the self-audit/testing program's value.
6. **Record**: training attendance, date, and topics per session — training records are
   evidence of good faith.
7. Completion condition: roster mapped to modules, dates set, and acknowledgment forms
   filed.

## Common Failure Modes

- **"The guidance is gone so we can screen freely."** A blanket criminal-history or
  arrest-based policy is still plaintiff's-exhibit A. Remedy: build screening on case-law
  standards and state law.
- **Anchoring to FHEO 2020-01 for assistance animals.** Rescinded (Sept. 2025) and narrowed by
  the May 2026 enforcement memo; ESA obligations persist in case law and state law. Remedy:
  case-law standards, flag to counsel, no breed bans or fees for assistance animals.
- **"Nonprofits are exempt."** They are not: no Mrs. Murphy or religious-organization
  shelter covers a community developer; federal-funding receipt adds 504/Title VI/LEP
  duties on top of the FHA.
- **"Affirmatively marketing to a community is steering."** Affirmative marketing (outreach
  to groups historically excluded) is required by many program rules and is not
  discrimination — steering is guiding individuals by class. Keep both in the policy.
- **A screening policy nobody follows.** The gap between written policy and practice is what
  testers find — audit application files quarterly for criteria actually applied.
- **Retaliating while defending.** Evicting, non-renewing, or "losing" a complainant's
  maintenance requests creates an independent claim; log every interaction.
- **Relying on the 2015/2021 AFFH framework.** Both are dead; the statutory duty and
  certification obligations remain in flux.
- **Editing records after a complaint.** Immediate litigation hold; single custodian;
  attorney gate on everything that leaves the building.

## For advisors

- Run the engagement as a gap analysis: pull the client's current screening policy, ads,
  accommodation log, and last complaint file; score them against each section above; deliver a
  prioritized exposure list (steering and criminal-history screens first, accessibility second,
  LEP third), then co-author the remediation plan.
- In every client memo, distinguish what is legally settled (statute, case law) from what is
  enforcement-posture-dependent (guidance rescissions).
