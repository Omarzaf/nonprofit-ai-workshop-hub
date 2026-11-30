#!/usr/bin/env bash
# One-command rebuild: voices -> music -> render -> mix. Usage: bash rebuild.sh   (env: KOKORO_PY, KOKORO_MODEL, KOKORO_VOICES)
set -euo pipefail
cd "$(dirname "$0")"
PY="${KOKORO_PY:-python3}"
M="${KOKORO_MODEL:-kokoro-v1.0.onnx}"; V="${KOKORO_VOICES:-voices-v1.0.bin}"
for t in ffmpeg ffprobe node "$PY"; do command -v "$t" >/dev/null || { echo "rebuild: missing tool: $t" >&2; exit 1; }; done
if [ -f "$M" ] && [ -f "$V" ]; then
  echo "1/4 voices"; KOKORO_MODEL="$M" KOKORO_VOICES="$V" "$PY" kokoro_voices.py
else
  # No Kokoro model: decode the committed clips (vo-clips/*.opus) instead of regenerating them.
  echo "1/4 voices from vo-clips/ (set KOKORO_MODEL / KOKORO_VOICES to regenerate)"; mkdir -p vo
  for f in vo-clips/*.opus; do ffmpeg -y -v error -i "$f" -ar 24000 -ac 1 "vo/$(basename "${f%.opus}").wav"; done
fi
echo "2/4 music"; python3 music.py
# PW_CHANNEL=chrome renders with installed Google Chrome when no Playwright browser is downloaded.
# render.js always reads vo.wav; mix.sh replaces its audio, so a silent placeholder is enough.
[ -f vo.wav ] || ffmpeg -y -v error -f lavfi -i anullsrc=r=48000:cl=mono -t 140 vo.wav
echo "3/4 render"; node render.js video
echo "4/4 mix"; bash mix.sh out.mp4 final.mp4
