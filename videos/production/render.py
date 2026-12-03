"""Build local Fernway lesson films, native captions, posters and descriptive transcripts."""

import argparse
import io
import json
import math
import os
import re
import shutil
import subprocess
import tempfile
import wave
from html import escape
from pathlib import Path

from narrate import clip_path
from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[2]
PRODUCTION = Path(__file__).resolve().parent
RELEASE = "ee9a0d327baa64af1870e52c2203f2e94f1e9568"
FPS = 24
RATE = 24000
SAMPLES_PER_FRAME = RATE // FPS
WIDTH, HEIGHT = 1280, 720
PAPER = "#F6F1E8"
INK = "#18382D"
GREEN = "#244E40"
TAN = "#D4C5AB"
MUTED = "#4D5F53"
CREAM = "#FFFDF7"


def run(*args: object) -> None:
    """Run a production command and surface any failure."""
    subprocess.run([str(x) for x in args], check=True)


def release_file(path: str) -> bytes:
    """Read original opening artwork or video from its immutable release revision."""
    return subprocess.check_output(
        ["git", "-C", str(ROOT), "show", f"{RELEASE}:{path}"]
    )


def ms_text(milliseconds: int) -> str:
    """Format a cue position for WebVTT."""
    seconds, ms = divmod(milliseconds, 1000)
    minutes, seconds = divmod(seconds, 60)
    hours, minutes = divmod(minutes, 60)
    return f"{hours:02}:{minutes:02}:{seconds:02}.{ms:03}"


def read_time(value: str) -> int:
    """Read the original WebVTT timing as milliseconds."""
    h, m, s = value.split(":")
    return round((int(h) * 3600 + int(m) * 60 + float(s)) * 1000)


def parse_vtt(source: str) -> list[tuple[int, int, str]]:
    """Extract the numbered text cues from the original first-party tracks."""
    result = []
    for block in re.split(r"\n\s*\n", source.strip())[1:]:
        lines = block.splitlines()
        first, last = lines[1].split(" --> ")
        result.append((read_time(first), read_time(last), " ".join(lines[2:])))
    return result


