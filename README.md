# A Week at Fernway: self-paced course hub

The hub page for a free, self-paced course on using AI well at a small nonprofit.
Source of the Claude artifact "Nonprofit AI Workshop Hub"
(https://claude.ai/artifact/DUNNc2XTxCS1gwvu8pB1MA), copied file for file on 2026-11-28.
On that date every file matched the published artifact's SHA-256 checksum. `index.html` and this README have changed since.

## Layout

- `index.html`: the hub page: course opening, trailer, sample kit, exercises, prompts and sources.
- `practice/` contains seven job-based exercises. `practice/donors.html` holds the three-record review. Friday in `practice/desks.html#workflow` can read an explicitly saved Wednesday handoff on the same browser origin.
- `videos/` contains worked demonstrations, captions and descriptive transcripts. `trailer/` contains the introductory film and the longer original.
- `demo/small-model.html`, `demo/large-model.html`: demo pages linked from the hub.
- `ljai-logo-white.svg`: logo.
- `fernway-game/`: source of the game A Week at Fernway (Leptos). See `fernway-game/README.md`.
- `play/`: the release build of the game, linked from the hub. Rebuild it with `scripts/sync-play.sh`.
- `kit/`: the sample nonprofit kit (see `kit/README.md`). Fernway Institute and all names in it are fictional.

## Run locally

    node scripts/preview.mjs

Open http://localhost:8746. The local server supports seeking in the lesson videos and serves the course files. To choose another port, pass it as the first argument.

## Facilitate a staff pilot

Use `kit/staff-pilot-brief.md` for the team's take-home assignment. To prepare the assessment, run the following with Python 3.11 or later. Supply a new directory outside the course web root.

    python3 scripts/make_pilot_packet.py /tmp/fernway-pilot --participants 8

Open the generated `index.html` locally. It links to one rotating baseline and three follow-up records per participant, the separate answer key and a blank score sheet. Give each person just their assigned worksheet at each visit. Rerun in a fresh directory for a new cohort. The public donor desk and worked video are practice material.

## Live site

https://omarzaf.github.io/nonprofit-ai-workshop-hub/ (GitHub Pages, from `main`).

The kit download buttons are plain links to the files in `kit/`.
