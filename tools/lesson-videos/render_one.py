import sys, time
from scenes import *
vid = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else SRC
if vid == 'intro':
    encode(dict(name='A Week at Fernway', where='60-second intro', audio=False), build_intro(), [], None, f'{out}/intro.mp4', poster=f'{out}/intro.png', poster_t=1.6, dur=60.0)
    sys.exit()
t0 = time.time()
scenes, cues = build(vid)
d = encode(META[vid], scenes, cues, f'{SRC}/section-{vid}.mp4', f'{out}/section-{vid}.mp4', poster=f'{out}/section-{vid}.png', poster_t=1.6)
print(vid, f'{d:.1f}s of video in {time.time()-t0:.0f}s')
