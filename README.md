# A Week at Fernway: self-paced course hub

The hub page for a free, self-paced course on using AI well at a small nonprofit.
Source of the Claude artifact "Nonprofit AI Workshop Hub"
(https://claude.ai/artifact/DUNNc2XTxCS1gwvu8pB1MA), copied file for file on 2026-11-28.
On that date every file matched the published artifact's SHA-256 checksum. `index.html` and this README have changed since.

## Layout

- The course is a home page plus one page per stop, so each stop is a short page of its own:
  - `index.html`: the course home. The overview, a progress line, a button that picks up where you left off, the 60-second intro and the trail map.
  - `sample-kit.html`, `agent-or-not.html`, `trifecta-check.html`, `two-models.html`, `labs.html`, `sources.html`: stops 1 to 6. Each ends with "Mark done and go to stop N". The bar under the header shows which stops are done.
  - The labs stop is split up too: `labs.html` shows a card for each lab, and each lab has its own short page (`lab-start.html`, then `lab-1.html` to `lab-6.html`) ending with "Mark done and go to lab N".
  - The course home lists the six stops as cards that show what's done and what's next. The card pictures are in `assets/cards/`.
  - Progress is saved in the browser (`fernway-stops-done` for stops, `fernway-labs-done` for labs), and old links such as `index.html#sort` still land on the right stop.
- `toolkit.html`: the free toolkit, linked from the course bar and from stop 6. It has three parts:
  - 102 nonprofit AI skills you can search, preview and download one at a time, in a bundle or as a whole library.
  - The Responsible AI pilot kit (draft v0.2), laid out as a 30-day plan.
  - The Houdini fundraising platform, with a short check on whether it suits you.

  The files live in `toolkit/`, and each collection keeps its own license: MIT for the skills, CC BY 4.0 (intended) for the pilot kit, and AGPL 3.0 or later for Houdini.
- `assets/site.css`: the shared look. Its colours, fonts (Bricolage Grotesque, Space Grotesk, Hanken Grotesk, Space Mono, all under the SIL Open Font License, in `fonts/`), buttons, header and footer.
- `assets/course.css`, `assets/course.js`: everything the course pages do. Each feature only runs on the page that has it.
- `assets/motion.css`, `assets/motion.js`: shared by every page. They hold the main-site menu on narrow screens, the rolling counters, toasts with undo, swipe actions, drawn checkmarks, the sorter's drag, and the previews that grow out of the card you opened. With reduced motion turned on, all of it rests.
- `videos/`: the 60-second intro and twelve lessons. A narrator and three characters (Marisol, Walt and Pip) speak over an original music track. Every spoken line also appears in a card inside the picture, and the `.vtt` files hold the same words as captions. How they are made: `tools/lesson-videos`.
- `demo/small-model.html`, `demo/large-model.html`: the two model outputs compared in stop 4. They are shown exactly as the models wrote them, so leave them unedited.
- `kit/`: the sample nonprofit kit (see `kit/README.md`). Fernway Institute and everyone in it are fictional.

## Run locally

    python3 -m http.server 8000 --bind 127.0.0.1

Then open http://localhost:8000.

## Test the course

With pnpm and Google Chrome installed, run the browser tests from the `e2e` directory.

    pnpm install --frozen-lockfile
    pnpm test --grep-invert @visual

On macOS, `pnpm test` also checks the desktop and phone screenshots of the course home. After a redesign, record new ones once with `pnpm test --update-snapshots`.

## Live site

https://omarzaf.github.io/nonprofit-ai-workshop-hub/ (GitHub Pages, from `main`).

The kit download buttons are plain links to the files in `kit/`.
