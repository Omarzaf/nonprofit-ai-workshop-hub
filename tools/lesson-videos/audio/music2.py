"""An original, upbeat background track for the Fernway lessons.

102 BPM in F major: punchy kick and claps, swung hi-hats, a syncopated bass, offbeat electric-piano stabs,
a catchy marimba hook and a counter-melody, with builds, fills and breakdowns every few bars.
Usage: python3 music2.py out.wav [seconds]
"""
import sys, wave, numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import music as M
from music import SR, hz, env, ep, pad, place, reverb_ir

BPM = 102; BEAT = 60 / BPM; BAR = 4 * BEAT; E = BEAT / 2; S = BEAT / 4
rng = np.random.default_rng(11)
A = [([57, 60, 65, 67], 41), ([55, 60, 64, 67], 36), ([57, 62, 65, 69], 38), ([58, 62, 65, 69], 34)]  # F C Dm Bb
B = [([57, 62, 65, 69], 38), ([58, 62, 65, 69], 34), ([57, 60, 65, 67], 41), ([55, 60, 64, 67], 36)]  # Dm Bb F C
HOOK = [[(0, 81), (2, 84), (3, 81), (5, 79), (6, 77)], [(0, 77), (1, 79), (2, 81), (4, 84), (6, 81), (7, 79)],
        [(0, 81), (2, 84), (3, 86), (5, 84), (6, 81)], [(0, 79), (2, 77), (3, 79), (4, 81), (6, 77)]]
COUNTER = [[(1, 72), (3, 74), (5, 72)], [(1, 69), (3, 72), (6, 74)], [(1, 74), (3, 77), (5, 74)], [(1, 72), (4, 69), (6, 72)]]

def marimba(m, vel, dur=0.9):
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(m)
    s = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.32) + 0.35 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t / 0.06) \
        + 0.08 * np.sin(2 * np.pi * f * 9.8 * t) * np.exp(-t / 0.02)
    return s * np.minimum(1, t / 0.002) * vel

def pluck_bass(m, dur, vel):
    n = int((dur + 0.15) * SR); t = np.arange(n) / SR; f = hz(m)
    bright = np.exp(-t / 0.09)
    s = np.sin(2 * np.pi * f * t) + (0.35 + 0.4 * bright) * np.sin(4 * np.pi * f * t) + 0.25 * bright * np.sin(6 * np.pi * f * t) \
        + 0.12 * bright * np.sin(8 * np.pi * f * t)
    return np.tanh(1.4 * s) * env(n, 0.004, 0.9, dur, 0.06) * vel

def kick(vel):
    n = int(0.42 * SR); t = np.arange(n) / SR
    f = 50 + 110 * np.exp(-t / 0.028)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.2)
    click = rng.standard_normal(n) * np.exp(-t / 0.003) * 0.25
    return np.tanh(1.6 * (body + click)) * vel

CLAP_SOS = butter(2, [900, 3200], btype='band', fs=SR, output='sos')
def clap(vel):
    n = int(0.3 * SR); t = np.arange(n) / SR; out = np.zeros(n)
    for k, d in enumerate((0, 0.009, 0.019)):
        i = int(d * SR); m = n - i
        out[i:] += rng.standard_normal(m) * np.exp(-np.arange(m) / SR / (0.012 if k < 2 else 0.11))
    body = np.sin(2 * np.pi * 190 * t) * np.exp(-t / 0.05) * 0.5
    return (sosfilt(CLAP_SOS, out) * 1.4 + body) * vel

HAT_SOS = butter(2, [7000, 11500], btype='band', fs=SR, output='sos')
def hat(vel, length=0.045):
    n = int(length * SR); t = np.arange(n) / SR
    return sosfilt(HAT_SOS, rng.standard_normal(n)) * np.exp(-t / (length / 4)) * vel

def riser(seconds, vel):
    n = int(seconds * SR); t = np.arange(n) / SR
    sos = butter(2, [2000, 9000], btype='band', fs=SR, output='sos')
    return sosfilt(sos, rng.standard_normal(n)) * (t / seconds) ** 2 * vel

def crash(vel):
    n = int(2.2 * SR); t = np.arange(n) / SR
    return sosfilt(butter(2, 5000, btype='high', fs=SR, output='sos'), rng.standard_normal(n)) * np.exp(-t / 0.7) * vel

def section(b):
    c = b % 64
    if c < 4: return 'intro'
    if c < 12: return 'groove'
    if c < 28: return 'hook'
    if c < 30: return 'break'
    if c < 32: return 'build'
    if c < 56: return 'full'
    if c < 60: return 'break'
    return 'build2'

