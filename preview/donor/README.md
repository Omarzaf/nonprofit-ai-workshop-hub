# The letter on hold

This local review pairs the donor lesson at commit `6bbde9a` with a proposed film and exercise for staff learning to review AI-assisted work in a small nonprofit.

From the project root, run `node scripts/preview.mjs 8747 --donor-preview`. [Open the lesson](http://localhost:8747/preview/donor/) or [compare both films at the same timecode](http://localhost:8747/preview/donor/compare.html).

## What to look for

- **Opening.** The development associate pauses with the draft in her hand. The orange folder stays with the case as responsibility moves to stewardship.
- **At 0:28.** Follow the constituent filter into the ledger. Both files identify FW-10129. The new transaction G-51979 changes what the associate can do with the letter.
- **At 0:49.** The stewardship colleague receives the two IDs. Removing an appeal, reconciling a gift, and choosing whether or how to contact someone are three different decisions.
- **In the exercise.** Try a different record, compare its two source columns and write a handoff. The automated check covers the disposition. A colleague can review the reasoning in the handoff history.

## Production sources

The proposed cut uses the original synthetic narration and new illustrated shots, motion and sound effects. The composited ledger reads the kit CSVs. The three painted scene sources and their generation prompts live in [film/art](film/art/direction.json). The [renderer](film/render.py) produces the MP4, poster, English caption track, and descriptive transcript.

The UI review uses Paul Bakaus’s Impeccable skill. [Upstream project](https://github.com/pbakaus/impeccable)

## Findings for the course review

| Where a learner encountered friction | What the preview tests |
|---|---|
| At a 390-pixel viewport, the current ledger begins 1,337 pixels down the donor page. A learner comparing dates has to remember the preceding CRM card. | A “Review the records” link in the opening viewport brings the two sources together in one table. A learner can read across the dates in one row. |
| The current donor desk opens a separate worked-example page. Its course-return link takes a reader to the hub’s donor prompt section, 18,462 pixels down the mobile page in the tested layout. | The proposed film plays in the lesson. The descriptive transcript returns directly to the exercise. |
| On the current game title screen at 390 and 1,280 pixels, the only visible link is “Skip to the game.” Browser Back returns to the hub when the learner came from it. | A visible course-return link for people who open the game directly is a candidate for the wider redesign. |
