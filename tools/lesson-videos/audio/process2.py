"""Mixes a new narration track and the music bed onto a lesson video. The picture is copied untouched.
Usage: python3 process2.py VIDEO VOICE.wav BED.wav OUT.mp4 [--music-only]"""
import sys, re, subprocess, os
video, voice, bed, out = sys.argv[1:5]; music_only = '--music-only' in sys.argv
VOICE = ("aresample=48000,highpass=f=80:p=2,equalizer=f=250:t=q:w=1.2:g=-1.5,equalizer=f=3000:t=q:w=1.3:g=1.5,"
         "aexciter=amount=1.2:drive=4.5:blend=0:freq=6500:ceil=18000,deesser=i=0.35:m=0.5:f=0.5,"
         "acompressor=threshold=0.12:ratio=2.2:attack=6:release=140:makeup=1.4")
run = lambda c: subprocess.run(c, capture_output=True, text=True)
def lufs(f, af):
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', run(['ffmpeg', '-hide_banner', '-i', f, '-vn', '-af', af + ',ebur128', '-f', 'null', '-']).stderr)[-1])
d = float(run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=duration', '-of', 'csv=p=0', video]).stdout)
bed_l = lufs(bed, 'anull')
if music_only:
    fc = f"[1:a]atrim=0:{d:.3f},asetpts=PTS-STARTPTS,volume={-19 - bed_l:.2f}dB,afade=t=in:d=1,afade=t=out:st={d-2.5:.3f}:d=2.5,alimiter=limit=0.89:level=false[a]"
    inputs = ['-i', video, '-i', bed]
else:
    vg = -16 - 3.01 - lufs(voice, VOICE)
    fc = (f"[1:a]{VOICE},volume={vg:.2f}dB,asplit=2[v][key];[v]pan=stereo|c0=c0|c1=c0[vs];"
          f"[2:a]atrim=0:{d:.3f},asetpts=PTS-STARTPTS,volume={-24 - bed_l:.2f}dB,afade=t=in:d=1,afade=t=out:st={d-3:.3f}:d=3[m];"
          f"[m][key]sidechaincompress=threshold=0.05:ratio=2.5:attack=30:release=450:knee=4[md];"
          f"[vs][md]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.89:level=false[a]")
    inputs = ['-i', video, '-i', voice, '-i', bed]
tmp = out[:-4] + '.tmp.mp4'
r = run(['ffmpeg', '-y', '-v', 'error', *inputs, '-filter_complex', fc, '-map', '0:v', '-map', '[a]', '-c:v', 'copy',
         '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', '-t', f'{d:.3f}', tmp])
if r.returncode: sys.exit(r.stderr[-600:])
os.replace(tmp, out); print(os.path.basename(out), 'mix', lufs(out, 'anull'), 'LUFS')
