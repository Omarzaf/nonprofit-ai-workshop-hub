"""Render the standalone Fernway donor-film pilot with Pillow, NumPy and FFmpeg.

Run this file from a prepared Python environment. It reads the three office paintings
in art/, the original donor-film narration and captions, and the course's two CSVs.
Pass --still SECONDS --output PATH.jpg to inspect a composition without encoding.
"""

from __future__ import annotations

import argparse
import csv
import math
import os
import re
import shutil
import subprocess
import tempfile
import wave
from datetime import date
from functools import lru_cache
from html import escape
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
W, H, FPS, DURATION = 1280, 720, 24, 80
CREAM = "#f8eed9"
PAPER = "#f7eedc"
INK = "#1a2c29"
PINE = "#183f36"
MOSS = "#49635a"
BRASS = "#dfb369"
RUST = "#a0442e"
WHITE = "#fff8ea"
MONO = "Courier New Bold.ttf"
SANS = "Arial.ttf"
BOLD = "Arial Bold.ttf"
SERIF = "Baskerville.ttc"
FONT_DIR = Path(
    os.environ.get("FERNWAY_FILM_FONTS", "/System/Library/Fonts/Supplemental")
)
IDENT, GIFT, PRACTICE = "FW-10129", "G-51979", "FW-10249"


def progress(t: float, start: float, duration: float) -> float:
    """Smooth arrival, hold and departure without camera jitter."""
    x = min(1.0, max(0.0, (t - start) / duration))
    return x * x * (3.0 - 2.0 * x)


@lru_cache(maxsize=110)
def font(face: str, size: int, index: int = 0) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(FONT_DIR / face), size, index=index)


def tx(
    d: ImageDraw.ImageDraw,
    xy: tuple,
    value: str,
    size: int,
    color=INK,
    face=SANS,
    index=0,
    anchor="la",
) -> None:
    d.text(
        tuple(round(q) for q in xy),
        value,
        font=font(face, size, index),
        fill=color,
        anchor=anchor,
        stroke_width=0,
    )


def small(
    d: ImageDraw.ImageDraw, x: int, y: int, value: str, color=MOSS, size=20
) -> None:
    tx(d, (x, y), value, size, color, MONO)


def money(value: str) -> str:
    return "$" + f"{int(value):,}"


def display_date(value: str) -> str:
    item = date.fromisoformat(value)
    return f"{item.day:02} {item:%b %Y}".upper()


def records() -> tuple[dict, list[dict]]:
    """Read the fictional source rows and fail if the instructional facts drift."""

    def read(stem: str) -> list[dict]:
        with (ROOT / "kit" / f"fernway_{stem}_export_2026-11-03.csv").open(
            newline=""
        ) as source:
            return list(csv.DictReader(source))

    donors = [r for r in read("donors") if r["constituent_id"] == IDENT]
    gifts = sorted(
        (r for r in read("gifts") if r["constituent_id"] == IDENT),
        key=lambda r: r["gift_date"],
    )
    if (
        len(donors) != 1
        or [r["gift_id"] for r in gifts] != ["G-50786", GIFT]
        or [gifts[-1][k] for k in ("gift_date", "amount", "method", "acknowledged")]
        != ["2026-11-02", "300", "Check", "No"]
        or [
            donors[0][k]
            for k in ("last_gift_date", "last_year_giving_2025", "ytd_giving_2026")
        ]
        != ["2025-09-23", "50", "0"]
    ):
        raise ValueError(
            "The source rows changed. Reconcile the script and its inherited narration."
        )
    return donors[0], gifts


@lru_cache(maxsize=16)
def stationery(width: int, height: int, kind: str = "warm") -> Image.Image:
    """Give physical records a deterministic paper grain and uneven light."""
    rng = np.random.default_rng(width * 27 + height)
    base = np.array((246, 236, 215) if kind == "warm" else (227, 231, 209))
    x = np.linspace(2, -4, width)[None, :]
    y = np.linspace(0, -3, height)[:, None]
    values = (x + y + rng.normal(0, 1.9, (height, width)))[:, :, None] + base
    return Image.fromarray(np.uint8(np.clip(values, 0, 255)), "RGB")


def rule(d: ImageDraw.ImageDraw, x1, y, x2, color="#bfb59e", width=1) -> None:
    d.line((round(x1), round(y), round(x2), round(y)), fill=color, width=width)


def pen(
    d: ImageDraw.ImageDraw, points: list[tuple], amount: float, color=RUST, width=4
) -> None:
    """Draw the actual path of a pencil or approval mark, then lift the tip."""
    if amount <= 0:
        return
    n = (len(points) - 1) * min(amount, 1)
    i = int(n)
    path = points[: i + 1]
    if i < len(points) - 1:
        x, y = points[i]
        xx, yy = points[i + 1]
        path.append((x + (xx - x) * (n - i), y + (yy - y) * (n - i)))
    if len(path) > 1:
        d.line(path, fill=color, width=width, joint="curve")


def underline(
    d: ImageDraw.ImageDraw,
    x: int,
    y: int,
    length: int,
    amount: float,
    color=RUST,
    width=4,
) -> None:
    points = [
        (x + length * i / 28, y + 2.4 * math.sin(i * 0.29) + math.cos(i * 0.18))
        for i in range(29)
    ]
    pen(d, points, amount, color, width)