class Desk:
    """Typeset source rows at the released size with device-readable value hierarchy."""

    def __init__(self, font_dir: Path) -> None:
        self.paths = {
            "title": font_dir / "Georgia Bold.ttf",
            "label": font_dir / "Arial Bold.ttf",
            "value": font_dir / "Arial.ttf",
        }
        self.fonts = {}
        source = Image.open(io.BytesIO(release_file("videos/section-05e.jpg"))).convert(
            "RGB"
        )
        w, h = source.size
        self.pip = source.crop(
            (round(0.69 * w), round(0.10 * h), round(0.94 * w), round(0.74 * h))
        )

    def font(self, family: str, size: int) -> ImageFont.FreeTypeFont:
        key = family, size
        if key not in self.fonts:
            self.fonts[key] = ImageFont.truetype(str(self.paths[family]), size)
        return self.fonts[key]

    def text(
        self,
        draw: ImageDraw.ImageDraw,
        box: tuple[int, int, int, int],
        content: str,
        role: str,
        maximum: int,
        minimum: int,
        color: str,
        lines: int,
    ) -> None:
        """Fit wrapped type to a bounded rectangle, checking the actual glyph extent."""
        x, y, width, height = box
        for size in range(maximum, minimum - 1, -1):
            font = self.font(role, size)
            words = content.split()
            rows = []
            line = ""
            for word in words:
                proposal = f"{line} {word}".strip()
                if line and draw.textlength(proposal, font=font) > width:
                    rows.append(line)
                    line = word
                else:
                    line = proposal
            rows.append(line)
            if (
                len(rows) > lines
                or max(draw.textlength(row, font=font) for row in rows) > width
            ):
                continue
            leading = round(size * 1.11)
            if (len(rows) - 1) * leading + size > height:
                continue
            for index, row in enumerate(rows):
                draw.text(
                    (x, y + index * leading), row, font=font, fill=color, anchor="lt"
                )
            return
        raise ValueError(f"Text does not fit at minimum size: {content}")

    def draw(self, episode: dict, scene: dict, index: int, ident: str) -> Image.Image:
        """Render the desk stationery, one decision and its evidence at native resolution."""
        picture = Image.new("RGB", (WIDTH, HEIGHT), PAPER)
        d = ImageDraw.Draw(picture)
        d.rectangle((0, 0, 15, HEIGHT), fill=GREEN)
        d.line((56, 92, 1220, 92), fill=TAN, width=2)
        self.text(d, (58, 36, 860, 41), episode["kicker"], "label", 33, 26, GREEN, 1)
        number = f"{index + 1} / {len(episode['scenes'])}"
        d.text((1220, 40), number, font=self.font("label", 30), fill=MUTED, anchor="rt")
        if ident == "trailer" and index == 0:
            # Reframe the original first-party office drawing above its burned-in caption.
            office = Image.open(
                io.BytesIO(release_file("trailer/storyboard/frames/01.jpg"))
            ).convert("RGB")
            w, h = office.size
            room = office.crop(
                (round(0.487 * w), round(0.06 * h), round(0.933 * w), round(0.77 * h))
            )
            photo = ImageOps.fit(room, (480, 360), method=Image.Resampling.LANCZOS)
            d.rounded_rectangle(
                (703, 131, 1218, 533), radius=10, fill=CREAM, outline=TAN, width=3
            )
            picture.paste(photo, (721, 148))
            paper = Image.new("RGB", self.pip.size, self.pip.getpixel((0, 0)))
            outline = (
                ImageChops.difference(self.pip, paper)
                .convert("L")
                .point(lambda x: 255 if x > 18 else 0)
            )
            ImageDraw.floodfill(outline, (0, 0), 128)
            alpha = outline.point(lambda x: 0 if x == 128 else 255)
            intern = self.pip.convert("RGBA")
            intern.putalpha(alpha)
            intern = intern.crop(alpha.getbbox())
            intern.thumbnail((164, 218), Image.Resampling.LANCZOS)
            picture.paste(intern, (746, 496 - intern.height), intern)
            self.text(d, (58, 119, 620, 62), scene["label"], "label", 34, 30, MUTED, 1)
            self.text(d, (55, 216, 615, 178), scene["title"], "title", 72, 54, INK, 2)
            self.text(
                d, (58, 422, 610, 99), scene["rows"][0][1], "value", 49, 38, GREEN, 2
            )
            d.line((58, 612, 1220, 612), fill=TAN, width=2)
            self.text(
                d,
                (58, 637, 1150, 36),
                "Fernway office   /   Synthetic narration",
                "value",
                28,
                24,
                MUTED,
                1,
            )
            return picture
        self.text(d, (58, 116, 1160, 45), scene["label"], "label", 34, 27, MUTED, 1)
        self.text(d, (53, 174, 1172, 103), scene["title"], "title", 71, 45, INK, 1)
        show_pip = ident == "05e" and index == 0
        right = 886 if show_pip else 1220
        d.rounded_rectangle(
            (56, 285, right, 567), radius=12, fill=CREAM, outline=TAN, width=3
        )
        if show_pip:
            d.rounded_rectangle(
                (914, 285, 1220, 567), radius=12, fill="#EFE6D8", outline=TAN, width=3
            )
            portrait = self.pip.copy()
            portrait.thumbnail((204, 246))
            picture.paste(portrait, (round(1067 - portrait.width / 2), 303))
        rows = scene["rows"]
        spacing = 282 // len(rows)
        label_width = 267 if show_pip else 337
        for j, (key, value) in enumerate(rows):
            top = 285 + j * spacing
            if j:
                d.line((76, top, right - 20, top), fill=TAN, width=2)
            self.text(
                d,
                (80, top + 13, label_width - 18, spacing - 23),
                key,
                "label",
                36,
                28,
                MUTED,
                2,
            )
            self.text(
                d,
                (90 + label_width, top + 11, right - label_width - 110, spacing - 20),
                value,
                "value",
                58,
                32,
                INK,
                2,
            )
        d.line((58, 612, 1220, 612), fill=TAN, width=2)
        self.text(
            d,
            (58, 637, 1150, 36),
            "Fernway practice desk   /   Synthetic narration",
            "value",
            28,
            24,
            MUTED,
            1,
        )
        return picture


def mono_bytes(path: Path) -> bytes:
    """Read 24 kHz, 16-bit mono narration with a checked format."""
    with wave.open(str(path), "rb") as audio:
        if (audio.getframerate(), audio.getsampwidth(), audio.getnchannels()) != (
            RATE,
            2,
            1,
        ):
            raise ValueError(f"Unexpected WAV format for {path}")
        return audio.readframes(audio.getnframes())


def write_audio(path: Path, audio: bytearray) -> None:
    """Write exact PCM; scene cuts fall on both an audio sample and a video frame."""
    with wave.open(str(path), "wb") as wav:
        wav.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
        wav.writeframes(audio)


