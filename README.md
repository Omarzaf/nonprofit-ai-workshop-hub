# Nonprofit AI Workshop Hub

Source of the Claude artifact "Nonprofit AI Workshop Hub"
(https://claude.ai/artifact/DUNNc2XTxCS1gwvu8pB1MA), copied file for file on 2026-11-28.
Every file matches the published artifact's SHA-256 checksum.

## Layout

- `index.html`: the hub page.
- `demo/haiku.html`, `demo/opus.html`: demo pages linked from the hub.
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

`index.html` differs from the artifact in one place: outside the Claude artifact
runtime, the kit download buttons fall back to plain browser downloads.
