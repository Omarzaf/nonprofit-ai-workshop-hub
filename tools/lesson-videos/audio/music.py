"""An original, calm background track for the Fernway lessons.

Warm FM electric piano, a soft pad, round bass, a quiet bell arpeggio and light brushed percussion,
in D major at 74 BPM. Written to sit under narration: no busy melody, little energy in the 2-4 kHz voice range.
Usage: python3 music.py out.wav [seconds]
"""
import sys, numpy as np
from scipy.signal import fftconvolve, butter, sosfilt

SR = 48000
BPM = 74
BEAT = 60 / BPM
BAR = 4 * BEAT
rng = np.random.default_rng(7)

def hz(m): return 440.0 * 2 ** ((m - 69) / 12)

# 8-bar cycle: chord voicing, bass root, arpeggio pool
PROG = [
    ([50, 57, 61, 64, 66], 38, [69, 73, 76, 78]),   # Dmaj9
    ([47, 54, 57, 62, 64], 35, [66, 69, 71, 74]),   # Bm11
    ([55, 59, 62, 66, 69], 43, [71, 74, 78, 79]),   # Gmaj9
    ([57, 62, 64, 67],     45, [69, 74, 76, 79]),   # A7sus4
    ([52, 55, 59, 62, 66], 40, [67, 71, 74, 78]),   # Em9
    ([47, 54, 57, 62, 66], 35, [66, 69, 73, 74]),   # Bm(add11)
    ([55, 59, 62, 66, 69], 43, [71, 74, 76, 78]),   # Gmaj9
    ([57, 61, 64, 67],     45, [69, 73, 76, 79]),   # A7
]

def env(n, a, tau, rel_at=None, rel=0.25):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / tau)
    if rel_at is not None:
        k = t > rel_at
        e[k] *= np.exp(-(t[k] - rel_at) / rel)
    return e

def ep(m, dur, vel):
    """FM electric piano: a ratio-1 body plus a faint tine."""
    n = int((dur + 1.2) * SR); t = np.arange(n) / SR; f = hz(m)
    idx = 0.25 + 1.5 * vel * np.exp(-t / 0.35)
    body = np.sin(2 * np.pi * f * t + idx * np.sin(2 * np.pi * f * t))
    tine = 0.10 * vel * np.sin(2 * np.pi * f * 7.0 * t) * np.exp(-t / 0.05)
    tau = 1.9 - 0.012 * (m - 50)
    return (body + tine) * env(n, 0.004, tau, dur, 0.35) * vel

def pad(ms, dur):
    n = int((dur + 2.0) * SR); t = np.arange(n) / SR
    out = np.zeros(n)
    for m in ms:
        for det in (-0.07, 0.0, 0.06):
            f = hz(m) * 2 ** (det / 12)
            ph = rng.uniform(0, 2 * np.pi)
            for h in range(1, 7):
                out += np.sin(2 * np.pi * f * h * t + ph * h) * (1 / h) * (0.55 ** (h - 1))
    a = np.minimum(1, t / 1.4); r = np.where(t > dur, np.exp(-(t - dur) / 0.9), 1)
    return out * a * r / (len(ms) * 3)

def bass(m, dur, vel):
    n = int((dur + 0.4) * SR); t = np.arange(n) / SR; f = hz(m)
    s = np.sin(2 * np.pi * f * t) + 0.28 * np.sin(4 * np.pi * f * t) + 0.08 * np.sin(6 * np.pi * f * t)
    return s * env(n, 0.012, 2.5, dur, 0.12) * vel

def bell(m, vel):
    n = int(2.2 * SR); t = np.arange(n) / SR; f = hz(m)
    s = np.sin(2 * np.pi * f * t + 0.6 * np.exp(-t / 0.4) * np.sin(2 * np.pi * f * 2 * t))
    return s * env(n, 0.003, 0.55) * vel

def kick(vel):
    n = int(0.45 * SR); t = np.arange(n) / SR
    f = 46 + 70 * np.exp(-t / 0.035)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.16) * vel

HAT_SOS = butter(2, [6000, 11000], btype='band', fs=SR, output='sos')
def shaker(vel, length=0.07):
    n = int(length * SR)
    s = sosfilt(HAT_SOS, rng.standard_normal(n))
    t = np.arange(n) / SR
    return s * np.minimum(1, t / 0.008) * np.exp(-t / (length / 3)) * vel

def place(buf, x, start, pan=0.0, gain=1.0):
    i = int(start * SR)
    if i >= buf.shape[1]: return
    x = x[: buf.shape[1] - i] * gain
    buf[0, i:i + len(x)] += x * np.cos((pan + 1) * np.pi / 4)
    buf[1, i:i + len(x)] += x * np.sin((pan + 1) * np.pi / 4)

