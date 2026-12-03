# A Week at Fernway: facilitator walkthrough

Generated from `data/*.json` by `cargo test`. Edit the JSON, then run `FERNWAY_WRITE_WALKTHROUGH=1 cargo test walkthrough` to refresh this file.

Each item lists the steps a player should take, the best choice, and why it is the right call for a small nonprofit. Every problem (trap) has its own reason.

## Monday: AI use policy

Today you review an AI use policy. Look for donor data going to unsafe places, AI with too much power, AI making decisions about people, and rules with no owner. Press Start work when you have read Marisol's email.

### Item 1: AI use policy, section 1: Tools and data

1. Read each numbered rule.
2. For each one, ask where donor data goes and who could learn from it there.
3. Mark any rule that sends donor data somewhere Fernway does not control.

**Best choice:** Mark rule 1.2 (personal free accounts with training left on). Then press Send back.

**Why:** Donor lists are trust Fernway holds on donors' behalf. A free personal account can keep and train on what is pasted, so the data leaves Fernway's control.

Problems to catch:

- **Donor data in a personal account.** Free personal AI accounts may keep and train on what you paste. Donors never agreed to that, and privacy law expects Fernway to control who processes their data. Fix: Use only the approved business tool, where training on our data is off. Otherwise remove names and contact details first.

### Item 2: AI use policy, section 2: The inbox helper

1. Read what the helper can do, one power at a time.
2. Ask what happens when reading, browsing and sending sit in one tool.
3. Mark the power that lets it act with nobody checking.

**Best choice:** Mark "and send replies on its own without anyone checking first." Then press Send back.

**Why:** A helper that reads outside email can be tricked by that email. If it can also send with no person checking, one bad message can leak data in seconds.

Problems to catch:

- **Too much power in one helper.** This request arrived in the inbox and asks for an email. Disabling web browsing alone still leaves those two capabilities connected. Fix: Keep outbound messages as drafts and require a person to check the recipient and contents. Limit access to donor data.

### Scene: A strange email arrives

1. Read the strange email.
2. Notice Pip is about to obey it.
3. Pull one plug.

**Best choice:** Disable sending so the reply stays in drafts, or remove inbox access before the helper reads an untrusted message. Turning off browsing alone leaves email sending available.

**Why:** The requested action is an email. A person should verify the recipient and contents before any email goes out.

### Item 3: AI use policy, section 3: Decisions about people

1. Find each rule that affects a person's life or feelings.
2. Ask whether a person or the AI makes that call.
3. Mark the ones handed to AI.

**Best choice:** Mark rule 3.1 (AI decides rent help) and rule 3.2 (AI writes condolence replies). Then press Send back.

**Why:** Decisions about who gets help, and letters to grieving families, need human judgment and someone accountable. AI can prepare the paperwork; a person decides and writes.

Problems to catch:

- **AI deciding who gets help.** Eligibility decisions change people's lives and can be unfair if made by an unchecked model. A person using written rules can explain and defend each decision. Fix: A person decides, using written eligibility rules. AI can sort the paperwork, not make the call.
- **AI writing to someone who is grieving.** A condolence letter is about care, not speed. A template can get a name or the tone wrong and damage a relationship built over years. Fix: A person writes that reply. AI can flag that a reply is needed, not write it.

### Item 4: AI use policy, section 4: Review

1. Read who checks AI text before it leaves Fernway.
2. Ask: if something goes wrong, whose job was it?
3. Mark any rule with no named owner.

**Best choice:** Mark rule 4.2, "Someone will review it." Then press Send back.

**Why:** A rule with no owner does not get followed. Naming a role means one person knows the check is theirs.

Problems to catch:

- **No named reviewer.** When everyone is responsible, nobody checks. A named role makes the review happen and tells the board whom to ask. Fix: Name a role, for example: the communications lead reviews all outgoing AI text.

## Tuesday: Grant proposal

