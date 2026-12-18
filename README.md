# A Week at Fernway: self-paced course hub

The hub page for a free, self-paced course on using AI well at a small nonprofit.
Source of the Claude artifact "Nonprofit AI Workshop Hub"
(https://claude.ai/artifact/DUNNc2XTxCS1gwvu8pB1MA), copied file for file on 2026-11-28.
On that date every file matched the published artifact's SHA-256 checksum. `index.html` and this README have changed since.

## Layout

- `index.html`: the course. Six stops, in order: the sample kit, a task sorter, the trifecta switches, a two-model comparison, seven prompt labs with a progress tracker, and the sources. Progress is saved in the browser.
- `toolkit.html`: the free toolkit, linked from the top bar and from stop 6. It has three parts:
  - 102 nonprofit AI skills you can search, preview and download one at a time, in a bundle or as a whole library.
  - The Responsible AI pilot kit (draft v0.2), laid out as a 30-day plan.
  - The Houdini fundraising platform, with a short check on whether it suits you.

  The files live in `toolkit/`, and each collection keeps its own license: MIT for the skills, CC BY 4.0 (intended) for the pilot kit, and AGPL 3.0 or later for Houdini.
- `assets/motion.css`, `assets/motion.js`: shared by both pages. They hold the Light and Green colour switch, the rolling counters, toasts with undo, swipe actions, drawn checkmarks, the sorter's drag, and the previews that grow out of the card you opened. With reduced motion turned on, all of it rests.
- `videos/`: the 60-second intro and twelve lessons. A narrator and three characters (Marisol, Walt and Pip) speak over an original music track. Every spoken line also appears in a card inside the picture, and the `.vtt` files hold the same words as captions. How they are made: `tools/lesson-videos`.
- `demo/small-model.html`, `demo/large-model.html`: the two model outputs compared in stop 4. They are shown exactly as the models wrote them, so leave them unedited.
- `kit/`: the sample nonprofit kit (see `kit/README.md`). Fernway Institute and everyone in it are fictional.
- `ljai-logo-white.svg`: the logo.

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