def reverb_ir(seconds=2.4, seed=1):
    r = np.random.default_rng(seed); n = int(seconds * SR); t = np.arange(n) / SR
    ir = r.standard_normal(n) * np.exp(-t / 0.55)
    ir = sosfilt(butter(1, 5000, fs=SR, output='sos'), ir)
    ir[: int(0.018 * SR)] = 0
    return ir / np.sqrt(np.sum(ir ** 2))

def render(total):
    bars = int(np.ceil(total / BAR)) + 1
    n = int((total + 4) * SR)
    dry = np.zeros((2, n)); wet = np.zeros((2, n)); drums = np.zeros((2, n))
    h = lambda: rng.normal(0, 0.006)
    for b in range(bars):
        chord, root, pool = PROG[b % 8]
        t0 = b * BAR
        sec = b % 48  # sections repeat every 48 bars
        full = 4 <= sec < 36 or sec >= 40
        # piano: a rolled chord on beat 1, a lighter one on the "and" of 3
        for k, m in enumerate(chord):
            v = 0.32 * rng.uniform(0.85, 1.0)
            x = ep(m, BEAT * 2.2, v); p = -0.35 + 0.7 * k / (len(chord) - 1)
            place(dry, x, t0 + k * 0.018 + h(), p); place(wet, x, t0 + k * 0.018, p, 0.55)
        if b % 2 == 1 or sec >= 20:
            for k, m in enumerate(chord[1:]):
                x = ep(m, BEAT * 1.2, 0.17 * rng.uniform(0.8, 1.0))
                place(dry, x, t0 + 2.5 * BEAT + k * 0.014 + h(), 0.2 - 0.15 * k); place(wet, x, t0 + 2.5 * BEAT, 0, 0.5)
        x = pad(chord[1:], BAR)
        place(dry, x, t0, 0, 0.11); place(wet, x, t0, 0, 0.16)
        if sec >= 4:
            v = 0.42 if full else 0.3
            place(dry, bass(root, BEAT * 1.6, v), t0 + h(), 0)
            place(dry, bass(root + (7 if b % 2 else 12), BEAT * 0.6, v * 0.7), t0 + 2.5 * BEAT + h(), 0)
        # bell arpeggio: sparse, only in the middle sections
        if 20 <= sec < 36 or sec >= 44:
            steps = [0, 3, 6] if b % 2 == 0 else [0, 2, 5, 7]
            for s in steps:
                m = pool[rng.integers(len(pool))]
                x = bell(m, 0.085 * rng.uniform(0.7, 1.0))
                pan = rng.uniform(-0.6, 0.6)
                place(dry, x, t0 + s * BEAT / 2 + h(), pan); place(wet, x, t0 + s * BEAT / 2, pan, 0.9)
        # percussion
        if sec >= 4:
            for s in range(16):
                v = (0.05 if s % 4 == 2 else 0.028) * rng.uniform(0.7, 1.0)
                place(drums, shaker(v), t0 + s * BEAT / 4 + (0.012 if s % 2 else 0) + h(), 0.35)
        if 12 <= sec < 36 or sec >= 40:
            place(drums, kick(0.38), t0, 0); place(drums, kick(0.3), t0 + 2.5 * BEAT, 0)
            place(drums, shaker(0.06, 0.16), t0 + BEAT, -0.2); place(drums, shaker(0.06, 0.16), t0 + 3 * BEAT, -0.2)
    irL, irR = reverb_ir(seed=1), reverb_ir(seed=2)
    rev = np.stack([fftconvolve(wet[0], irL)[:n], fftconvolve(wet[1], irR)[:n]])
    mix = dry + 0.42 * rev + drums
    # leave room for the voice: soften 2-4 kHz and roll off the top
    for sos in (butter(2, 9000, fs=SR, output='sos'),):
        mix = sosfilt(sos, mix, axis=1)
    lo = sosfilt(butter(2, 1800, fs=SR, output='sos'), mix, axis=1)
    mix = 0.72 * mix + 0.28 * lo
    mix = mix[:, : int(total * SR)]
    mix /= np.max(np.abs(mix)) * 1.12
    return mix

if __name__ == '__main__':
    out = sys.argv[1]; secs = float(sys.argv[2]) if len(sys.argv) > 2 else 170
    m = render(secs)
    pcm = (np.clip(m.T, -1, 1) * 32767).astype('<i2')
    import wave
    with wave.open(out, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    print('wrote', out, secs, 's')