def paragraphs_for_caption(line: str) -> list[str]:
    """Split long sentences at punctuation or a phrase boundary for manageable cues."""
    words = line.split()
    parts = []
    pending = []
    for i, word in enumerate(words):
        pending.append(word)
        length = len(" ".join(pending))
        if i != len(words) - 1 and (
            length >= 48
            and word.endswith((",", ".", "?", "!"))
            or length >= 72
            and len(" ".join(words[i + 1 :])) >= 12
        ):
            parts.append(" ".join(pending))
            pending = []
    if pending:
        parts.append(" ".join(pending))
    return parts


def balance_short_cues(cues: list[tuple[int, int, str]]) -> list[tuple[int, int, str]]:
    """Move a brief continuous tail back to a readable phrase boundary."""
    balanced = []
    for start, end, line in cues:
        if balanced and start == balanced[-1][1] and end - start < 1200:
            before, boundary, earlier = balanced[-1]
            words = earlier.split()
            candidates = []
            for at in range(1, len(words)):
                # This only redivides an existing spoken phrase. Gaps between lines remain intact.
                cut = before + round((boundary - before) * at / len(words))
                if min(cut - before, end - cut) < 1400:
                    continue
                left, right = " ".join(words[:at]), " ".join(words[at:] + line.split())
                if max(len(left), len(right)) > 93:
                    continue
                rank = (
                    not left.endswith((".", "?", "!", ",")),
                    abs(len(left) - len(right)),
                )
                candidates.append((rank, cut, left, right))
            if candidates:
                _, cut, left, right = min(candidates)
                balanced[-1] = before, cut, left
                start, line = cut, right
        balanced.append((start, end, line))
    return balanced


def captions(cues: list[tuple[int, int, str]]) -> str:
    """Use balanced native line breaks, retaining the full transcript text separately."""
    cues = balance_short_cues(cues)
    blocks = []
    for i, (start, end, line) in enumerate(cues, 1):
        if end <= start or i > 1 and start < cues[i - 2][1]:
            raise ValueError(f"Invalid caption time at {i}")
        words = line.split()
        if len(line) > 42 and len(words) > 1:
            at = min(
                range(1, len(words)),
                key=lambda k: abs(len(" ".join(words[:k])) - len(" ".join(words[k:]))),
            )
            line = " ".join(words[:at]) + "\n" + " ".join(words[at:])
        blocks.append(f"{i}\n{ms_text(start)} --> {ms_text(end)}\n{line}")
    return "WEBVTT\n\n" + "\n\n".join(blocks) + "\n"


def player_markup(ident: str) -> str:
    """Offer a captioned native player without requesting its media on text-only visits."""
    trailer = ident == "trailer"
    base = "fernway-practice-trailer" if trailer else f"../section-{ident}"
    script = "../videos/transcript-player.js" if trailer else "../transcript-player.js"
    return (
        '<details id="transcript-player"><summary>Watch alongside the transcript</summary>'
        f'<video controls playsinline preload="none" aria-label="Fernway lesson video" tabindex="-1">'
        f'<source src="{base}.mp4" type="video/mp4">'
        f'<track kind="captions" srclang="en" label="English" src="{base}.vtt" default>'
        "</video></details>"
        f'<script defer src="{script}"></script>'
    )


def transcript(episode: dict, ident: str, timeline: list[dict]) -> str:
    """Present spoken and visual information together, with seek links and sources."""
    trailer = ident == "trailer"
    video = "fernway-practice-trailer.mp4" if trailer else f"../section-{ident}.mp4"
    sections = []
    for span in timeline:
        time = span["start"]
        minute, second = divmod(int(time), 60)
        sec = f'<section><a class="time" href="{video}#t={time:.3f}">Play from {minute}:{second:02}</a>'
        sec += f"<h2>{escape(span['title'])}</h2>"
        if span.get("description"):
            sec += f"<p>{escape(span['description'])}</p>"
        if span["rows"]:
            sec += (
                "<dl>"
                + "".join(
                    f"<div><dt>{escape(k)}</dt><dd>{escape(v)}</dd></div>"
                    for k, v in span["rows"]
                )
                + "</dl>"
            )
        sec += (
            "<h3>Spoken narration</h3><p>"
            + " ".join(escape(t) for t in span["lines"])
            + "</p></section>"
        )
        sections.append(sec)
    return transcript_page(episode, ident, sections)


