# A Week at Fernway: self-paced course hub

The hub page for a free, self-paced course on using AI well at a small nonprofit.
Source of the Claude artifact "Nonprofit AI Workshop Hub"
(https://claude.ai/artifact/DUNNc2XTxCS1gwvu8pB1MA), copied file for file on 2026-11-28.
On that date every file matched the published artifact's SHA-256 checksum. `index.html` and this README have changed since.

## Layout

- `index.html`: the course hub. A sticky stop tracker, a hero with a 60-second animated intro, an animated course map, the sample kit as download cards, a drag-and-drop task sorter, a trifecta switchboard, a side-by-side model guess, fill-in prompts with a lab tracker (progress is saved in the browser), five safety checks and source cards.
- Design: a white dotted-notebook page with a black top bar on both pages. A Light / Green switch in the top bar lets each visitor choose; their choice is remembered on both pages.
- Captions: rebuilt from the voice tracks (`tools/lesson-videos/audio/recaption.py`), so each line appears when it is spoken, in at most two balanced lines, with the speaker named.
- `videos/`: every lesson is narrated by a new cast of voices (a narrator plus Marisol, Walt and Pip) over an original upbeat music track, and the intro has the music. See `tools/lesson-videos/audio`.
- `assets/motion.css` and `assets/motion.js`: the shared motion layer for both pages. Rolling number odometers, a stacked toast system (hover to fan out, swipe to dismiss, undo), swipe actions on rows, drawn checkmarks, the lift-and-tilt drag in the sorter, and the morph that grows a preview or link panel out of the card that opened it. Everything respects reduced motion.
- `toolkit.html`: the free toolkit page, linked from the top bar and Stop 6. 102 nonprofit AI skills (search, filter, preview, single ZIPs ready for Claude or ChatGPT, a bundle built in the browser, per-category and whole-library ZIPs), the Responsible AI pilot kit draft v0.2 as a 30-day plan with Word and Markdown downloads, and the Houdini fundraising platform with a fit check. Its files live in `toolkit/`. Each collection keeps its own license: MIT for the skills, intended CC BY 4.0 for the pilot kit, AGPL 3.0 or later for Houdini.
- `videos/`: twelve lesson videos with English captions and posters.
- `demo/small-model.html`, `demo/large-model.html`: demo pages linked from the hub.
- `ljai-logo-white.svg`: logo.
- `kit/`: the sample nonprofit kit (see `kit/README.md`). Fernway Institute and all names in it are fictional.

## Run locally

    python3 -m http.server 8000 --bind 127.0.0.1

Then open http://localhost:8000.

## Test the course

With pnpm and Google Chrome installed, run the browser tests from the `e2e` directory.

    pnpm install --frozen-lockfile
    pnpm test --grep-invert @visual

On macOS, `pnpm test` also checks the desktop and phone screenshots.

## Live site

https://omarzaf.github.io/nonprofit-ai-workshop-hub/ (GitHub Pages, from `main`).

The kit download buttons are plain links to the files in `kit/`.
