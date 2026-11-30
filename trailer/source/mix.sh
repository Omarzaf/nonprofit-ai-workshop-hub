#!/usr/bin/env bash
# Rebuild the final MP4: stream-copy the rendered video, mix voice clips over ducked music, aac 160k, ~-16 LUFS, TP <= -1.5.
# Usage: bash mix.sh [video=out.mp4] [final=final.mp4]   (run from trailer/source)
# Inputs: out.mp4 (node render.js video), vo/<frame>_<n>_<speaker>.wav (python3 kokoro_voices.py), music.wav (generated plucked loop, not in repo), timing.json.
set -euo pipefail
cd "$(dirname "$0")"
V="${1:-out.mp4}"; OUT="${2:-final.mp4}"
miss=0; for f in "$V" music.wav timing.json; do [ -f "$f" ] || { echo "missing: $f" >&2; miss=1; }; done
ls vo/*.wav >/dev/null 2>&1 || { echo "missing: vo/*.wav -> run: python3 kokoro_voices.py (needs kokoro-v1.0.onnx + voices-v1.0.bin from the kokoro-onnx releases, plus kokoro-onnx and soundfile)" >&2; miss=1; }
[ $miss = 0 ] || { echo "run: node render.js video  (makes out.mp4); put the music loop at source/music.wav" >&2; exit 1; }
# One adelay input per clip at frame start + cue start; clip order follows script.json lines.
read -r -a IN < <(python3 - <<'P'
import json,glob
T=json.load(open('timing.json')); t0=0; a=[]; d=[]
for k in sorted(T):
    cs=T[k]['cues']
    fs=sorted(glob.glob(f'vo/{k}_*.wav'), key=lambda p:int(p.split('_')[1]))
    assert len(fs)==len(cs), f'frame {k}: {len(fs)} clips, {len(cs)} cues'
    for f,c in zip(fs,cs): a+=['-i',f]; d.append(int((t0+c['start'])*1000))
    t0+=T[k]['dur']
print(' '.join(a), '|', ','.join(map(str,d)))
P
)
sep=0; for i in "${!IN[@]}"; do [ "${IN[$i]}" = "|" ] && sep=$i; done
CLIPS=("${IN[@]:0:$sep}"); DELAYS="${IN[$((sep+1))]}"
n=$(( ${#CLIPS[@]} / 2 ))
fc=""; ids=""
IFS=, read -r -a D <<< "$DELAYS"
for ((i=0;i<n;i++)); do fc+="[$((i+1))]aresample=48000,aformat=channel_layouts=mono,silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,adelay=${D[$i]}:all=1[v$i];"; ids+="[v$i]"; done
# Voice bus split: one copy keys the compressor (duck music ~12 dB), one is mixed in.
fc+="${ids}amix=inputs=$n:normalize=0,apad,asplit=2[vo][key];"
fc+="[0]aresample=48000,aformat=channel_layouts=mono,volume=-8dB[mu];"
fc+="[mu][key]sidechaincompress=threshold=0.02:ratio=8:attack=20:release=400[duck];"
fc+="[vo][duck]amix=inputs=2:normalize=0:duration=longest,"
LN="loudnorm=I=-16:TP=-1.5:LRA=7"
# Two-pass loudnorm: single pass undershoots on this mix (-16.8 LUFS, -4.3 dBTP), so measure first.
DUR="$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$V")"
M=$(ffmpeg -hide_banner -nostats -i music.wav "${CLIPS[@]}" -filter_complex "${fc}${LN}:print_format=json" -t "$DUR" -f null - 2>&1 | python3 -c '
import sys,json; t=sys.stdin.read(); j=json.loads(t[t.rindex("{"):t.rindex("}")+1])
print(":measured_I={input_i}:measured_TP={input_tp}:measured_LRA={input_lra}:measured_thresh={input_thresh}:offset={target_offset}:linear=true".format(**j))')
fc+="${LN}${M}[a]"
ffmpeg -y -hide_banner -v error -i music.wav "${CLIPS[@]}" -i "$V" -filter_complex "$fc" \
  -map "$((n+1)):v" -map "[a]" -c:v copy -c:a aac -b:a 160k -ar 48000 -ac 2 -t "$DUR" -movflags +faststart "$OUT"
echo "wrote $OUT"; ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT"