def transcript_page(episode: dict, ident: str, sections: list[str]) -> str:
    """Place the captioned player and practice destination beside the descriptive text."""
    trailer = ident == "trailer"
    css = "../videos/transcript.css" if trailer else "../transcript.css"
    course = "../index.html" if trailer else "../../index.html"
    back = course + "#" + episode["course_anchor"]
    action, target = episode["practice"]
    practice = (
        f'<aside class="practice"><h2>Try it yourself</h2>'
        f'<a href="{escape(target, quote=True)}">{escape(action)}</a></aside>'
    )
    links = "".join(
        f'<li><a href="{escape(url, quote=True)}">{escape(title)}</a></li>'
        for title, url in episode["links"]
    )
    source = f"<h2>Open the records or source</h2><ul>{links}</ul>" if links else ""
    return (
        f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
        f'<title>{escape(episode["title"])} · Fernway descriptive transcript</title><link rel="stylesheet" href="{css}"></head>'
        f'<body><main><nav><a href="{back}">Return to the Fernway course</a></nav>'
        f'<p class="kicker">{escape(episode["kicker"])} · Descriptive transcript</p><h1>{escape(episode["title"])}</h1>'
        "<p>This Fernway teaching demonstration uses synthetic narration. The descriptions and source rows below carry the visual evidence into text.</p>"
        + player_markup(ident)
        + "\n".join(sections)
        + practice
        + source
        + "</main></body></html>\n"
    )


