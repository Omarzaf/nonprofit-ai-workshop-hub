"""Re-voices a lesson from its captions with Kokoro, keeping every line inside its caption's time slot.

Narrator and the three characters get different voices. Caption cues that run straight into each other
(one sentence split across cues) are spoken as one phrase, starting at the first cue's time.
Usage: python3 narrate.py VTT DURATION OUT.wav
"""
import sys, re, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

SR_OUT = 48000
VOICES = {'Narrator': ('af_heart', 1.04), 'Marisol': ('bf_emma', 1.0), 'Walt': ('am_michael', 0.98), 'Pip': ('am_puck', 1.1)}
k = Kokoro('kokoro-v1.0.onnx', 'voices-v1.0.bin')

def ts(s):
    h, m, x = s.split(':'); return int(h) * 3600 + int(m) * 60 + float(x)

def cues(vtt):
    out = []
    for blk in open(vtt).read().split('\n\n'):
        m = re.search(r'([\d:.]+) --> ([\d:.]+)\n(.+)', blk, re.S)
        if m: out.append([ts(m.group(1)), ts(m.group(2)), ' '.join(m.group(3).split())])
    return out

def groups(cs):
    g = []
    for a, b, t in cs:
        m = re.match(r'^(Marisol|Walt|Pip): (.*)$', t)
        who, txt = (m.group(1), m.group(2)) if m else ('Narrator', t)
        if g and g[-1]['who'] == who and abs(a - g[-1]['end']) < 0.05 and not re.search(r'[.!?]$', g[-1]['text']):
            g[-1]['text'] += ' ' + txt; g[-1]['end'] = b
        else:
            g.append({'who': who, 'start': a, 'end': b, 'text': txt})
    return g

def speak(text, who, speed):
    voice, base = VOICES[who]
    a, sr = k.create(text, voice=voice, speed=base * speed, lang='en-gb' if voice.startswith('b') else 'en-us')
    # trim the engine's leading and trailing silence
    nz = np.where(np.abs(a) > 0.01)[0]
    if len(nz): a = a[max(0, nz[0] - int(0.02 * sr)): nz[-1] + int(0.08 * sr)]
    return a, sr

def resample(a, sr):
    from scipy.signal import resample_poly
    return resample_poly(a, SR_OUT // 1000 * 1, sr // 1000) if sr != SR_OUT else a

if __name__ == '__main__':
    vtt, dur, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]
    gs = groups(cues(vtt))
    track = np.zeros(int((dur + 1) * SR_OUT), dtype=np.float32)
    for i, g in enumerate(gs):
        nxt = gs[i + 1]['start'] if i + 1 < len(gs) else dur - 0.3
        room = nxt - g['start'] - 0.12
        a, sr = speak(g['text'], g['who'], 1.0)
        need = len(a) / sr
        if need > room:   # say it a little faster so it ends before the next line
            a, sr = speak(g['text'], g['who'], min(1.4, need / room * 1.02))
        a = resample(a, sr).astype(np.float32)
        i0 = int(g['start'] * SR_OUT); a = a[: len(track) - i0]
        track[i0:i0 + len(a)] += a
        print(f"{g['start']:7.2f} {g['who']:8s} room {room:5.2f}s used {len(a) / SR_OUT:5.2f}s  {g['text'][:60]}", flush=True)
    track = track[: int(dur * SR_OUT)]
    sf.write(out, track / max(1e-6, np.abs(track).max()) * 0.9, SR_OUT, subtype='PCM_16')