def render(total):
    bars = int(np.ceil(total / BAR)) + 1; n = int((total + 4) * SR)
    dry = np.zeros((2, n)); wet = np.zeros((2, n)); drums = np.zeros((2, n)); bassb = np.zeros((2, n))
    h = lambda: rng.normal(0, 0.004)
    sw = lambda s: s * S + (0.022 if s % 2 else 0)         # swung sixteenths
    for b in range(bars):
        sec = section(b); prog = A if (b // 8) % 2 == 0 else B
        chord, root = prog[b % 4]; t0 = b * BAR
        drumsOn = sec in ('groove', 'hook', 'full', 'build2')
        # piano: short stabs on the off-beats, a held chord in breaks and the intro
        if sec in ('intro', 'break'):
            for k, m in enumerate(chord):
                x = ep(m, BAR * 0.9, 0.3); place(dry, x, t0 + k * 0.015, -0.3 + 0.2 * k); place(wet, x, t0, 0, 0.6)
        else:
            for s in (2, 6, 10, 13):
                for k, m in enumerate(chord):
                    x = ep(m, S * 1.4, 0.22 * rng.uniform(0.85, 1)); place(dry, x, t0 + sw(s) + k * 0.006 + h(), -0.3 + 0.2 * k)
                    place(wet, x, t0 + sw(s), 0, 0.3)
        x = pad(chord, BAR); place(dry, x, t0, 0, 0.07); place(wet, x, t0, 0, 0.12)
        # bass: root on 1, a push on the "and" of 2, octave and fifth to walk into the next bar
        if sec != 'intro':
            pat = [(0, 0, 3), (3, 0, 1), (6, 12, 2), (8, 0, 2), (11, 7, 1), (14, 12, 2)] if sec != 'break' else [(0, 0, 8), (8, 0, 6)]
            for s, iv, ln in pat:
                place(bassb, pluck_bass(root + iv, ln * S, 0.5), t0 + sw(s) + h(), 0)
        # hook and counter-melody
        if sec in ('hook', 'full', 'build2'):
            for s, m in HOOK[b % 4]:
                x = marimba(m, 0.28 * rng.uniform(0.85, 1)); p = rng.uniform(-0.15, 0.25)
                place(dry, x, t0 + s * E + h(), p); place(wet, x, t0 + s * E, p, 0.5)
        if sec in ('full', 'build2'):
            for s, m in COUNTER[b % 4]:
                x = M.bell(m, 0.1); place(dry, x, t0 + s * E + h(), -0.45); place(wet, x, t0 + s * E, -0.45, 0.8)
        # drums
        if drumsOn:
            for s in (0, 7, 8) if b % 2 else (0, 8, 10):
                place(drums, kick(0.7 if s in (0, 8) else 0.45), t0 + s * S, 0)
            for s in (4, 12):
                place(drums, clap(0.42), t0 + s * S + h(), 0.05)
            for s in range(16):
                v = 0.09 if s % 4 == 2 else (0.055 if s % 2 == 0 else 0.035)
                place(drums, hat(v * rng.uniform(0.8, 1), 0.16 if s in (6, 14) and sec == 'full' else 0.045), t0 + sw(s) + h(), 0.3)
        if sec == 'intro' or sec == 'break':
            for s in range(0, 16, 2): place(drums, hat(0.05), t0 + sw(s), 0.3)
        # transitions: a clap fill and a riser before each new section, a soft crash on the downbeat after
        nxt = section(b + 1)
        if nxt != sec:
            for s in (12, 13, 14, 15): place(drums, clap(0.18 + 0.05 * (s - 12)), t0 + s * S, 0.1)
            place(drums, riser(BAR, 0.018), t0, 0)
        if b > 0 and section(b - 1) != sec and sec not in ('break',):
            place(drums, crash(0.012), t0, -0.2)
    irL, irR = reverb_ir(1.8, 3), reverb_ir(1.8, 4)
    rev = np.stack([fftconvolve(wet[0], irL)[:n], fftconvolve(wet[1], irR)[:n]])
    # the kick lowers the bass and keys a touch, for bounce
    kenv = np.convolve(np.abs(drums[0]), np.ones(int(0.04 * SR)) / int(0.04 * SR), mode='same')
    duck = 1 - 0.35 * np.clip(kenv / (kenv.max() * 0.25 + 1e-9), 0, 1)
    mix = (dry + 0.38 * rev) * duck + bassb * duck + drums * 0.9
    mix = sosfilt(butter(1, 30, btype='high', fs=SR, output='sos'), mix, axis=1)
    mix = sosfilt(butter(2, 12500, fs=SR, output='sos'), mix, axis=1)
    mix = mix[:, : int(total * SR)]
    mix = np.tanh(1.3 * mix / np.abs(mix).max()) / np.tanh(1.3)
    return mix / np.abs(mix).max() * 0.89

if __name__ == '__main__':
    out = sys.argv[1]; secs = float(sys.argv[2]) if len(sys.argv) > 2 else 170
    m = render(secs)
    with wave.open(out, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((m.T * 32767).astype('<i2').tobytes())
    print('wrote', out)
