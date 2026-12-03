"""Check published media, evidence, links and native caption timing for the Fernway films."""

import argparse
import csv
import json
import re
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
import zipfile
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[2]
TIMING = re.compile(r"^\d\d:\d\d:\d\d\.\d\d\d --> \d\d:\d\d:\d\d\.\d\d\d$")


class PageText(HTMLParser):
    """Collect the transcript's usable text and referenced local assets."""

    def __init__(self) -> None:
        super().__init__()
        self.fragments = []
        self.hrefs = []
        self.has_unloaded_player = False
        self.has_default_captions = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attributes = dict(attrs)
        if tag == "video" and attributes.get("preload") == "none":
            self.has_unloaded_player = True
        if (
            tag == "track"
            and attributes.get("kind") == "captions"
            and "default" in attributes
        ):
            self.has_default_captions = True
        for name, value in attrs:
            if name in {"href", "src"} and value:
                self.hrefs.append(value)

    def handle_data(self, data: str) -> None:
        self.fragments.append(data)


def seconds(clock: str) -> float:
    """Convert the native cue clock to fractional seconds."""
    h, m, s = clock.split(":")
    return int(h) * 3600 + int(m) * 60 + float(s)


def check_donor(page: str, caption_text: str) -> None:
    """Verify that the rendered handoff identifies the actual matched source records."""
    with (ROOT / "kit/fernway_donors_export_2026-11-03.csv").open(newline="") as f:
        donors = [r for r in csv.DictReader(f) if r["constituent_id"] == "FW-10129"]
    with (ROOT / "kit/fernway_gifts_export_2026-11-03.csv").open(newline="") as f:
        gifts = [r for r in csv.DictReader(f) if r["gift_id"] == "G-51979"]
    if (
        len(donors) != 1
        or len(gifts) != 1
        or gifts[0]["constituent_id"] != donors[0]["constituent_id"]
    ):
        raise ValueError("The worked gift and constituent no longer match uniquely")
    donor, gift = donors[0], gifts[0]
    expected = [
        donor["constituent_id"],
        donor["last_gift_date"],
        gift["gift_id"],
        gift["gift_date"],
        "$" + gift["amount"],
        gift["method"].lower(),
        "Stewardship",
    ]
    if any(s.lower() not in page.lower() for s in expected):
        raise ValueError(
            "The Wednesday descriptive transcript is missing worked source evidence"
        )
    if any(i not in caption_text for i in (donor["constituent_id"], gift["gift_id"])):
        raise ValueError(
            "The records used in the Wednesday decision must be named in its narration"
        )
    if "G-51986" in page or "G-51986" in caption_text:
        raise ValueError(
            "The public-practice answer is disclosed inside the worked film"
        )


def check_proposal(page: str) -> None:
    """Confirm the displayed quotation actually appears in the kit proposal."""
    proposal = ROOT / "kit/Fernway_HumanityAI_Draft_Proposal.docx"
    with zipfile.ZipFile(proposal) as doc:
        xml = ET.fromstring(doc.read("word/document.xml"))
    namespace = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
    paragraphs = [
        "".join(s.text or "" for s in p.findall(".//w:t", namespace))
        for p in xml.findall(".//w:p", namespace)
    ]
    excerpt = "Fernway's research team will then design the review protocols"
    if not any(excerpt in p for p in paragraphs) or excerpt not in page:
        raise ValueError("The Q23 quotation differs from the proposal")
    for detail in (
        "Vision for Community Leadership",
        "second published heading",
        "Riverside Learning Fund",
    ):
        if detail not in page:
            raise ValueError("Proposal source context missing: " + detail)


def check_counter(page: str) -> None:
    """Run the packaged counting tool on the two examples shown in Lab 3."""
    with tempfile.TemporaryDirectory() as temporary:
        script = Path(temporary) / "word_count.py"
        with zipfile.ZipFile(ROOT / "kit/grant-editor.zip") as package:
            script.write_bytes(package.read("grant-editor/scripts/word_count.py"))
        for file, status, marker in (
            ("05d-question.txt", 1, "OVER by 1"),
            ("05d-unlabelled.txt", 2, "UNABLE TO ASSESS"),
        ):
            result = subprocess.run(
                [
                    sys.executable,
                    "-I",
                    str(script),
                    str(ROOT / "videos/examples" / file),
                    "--limit",
                    "Q21=4",
                ],
                capture_output=True,
                text=True,
                check=False,
            )
            if result.returncode != status or marker not in result.stdout:
                raise ValueError(
                    "The course checker differs from its worked specimen: " + file
                )
    if "UNABLE TO ASSESS" not in page:
        raise ValueError(
            "The missing-input outcome is absent from the accessible transcript"
        )