def thumb(
    d: ImageDraw.ImageDraw, x: int, y: int, label: str, fill=PINE, text=WHITE
) -> None:
    width = round(d.textlength(label, font=font(MONO, 19))) + 28
    d.rounded_rectangle((x, y, x + width, y + 33), radius=3, fill=fill)
    small(d, x + 14, y + 5, label, text, 19)


@lru_cache(maxsize=8)
def ambient_shade(width: int, height: int, mode: str) -> Image.Image:
    x = np.linspace(0, 1, width)[None, :]
    y = np.linspace(-1, 1, height)[:, None]
    if mode == "theatre":
        alpha = 222 * (1 - np.clip((x - 0.12) / 0.62, 0, 1)) ** 0.89 + 19 * y**2
    else:
        alpha = 24 + 24 * y**2 + 11 * (x - 0.5) ** 2
    return Image.fromarray(
        np.uint8(np.clip(alpha + np.zeros((height, width)), 0, 248)), "L"
    )


class Negative:
    """A wide illustration leaves room for the work taking place around its edges."""

    def __init__(self, source: Path) -> None:
        with Image.open(source) as picture:
            if picture.width < 1000 or picture.width / picture.height < 1.3:
                raise ValueError(f"Expected a full-width office image: {source}")
            self.art = ImageOps.fit(
                picture.convert("RGB"),
                (W + 38, H + 22),
                method=Image.Resampling.LANCZOS,
                centering=(0.53, 0.47),
            )

    def take(
        self, drift: float, mode: str, acting: str = "", strength: float = 0
    ) -> Image.Image:
        x, y = round(19 + 15 * drift), round(10 - 7 * drift)
        picture = self.art.crop((x, y, x + W, y + H))
        if acting and abs(strength) > 0.005:
            articulate(picture, acting, strength, 19 - x, 10 - y)
        ink = "#101e1c" if mode == "theatre" else "#283129"
        return Image.composite(
            Image.new("RGB", (W, H), ink), picture, ambient_shade(W, H, mode)
        )


# Landmarks were measured on these three paintings at the 1280px reference framing.
# Each tuple is a joint/prop center, two influence radii, and its direction of travel.
GESTURES = {
    "letter": (
        (457, 337, 897, 641),
        [
            (616, 447, 71, 66, 12, -17),
            (669, 485, 68, 59, 17, -26),
            (752, 535, 82, 55, 22, -27),
            (792, 557, 70, 43, 18, -18),
        ],
    ),
    "point": (
        (396, 345, 750, 608),
        [
            (494, 436, 57, 34, 41, -12),
            (558, 449, 67, 45, 33, -10),
            (610, 488, 70, 59, 16, -5),
            (655, 547, 51, 41, 5, -2),
        ],
    ),
    "folder": (
        (633, 362, 1237, 606),
        [
            (777, 486, 95, 62, 18, -5),
            (854, 495, 90, 65, 24, -7),
            (943, 497, 104, 65, 26, -8),
            (1048, 485, 100, 64, 25, -7),
            (1114, 486, 72, 59, 23, -7),
            (968, 435, 65, 54, 9, -4),
        ],
    ),
    "pencil": (
        (1001, 271, 1247, 484),
        [
            (1098, 425, 36, 38, 10, -5),
            (1128, 382, 45, 43, 10, -4),
            (1164, 329, 30, 46, 5, 1),
            (1174, 377, 36, 32, 3, 0),
        ],
    ),
}


@lru_cache(maxsize=20)
def joints(name: str) -> tuple:
    """Build an isolated reverse-mapping mesh with a fixed outer edge."""
    box, landmarks = GESTURES[name]
    x0, y0, x1, y1 = box
    xs = list(range(0, x1 - x0, 17)) + [x1 - x0]
    ys = list(range(0, y1 - y0, 17)) + [y1 - y0]
    vertices = {}
    for y in ys:
        for x in xs:
            ax, ay = x + x0, y + y0
            vx = vy = total = 0.0
            for cx, cy, rx, ry, dx, dy in landmarks:
                weight = math.exp(
                    -1.7 * (((ax - cx) / rx) ** 2 + ((ay - cy) / ry) ** 2)
                )
                vx += weight * dx
                vy += weight * dy
                total += weight
            edge = min(1, x / 24, y / 24, (x1 - x0 - x) / 24, (y1 - y0 - y) / 24)
            vertices[x, y] = (
                x,
                y,
                edge * vx / max(total, 1),
                edge * vy / max(total, 1),
            )
    mesh = []
    for i, x in enumerate(xs[:-1]):
        for j, y in enumerate(ys[:-1]):
            right, bottom = xs[i + 1], ys[j + 1]
            mesh.append(
                (
                    (x, y, right, bottom),
                    [
                        vertices[x, y],
                        vertices[x, bottom],
                        vertices[right, bottom],
                        vertices[right, y],
                    ],
                )
            )
    return box, mesh


