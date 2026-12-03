"""Render the donor review cut from its painted plates, animated handoff and dry voice."""

from __future__ import annotations

import argparse
import math
import subprocess
import tempfile
from functools import lru_cache
from pathlib import Path

import numpy as np
import render as original
from PIL import Image, ImageDraw, ImageOps
from recut_audio import SECONDS, room_mix

HERE = Path(__file__).resolve().parent
W, H, FPS = original.W, original.H, original.FPS
INK, CREAM, GOLD = "#29342c", "#fff6e2", "#f4cb87"


@lru_cache(maxsize=2)
def painting(n: int) -> Image.Image:
    """Load a registration-sized copy of the original painting."""
    with Image.open(HERE / "art" / f"scene-{n}.png") as src:
        return ImageOps.fit(src.convert("RGB"), (W, H), method=Image.Resampling.LANCZOS)


@lru_cache(maxsize=1)
def source_fields() -> tuple[dict, dict]:
    """Read the two kit exports through the previous film's validation."""
    donor, gifts = original.records()
    return donor, gifts[-1]


def field_text(
    d: ImageDraw.ImageDraw,
    x: int,
    y: int,
    words: str,
    size: int,
    color: str = CREAM,
    face: str = original.BOLD,
) -> None:
    """Typeset a record field at the current framing."""
    original.tx(d, (x, y), words, size, color, face)


def desk(t: float) -> Image.Image:
    """Hold the summary next to the associate at the tray, clear of her hands."""
    donor, _ = source_fields()
    base = painting(1).copy()
    if t < 8.1:
        lift = original.progress(t, 0.4, 1.1) - 0.7 * original.progress(t, 6.1, 1.5)
        zoom = 1 + 0.17 * original.progress(t, 0.55, 4.6)
    else:
        lift = 1.0 - 1.23 * original.progress(t, 22.65, 2.2)
        zoom = 1.24 - 0.17 * original.progress(t, 22.65, 2.7)
    original.articulate(base, "letter", lift, 0, 0)
    base = push(base, zoom, 0.6, 0.53)
    base = Image.composite(
        Image.new("RGB", base.size, "#10241e"),
        base,
        original.ambient_shade(W, H, "theatre"),
    )
    d = ImageDraw.Draw(base)
    if t < 2.65:
        field_text(d, 58, 185, "Appeal draft", 45, GOLD)
        field_text(d, 52, 253, "“We miss", 91, CREAM, original.SERIF)
        field_text(d, 52, 343, "your support.”", 81, CREAM, original.SERIF)
    elif t < 8.1:
        field_text(d, 58, 164, "Donor summary", 48, GOLD)
        field_text(d, 56, 233, donor["constituent_id"], 64, CREAM, original.MONO)
        field_text(d, 59, 343, "2026 giving", 49)
        field_text(d, 54, 397, original.money(donor["ytd_giving_2026"]), 117)
    else:
        field_text(d, 58, 218, "Appeal queue", 48, GOLD)
        field_text(d, 53, 288, "Remove", 97, CREAM, original.SERIF)
        field_text(d, 56, 410, donor["constituent_id"], 57, CREAM, original.MONO)
    return base


def push(image: Image.Image, factor: float, ax: float, ay: float) -> Image.Image:
    """Move the camera about a fixed point of interest."""
    return image.transform(
        (W, H),
        Image.Transform.AFFINE,
        (
            1 / factor,
            0,
            ax * W * (1 - 1 / factor),
            0,
            1 / factor,
            ay * H * (1 - 1 / factor),
        ),
        Image.Resampling.BICUBIC,
    )


@lru_cache(maxsize=1)
def contact_ink() -> Image.Image:
    """Label the single row under the associate's fingertip."""
    ink = Image.new("RGBA", (420, 80))
    field_text(
        ImageDraw.Draw(ink),
        3,
        -6,
        source_fields()[0]["constituent_id"],
        78,
        INK,
        original.MONO,
    )
    return ink


@lru_cache(maxsize=4)
def page_ink(stage: int) -> Image.Image:
    """Set transparent ink for one facing leaf, keeping the original paper visible."""
    donor, gift = source_fields()
    ink = Image.new("RGBA", (760, 480))
    d = ImageDraw.Draw(ink)
    field_text(d, 20, 6, donor["constituent_id"], 102, INK, original.MONO)
    if stage >= 1:
        field_text(d, 20, 117, gift["gift_id"], 100, INK, original.MONO)
    if stage >= 2:
        field_text(
            d, 20, 231, original.display_date(gift["gift_date"]), 82, INK, original.BOLD
        )
        field_text(
            d,
            20,
            326,
            original.money(gift["amount"]) + " " + gift["method"],
            108,
            "#69351f",
            original.BOLD,
        )
    return ink