def verify(ident: str) -> None:
    """Decode and inspect the two media streams, caption sequence and descriptive route."""
    folder = ROOT / ("trailer" if ident == "trailer" else "videos")
    stem = "fernway-practice-trailer" if ident == "trailer" else f"section-{ident}"
    movie = folder / (stem + ".mp4")
    details = json.loads(
        subprocess.check_output(
            [
                "ffprobe",
                "-v",
                "error",
                "-show_entries",
                "format=duration:stream=codec_type,codec_name,duration,width,height",
                "-of",
                "json",
                str(movie),
            ]
        )
    )
    video = next(s for s in details["streams"] if s["codec_type"] == "video")
    audio = next(s for s in details["streams"] if s["codec_type"] == "audio")
    runtime = float(details["format"]["duration"])
    if (video["width"], video["height"], video["codec_name"], audio["codec_name"]) != (
        1280,
        720,
        "h264",
        "aac",
    ):
        raise ValueError(f"{ident}: unexpected format")
    if abs(float(video["duration"]) - float(audio["duration"])) > 0.14:
        raise ValueError(f"{ident}: stream durations differ")
    if ident == "05e" and not 75 <= runtime <= 85:
        raise ValueError("Wednesday should take about 80 seconds")
    # Decode both streams and verify speech really survived the mix.
    completed = subprocess.run(
        [
            "ffmpeg",
            "-hide_banner",
            "-nostats",
            "-i",
            str(movie),
            "-map",
            "0:v:0",
            "-map",
            "0:a:0",
            "-af",
            "volumedetect",
            "-f",
            "null",
            "-",
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    volume = re.search(r"mean_volume:\s*([-\d.]+) dB", completed.stderr)
    if not volume or float(volume.group(1)) < -38:
        raise ValueError(f"{ident}: missing or very quiet audio")
    source = (folder / (stem + ".vtt")).read_text().strip()
    blocks = re.split(r"\n\s*\n", source)
    if blocks.pop(0) != "WEBVTT":
        raise ValueError(f"{ident}: invalid caption header")
    end = 0
    for ordinal, block in enumerate(blocks, 1):
        lines = block.splitlines()
        if len(lines) < 3 or int(lines[0]) != ordinal or not TIMING.fullmatch(lines[1]):
            raise ValueError(f"{ident}: malformed cue {ordinal}")
        start, finish = map(seconds, lines[1].split(" --> "))
        if (
            start < end
            or finish <= start
            or finish > min(float(video["duration"]), runtime) + 0.005
        ):
            raise ValueError(f"{ident}: invalid bounds at cue {ordinal}")
        end = finish
    transcript = (folder if ident == "trailer" else folder / "transcripts") / (
        stem + ".html"
    )
    content = PageText()
    content.feed(transcript.read_text())
    if not content.has_unloaded_player or not content.has_default_captions:
        raise ValueError(f"{ident}: the text route needs an optional captioned player")
    episode = json.loads((ROOT / "videos/production/lessons.json").read_text())[ident]
    course = "../index.html" if ident == "trailer" else "../../index.html"
    expected_routes = [course + "#" + episode["course_anchor"], episode["practice"][1]]
    if any(link not in content.hrefs for link in expected_routes):
        raise ValueError(f"{ident}: missing course return or practice link")
    text = " ".join(content.fragments)
    for url in content.hrefs:
        linked = urlsplit(url)
        if linked.scheme or not linked.path:
            continue
        target = (transcript.parent / unquote(linked.path)).resolve()
        if not target.is_relative_to(ROOT) or not target.is_file():
            raise ValueError(f"{ident}: broken transcript link {url}")
        if (
            target == ROOT / "practice/desks.html"
            and f'id="{linked.fragment}"' not in target.read_text()
        ):
            raise ValueError(f"{ident}: missing practice desk {url}")
        if linked.fragment.startswith("t=") and float(linked.fragment[2:]) >= runtime:
            raise ValueError(f"{ident}: source link seeks past end of movie")
    if ident == "05e":
        check_donor(text, source)
    if ident == "05c":
        check_proposal(text)
    if ident == "05d":
        check_counter(text)
    cue_text = " ".join(" ".join(b.splitlines()[2:]) for b in blocks)
    spoken_words = " ".join(cue_text.split())
    for phrase in (
        "the attack stops working",
        "community is informed and consulted",
        "two thousand five hundred dollars in stock",
    ):
        if phrase in spoken_words.lower():
            raise ValueError(f"{ident}: stale or unsupported statement remains")
    if not (folder / (stem + ".jpg")).stat().st_size:
        raise ValueError(f"{ident}: empty poster")
    print(
        f"{ident}: {runtime:.2f}s, {len(blocks)} ordered captions, {volume.group(1)} dB mean, transcript links OK"
    )


def main() -> None:
    """Verify all listed course films and the optional short trailer by default."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("episodes", nargs="*")
    ids = parser.parse_args().episodes or json.loads(
        (ROOT / "videos/manifest.json").read_text()
    ) + ["trailer"]
    for ident in ids:
        verify(ident)


if __name__ == "__main__":
    main()
