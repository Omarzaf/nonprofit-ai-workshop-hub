"""Plucked loop for the trailer: 96 BPM, C major, Karplus-Strong plucks. Usage: python3 music.py [out=music.wav]"""
import json, math, os, random, struct, sys, wave
SR, BPM = 48000, 96
out = sys.argv[1] if len(sys.argv) > 1 else 'music.wav'
here = os.path.dirname(os.path.abspath(__file__))
total = sum(v['dur'] for v in json.load(open(os.path.join(here, 'timing.json'))).values()) + 2
random.seed(7)
beat = 60 / BPM
# (bass, four chord tones) as MIDI notes: Cmaj7, Am7, Fmaj7, G
CH = [(48, (60, 64, 67, 71)), (45, (57, 60, 64, 67)), (41, (57, 60, 64, 69)), (43, (55, 59, 62, 67))]
ARP = (0, 1, 2, 3, 2, 1, 3, 2)
LOOP = int(SR * beat * 16)
L = [0.0] * LOOP; R = [0.0] * LOOP

def pluck(m, amp, pan, t0, dur=1.6):
    n = int(SR / (440 * 2 ** ((m - 69) / 12)))
    buf = [random.uniform(-1, 1) for _ in range(n)]
    ln = int(SR * dur); rel = int(SR * 0.15); i0 = int(t0 * SR); j = 0
    for i in range(ln):
        y = buf[j]; j2 = j + 1 if j + 1 < n else 0
        buf[j] = 0.4985 * (y + buf[j2])  # 0.997 loop gain, mild lowpass
        j = j2
        if i > ln - rel: y *= (ln - i) / rel  # fade the tail so tiling does not click
        k = (i0 + i) % LOOP  # wrap the tail onto the loop start
        L[k] += y * amp * (1 - pan); R[k] += y * amp * (1 + pan)

for c, (bass, tones) in enumerate(CH):
    t = c * 4 * beat
    pluck(bass, 0.9, 0, t, 2.4); pluck(bass + 12, 0.5, 0, t + 2 * beat, 1.6)
    for e, ix in enumerate(ARP):
        pluck(tones[ix], 0.5, (-0.3, 0.3)[e % 2], t + e * beat / 2)

pk = max(max(map(abs, L)), max(map(abs, R)))
g = 10 ** (-12 / 20) / pk  # peak -12 dBFS before the mix
pack = lambda a, b: struct.pack('<%dh' % (2 * len(a)), *[int(v * g * 32767) for p in zip(a, b) for v in p])
loop = pack(L, R)
n = int(total * SR)
data = bytearray((loop * (n // LOOP + 1))[:n * 4])
f = 2 * SR  # 2 s linear fade-out
tail = struct.unpack('<%dh' % (2 * f), data[-4 * f:])
data[-4 * f:] = struct.pack('<%dh' % (2 * f), *[int(v * (1 - i // 2 / f)) for i, v in enumerate(tail)])
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(bytes(data))
print(out, round(total, 2), 's')