def build(ident: str, episode: dict, desk: Desk, speech: Path, temp: Path) -> None:
    """Cut the reviewed original opening, then add the new narrated evidence and handoff."""
    stage = temp / ident
    stage.mkdir(parents=True, exist_ok=True)
    trailer = ident == "trailer"
    output = ROOT / ("trailer" if trailer else "videos")
    stem = "fernway-practice-trailer" if trailer else f"section-{ident}"
    intro_frames = round(episode["opening"] * FPS)
    intro_seconds = intro_frames / FPS
    intro_ms = round(intro_seconds * 1000)
    audio = bytearray()
    cue_list = []
    timeline = []
    video_part_paths = []
    encode = [
        "-c:v",
        "libx264",
        "-preset",
        "fast",
        "-crf",
        "19",
        "-pix_fmt",
        "yuv420p",
        "-r",
        str(FPS),
        "-video_track_timescale",
        "24000",
        "-threads",
        "2",
    ]
    if intro_frames:
        original = stage / "release.mp4"
        if not original.exists():
            original.write_bytes(release_file(f"videos/{stem}.mp4"))
        run(
            "ffmpeg",
            "-loglevel",
            "error",
            "-y",
            "-i",
            original,
            "-t",
            intro_seconds,
            "-vn",
            "-ar",
            RATE,
            "-ac",
            1,
            "-c:a",
            "pcm_s16le",
            stage / "opening.wav",
        )
        wanted = intro_frames * SAMPLES_PER_FRAME * 2
        audio.extend(mono_bytes(stage / "opening.wav")[:wanted])
        audio.extend(bytes(wanted - len(audio)))
        run(
            "ffmpeg",
            "-loglevel",
            "error",
            "-y",
            "-i",
            original,
            "-frames:v",
            intro_frames,
            "-an",
            *encode,
            stage / "opening.mp4",
        )
        video_part_paths.append(stage / "opening.mp4")
        tracks = parse_vtt(release_file(f"videos/{stem}.vtt").decode())
        for start, end, line in tracks:
            if start < intro_ms:
                end = min(end, intro_ms)
                if end - start < 800 and cue_list and start - cue_list[-1][1] <= 80:
                    first, _, previous = cue_list.pop()
                    cue_list.append((first, end, previous + " " + line))
                else:
                    cue_list.append((start, end, line))
        timeline.append(
            {
                "start": 0,
                "title": "Opening",
                "description": episode["opening_description"],
                "rows": [],
                "lines": [c[2] for c in cue_list],
            }
        )
    images = []
    for i, scene in enumerate(episode["scenes"]):
        picture = desk.draw(episode, scene, i, ident)
        frame = stage / f"scene-{i:02}.png"
        picture.save(frame)
        if i == 0:
            picture.save(stage / (stem + ".jpg"), quality=91, optimize=True)
        begin_samples = len(audio) // 2
        audio.extend(bytes(round(0.28 * RATE) * 2))
        spoken = []
        for line in scene["lines"]:
            display = line if isinstance(line, str) else line[0]
            spoken.append(display)
            start_samples = len(audio) // 2
            audio.extend(mono_bytes(clip_path(speech, line)))
            end_samples = len(audio) // 2
            parts = paragraphs_for_caption(display)
            weights = [max(1, len(part.split())) for part in parts]
            prior = start_samples
            for k, part in enumerate(parts):
                stop = start_samples + round(
                    (end_samples - start_samples) * sum(weights[: k + 1]) / sum(weights)
                )
                cue_list.append(
                    (round(prior * 1000 / RATE), round(stop * 1000 / RATE), part)
                )
                prior = stop
            audio.extend(bytes(round(0.18 * RATE) * 2))
        audio.extend(bytes(round(scene["hold"] * RATE) * 2))
        scene_frames = math.ceil((len(audio) // 2 - begin_samples) / SAMPLES_PER_FRAME)
        target_bytes = (begin_samples + scene_frames * SAMPLES_PER_FRAME) * 2
        audio.extend(bytes(target_bytes - len(audio)))
        images.append((frame, scene_frames / FPS))
        timeline.append(
            {
                "start": begin_samples / RATE,
                "title": scene["title"],
                "description": scene.get("description", scene["label"]),
                "rows": scene["rows"],
                "lines": spoken,
            }
        )
    # Put an extra copy of the last frame after its duration for the image concat demuxer.
    image_list = stage / "images.ffconcat"
    image_list.write_text(
        "ffconcat version 1.0\n"
        + "".join(
            f"file '{p.name}'\noption framerate {FPS}\nduration {dur:.9f}\n"
            for p, dur in images
        )
        + f"file '{images[-1][0].name}'\noption framerate {FPS}\n"
    )
    new_frames = round(sum(t for _, t in images) * FPS)
    run(
        "ffmpeg",
        "-loglevel",
        "error",
        "-y",
        "-f",
        "concat",
        "-safe",
        "0",
        "-i",
        image_list,
        "-an",
        "-vf",
        f"fps={FPS}",
        "-frames:v",
        new_frames,
        *encode,
        stage / "new.mp4",
    )
    video_part_paths.append(stage / "new.mp4")
    edit = stage / "edit.ffconcat"
    edit.write_text(
        "ffconcat version 1.0\n"
        + "".join(f"file '{p.name}'\n" for p in video_part_paths)
    )
    write_audio(stage / "mix.wav", audio)
    run(
        "ffmpeg",
        "-loglevel",
        "error",
        "-y",
        "-f",
        "concat",
        "-safe",
        "0",
        "-i",
        edit,
        "-i",
        stage / "mix.wav",
        "-map",
        "0:v:0",
        "-map",
        "1:a:0",
        "-c:v",
        "copy",
        "-af",
        "loudnorm=I=-17:TP=-1.5:LRA=11",
        "-ar",
        "48000",
        "-ac",
        "1",
        "-c:a",
        "aac",
        "-b:a",
        "96k",
        "-movflags",
        "+faststart",
        stage / (stem + ".mp4"),
    )
    (stage / (stem + ".vtt")).write_text(captions(cue_list))
    (stage / (stem + ".html")).write_text(transcript(episode, ident, timeline))
    desc_dir = output if trailer else output / "transcripts"
    desc_dir.mkdir(exist_ok=True)
    for suffix in (".mp4", ".vtt", ".jpg", ".html"):
        target = (desc_dir if suffix == ".html" else output) / (stem + suffix)
        # Atomic publication of each finished file, even when scratch is on another volume.
        with tempfile.NamedTemporaryFile(dir=target.parent, delete=False) as dest:
            with (stage / (stem + suffix)).open("rb") as src:
                shutil.copyfileobj(src, dest)
            os.chmod(dest.name, 0o644)
        os.replace(dest.name, target)
    print(
        f"{ident}: {len(audio) / 2 / RATE:.2f}s, {len(cue_list)} cues, {len(images)} new scenes",
        flush=True,
    )


def main() -> None:
    """Build the requested first-party media and text from reviewed editorial sources."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--cache",
        type=Path,
        required=True,
        help="Directory of speech clips from narrate.py",
    )
    parser.add_argument(
        "--work", type=Path, required=True, help="Scratch directory for renders"
    )
    parser.add_argument(
        "--fonts", type=Path, default=Path("/System/Library/Fonts/Supplemental")
    )
    parser.add_argument("episodes", nargs="*")
    args = parser.parse_args()
    episodes = json.loads((PRODUCTION / "lessons.json").read_text())
    desk = Desk(args.fonts)
    for ident in args.episodes or episodes:
        build(ident, episodes[ident], desk, args.cache, args.work)


if __name__ == "__main__":
    main()
