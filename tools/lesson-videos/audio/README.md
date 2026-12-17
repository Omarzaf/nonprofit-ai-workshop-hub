# Lesson audio

- `narrate.py` voices a lesson from its captions with Kokoro (open-source text to speech, Apache 2.0):
  a narrator (af_heart), Marisol (bf_emma), Walt (am_michael) and Pip (am_puck). Each line starts at its caption's time
  and is sped up slightly if needed so it ends before the next line. Needs `pip install kokoro-onnx soundfile` and the
  two model files from the kokoro-onnx GitHub releases (model-files-v1.0) next to it.
- `music2.py` composes the original upbeat track: 102 BPM, F major, marimba hook, keys, bass, kick, claps and hi-hats.
  (`music.py` is its helpers and the earlier calm track.)
- `process2.py` polishes the voice, sets it to -16 LUFS and lays the music about 8 dB under it, dipping while someone speaks.
  The picture is copied untouched. Use `--music-only` for the intro.

    python3 narrate.py ../../../videos/section-01.vtt 114.29 voice_01.wav
    python3 music2.py bed2.wav 170
    python3 process2.py ORIGINAL/section-01.mp4 voice_01.wav bed2.wav ../../../videos/section-01.mp4