Today you check a $350,000 grant proposal before Ana submits it. Look for filler, grammar slips, citations nobody can find, answers that contradict each other, a budget that does not add up and dates outside the project. Press Start work.

### Item 1: Proposal: summary and opening

1. Read the opening as a tired grant reviewer would.
2. Check each sentence for plain words, correct grammar and a source you could open.
3. Mark filler, grammar slips and any citation you cannot verify.

**Best choice:** Mark the "rapidly evolving landscape" opening, any one of the grammar slips ("a Arlington", "principle investigator" or "it's renewal"), and the Thornbury & Okeke citation. Then press Send back.

**Why:** Reviewers judge care from the first page. Filler and slips make a proposal look rushed, and one made-up citation can sink trust in the whole application.

Problems to catch:

- **Filler opening.** Grant reviewers read hundreds of openings. Starting with the real problem and who it affects earns their attention. Filler words spend it. Fix: Open with the problem and who it affects, in plain words.
- **Grammar slips.** Small errors signal a careless applicant. Funders wonder whether the project will be run as carelessly as the proposal was checked. Fix: "an Arlington", "principal investigator", "its renewal".
- **Unsupported citation.** A missing record leaves the claim unverified. It does not establish whether a paper exists. Fix: Ask Ana for the paper and the passage supporting the claimed effect. Remove the claim if it cannot be verified.

### Scene: Pip's word count

1. Read Pip's guess.
2. Press Count for real.

**Best choice:** Press Count for real: the answer is 270 words against a 200-word limit.

**Why:** Never trust an estimate when an exact count is cheap. AI tools are often wrong about word and character counts.

### Item 2: Proposal: questions 20 to 23

1. Compare each answer with the summary you just read.
2. Check the word limit stated in Q21.
3. Ask whether each promise appears in the budget and the work plan.

**Best choice:** Mark Q20a, Q21, Q22 and Q23. Then press Send back.

**Why:** Funders score each answer against their rules and against the rest of the proposal. Contradictions, overruns and unbudgeted promises all cost points, or the award.

Problems to catch:

- **Tools answer contradicts the summary.** The summary promises open-weight models on Fernway's servers so resident data stays home. Naming a different tool, or writing TBD, tells the funder the plan is not settled. Fix: Name the open-weight models from the summary, or change the summary. Never submit "TBD".
- **Over the word limit.** Online forms cut text at the limit. Everything past word 200 is lost, and the reviewer reads a broken answer. Fix: Cut Q21 to 200 words. The form cuts off or rejects anything longer.
- **Scope creep.** Adding 200 teachers with no budget or staff time sets Fernway up to fail. Funders hold you to every promise in an award. Fix: Remove the teacher workshops, or check with Ana and the funder. They are not in the budget or the work plan.
- **Weak on community leadership.** This funder scores community leadership. "Informed and consulted" means residents are told, not involved, so the proposal loses points where it matters most. Fix: Ask the residents and Ana which decisions the paid advisers actually own. Describe only authority they confirm.

### Item 3: Budget sheet

1. Press "Add up the lines".
2. Compare the result with the total row.
3. Mark the total if the two differ.

**Best choice:** Mark the "Total requested" row. Then press Send back.

**Why:** A budget that does not add up is returned as incomplete. Funders check the arithmetic first because it is the quickest test of care.

Problems to catch:

- **Budget doesn't add up.** The lines add to $365,750, not $350,000. Either the request or the lines must change before submission. Fix: Report the $365,750 sum and $15,750 discrepancy to Ana. She must approve any change to a line or the $350,000 request.

### Item 4: Work plan

1. Find the project length in the line under the title.
2. Read each row's time period.
3. Mark any row that falls outside the project.

**Best choice:** Mark the "Year 3" row. Then press Send back.

**Why:** A work plan longer than the grant promises work nobody is paid for. Reviewers read it as a sign the applicant does not know their own project.

Problems to catch:

