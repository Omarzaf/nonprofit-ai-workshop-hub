# A Week at Fernway: self-paced course hub

The hub page for a free, self-paced course on using AI well at a small nonprofit.
Source of the Claude artifact "Nonprofit AI Workshop Hub"
(https://claude.ai/artifact/DUNNc2XTxCS1gwvu8pB1MA), copied file for file on 2026-11-28.
On that date every file matched the published artifact's SHA-256 checksum. `index.html` and this README have changed since.

## Layout

- `index.html`: course map, sample kit downloads, exercises, prompts and sources.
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
