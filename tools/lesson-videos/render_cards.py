"""Renders a lesson (or the intro) with every spoken line in a speech card, keeping the video's current soundtrack.
Characters' cards sit top right; the narrator's card runs along the bottom.
Usage: python3 render_cards.py 05c OUT_DIR      (or: intro OUT_DIR)"""
import sys, re, os, subprocess
from scenes import *

def parse(vtt):
    out = []
    for a, b, body in re.findall(r'(\d\d:\d\d:\d\d\.\d+) --> (\d\d:\d\d:\d\d\.\d+)[^\n]*\n(.*?)(?:\n\s*\n|\Z)', open(vtt, encoding='utf-8').read(), re.S):
        m = re.match(r'<v ([^>]+)>', body); who = m.group(1) if m else 'Narrator'
        body = re.sub(r'<c\.who>[^<]*</c>\s*', '', body); body = re.sub(r'<[^>]+>', '', body).strip()
        out.append((tsec(a), tsec(b), who, body.split('\n')))
    return out

def cards(vtt, short=None):
    talks, narr = [], []
    for a, b, who, lines in parse(vtt):
        if who == 'Narrator':
            txt = ' '.join(lines)
            # whole sentences per card: join pieces that continue a sentence, while the card stays at three lines or fewer
            if narr and a - narr[-1][1] < .3 and not re.search(r'[.!?]["”’]?$', narr[-1][2]) and len(narr[-1][2]) + len(txt) < 150:
                narr[-1] = (narr[-1][0], b, narr[-1][2] + ' ' + txt)
            else: narr.append((a, b, txt))
            continue
        txt = ' '.join(lines)
        if talks and talks[-1][3] == who and a - talks[-1][1] < .3: talks[-1][1] = b; talks[-1][2] += ' ' + txt
        else: talks.append([a, b, txt, who])
    return [(a, b, f'{who}: {(short or {}).get(who, txt)}') for a, b, txt, who in talks], narr

vid, out = sys.argv[1], sys.argv[2]
if vid == 'intro':
    talks, narr = cards(f'{SRC}/intro.vtt', short={'Walt': 'Never let AI have all three at once.'})
    meta = dict(name='A Week at Fernway', where='60-second intro', narr=narr)
    encode(meta, build_intro(), talks, f'{SRC}/intro.mp4', f'{out}/intro.mp4', poster=f'{out}/intro.png', poster_t=1.6, dur=60.0)
else:
    scenes, _ = build(vid)
    talks, narr = cards(f'{SRC}/section-{vid}.vtt')
    meta = dict(META[vid]); meta['narr'] = narr
    encode(meta, scenes, talks, f'{SRC}/section-{vid}.mp4', f'{out}/section-{vid}.mp4', poster=f'{out}/section-{vid}.png', poster_t=1.6)
print(vid, 'done')
