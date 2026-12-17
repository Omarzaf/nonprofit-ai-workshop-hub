"""Rebuilds a lesson's captions from its actual voice track.

The text comes from the original captions (grouped into the phrases that were voiced), the timing from the audio:
each phrase is split into caption-sized pieces at sentence and clause breaks, and every piece starts and ends at
the real pauses in the speech. Lines are balanced, at most two, about 42 characters each. Speakers are marked.
Usage: python3 recaption.py ORIGINAL.vtt VOICE.wav OUT.vtt
"""
import sys, re, numpy as np, soundfile as sf
sys.path.insert(0, '/home/claude/tts')
src = open('narrate.py').read().split("if __name__ == '__main__':")[0]
nar = {'__name__': 'nar'}
exec(src.replace("from kokoro_onnx import Kokoro", "Kokoro = lambda *a, **k: None"), nar)  # helpers only, no model load
cues, groups = nar['cues'], nar['groups']

MAXL, MAXC = 42, 84
vtt, wav, out = sys.argv[1:4]
a, sr = sf.read(wav)
hop = sr // 100                                          # 10 ms frames
rms = np.sqrt(np.convolve(a.astype(np.float64) ** 2, np.ones(hop) / hop, 'same')[::hop])
db = 20 * np.log10(rms + 1e-9)
speech = db > (np.percentile(db[db > -90], 95) - 32)    # relative to this track's loud speech
# close tiny gaps inside words
for i in range(1, len(speech) - 3):
    if not speech[i] and speech[i - 1] and speech[i + 1:i + 4].any(): speech[i] = True

def pauses(t0, t1, min_len=0.12):
    """Centres of silent runs (>= min_len s) between t0 and t1."""
    i0, i1 = int(t0 * 100), int(t1 * 100); out, run = [], None
    for i in range(i0, min(i1, len(speech))):
        if not speech[i]:
            run = i if run is None else run
        elif run is not None:
            if (i - run) / 100 >= min_len: out.append(((run + i) / 200, (i - run) / 100))
            run = None
    return out

def speech_span(t0, t1):
    idx = np.where(speech[int(t0 * 100):int(t1 * 100)])[0]
    return (t0 + idx[0] / 100, t0 + idx[-1] / 100) if len(idx) else (t0, t1)

def chunks(text):
    """Sentences first; long sentences split at the clause break nearest the middle."""
    sents = re.split(r'(?<=[.!?])\s+(?=[A-Z0-9“"‘\'])', text.strip())
    res = []
    def split(s):
        if len(s) <= MAXC: res.append(s); return
        cands = [m.end() for m in re.finditer(r'[,;:—]\s|\s(?:and|but|or|so|because|then|which|while|when|where|if)\s', s)]
        cands = [c for c in cands if 20 <= c <= len(s) - 20]
        if not cands: cands = [m.start() for m in re.finditer(r'\s', s) if 20 <= m.start() <= len(s) - 20]
        mid = len(s) / 2; c = min(cands, key=lambda c: abs(c - mid))
        split(s[:c].strip()); split(s[c:].strip())
    for s in sents: split(s)
    # glue very short pieces to a neighbour so nothing flashes by
    merged = []
    for c in res:
        if merged and (len(c) < 18 or len(merged[-1]) < 18) and len(merged[-1]) + 1 + len(c) <= MAXC: merged[-1] += ' ' + c
        else: merged.append(c)
    return merged

def lines(t):
    if len(t) <= MAXL: return t
    sp = [m.start() for m in re.finditer(' ', t)]
    best = min(sp, key=lambda i: (max(i, len(t) - i - 1) > MAXL + 4, abs(i - len(t) / 2) - (6 if t[i - 1] in ',;:' else 0)))
    return t[:best] + '\n' + t[best + 1:]

def ts(x):
    h = int(x // 3600); m = int(x % 3600 // 60); s = x % 60
    return f'{h:02d}:{m:02d}:{s:06.3f}'

gs = groups(cues(vtt)); dur = len(a) / sr
outc = []
for gi, g in enumerate(gs):
    nxt = gs[gi + 1]['start'] if gi + 1 < len(gs) else dur
    s0, e0 = speech_span(g['start'], nxt)
    parts = chunks(g['text'])
    tot = sum(len(p) for p in parts); bounds = [s0]; acc = 0
    ps = pauses(s0, e0)
    for p in parts[:-1]:
        acc += len(p); est = s0 + (e0 - s0) * acc / tot
        near = [c for c, l in ps if abs(c - est) < 0.9 and bounds[-1] + 0.8 < c < e0 - 0.6]
        bounds.append(min(near, key=lambda c: abs(c - est)) if near else est)
    bounds.append(e0)
    for k, p in enumerate(parts):
        st = bounds[k] - (0.06 if k == 0 else 0)
        en = bounds[k + 1] + (0.45 if k == len(parts) - 1 else 0)
        en = min(en, nxt - 0.05)
        text = lines(p)
        if g['who'] != 'Narrator': text = f"<v {g['who']}><c.who>{g["who"]}:</c> " + text if k == 0 else f"<v {g['who']}>" + text
        outc.append((max(0, st), en, text))
# make sure nothing overlaps and every cue stays up long enough to read
for i in range(len(outc) - 1):
    s, e, t = outc[i]; ns = outc[i + 1][0]
    outc[i] = (s, min(max(e, s + 1.0), ns - 0.02), t)
with open(out, 'w') as f:
    f.write('WEBVTT\n\n')
    for i, (s, e, t) in enumerate(outc, 1): f.write(f'{i}\n{ts(s)} --> {ts(e)}\n{t}\n\n')
print(out, len(outc), 'cues; longest line', max(len(l) for _, _, t in outc for l in re.sub(r'<[^>]+>', '', t).split('\n')))
