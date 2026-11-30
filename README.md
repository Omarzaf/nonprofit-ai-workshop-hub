# A Week at Fernway: self-paced course hub

The hub page for a free, self-paced course on using AI well at a small nonprofit.
Source of the Claude artifact "Nonprofit AI Workshop Hub"
(https://claude.ai/artifact/DUNNc2XTxCS1gwvu8pB1MA), copied file for file on 2026-11-28.
On that date every file matched the published artifact's SHA-256 checksum. `index.html` and this README have changed since.

## Layout

- `index.html`: the hub page: course opening, trailer, sample kit, exercises, prompts and sources.
- `trailer/`: captions (`fernway-trailer-captions.vtt`) for the trailer. The MP4 files are not on this branch.
- `demo/small-model.html`, `demo/large-model.html`: demo pages linked from the hub.
- `ljai-logo-white.svg`: logo.
- `fernway-game/`: source of the game A Week at Fernway (Leptos). See `fernway-game/README.md`.
- `play/`: the release build of the game, linked from the hub. Rebuild it with `scripts/sync-play.sh`.
- `kit/`: the sample nonprofit kit (see `kit/README.md`). Fernway Institute and all names in it are fictional.
  - `*.b64.txt` files are base64-encoded binaries (.docx, .zip, .xlsx). Decode with
    `base64 -d kit/NAME.b64.txt > kit/NAME` (macOS: `base64 -D -i kit/NAME.b64.txt -o kit/NAME`).

## Run locally

    python3 -m http.server 8000

Then open http://localhost:8000.

## Live site

https://omarzaf.github.io/nonprofit-ai-workshop-hub/ (GitHub Pages, from `main`).

Outside the Claude artifact runtime, the kit download buttons fall back to plain browser downloads.
