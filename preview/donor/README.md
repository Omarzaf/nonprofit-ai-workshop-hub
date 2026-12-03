# The letter on hold

This local review implements the donor edit specified in `plan2_bad_anime.html` at commit `71d1cb5`. The 36-second cut follows a development associate checking one fictional donor, then opens a different record for the learner.

From the project root, run `node scripts/preview.mjs 8784 --donor-preview`. [Learner lesson](http://127.0.0.1:8784/preview/donor/) · [Film, sound and motion review](http://127.0.0.1:8784/preview/donor/review.html) · [Compare the course film and recut with independent controls](http://127.0.0.1:8784/preview/donor/compare.html).

## What to look for

- **Opening.** The development associate pauses with the draft in her hand. The orange folder stays with the case as responsibility moves to stewardship.
- **At 0:08.** Follow the associate’s fingertip from FW-10129 to the matching gift. At 0:14.25 the ledger reveals the November 2 date and $300 check. The first spoken date follows 1.30 seconds later.
- **At 0:26.** The transfer runs six seconds. Follow the folder, the pause when both people hold it, the release and the pencil. The steward inherits the check on the acknowledgment and contact permission.
- **In the exercise.** Try a different record, compare its two source columns and write a handoff. The automated check covers the disposition. A colleague can review the reasoning in the handoff history.

## Production sources

The two dry readings use the same script and the installed macOS Samantha voice, with different line timings and reading rates. The master uses reading A, synthesized room tone, a page turn and one pencil tap. A consenting performer, recorded foley and listening on a physical phone speaker remain production review items.

The exported mix measured −17.1 LUFS integrated with a −1.5 dBFS peak. In the paused phone player, the native controls sit below the picture so the date, amount and final permission reminder stay visible. The review checked both 320- and 390-pixel viewports with English captions enabled.

The compositor reads the two kit CSVs and projects the ink into the moving page plane. The cutout rig uses the original handoff painting, an AI-inpainted office plate, separate articulated arms, finger poses and a moving folder shadow. The editable cutouts are in the review page’s OpenRaster download. [Paintings and original prompts](film/art/direction.json) · [Handoff rig](film/handoff.py) · [Recut compositor](film/recut.py) · [Scratch performance and mix](film/recut_audio.py).

Using the prepared Python environment with Pillow and NumPy, plus FFmpeg on PATH, run `python -B preview/donor/film/handoff.py` to regenerate the handoff deliverables, then `python -B preview/donor/film/recut.py` to rebuild the master and poster from the supplied dry track. On macOS, `python -B preview/donor/film/recut_audio.py --record` regenerates both performances, cue timings and captions. The preceding painted cut and its time-linked transcript remain in `film/donor.mp4` and `film/transcript.html`.

## Facilitator handoff

Run `python scripts/make_pilot_packet.py /tmp/fernway-donor-cohort --participants 8` with a fresh output directory outside the course website. The index links to the two unfamiliar practice cases, blank handoff sheet, eight baseline worksheets and eight follow-up worksheets. Each follow-up contains three new cases. The private key and score sheet support independent scoring, evidence citations and requests for help. The course team collects baseline responses before showing the film and runs the follow-up about one week later.

The UI review uses Paul Bakaus’s Impeccable skill. [Upstream project](https://github.com/pbakaus/impeccable)

## Findings for the course review

| Where a learner encountered friction | What the preview tests |
|---|---|
| At a 390-pixel viewport, the current ledger begins 1,337 pixels down the donor page. A learner comparing dates has to remember the preceding CRM card. | “Go to practice” and “Compare the two records” bring the two sources together. Each field label sits above both source values at phone width. |
| The current donor desk opens a separate worked-example page. Its course-return link takes a reader to the hub’s donor prompt section, 18,462 pixels down the mobile page in the tested layout. | The proposed film plays in the lesson. The descriptive transcript returns directly to the exercise. |
| On the current game title screen at 390 and 1,280 pixels, the only visible link is “Skip to the game.” Browser Back returns to the hub when the learner came from it. | A visible course-return link for people who open the game directly is a candidate for the wider redesign. |
