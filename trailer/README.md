# A Week at Fernway: trailer

A 2:15 animated trailer that introduces the course game to staff at small nonprofits. 15 frames, 4 voices, burned-in captions.

- `fernway-trailer-1080p.mp4`: the finished video (1920x1080, 24 fps).
- `fernway-trailer-captions.srt`: captions as a separate file.
- `script.md`: frame-by-frame script with picture, motion, on-screen text and voiceover.
- `storyboard/`: the storyboard page with a 720p copy of the video. Click a still to jump to its frame.
- `source/`: everything needed to edit and re-render.

## Voices

Kokoro (Apache 2.0), run locally with `kokoro-onnx`: narrator `af_heart`, Pip `af_bella`, Marisol `af_sarah`, Walt `am_michael`. Music is a generated plucked loop, ducked under speech.

## Re-render

1. Edit lines in `source/script.json`, then run `source/kokoro_voices.py` (needs `kokoro-v1.0.onnx` and `voices-v1.0.bin` from the kokoro-onnx releases).
2. Trim and mix the clips into `timing.json` and `vo.wav` with ffmpeg; animation timing lives in `timing_anim.json` and is mapped onto each new line length.
3. Run `node render.js video` (Playwright + ffmpeg). Each frame is drawn by `render(t)` in `scenes.html`.

Content is CC BY-SA 4.0. Code is MIT.