def articulate(frame: Image.Image, name: str, amount: float, sx: int, sy: int) -> None:
    """Move only the character's active hand and its prop. Keep the office at rest."""
    (x0, y0, x1, y1), cells = joints(name)
    bounds = x0 + sx, y0 + sy, x1 + sx, y1 + sy
    patch = frame.crop(bounds)
    mesh = []
    for box, quad in cells:
        coords = tuple(
            value
            for x, y, dx, dy in quad
            for value in (x - amount * dx, y - amount * dy)
        )
        mesh.append((box, coords))
    moved = patch.transform(
        patch.size, Image.Transform.MESH, mesh, Image.Resampling.BICUBIC
    )
    if name == "point":
        # Keep the ledger's ruling rigid while the hand and its ink outline cross it.
        def skin(piece: Image.Image) -> np.ndarray:
            r, g, b = np.asarray(piece, dtype=float).transpose(2, 0, 1)
            return (r > 1.33 * g) & (g > 1.14 * b)

        both = skin(patch) | skin(moved)
        matte = Image.fromarray((both * 255).astype("uint8")).filter(
            ImageFilter.MaxFilter(7)
        )
        matte = matte.filter(ImageFilter.GaussianBlur(0.8))
        moved = Image.composite(moved, patch, matte)
    if name == "letter":
        # The galvanized in-tray is stationary beneath the lifted letter.
        r, g, b = np.asarray(patch, dtype=float).transpose(2, 0, 1)
        tray = (b > r * 1.14) & (g > r * 1.05)
        keep = Image.fromarray((tray * 255).astype("uint8")).filter(
            ImageFilter.GaussianBlur(0.8)
        )
        moved = Image.composite(patch, moved, keep)
    frame.paste(moved, bounds[:2])


@lru_cache(maxsize=24)
def shadow(width: int, height: int, softness: int = 10) -> Image.Image:
    pad = softness * 3
    mask = Image.new("L", (width + 2 * pad, height + 2 * pad))
    ImageDraw.Draw(mask).rectangle((pad, pad, width + pad, height + pad), fill=134)
    return mask.filter(ImageFilter.GaussianBlur(softness))


def place_sheet(frame: Image.Image, sheet: Image.Image, x: float, y: float) -> None:
    x, y = round(x), round(y)
    shade = shadow(*sheet.size)
    frame.paste(
        "#17231e", (x - 23, y - 17, x - 23 + shade.width, y - 17 + shade.height), shade
    )
    frame.paste(sheet, (x, y))


def paste_perspective(
    frame: Image.Image, sheet: Image.Image, corners: np.ndarray
) -> None:
    """Lay the flat handoff slip down on the illustrated folder's perspective plane."""
    l, t = np.floor(corners.min(axis=0)).astype(int)
    r, b = np.ceil(corners.max(axis=0)).astype(int)
    points = corners - np.array([l, t])
    sw, sh = sheet.size
    system = []
    values = []
    for (x, y), (u, v) in zip(
        points, [(0, 0), (sw - 1, 0), (sw - 1, sh - 1), (0, sh - 1)]
    ):
        system.extend(
            ([x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y])
        )
        values.extend([u, v])
    coeff = np.linalg.solve(np.asarray(system, dtype=float), values)
    warped = sheet.convert("RGBA").transform(
        (r - l + 1, b - t + 1),
        Image.Transform.PERSPECTIVE,
        coeff,
        Image.Resampling.BICUBIC,
        fillcolor=(0, 0, 0, 0),
    )
    frame.paste(warped, (l, t), warped)


def fold(d: ImageDraw.ImageDraw, w: int) -> None:
    d.polygon(((w - 34, 0), (w, 34), (w, 0)), fill="#cebea0")
    d.line(((w - 34, 0), (w - 34, 32), (w, 34)), fill="#d4c7ac", width=2)


def title_line(d: ImageDraw.ImageDraw, x: int, y: int, value: str) -> None:
    rule(d, x, y + 12, x + 32, BRASS, 3)
    small(d, x + 46, y, value, "#f1c887", 21)


def page_foot(d: ImageDraw.ImageDraw, w: int, h: int, text: str) -> None:
    rule(d, 34, h - 48, w - 34)
    small(d, 35, h - 37, text, MOSS, 18)


def monogram(d: ImageDraw.ImageDraw, x: int, y: int) -> None:
    d.ellipse((x, y, x + 49, y + 49), outline=PINE, width=2)
    tx(d, (x + 25, y + 22), "F", 38, PINE, SERIF, 4, "mm")


@lru_cache(maxsize=1)
def letter() -> Image.Image:
    panel = stationery(454, 374).copy()
    d = ImageDraw.Draw(panel)
    fold(d, panel.width)
    monogram(d, 31, 24)
    small(d, 94, 35, "FERNWAY INSTITUTE", PINE, 20)
    rule(d, 30, 88, 424)
    small(d, 32, 110, "YEAR-END APPEAL DRAFT", MOSS, 19)
    tx(d, (30, 155), "“We miss", 63, INK, SERIF)
    tx(d, (30, 218), "your support.”", 60, INK, SERIF, 2)
    page_foot(d, *panel.size, "STATUS    AWAITING REVIEW")
    return panel