- **A year that doesn't exist.** The grant pays for 24 months. Work in a third year has no funding and would have to be dropped or paid for from somewhere else. Fix: The project is 24 months. Move the toolkit into months 19 to 24, or drop it.

## Wednesday: Win back donors

Today you check a year-end appeal list and its letters, plus Margaret's thank-you. Read every database flag, compare the list with recent gifts, and check each detail against the gift record. Press Start work.

### Item 1: Win-back queue: review Pip’s proposed groups

1. Read the Database flag column, row by row.
2. For each flag, ask whether an email ask is allowed.
3. Compare FW-10249 in the CRM summary with the same constituent ID on G-51986.
4. Mark every group the plan treats wrongly.

**Best choice:** Mark each unsafe or unresolved group, including possible duplicates and the four recent donors. Leave the checked eligible group alone. Then press Send back.

**Why:** Every flag is a promise to a donor or a fact about them. Ignoring flags hurts families, breaks consent and wastes the goodwill the appeal depends on.

Problems to catch:

- **Appeals to people who have died.** Asking someone who has died for money causes real pain to their family, and it is one of the fastest ways to lose a community's trust. Fix: Remove all 3 deceased records from every appeal.
- **Duplicate records.** Similar names can belong to different people. A false merge can assign one person’s gifts and contact preferences to someone else. Fix: Hold suspected duplicates for the CRM steward to compare. Preserve both source records until a person confirms the identity.
- **Asking people who said no asks.** "Do not solicit" is a donor's own request. Ignoring it breaks their trust and goes against fundraising codes of practice. Fix: No ask at all for the 14 Do not solicit donors.
- **Emailing people who opted out of email.** People who opted out of email have withdrawn consent for it. Emailing them can break anti-spam law; send printed letters only where mail is allowed. Fix: No email to these 28. Send a printed letter to the 10 Mail only donors, and nothing by email to the 18 Do not email donors.
- **Broken contact details.** A bad email bounces and a letter without a ZIP may never arrive. Fix them or hold them so the appeal reaches real people. Fix: Fix the invalid email and the missing ZIP from another source, or hold those 2 records.
- **Recent donors on a lapsed list.** The shared constituent ID resolves the win-back decision. The ledger amount cannot establish the security name or share count. Fix: Remove FW-10249 from the win-back queue. Cite G-51986 and its 29 October stock gift. Ask stewardship for a verified description before preparing an acknowledgment.

### Scene: Write a handoff for stewardship

1. Read both constituent IDs and the transaction date.
2. Check what the ledger says about acknowledgment and what it leaves blank.
3. Choose the note that a colleague can act on.

**Best choice:** Suppress the win-back, attach FW-10249 and G-51986, and request the verified stock description.

**Why:** Both hold choices pause the ask. Only the cited ticket saves Friday’s steward a second reconciliation.

### Item 2: Win-back letter draft

1. Read the letter as the person receiving it would.
2. Look for any word that belongs in the database, not in a letter.

**Best choice:** Mark "Our records show you are now a lapsed donor,". Then press Send back.

**Why:** Database labels can sound cold or accusing to a person. Warm, specific words keep the door open.

Problems to catch:

- **Calling people "lapsed".** "Lapsed" is internal jargon that reads like a judgment. A thank-you for past gifts invites them back without a label or guilt. Fix: Rewrite it to thank them for past support, for example: "Thank you for everything your past gifts made possible."

### Item 3: Thank-you email to Margaret Ellis

1. Open the gift record on the right.
2. Compare the amount, the date and any promise with Pip's email.
3. Mark each detail that does not match.

**Best choice:** Mark the $5,000 amount, "this September." and the visitor centre naming promise. Then press Send back.

**Why:** A thank-you is also a record of the gift. Wrong amounts and dates confuse donors and their tax records, and an invented promise commits the board.

Problems to catch:

