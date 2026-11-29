# A Week at Fernway: trailer

A 2:15 animated trailer that introduces the course game to staff at small nonprofits. 15 frames, 4 voices, burned-in captions.

- `fernway-trailer-1080p.mp4`: the finished video (1920x1080, 24 fps).
- `fernway-trailer-captions.srt`: captions as a separate file.
- `script.md`: frame-by-frame script with picture, motion, on-screen text and voiceover.
- `storyboard/`: the storyboard page with a 720p copy of the video. Click a still to jump to its frame.
- `source/`: everything needed to edit and re-render.

## Voices

Kokoro (Apache 2.0), run locally with `kokoro-onnx`: narrator `af_heart`, Pip `af_bella`, Marisol `af_sarah`, Walt `am_michael`. Music is a generated plucked loop, ducked under speech.

## Rebuild

Run from `source/`. Needs ffmpeg, node + Playwright, python3.

1. Voices: `python3 kokoro_voices.py` writes `vo/<frame>_<n>_<speaker>.wav` (needs `kokoro-onnx`, `soundfile`, `kokoro-v1.0.onnx`, `voices-v1.0.bin`; free download, not in the repo).
2. Render: `node render.js video` writes `out.mp4` (it also muxes `vo.wav` if present; `mix.sh` replaces that audio).
3. Mix: put the music loop at `source/music.wav` (at least as long as the video), then `bash mix.sh [out.mp4] [final.mp4]`. It places each clip at its `timing.json` time, ducks music about 12 dB under speech, normalizes to -16 LUFS with true peak -1.5 dB, copies the video stream and encodes aac 160k. It exits with a list of missing inputs if any are absent.
4. Check captions: `python3 check_captions.py` compares the SRT to `timing.json` and exits 1 if any cue is more than 0.2 s off.

## Re-render

1. Edit lines in `source/script.json`, then run `source/kokoro_voices.py` (needs `kokoro-v1.0.onnx` and `voices-v1.0.bin` from the kokoro-onnx releases).
2. Trim and mix the clips into `timing.json` and `vo.wav` with ffmpeg; animation timing lives in `timing_anim.json` and is mapped onto each new line length.
3. Run `node render.js video` (Playwright + ffmpeg). Each frame is drawn by `render(t)` in `scenes.html`.

Content is CC BY-SA 4.0. Code is MIT.