@lru_cache(maxsize=1)
def removal_stamp() -> Image.Image:
    stamp = Image.new("RGBA", (380, 63))
    d = ImageDraw.Draw(stamp)
    d.rounded_rectangle(
        (3, 4, 376, 59), radius=3, fill=(247, 234, 208, 241), outline=RUST, width=4
    )
    d.rectangle((8, 9, 371, 54), outline=RUST, width=1)
    tx(d, (190, 32), "REMOVE FROM APPEAL", 28, RUST, BOLD, anchor="mm")
    return stamp.rotate(4.5, Image.Resampling.BICUBIC, expand=True)


def imprint(frame: Image.Image, x: int, y: int, t: float) -> None:
    if t <= 0:
        return
    p = progress(t, 0, 0.20)
    base = removal_stamp()
    zoom = 1 + 0.15 * (1 - p)
    mark = base.resize(
        (round(base.width * zoom), round(base.height * zoom)), Image.Resampling.BICUBIC
    )
    frame.paste(mark, (round(x - mark.width / 2), round(y - mark.height / 2)), mark)


class Film:
    def __init__(self) -> None:
        self.donor, self.gifts = records()
        self.neg = [Negative(HERE / "art" / f"scene-{n}.png") for n in (1, 2, 3)]

    def frame(self, t: float) -> Image.Image:
        if t < 5.622:
            return self.opening(t)
        if t < 11.167:
            return self.draft(t)
        if t < 22.067:
            return self.summary(t)
        if t < 28:
            return self.question(t)
        if t < 36.95:
            return self.ledger(t)
        if t < 42.917:
            return self.match(t)
        if t < 48.655:
            return self.withdraw(t)
        if t < 55.125:
            return self.handoff(t)
        if t < 67.875:
            return self.review(t)
        return self.practice(t)

    def opening(self, t: float) -> Image.Image:
        lift = progress(t, 0.46, 1.12) - 0.34 * progress(t, 3.86, 0.78)
        frame = self.neg[0].take(
            -1 + 2 * progress(t, 0, 5.8), "theatre", "letter", lift
        )
        d = ImageDraw.Draw(frame)
        title_line(d, 67, 134, "FERNWAY  /  DEVELOPMENT")
        lift = round(13 * (1 - progress(t, 0, 0.65)))
        tx(d, (61, 210 + lift), "The letter", 100, WHITE, SERIF)
        tx(d, (62, 308 + lift), "on hold.", 111, "#f4cb88", SERIF, 2)
        underline(d, 67, 448, 224, progress(t, 0.37, 1.10), BRASS, 3)
        small(d, 68, 498, "03 NOV 2026", CREAM, 25)
        return frame

    def draft(self, t: float) -> Image.Image:
        u = t - 5.622
        frame = self.neg[0].take(
            0.68 - progress(u, 0, 5.6),
            "theatre",
            "letter",
            0.66 * (1 - progress(u, 0.24, 1.12)),
        )
        p = progress(u, 0, 0.65)
        x = round(70 - 44 * (1 - p))
        y = round(140 + 66 * (1 - p))
        sheet = letter().copy()
        d = ImageDraw.Draw(sheet)
        underline(d, 37, 289, 302, progress(u, 0.85, 0.99), RUST, 3)
        place_sheet(frame, sheet, x, y)
        small(ImageDraw.Draw(frame), 72, 551, "FICTIONAL TRAINING CASE", CREAM, 19)
        return frame

    def summary(self, t: float) -> Image.Image:
        u = t - 11.167
        frame = self.neg[1].take(-0.45 + 0.65 * progress(u, 0, 11), "desk")
        panel = stationery(1128, 508).copy()
        d = ImageDraw.Draw(panel)
        fold(d, panel.width)
        small(d, 43, 27, "DEVELOPMENT   /   CRM EXPORT", MOSS, 21)
        tx(d, (39, 66), "Constituent summary", 69, INK, SERIF, 4)
        thumb(d, 868, 35, self.donor["constituent_id"])
        rule(d, 44, 168, 1086, INK, 2)
        small(d, 45, 186, "2025 GIVING")
        small(d, 581, 186, "2026 YEAR TO DATE")
        tx(d, (39, 217), money(self.donor["last_year_giving_2025"]), 111, INK, SERIF)
        tx(d, (574, 217), money(self.donor["ytd_giving_2026"]), 111, INK, SERIF)
        d.line((533, 187, 533, 356), fill="#b9ae94", width=1)
        rule(d, 45, 361, 1086)
        small(d, 46, 387, "LAST GIFT", MOSS, 22)
        tx(d, (354, 375), display_date(self.donor["last_gift_date"]), 39, INK, MONO)
        underline(d, 355, 424, 272, progress(u, 5.7, 1.12), RUST, 3)
        page_foot(d, *panel.size, "SOURCE    DONOR SUMMARY")
        place_sheet(frame, panel, 76, 95 + 26 * (1 - progress(u, 0, 0.53)))
        return frame

    def question(self, t: float) -> Image.Image:
        u = t - 22.067
        trace = progress(u, 0.52, 1.38) - 0.28 * progress(u, 3.62, 0.62)
        frame = self.neg[1].take(0.20, "theatre", "point", trace)
        d = ImageDraw.Draw(frame)
        title_line(d, 68, 134, "DEVELOPMENT  /  CROSS-CHECK")
        drift = 12 * (1 - progress(u, 0, 0.58))
        tx(d, (63, 205 + drift), "Which file", 78, WHITE, SERIF)
        tx(d, (63, 282 + drift), "could change", 77, WHITE, SERIF)
        tx(d, (65, 359 + drift), "the decision?", 77, "#f4cb88", SERIF, 2)
        return frame

    def ledger(self, t: float) -> Image.Image:
        u = t - 28
        frame = self.neg[1].take(-0.35 + 0.75 * progress(u, 0, 15), "desk")
        panel = stationery(1152, 517).copy()
        d = ImageDraw.Draw(panel)
        fold(d, panel.width)
        small(d, 39, 23, "DEVELOPMENT   /   TRANSACTION EXPORT")
        tx(d, (35, 62), "Gift ledger", 70, INK, SERIF, 4)
        small(d, 618, 30, "FILTER BY CONSTITUENT", MOSS, 18)
        d.rounded_rectangle((616, 65, 992, 119), radius=3, outline=MOSS, width=2)
        chars = min(len(IDENT), int(max(0, u - 0.48) * 6.5))
        tx(d, (633, 73), IDENT[:chars], 32, INK, MONO)
        if u < 2.5 and int(u * 4) % 2 == 0:
            cx = 633 + round(d.textlength(IDENT[:chars], font=font(MONO, 32)))
            d.line((cx, 80, cx, 109), fill=INK, width=2)
        rule(d, 38, 150, 1113, INK, 2)
        small(d, 39, 177, "GIFT ID")
        small(d, 285, 177, "RECEIVED")
        small(d, 565, 177, "AMOUNT")
        old, new = self.gifts
        if u > 1.72:
            y = 234 + round(12 * (1 - progress(u, 1.72, 0.44)))
            tx(d, (39, y), old["gift_id"], 32, MOSS, MONO)
            tx(d, (285, y + 1), display_date(old["gift_date"]), 28, MOSS, MONO)
            tx(d, (565, y), money(old["amount"]), 35, MOSS, SERIF, 4)
            rule(d, 39, 299, 699)
        if u > 3.5:
            p = progress(u, 3.5, 0.72)
            d.rectangle((32, 306, 32 + int(661 * p), 397), fill="#e4cf95")
            if u > 3.78:
                tx(d, (39, 326), new["gift_id"], 32, INK, MONO)
                tx(d, (285, 329), display_date(new["gift_date"]), 28, INK, MONO)
                tx(d, (565, 326), money(new["amount"]), 36, INK, SERIF, 4)
            underline(d, 41, 376, 144, progress(u, 5.2, 0.8), RUST, 3)
        d.rectangle((738, 171, 1113, 422), fill=PINE)
        small(d, 761, 189, "MATCHING TRANSACTION", CREAM, 18)
        if u > 4.45:
            k = progress(u, 4.45, 0.59)
            tx(d, (759, 224 + 11 * (1 - k)), money(new["amount"]), 85, WHITE, SERIF)
            rule(d, 761, 330, 1084, BRASS, 2)
            if u > 6.1:
                tx(d, (762, 350), new["method"].upper(), 33, CREAM, MONO)
        else:
            rule(d, 762, 298, 805, BRASS, 2)
        page_foot(d, *panel.size, "SOURCE    GIFT LEDGER")
        place_sheet(frame, panel, 64, 89 + 36 * (1 - progress(u, 0, 0.54)))
        return frame

    def withdraw(self, t: float) -> Image.Image:
        u = t - 42.917
        frame = self.neg[2].take(
            -0.32, "theatre", "folder", 0.32 * progress(u, 0.3, 1.35)
        )
        d = ImageDraw.Draw(frame)
        title_line(d, 65, 77, "DEVELOPMENT  /  DISPOSITION")
        if u < 0.37:
            return frame
        x = 64
        y = round(150 + 54 * (1 - progress(u, 0.37, 0.54)))
        sheet = letter().copy()
        if u > 1.52:
            d2 = ImageDraw.Draw(sheet)
            d2.rectangle((30, 335, 423, 367), fill="#eee4cf")
            small(d2, 35, 337, "STATUS    EXCLUDED FROM APPEAL", MOSS, 18)
        place_sheet(frame, sheet, x, y)
        imprint(frame, x + 224, y + 278, u - 1.52)
        return frame

    def match(self, t: float) -> Image.Image:
        """Bring the two actual record slips together on their shared identifier."""
        u = t - 36.95
        frame = self.neg[1].take(0.7 - 0.67 * progress(u, 0, 6), "desk")
        head = ImageDraw.Draw(frame)
        left, right = stationery(525, 335).copy(), stationery(525, 335, "sage").copy()
        a, b = ImageDraw.Draw(left), ImageDraw.Draw(right)
        new = self.gifts[-1]
        for doc, title in [(a, "DONOR SUMMARY"), (b, "GIFT LEDGER")]:
            small(doc, 28, 22, title, MOSS, 21)
            rule(doc, 28, 68, 496, MOSS)
            small(doc, 29, 90, "CONSTITUENT", MOSS, 20)
            tx(doc, (24, 121), IDENT, 61, INK, MONO)
        small(a, 30, 222, "LAST GIFT ON FILE", MOSS, 19)
        tx(a, (26, 258), display_date(self.donor["last_gift_date"]), 40, INK, MONO)
        small(
            b,
            30,
            222,
            new["gift_id"] + "   /   " + display_date(new["gift_date"]),
            PINE,
            23,
        )
        tx(
            b,
            (26, 254),
            money(new["amount"]) + " " + new["method"].lower(),
            49,
            INK,
            SERIF,
            4,
        )
        p = progress(u, 0, 0.65)
        lx, rx = round(70 - 42 * (1 - p)), round(685 + 42 * (1 - p))
        y = round(168 + 21 * (1 - p))
        place_sheet(frame, left, lx, y)
        place_sheet(frame, right, rx, y)
        head = ImageDraw.Draw(frame)
        link = progress(u, 2.49, 0.77)
        if link:
            yline = y + 202
            pen(
                head,
                [
                    (lx + 26, yline),
                    (lx + 285, yline),
                    (lx + 488, yline),
                    (rx + 22, yline),
                    (rx + 350, yline),
                ],
                link,
                BRASS,
                5,
            )
            if link > 0.96:
                head.ellipse(
                    (635, yline - 12, 659, yline + 12),
                    fill=PINE,
                    outline=BRASS,
                    width=2,
                )
                pen(
                    head,
                    [(641, yline), (645, yline + 4), (654, yline - 6)],
                    1,
                    WHITE,
                    2,
                )
        return frame

    def handoff(self, t: float) -> Image.Image:
        u = t - 48.655
        frame = self.neg[2].take(
            -0.32, "theatre", "folder", 0.32 + 0.68 * progress(u, 0.35, 1.6)
        )
        panel = stationery(497, 355, "sage").copy()
        d = ImageDraw.Draw(panel)
        small(d, 28, 22, "REVIEW COPY   /   STEWARDSHIP", PINE, 18)
        tx(d, (25, 64), "Reconcile gift", 54, INK, SERIF, 4)
        rule(d, 28, 140, 463, MOSS, 2)
        small(d, 29, 161, "CONSTITUENT", MOSS, 18)
        tx(d, (225, 150), IDENT, 30, INK, MONO)
        small(d, 29, 215, "GIFT ID", MOSS, 18)
        tx(d, (225, 204), GIFT, 30, INK, MONO)
        rule(d, 29, 269, 464)
        small(d, 29, 293, "ACKNOWLEDGED", MOSS, 18)
        tx(d, (225, 283), self.gifts[-1]["acknowledged"], 33, RUST, BOLD)
        x, y = 67 + 33 * (1 - progress(u, 0, 0.7)), 169 + 47 * (1 - progress(u, 0, 0.7))
        if u < 4.08:
            place_sheet(frame, panel, x, y)
        else:
            # The evidence slip folds into the actual orange folder between the two hands.
            start = np.array(
                [(x, y), (x + 497, y), (x + 497, y + 355), (x, y + 355)], dtype=float
            )
            mid = np.array(
                [(456, 320), (746, 307), (765, 483), (472, 500)], dtype=float
            )
            end = np.array(
                [(915, 474), (1001, 459), (1051, 476), (962, 497)], dtype=float
            )
            p = progress(u, 4.08, 0.54)
            q = progress(u, 4.62, 0.75)
            corners = (1 - p) * start + p * mid
            corners = (1 - q) * corners + q * end
            paste_perspective(frame, panel, corners)
        return frame

    def review(self, t: float) -> Image.Image:
        u = t - 55.125
        writing = (
            progress(u, 1.1, 0.28)
            - 0.7 * progress(u, 1.43, 0.23)
            + 0.68 * progress(u, 1.75, 0.32)
            - 0.89 * progress(u, 2.18, 0.36)
            + 0.78 * progress(u, 5.18, 0.34)
            - 0.70 * progress(u, 5.67, 0.32)
        )
        frame = self.neg[2].take(-0.32, "theatre", "pencil", writing)
        d = ImageDraw.Draw(frame)
        title_line(d, 65, 126, "STEWARDSHIP  /  NEXT ACTIONS")
        tx(d, (61, 182), "Before contact", 66, WHITE, SERIF)

        def entry(y: int, num: str, one: str, two: str, at: float) -> None:
            if u < at:
                return
            p = progress(u, at, 0.47)
            yy = y + 12 * (1 - p)
            d.ellipse((67, yy + 4, 104, yy + 41), outline=BRASS, width=2)
            tx(d, (85, yy + 23), num, 21, CREAM, MONO, anchor="mm")
            tx(d, (122, yy - 4), one, 35, WHITE, BOLD)
            tx(d, (123, yy + 39), two, 27, "#eddcc0", SANS)

        entry(289, "1", "Check contact promises.", "Which channel is permitted?", 0.23)
        entry(
            407,
            "2",
            "Review the acknowledgment.",
            "Stewardship owns the follow-up.",
            4.28,
        )
        if u > 8.78:
            rule(d, 67, 535, 67 + round(414 * progress(u, 8.78, 0.6)), BRASS, 2)
            small(d, 68, 550, "NOTHING SENT", CREAM, 23)
        return frame

    def practice(self, t: float) -> Image.Image:
        u = t - 67.875
        frame = self.neg[0].take(0.7 - 0.8 * progress(u, 0, 12), "theatre")
        d = ImageDraw.Draw(frame)
        title_line(d, 67, 113, "YOUR TURN  /  DEVELOPMENT")
        tx(d, (61, 175), "Open the file.", 77, WHITE, SERIF)
        tx(d, (64, 273), PRACTICE, 61, "#f4cb88", MONO)
        rule(d, 68, 375, 525, BRASS, 2)
        lines = [
            ("Find its transaction.", 0.25),
            ("Choose the next action.", 4.12),
            ("Name one unknown.", 6.67),
        ]
        for i, (line, at) in enumerate(lines):
            if u >= at:
                p = progress(u, at, 0.46)
                tx(d, (70 + 11 * (1 - p), 407 + i * 49), line, 34, WHITE, SANS)
        return frame


