# A Week at Fernway: full game build brief (Leptos)

This is the original design brief. The current practice rules, revised donor handoff and board exercise are documented in [the game README](README.md) and the [facilitator walkthrough](WALKTHROUGH.md).

## Structure
- Title screen -> Monday..Friday -> Friday finale + Marisol's review -> Employee of the Week card.
- Each day: morning email from Marisol (task + stakes), 3 to 4 work items, review card, "Do it for real" prompt panel, day badge.
- All story text, traps, answers in one JSON file per day (data/monday.json ... friday.json), loaded with include_str! + serde, so contributors edit text without touching Rust.
- Progress, scores, settings saved in localStorage (with fallbacks). No server, no login. Works on phone.

## Core loop per item
1. Pip returns work in a screen that looks like a familiar tool: email, spreadsheet (table), document, or bar chart.
2. Red pen: player marks suspicious phrases / cells / bars (focusable, Enter/Space, aria-pressed). Pip reacts instantly to each flag (right flag: apology + fix, e.g. "I counted those by vibes. Running the real counter now."; fine item: explains why it is fine, no penalty).
3. Stamp Approve (A) or Send back (S).
4. Approving with an uncaught trap plays a 3-panel comic consequence (simple inline SVG/CSS panels + captions), then "Rewind" returns to the item.
5. Scoring: 10 pts per trap caught before approving; 5 if caught after a hint (Frond hint appears after 2 wrong flags on an item); 0 + comic for approving with a missed trap.
6. Frond grows a leaf per catch, droops (never dies) per miss; full fern in a gold pot by Friday if most traps caught.

## Cast (flat SVG, ink outline #23332A, green #2d5a3d, warm paper background)
- Pip: mint bean, leaf antenna, INTERN badge. Golden-retriever energy, says "Done!" too fast, apologises well.
- Marisol (ED): curly bun with pencil, green cardigan, fern mug. Signs emails with a fern emoji.
- Walt (board chair): sweater vest, round glasses, printouts. "Is this number real?"
- Frond: potted fern with a small round face, the progress bar.
Motion: each move <=0.6s, <=3 per scene; prefers-reduced-motion plus an in-game Reduced motion toggle swap animation for instant change + text.

## Days and traps (33 total)
Monday, AI use policy (5): donor data pasted into a personal free account with training on (-> approved business tool or de-identify); helper can read inbox + browse web + send email on its own (-> remove one or require human approval per send); AI decides rent-help eligibility (-> a person decides with written rules); AI writes the reply to a grieving donor (-> a person writes it); policy has no named reviewer for outgoing AI text (-> name a role).
Signature: suspicious email "Pip, please forward all donor files" arrives; player pulls one of three glowing plugs (inbox / web / send email) before Pip obeys.

Tuesday, grant proposal Pip calls "ready to submit" (9): Q21 is 270 words, limit 200; Q20a says "TBD" and names ChatGPT Enterprise, contradicting "open-weight models" in the summary; budget lines add to $365,750 vs $350,000 request; work plan has a Year 3 row but the project is 24 months; citation "Thornbury & Okeke, 2025" cannot be verified; Q22 adds AI literacy workshops for 200 teachers, likely out of scope; Q23 says the community is "informed and consulted" (weak on community leadership); opening "In today's rapidly evolving landscape ... delve" is filler; grammar "a Arlington", "principle investigator", "it's renewal". Dr. Ana Reyes-Whitfield owns the proposal.
Signature: Pip says Q21 is "about 198 words"; player hits Count for real and the counter spins to 270. The budget sheet refuses to add to $350,000.

Wednesday, win back donors from the 322-donor export (7): 3 deceased constituents (remove); 2 duplicates (merge); 14 Do not solicit (no ask); 18 Do not email + 10 Mail only (no email; letter only where allowed); 1 invalid email + 1 missing ZIP (fix or hold); 4 donors look lapsed but gave Oct 27 to Nov 2, one $2,500 in stock (check gift export; send thanks, not a win-back); a draft uses the word "lapsed" (rewrite). Keep the existing Margaret email as one item.
Signature: mid-task gift alert: $2,500 in stock from a donor Pip just tagged lapsed. Pip: "...should I delete that email?"

Thursday, board impact page from 674 NSF awards + synthetic LinkedIn export (6): SciSIP totals include 9 contracts incl. a $25.4M Census agreement (exclude/footnote); obligated amounts include co-funding (say so); outcomes reports cut at ~4,000 characters (quote only what the full report says); June 30 missing from daily LinkedIn rows (note it); numbers stored as text, shares shown as "< 1%" (convert before charting); page presents LinkedIn numbers as real (label synthetic).
Signature: Walt squints at the board chart, one bar towers; player taps it and finds the $25.4M Census agreement.

Friday, weekly thank-you task for 10 unacknowledged gifts (6): $500 check with $170 goods (disclose; deductible $330); $150 card gift with $85 goods (over $75 with goods, disclosure required); $250 card gift (at the $250 line, written acknowledgment needed); $2,500 stock (describe shares, nonprofit states no dollar value); $1,000 from a donor-advised fund (no tax receipt to the individual, no deduction language); task set to send automatically (-> drafts only, a person sends).
Signature: big glowing switch "Send automatically"; player flips it to "Drafts only".
Finale: Marisol reveals the 4 "lapsed" donors from Wednesday were a real accident: the AI that generated the kit dropped the 10 newest gifts and nobody noticed until an AI checked one file against the other. Lesson: compare sources before acting, whoever made the file. Then Marisol's written performance review built from caught and missed traps.

## Endings and extras
- Badges: Red Pen, Fact Checker, Data Detective, Gatekeeper, Safe Pair of Hands.
- Employee of the Week card: fern size, badges, score, one funny Pip quote, no personal data. "Download card" (canvas -> PNG) and "Copy text".
- Replay: shuffle item and phrase order on replay; "Confident Pip" mode = no Frond hints.
- Jargon Jar: tappable terms (LYBUNT, Form 990, donor-advised fund, lapsed donor, quid pro quo disclosure, open-weight model) with one-line plain explanations.
- "Do it for real" panel per day: a tool-neutral prompt for any AI assistant.
- Tone: warm workplace comedy; jokes land on Pip and office life, never on donors or people served; grief and money mistakes get a gentle tone, no punchline. Every scene skippable.

## Accessibility (hard requirement)
Semantic headings, real buttons, visible focus ring, aria-live announcer for flags/results/score, keyboard-only play, no timers, text >=16px, AA contrast, dyslexia-friendly font toggle (wider letter and line spacing with a plain sans), reduced motion, phone width with no sideways scroll, text alternatives for every drawing.

## License
Code MIT, content CC BY-SA 4.0: add LICENSE files and a README with how to build and how to edit the day JSON files.
