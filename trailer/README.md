# A Week at Fernway trailers

The short course introduction is `fernway-practice-trailer.mp4`. Its matching `.jpg`, `.vtt` and `.html` files provide the poster, selectable English captions and descriptive transcript. This original Fernway teaching scene uses synthetic narration. It stops at the first decision. Its editable scenes and build instructions are in [the lesson production notes](../videos/README.md).

## Original extended animation

A 2:15 animated trailer that introduces the course game to staff at small nonprofits. 15 frames, 4 voices, burned-in captions.

- `fernway-trailer-1080p-rebuilt.mp4`: the finished video (1920x1080, 24 fps), rebuilt with the mixed voiceover. The earlier cut was removed to keep the site small; it is in the git history.
- `fernway-trailer-captions.srt`: captions as a separate file.
- `script.md`: frame-by-frame script with picture, motion, on-screen text and voiceover.
- `storyboard/`: the storyboard page with a 720p copy of the video. Click a still to jump to its frame.
- `source/`: everything needed to edit and re-render.

## Voices

Kokoro (Apache 2.0), run locally with `kokoro-onnx`: narrator `af_heart`, Pip `af_bella`, Marisol `af_sarah`, Walt `am_michael`. Music is a generated plucked loop, ducked under speech.

## Rebuild

One command, from `source/`: `bash rebuild.sh` writes `final.mp4`. Needs ffmpeg, node + Playwright, python3, and `kokoro-onnx` + `soundfile` (set `KOKORO_PY` to the python that has them; default `python3`).

Put `kokoro-v1.0.onnx` and `voices-v1.0.bin` (kokoro-onnx releases) in `~/fernway-tools/kokoro-models/` and point to them:

    KOKORO_MODEL=~/fernway-tools/kokoro-models/kokoro-v1.0.onnx KOKORO_VOICES=~/fernway-tools/kokoro-models/voices-v1.0.bin bash rebuild.sh

Without the model files, `rebuild.sh` decodes the committed clips in `source/vo-clips/` (Opus, 724 KB) instead, so the trailer rebuilds from the repo alone. If Playwright has no downloaded browser, add `PW_CHANNEL=chrome` to render with installed Google Chrome.

Model files are never committed (`.gitignore` blocks `*.onnx` and `*.bin`). Neither are `vo/`, `music.wav`, `out.mp4` or `final.mp4`.

Order is voices, music, render, mix: `mix.sh` needs the render's `out.mp4`. `rebuild.sh` stops at the first missing tool, model file or step.

Steps it runs:

1. Voices: `kokoro_voices.py` writes `vo/<frame>_<n>_<speaker>.wav`. Pip is pitched up 6% with ffmpeg.
2. Music: `music.py` writes `music.wav` (96 BPM plucked loop, trailer length plus 2 s).
3. Render: `node render.js video` writes `out.mp4`. It reads `vo.wav`, so `rebuild.sh` makes a silent placeholder if none exists; `mix.sh` replaces that audio.
4. Mix: `mix.sh` places each clip at its `timing.json` time, ducks music about 12 dB under speech, normalizes to -16 LUFS with true peak -1.5 dB, copies the video stream and encodes aac 160k.

Check captions afterwards: `python3 check_captions.py` compares the SRT to `timing.json` and exits 1 if any cue is more than 0.2 s off.

## Re-render

1. Edit lines in `source/script.json`, then run `source/kokoro_voices.py` (needs `kokoro-v1.0.onnx` and `voices-v1.0.bin` from the kokoro-onnx releases).
2. Trim and mix the clips into `timing.json` and `vo.wav` with ffmpeg; animation timing lives in `timing_anim.json` and is mapped onto each new line length.
3. Run `node render.js video` (Playwright + ffmpeg). Each frame is drawn by `render(t)` in `scenes.html`.

Content is CC BY-SA 4.0. Code is MIT.