def foley(directory: Path) -> Path:
    """Mix restrained original paper, keyboard and stamp sounds under the existing voice."""
    rate = 48000
    rng = np.random.default_rng(10129)
    bed = np.zeros(DURATION * rate, dtype=np.float32)

    def add(at: float, samples: np.ndarray) -> None:
        start = round(at * rate)
        bed[start : start + len(samples)] += samples

    def paper(at: float, length: float, amplitude: float) -> None:
        n = round(length * rate)
        tt = np.linspace(0, 1, n)
        raw = rng.normal(size=n)
        noise = np.diff(raw, prepend=raw[0])
        env = np.sin(np.pi * tt) ** 1.5 * (0.55 + 0.45 * np.sin(tt * 15) ** 2)
        add(at, amplitude * noise * env)

    def impact(at: float, amplitude: float, frequency: float, duration: float) -> None:
        tt = np.arange(round(duration * rate)) / rate
        tone = np.sin(2 * np.pi * frequency * tt) * np.exp(-tt * 52)
        noise = rng.normal(size=len(tt)) * np.exp(-tt * 155)
        add(at, amplitude * (0.65 * tone + 0.28 * noise))

    paper(5.70, 0.36, 0.012)
    paper(11.23, 0.33, 0.009)
    paper(28.02, 0.31, 0.010)
    for j in range(len(IDENT)):
        impact(28.55 + j * 0.145, 0.028, 172 + (j % 3) * 53, 0.065)
    impact(44.46, 0.094, 91, 0.20)
    paper(48.78, 0.46, 0.014)
    path = directory / "foley.wav"
    with wave.open(str(path), "wb") as wav:
        wav.setparams((1, 2, rate, 0, "NONE", ""))
        wav.writeframes((bed * 32767).astype("<i2").tobytes())
    return path


