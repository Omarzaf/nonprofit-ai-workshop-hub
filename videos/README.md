# Fernway lesson films

The hub reads `manifest.json`. Each listed ID has an MP4, a JPEG poster, a selectable English WebVTT track and a descriptive HTML transcript at `transcripts/section-ID.html`. The transcript carries the fields displayed on screen, the narration and links to the underlying sources. Learners can read it without loading the movie. Selecting a timestamp opens a keyboard-operable player at that scene with English captions enabled.

| ID | Subject |
| --- | --- |
| 01–04 | Sample kit, workflow selection, permissions and model comparison |
| 05a–05d | Policy, funder research, proposal review and instruction testing |
| 05e–05g | Donor reconciliation, board evidence and acknowledgment review |
| 06 | Reading a source before briefing the board |

The Wednesday film works through fictional constituent `FW-10129` and transaction `G-51979`. Public practice uses a different constituent, `FW-10249`. Keep separate records for a future evaluation. The new desk scenes use original teaching scripts and local synthetic narration. A staff account or published rule is identified by its source in the transcript.

## Edit or rebuild a film

Edit the scene evidence and narration in `production/lessons.json`. A narration line can be plain text or a pair containing the written caption and a spoken rendering of an ID or number. The opening setting selects a reviewed excerpt of the original 24 fps release at `ee9a0d327baa64af1870e52c2203f2e94f1e9568`. The PNGs, voice cache and other intermediates stay in a scratch directory. The downloadable site needs no production tools.

Rendering uses an existing Python environment with Pillow, kokoro-onnx and soundfile, FFmpeg/ffprobe, and separate local Kokoro v1.0 model and voice files. The default typefaces are the macOS supplemental Georgia and Arial faces. Supply an equivalent locally permitted font directory with `--fonts` containing `Georgia Bold.ttf`, `Arial.ttf`, and `Arial Bold.ttf` when rebuilding elsewhere.

From the repository root, activate the prepared production environment and set `FERNWAY_SCRATCH`, `KOKORO_MODEL`, and `KOKORO_VOICES` to local paths. For Wednesday alone, run:

```sh
python videos/production/narrate.py --cache "$FERNWAY_SCRATCH/speech" --model "$KOKORO_MODEL" --voices "$KOKORO_VOICES" 05e
python videos/production/render.py --cache "$FERNWAY_SCRATCH/speech" --work "$FERNWAY_SCRATCH/frames" 05e
python videos/production/verify.py 05e
```

Omit the ID to build or verify the whole set, including the short trailer. The renderer uses Git to read the original opening assets at the pinned revision. Keep that revision available when using a shallow checkout.
