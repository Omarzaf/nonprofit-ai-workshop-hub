#!/usr/bin/env python3
"""Compare SRT cue times to timing.json (frame start = sum of earlier frame durs, cue time = frame start + cue start/end). Exit 1 if any offset > 0.2 s."""
import json, re, sys, os
d = os.path.dirname(os.path.abspath(__file__))
T = json.load(open(d + '/timing.json'))
exp, t0 = [], 0.0
for k in sorted(T):
    exp += [(t0 + c['start'], t0 + c['end']) for c in T[k]['cues']]
    t0 += T[k]['dur']
srt = open(sys.argv[1] if len(sys.argv) > 1 else d + '/../fernway-trailer-captions.srt').read()
ts = lambda h, m, s, ms: int(h) * 3600 + int(m) * 60 + int(s) + int(ms) / 1000
cues = [(ts(*m[:4]), ts(*m[4:])) for m in re.findall(r'(\d+):(\d+):(\d+),(\d+) --> (\d+):(\d+):(\d+),(\d+)', srt)]
if len(cues) != len(exp):
    sys.exit(f'cue count {len(cues)} != timing.json {len(exp)}')
bad = 0
for i, ((a, b), (ea, eb)) in enumerate(zip(cues, exp), 1):
    ds, de = a - ea, b - eb
    fail = max(abs(ds), abs(de)) > 0.2 + 1e-6
    bad += fail
    print(f'{i:2d} start {ds:+.2f} end {de:+.2f}{"  FAIL" if fail else ""}')
print(f'max offset {max(max(abs(a-ea), abs(b-eb)) for (a,b),(ea,eb) in zip(cues,exp)):.2f}s, failures {bad}')
sys.exit(1 if bad else 0)