def transcript(vtt: str) -> str:
    """Describe the animated evidence alongside the exact release narration."""
    sections = [
        (
            0,
            "The letter on hold",
            "At Fernway’s development desk, an associate lifts a letter beside a green desk lamp. The draft reads “We miss your support.” An underline marks the claim for review.",
        ),
        (
            11.167,
            "Read the constituent summary",
            "The CRM record is FW-10129. Its last gift is dated 23 September 2025. The summary shows $50 in 2025 and $0 for 2026 year to date. A pencil underlines the date.",
        ),
        (
            22.067,
            "Choose a second source",
            "Seen from overhead, the associate traces a row in an open ledger with their finger. The question on screen asks which file could change the decision.",
        ),
        (
            28,
            "Filter the gift ledger",
            "The filter types FW-10129. Two gifts are visible. G-50786 is $50 on 23 September 2025. The newer row, G-51979, is a $300 check received 2 November 2026. Two record slips move together. A line connects the same constituent ID on each.",
        ),
        (
            42.917,
            "Remove the draft",
            "At a shared desk, a review copy of the draft receives a red “Remove from appeal” stamp. The underlying exports remain intact.",
        ),
        (
            48.655,
            "Give stewardship the evidence",
            "The associate slides an orange folder toward a stewardship colleague. The handoff slip lists FW-10129, G-51979 and the ledger’s Acknowledged value of No. The slip moves onto the folder.",
        ),
        (
            55.125,
            "Review the contact separately",
            "Two next actions appear beside the stewardship colleague. Check which contact channel is permitted, then review the acknowledgment. The closing status reads “Nothing sent.”",
        ),
        (
            67.875,
            "Work the practice record",
            "A different constituent, FW-10249, appears on the closing card. Find its transaction, choose the next action and name one unknown.",
        ),
    ]
    blocks = []
    for block in re.split(r"\n\s*\n", vtt.strip())[1:]:
        lines = block.splitlines()
        h, m, s = lines[1].split(" --> ")[0].split(":")
        blocks.append((3600 * int(h) + 60 * int(m) + float(s), " ".join(lines[2:])))
    sections_html = []
    for i, (start, title, description) in enumerate(sections):
        end = sections[i + 1][0] if i + 1 < len(sections) else DURATION
        words = " ".join(words for second, words in blocks if start <= second < end)
        mm, ss = divmod(int(start), 60)
        sections_html.append(
            f'<section><a class="time" href="donor.mp4#t={start:.3f}">Play {mm}:{ss:02d}</a>'
            f"<h2>{escape(title)}</h2><p>{escape(description)}</p>"
            f"<h3>Narration</h3><p>{escape(words)}</p></section>"
        )
    return (
        """<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>The letter on hold · Descriptive transcript</title>
<style>:root{color-scheme:light}body{margin:0;background:#f7efdf;color:#1c342e;font:1.08rem/1.6 system-ui,sans-serif}main{margin:auto;max-width:46rem;padding:2rem clamp(1rem,5vw,3rem) 4rem}a{color:#215345;text-underline-offset:.2em}a:focus-visible,summary:focus-visible,video:focus-visible{outline:3px solid #91412f;outline-offset:4px}h1,h2{font-family:Georgia,serif;line-height:1.12}h1{font-size:clamp(2.8rem,8vw,4.85rem);margin:.35rem 0 .7rem}h2{font-size:1.8rem;margin:.35rem 0 .7rem}h3{font-size:1rem;margin:.65rem 0 .1rem}p{margin:.2rem 0 .7rem}section{border-top:1px solid #c2b59a;padding:1.3rem 0;margin:.7rem 0}summary,.time{font-weight:650}summary{cursor:pointer}video{width:100%;display:block;margin:1rem 0;aspect-ratio:16/9}header{margin:2.2rem 0}ul{padding-left:1.3rem}@media print{nav,details,.time{display:none}section{break-inside:avoid}}</style></head><body><main>
<nav><a href="../index.html">Return to the donor pilot</a></nav>
<header><p>Fernway Institute · Descriptive transcript</p><h1>The letter on hold</h1><p>An 80-second illustrated rehearsal at a fictional nonprofit. The synthetic narrator speaks for the demonstration. Paper movement, typing and a rubber stamp accompany three decisions.</p></header>
<details id="film"><summary>Watch with English captions</summary><video controls playsinline preload="none" tabindex="-1"><source src="donor.mp4" type="video/mp4"><track kind="captions" srclang="en" label="English" src="donor.vtt" default></video></details>
"""
        + "".join(sections_html)
        + """
<footer><h2>Practice with the records</h2><ul><li><a href="../index.html#work">Review the next donor letter</a></li><li><a href="../../../kit/fernway_donors_export_2026-11-03.csv">Open the fictional CRM export</a></li><li><a href="../../../kit/fernway_gifts_export_2026-11-03.csv">Open the fictional gift ledger</a></li></ul></footer>
</main><script>const panel=document.getElementById('film'),video=panel.querySelector('video');let seek=null;function jump(){if(seek!==null&&video.readyState>=1){video.currentTime=seek;seek=null;}}video.addEventListener('loadedmetadata',jump);for(const link of document.querySelectorAll('a.time'))link.addEventListener('click',event=>{if(event.button||event.ctrlKey||event.shiftKey||event.metaKey||event.altKey)return;event.preventDefault();seek=Number(new URL(link.href).hash.slice(3));panel.open=true;jump();video.focus();video.play().catch(()=>{});});</script></body></html>
"""
    )


