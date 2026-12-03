"""Generate two local scratch performances and the timed captions for the donor recut."""

from __future__ import annotations

import argparse
import json
import subprocess
import tempfile
import wave
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
RATE = 24000
SECONDS = 36
# The amount is visible at 14.25. Hold for discovery before saying it aloud.
LINES = (
    "It says no gift this year.",
    "Let me check the ledger.",
    "November second.",
    "Three hundred dollars.",
    "That’s the same constituent.",
    "I’ll take the letter out of the queue.",
    "Can you check whether we owe an acknowledgment?",
)
TAKES = {
    "a": (
        [3.30, 5.62, 15.55, 17.12, 19.25, 23.50, 28.25],
        [155, 160, 140, 141, 150, 155, 150],
    ),
    "b": (
        [3.15, 6.10, 15.60, 17.54, 19.67, 23.15, 28.50],
        [144, 153, 128, 128, 143, 148, 139],
    ),
}


def write_wave(path: Path, samples: np.ndarray) -> None:
    """Store mono 24 kHz signed PCM."""
    with wave.open(str(path), "wb") as out:
        out.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
        out.writeframes(
            np.rint(np.clip(samples, -1, 1) * 32767).astype("<i2").tobytes()
        )


def read_wave(path: Path) -> np.ndarray:
    """Read the delivery format and verify its sample rate."""
    with wave.open(str(path), "rb") as src:
        if (src.getnchannels(), src.getsampwidth(), src.getframerate()) != (1, 2, RATE):
            raise ValueError(f"Expected mono PCM16 at {RATE} Hz: {path}")
        return (
            np.frombuffer(src.readframes(src.getnframes()), "<i2").astype(float) / 32768
        )


def timecode(seconds: float) -> str:
    """Format a WebVTT timestamp in this sub-minute cut."""
    return f"00:00:{seconds:06.3f}"


def readings(destination: Path) -> None:
    """Render private, offline macOS speech into full-length dry edit tracks."""
    deliveries = {}
    with tempfile.TemporaryDirectory() as scratch:
        work = Path(scratch)
        for name, (starts, rates) in TAKES.items():
            dry = np.zeros(SECONDS * RATE)
            cues = []
            for n, (words, at, speed) in enumerate(
                zip(LINES, starts, rates, strict=True)
            ):
                aiff, wav = work / f"{name}{n}.aiff", work / f"{name}{n}.wav"
                subprocess.run(
                    ["say", "-v", "Samantha", "-r", str(speed), "-o", str(aiff), words],
                    check=True,
                )
                subprocess.run(
                    [
                        "ffmpeg",
                        "-v",
                        "error",
                        "-i",
                        str(aiff),
                        "-ar",
                        str(RATE),
                        "-ac",
                        "1",
                        str(wav),
                    ],
                    check=True,
                )
                signal = read_wave(wav)
                audible = np.flatnonzero(np.abs(signal) > 0.0025)
                if not len(audible):
                    raise ValueError("The speech engine returned silence")
                signal = signal[max(0, audible[0] - 140) : audible[-1] + 190]
                start = round(at * RATE)
                end = start + len(signal)
                if end / RATE >= (starts[n + 1] if n + 1 < len(starts) else SECONDS):
                    raise ValueError(f"Overlapping line in reading {name}: {words}")
                dry[start:end] = signal
                cues.append({"start": at, "end": round(end / RATE, 3), "text": words})
            write_wave(destination / f"reading-{name}.wav", dry)
            deliveries[name] = cues
    (destination / "recut-cues.json").write_text(
        json.dumps(deliveries, ensure_ascii=False, indent=2) + "\n"
    )
    cues = [(c["start"], c["end"], c["text"]) for c in deliveries["a"]]
    cues += [(8.15, 8.95, "[Page turns]"), (31.9, 32.65, "[Pencil taps]")]
    cap = "\n\n".join(
        f"{timecode(start)} --> {timecode(end)} line:4% position:50% size:92% align:center\n{text}"
        for start, end, text in sorted(cues)
    )
    (destination / "recut.vtt").write_text("WEBVTT\n\n" + cap + "\n")


def room_mix(destination: Path, output: Path) -> None:
    """Add a quiet deterministic room bed, a page turn and one pencil tap to take A."""
    dry = read_wave(destination / "reading-a.wav")
    seconds = np.arange(len(dry)) / RATE
    rng = np.random.default_rng(51979)
    air = np.convolve(rng.normal(size=len(dry)), np.ones(18) / 18, mode="same") * 0.011
    bed = air + 0.0009 * np.sin(seconds * 2 * np.pi * 91)
    levels = np.ones_like(bed)
    for cue in json.loads((destination / "recut-cues.json").read_text())["a"]:
        a, b = cue["start"], cue["end"]
        levels = np.minimum(
            levels, np.interp(seconds, [a - 0.15, a, b, b + 0.22], [1, 0.42, 0.42, 1])
        )
    bed *= levels
    t = np.arange(round(0.56 * RATE)) / RATE
    noise = rng.normal(0, 1, len(t))
    page = (
        0.043
        * (noise - np.roll(noise, 1))
        * np.sin(np.pi * t / 0.56) ** 2
        * (0.4 + 0.6 * np.sin(16 * t) ** 2)
    )
    start = round(8.18 * RATE)
    bed[start : start + len(page)] += page
    t = np.arange(round(0.16 * RATE)) / RATE
    tap = (
        0.095 * np.sin(t * 2 * np.pi * 570) + 0.04 * rng.normal(size=len(t))
    ) * np.exp(-61 * t)
    start = round(31.92 * RATE)
    bed[start : start + len(tap)] += tap
    write_wave(output, dry + bed)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--record",
        action="store_true",
        help="Regenerate the two scratch takes using macOS say.",
    )
    parser.add_argument("--mix", type=Path)
    opts = parser.parse_args()
    if opts.record:
        readings(HERE)
    if opts.mix:
        room_mix(HERE, opts.mix)