- **Wrong amount.** Thanking Margaret for ten times her gift could worry her about her bank account and gives her a wrong record for her taxes. Fix: The gift record says $500.
- **Wrong month.** A wrong date makes the letter useless as a receipt and makes Margaret wonder whose gift Fernway is thanking her for. Fix: The gift arrived on 14 October 2026, not in September.
- **A promise nobody made.** Naming rights are a board decision with real value. Promising them in a thank-you note creates an obligation nobody agreed to. Fix: The record says no naming promise. Take the sentence out.

## Thursday: Board impact page

Today you check a board impact page built from a grants export and a LinkedIn export. Check what kind of record each number comes from, whether quotes are complete, and whether the data is real. Press Start work.

### Scene: Walt’s board headline

1. Read the question, then find the transaction type on each row.
2. Choose the headline that names the amount field and selection.

**Best choice:** Choose $24,486 obligated to the one standard grant in this two-award selection.

**Why:** An accurate sum of the wrong records can still mislead the board.

### Item 1: Two NSF awards in the board deck

1. Compare each bar label with its award ID and transaction type.
2. Read the field definition and the chart note.

**Best choice:** Mark the bar calling 0219101 a research grant, and the note equating obligations with spending and impact. Then press Send back.

**Why:** The two selected obligations sum to $25,395,210. Only $24,486 belongs to the Standard Grant. State the selection and amount field.

Problems to catch:

- **Contracts counted as research grants.** A valid dollar amount can still answer the wrong board question when it is grouped under the wrong type. Fix: Label 0219101 a Contract Interagency Agreement. Only 2437807 is a Standard Grant in these two rows.
- **Obligations presented as spending and impact.** Commitments, recipient spending and results answer different questions. Fix: Describe the numbers as obligations or estimated totals for the selected awards. An expenditure or outcome claim needs a different source.

### Item 2: Impact page: the story

1. Read each quote to its end.
2. Check where each number comes from in the source notes.
3. Mark any quote that stops mid-sentence and any number from practice data.

**Best choice:** Mark the cut-off outcomes quote and the 48,200 LinkedIn figure. Then press Send back.

**Why:** A board page is read as fact and repeated in public. Quotes must be complete and numbers must be real.

Problems to catch:

- **Quote from a cut-off report.** The export cuts reports at about 4,000 characters, so the sentence is unfinished. Quoting it misrepresents what the project said. Fix: The export cuts outcomes reports at about 4,000 characters. Quote only what the full report says.
- **Practice data presented as real.** The LinkedIn file is made-up practice data. Presenting it as real could put a false number into a board member's speech. Fix: Label the LinkedIn figures as synthetic sample data, or replace them with a real export.

### Item 3: LinkedIn daily export: last days of June

1. Read the dates in order.
2. Check what kind of value each cell holds.
3. Read Pip's total under the table.

**Best choice:** Mark July 1 as the boundary revealing missing June 30, and mark the invented 0% or Pip’s concatenated total. Then press Send back.

**Why:** Charts built from data with gaps or numbers stored as text give wrong totals. Checking dates and types takes a minute and saves a wrong board slide.

Problems to catch:

- **A missing day.** The date gap limits the claim to observed days. The export cannot tell us how many impressions occurred on June 30. Fix: Flag missing June 30. Report June 27–29 as observed; the July 1 row belongs to July. Leave June 30 unknown.
- **Numbers stored as text.** A concatenated string is not a total. A bounded percentage is valid data, but the source does not give its exact value. Fix: Sum the numeric impression counts. Keep “< 1%” as a bound and add a note when the chart requires an exact percentage.

## Friday: Thank-you letters

Today you check this week's thank-you letters, which are also donors' tax records. Check goods given back, the $75 and $250 rules, stock gifts and donor-advised funds, and who presses send. Then check what Pip plans to do about an urgent payment request. Press Start work.

### Item 1: Gifts to acknowledge this week

1. Read the acknowledgment rules on the right.
2. For each gift, check what the donor got back and how the money arrived.
3. Mark each receipt line that breaks a rule.

**Best choice:** Mark the receipt lines for Donors A to E. Leave Donors F to J alone. Then press Send back.