def build(film: Film, destination: Path) -> None:
    movie = ROOT / "videos/section-05e.mp4"
    with tempfile.TemporaryDirectory(prefix="fernway-donor-film-") as name:
        work = Path(name)
        spoken = foley(work)
        output = work / "donor.mp4"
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
                "pipe:0",
                "-i",
                str(movie),
                "-i",
                str(spoken),
                "-filter_complex",
                "[1:a][2:a]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.91:level=0:latency=1[mix]",
                "-map",
                "0:v",
                "-map",
                "[mix]",
                "-c:v",
                "libx264",
                "-threads",
                "4",
                "-preset",
                "fast",
                "-crf",
                "19",
                "-pix_fmt",
                "yuv420p",
                "-c:a",
                "aac",
                "-b:a",
                "128k",
                "-movflags",
                "+faststart",
                "-t",
                str(DURATION),
                str(output),
            ],
            stdin=subprocess.PIPE,
        )
        assert proc.stdin is not None
        try:
            for i in range(DURATION * FPS):
                proc.stdin.write(film.frame(i / FPS).tobytes())
        finally:
            proc.stdin.close()
        if proc.wait():
            raise RuntimeError("Film encode failed")
        destination.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(output, destination / output.name)
        film.frame(2.7).save(destination / "poster.jpg", quality=92, optimize=True)
        source = ROOT / "videos/section-05e.vtt"
        shutil.copyfile(source, destination / "donor.vtt")
        (destination / "transcript.html").write_text(transcript(source.read_text()))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--still", type=float, help="Render the requested source time to --output."
    )
    parser.add_argument(
        "--output", type=Path, help="JPEG path for --still, otherwise output directory."
    )
    args = parser.parse_args()
    film = Film()
    if args.still is None:
        build(film, args.output or HERE)
    elif args.output:
        film.frame(args.still).save(args.output, quality=92)
    else:
        parser.error("--still needs --output")
