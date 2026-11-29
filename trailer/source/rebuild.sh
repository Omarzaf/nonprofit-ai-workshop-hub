#!/usr/bin/env bash
# One-command rebuild: voices -> music -> render -> mix. Usage: bash rebuild.sh   (env: KOKORO_PY, KOKORO_MODEL, KOKORO_VOICES)
set -euo pipefail
cd "$(dirname "$0")"
PY="${KOKORO_PY:-python3}"
M="${KOKORO_MODEL:-kokoro-v1.0.onnx}"; V="${KOKORO_VOICES:-voices-v1.0.bin}"
for t in ffmpeg ffprobe node "$PY"; do command -v "$t" >/dev/null || { echo "rebuild: missing tool: $t" >&2; exit 1; }; done
for f in "$M" "$V"; do [ -f "$f" ] || { echo "rebuild: missing model file: $f (set KOKORO_MODEL / KOKORO_VOICES, e.g. ~/fernway-tools/kokoro-models/)" >&2; exit 1; }; done
echo "1/4 voices"; KOKORO_MODEL="$M" KOKORO_VOICES="$V" "$PY" kokoro_voices.py
echo "2/4 music"; python3 music.py
# render.js always reads vo.wav; mix.sh replaces its audio, so a silent placeholder is enough.
[ -f vo.wav ] || ffmpeg -y -v error -f lavfi -i anullsrc=r=48000:cl=mono -t 140 vo.wav
echo "3/4 render"; node render.js video
echo "4/4 mix"; bash mix.sh out.mp4 final.mp4