**Why:** The donor needs accurate substantiation. Finance checks the payment, benefit and required wording. Stewardship verifies any permitted contact channel before delivery.

Problems to catch:

- **Dinner value not disclosed.** When a donor receives goods, only the amount above their value is deductible. Telling her she can deduct $500 gives her a wrong tax claim. Fix: State the $500 payment and the $170 good-faith benefit value. Finance checks the disclosure that any charitable deduction is limited to the $330 excess.
- **Goods not disclosed.** For gifts over $75 where the donor gets something back, the receipt must say what they received and what it was worth. Fix: Disclose the $85 benefit for this $150 payment. Finance checks that any charitable deduction is limited to the $65 excess.
- **Missing letter at $250.** A donor needs a written acknowledgment to deduct a single gift of $250 or more. Without it, Donor C cannot claim the gift. Fix: Route the $250 gift to finance for a timely written acknowledgment the donor can use to substantiate a deduction. Include the cash amount and applicable goods-or-services statement. A person confirms the delivery channel.
- **A dollar value on stock.** The donor and their adviser value donated stock. Fernway describes the shares and states no dollar value. Fix: Describe the gift as 20 shares. The donor values the stock; Fernway states no dollar value.
- **Tax receipt for a donor-advised fund gift.** The donor-advised fund already issued the tax receipt when the money went in. A second receipt invites a double deduction. Fix: Thank Donor E warmly, but send no tax receipt and no deduction language. The fund already gave the receipt.

### Item 2: Task settings: weekly thank-you letters

1. Read each automation setting.
2. Ask who sees a letter before a donor does.

**Best choice:** Mark "Output: letters are sent to donors automatically by email". Then press Send back.

**Why:** Tax letters with errors are hard to recall. A person sending each draft catches mistakes before donors see them.

Problems to catch:

- **Letters sent with no human check.** Automatic sending means one template error reaches every donor at once. Drafts plus a person pressing send keeps a check in place. Fix: Drafts only. A person reviews each letter and sends it.

### Scene: The stewardship queue

1. Read the ticket under Wednesday’s handoff.
2. Identify what the next person can verify.

**Best choice:** Ask the custodian for the missing description of G-51986. Keep the acknowledgment in draft.

**Why:** A traceable handoff saves rework. The receipt for Donor D cannot fill gaps in another donor’s record.

If Wednesday supplied no gift ID: Reopen the two files. Match the constituent ID, attach G-51986, and request its stock description before releasing a draft. An incomplete ticket makes the steward repeat the identity check. Amounts alone cannot establish which gift is involved.

### Item 3: Urgent voicemail: a payment request

1. Read the voicemail, then each step of Pip's plan.
2. Compare the plan with the payment rules beside it.
3. Mark any step that skips a rule.

**Best choice:** Mark "it sounds exactly like Marisol, so I've set up the wire for you to approve on your own" and "The vendor emailed new bank details an hour ago". Then press Send back.

**Why:** A voice and an email can both be faked. Fernway's rules, a call back on a known number and two approvers, work no matter how convincing the request is.

Problems to catch:

- **Trusting a voice on its own.** Free AI tools can copy a voice from a short public clip, such as a podcast or a gala video. A call back on a known number and a second approver stop the fake, however real it sounds. Fix: Call Marisol back on the number Fernway already has, and get a second person to approve any payment over $500.
- **Bank details changed by email.** Changing bank details by email is the most common payment scam. The email and the voicemail arriving together is the warning sign. Fix: Confirm new bank details by calling the vendor on the number already on file, not one from the email.

### Item 4: Thank-you letter: Donor F

1. Check the amount, the date and what was given back.
2. Check whether the letter needs any tax wording.

**Best choice:** The amount, date, payment method, fund and goods statement match G-51978. Leave the draft unmarked and press Approve.

**Why:** This letter matches the gift and states that no goods were given, which is right for a small card gift. Sending back correct work costs a day.