def ledger(t: float) -> Image.Image:
    """Follow the pointing finger into a perspective-registered evidence insert."""
    u = t - 8.1
    move = original.progress(u, 0.35, 3.25)
    # Camera and ink share the same crop. Render ink after sampling the art to keep
    # it sharp at the end of the move. Coordinates below use the measured 896px shot.
    follow = original.progress(t, 11.8, 2.9)
    settle = original.progress(t, 18.8, 2.6)
    zoom = 1.16 + 1.74 * move + 0.24 * follow + 0.17 * settle
    x = (467 - 73 * move + 76 * follow + 7 * settle) * W / 896
    y = (250 + 40 * move - 18 * follow + 2 * settle) * H / 504
    left, top = x - W / (2 * zoom), y - H / (2 * zoom)
    base = painting(2).copy()
    original.articulate(
        base, "point", -0.42 + 0.79 * original.progress(u, 0.32, 2.95), 0, 0
    )
    frame = base.transform(
        (W, H),
        Image.Transform.AFFINE,
        (1 / zoom, 0, left, 0, 1 / zoom, top),
        Image.Resampling.BICUBIC,
    )
    contact = (
        np.array([(259, 317), (339, 296), (345, 307), (265, 330)], dtype=float)
        * W
        / 896
    )
    original.paste_perspective(
        frame, contact_ink(), (contact - np.array([left, top])) * zoom
    )
    # The corners sit just inside the ruled right leaf, above the foreground sleeve.
    world = (
        np.array([(421, 236), (556, 198), (602, 276), (472, 316)], dtype=float)
        * W
        / 896
    )
    projected = (world - np.array([left, top])) * zoom
    original.paste_perspective(
        frame, page_ink(2 if t >= 14.25 else 1 if t >= 12.0 else 0), projected
    )
    return frame


@lru_cache(maxsize=1)
def last_handoff() -> Image.Image:
    """Hold the steward's settled pose on the final shot."""
    from handoff import frame_at

    return frame_at(6).copy()


def frame_at(t: float) -> Image.Image:
    """Compose a single cut frame independently of playback history."""
    if t < 8.1 or 22.6 <= t < 26:
        return desk(t)
    if t < 22.6:
        return ledger(t)
    if t < 32:
        from handoff import frame_at as transfer

        return transfer(t - 26)
    # Follow his attention into the open folder, then land for the transition to practice.
    frame = push(last_handoff(), 1 + 0.36 * original.progress(t, 32.0, 2.6), 0.79, 0.68)
    note = Image.composite(
        Image.new("RGB", frame.size, "#10241e"),
        frame,
        original.ambient_shade(W, H, "theatre"),
    )
    d = ImageDraw.Draw(note)
    field_text(d, 48, 355, "Gift acknowledgment", 42, GOLD)
    field_text(d, 45, 421, "Verify contact", 62, CREAM, original.SERIF)
    field_text(d, 45, 493, "permission first.", 62, CREAM, original.SERIF)
    return Image.blend(frame, note, original.progress(t, 32.12, 0.41))


def build() -> None:
    """Encode the cut and its poster without replacing the prior review film."""
    with tempfile.TemporaryDirectory(dir=HERE) as name:
        tmp = Path(name)
        room_mix(HERE, tmp / "mix.wav")
        proc = subprocess.Popen(
            [
                "ffmpeg",
                "-hide_banner",
                "-loglevel",
                "error",
                "-y",
                "-f",
                "rawvideo",
                "-pix_fmt",
                "rgb24",
                "-s",
                f"{W}x{H}",
                "-r",
                str(FPS),
                "-i",
                "-",
                "-i",
                str(tmp / "mix.wav"),
                "-map",
                "0:v",
                "-map",
                "1:a",
                "-c:v",
                "libx264",
                "-crf",
                "18",
                "-threads",
                "4",
                "-preset",
                "fast",
                "-pix_fmt",
                "yuv420p",
                "-af",
                "loudnorm=I=-17.2:TP=-1.5:LRA=8",
                "-ar",
                "48000",
                "-c:a",
                "aac",
                "-b:a",
                "160k",
                "-movflags",
                "+faststart",
                str(tmp / "recut.mp4"),
            ],
            stdin=subprocess.PIPE,
        )
        try:
            assert proc.stdin is not None
            for n in range(FPS * SECONDS):
                proc.stdin.write(frame_at(n / FPS).tobytes())
            proc.stdin.close()
            if proc.wait():
                raise RuntimeError("FFmpeg failed to encode the donor cut")
        finally:
            if proc.poll() is None:
                proc.kill()
                proc.wait()
        frame_at(1.3).save(tmp / "recut.jpg", quality=92)
        for filename in ("recut.mp4", "recut.jpg"):
            (tmp / filename).replace(HERE / filename)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--still", type=float)
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    if args.still is None:
        build()
    elif (
        args.output is None
        or not math.isfinite(args.still)
        or not 0 <= args.still <= SECONDS
    ):
        parser.error("Supply --still between 0 and 36 and an --output image path.")
    else:
        frame_at(args.still).save(args.output)
