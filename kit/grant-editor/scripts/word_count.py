"""Count labeled proposal answers. Exit 0 for a completed check, 1 for over, 2 for unable to assess."""

import argparse
import re
import sys
import zipfile
from collections.abc import Iterator
from pathlib import Path
from xml.etree import ElementTree

LABEL = re.compile(r"^(Q\d+[a-z]?)(?:[.:)](?:\s|$)|$)", re.IGNORECASE)
LIMIT = re.compile(r"(Q\d+[a-z]?)=([1-9]\d*)", re.IGNORECASE)
SECTION_END = re.compile(
    r"^(Supplementary(?:\s+materials?(?:\s+for\s+the\s+finalist\s+phase)?)?|Work plan|Measurement plan|Budget(?: and budget narrative)?|References)(?:\s*[:–—-].*|\s*\(.*\))?$",
    re.IGNORECASE,
)
WORD_LIMIT = re.compile(r"^MAX\s+[\d,]+\s+WORDS\.?$", re.IGNORECASE)
WORD_NAMESPACE = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"


def question_id(raw: str) -> str:
    """Normalize a question ID without changing its numeric portion."""
    return "Q" + raw[1:].lower()


def paragraphs(path: Path) -> Iterator[str]:
    """Yield visible paragraph text in document order, or one text line per paragraph."""
    if path.suffix.lower() == ".docx":
        with zipfile.ZipFile(path) as doc:
            root = ElementTree.fromstring(doc.read("word/document.xml"))
        for paragraph in root.iter(WORD_NAMESPACE + "p"):
            yield "".join(
                text.text or "" for text in paragraph.iter(WORD_NAMESPACE + "t")
            ).strip()
        return
    if path.suffix.lower() not in {".md", ".txt"}:
        raise ValueError("expected a .docx, .md or .txt proposal")
    yield from path.read_text(encoding="utf-8-sig").splitlines()


def counts_for(path: Path) -> dict[str, int]:
    """Count whitespace-delimited answer words between question or annex headings."""
    counts: dict[str, int] = {}
    current = None
    for line in paragraphs(path):
        text = re.sub(r"^#{1,6}\s+", "", line.strip())
        label = LABEL.match(text)
        if label:
            current = question_id(label.group(1))
            if current in counts:
                raise ValueError(f"duplicate heading {current}")
            counts[current] = 0
        elif SECTION_END.fullmatch(text):
            current = None
        elif current and text and not WORD_LIMIT.fullmatch(text):
            counts[current] += len(text.split())
    return counts


def main() -> int:
    """Check the requested questions and report missing, empty or over-limit answers."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("file", type=Path)
    parser.add_argument(
        "--limit",
        action="append",
        default=[],
        help="Expected question and limit, e.g. Q21=200",
    )
    args = parser.parse_args()
    limits: dict[str, int] = {}
    for raw in args.limit:
        match = LIMIT.fullmatch(raw.strip())
        if not match:
            parser.error(
                f"invalid limit {raw!r}; use a question ID and a positive integer, e.g. Q21=200"
            )
        key = question_id(match.group(1))
        if key in limits:
            parser.error(f"duplicate limit for {key}")
        limits[key] = int(match.group(2))
    try:
        counts = counts_for(args.file)
    except (
        OSError,
        ValueError,
        KeyError,
        zipfile.BadZipFile,
        ElementTree.ParseError,
    ) as error:
        print(f"Unable to assess: {error}", file=sys.stderr)
        return 2
    if not counts and not limits:
        print("Unable to assess: no labeled question headings found.", file=sys.stderr)
        return 2

    result = 0
    print(f"{'Section':<8}{'Words':>7}{'Limit':>7}  Status")
    for key in dict.fromkeys([*counts, *limits]):
        count = counts.get(key)
        limit = limits.get(key)
        if count is None or count == 0:
            status = "UNABLE TO ASSESS: " + (
                "missing heading" if count is None else "empty answer"
            )
            result = 2
        elif limit is not None and count > limit:
            status = f"OVER by {count - limit}"
            result = max(result, 1)
        else:
            status = "ok" if limit is not None else "count only"
        words = "—" if count is None else str(count)
        print(f"{key:<8}{words:>7}{limit or ''!s:>7}  {status}")
    return result


if __name__ == "__main__":
    sys.exit(main())
