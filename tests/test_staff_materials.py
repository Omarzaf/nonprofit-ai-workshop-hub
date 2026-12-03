"""Check the two distributed grant checkers and the facilitator's assessment packet."""

import csv
import io
import subprocess
import sys
from pathlib import Path
from zipfile import ZipFile

import pytest

ROOT = Path(__file__).resolve().parents[1]
KIT = ROOT / "kit"
LIMITS = [
    "--limit",
    "Q20a=50",
    "--limit",
    "Q21=200",
    "--limit",
    "Q22=200",
    "--limit",
    "Q23=150",
    "--limit",
    "Q24=200",
]


def check(script: Path, path: Path) -> subprocess.CompletedProcess[str]:
    """Run the checker exactly as the grant instructions prescribe."""
    return subprocess.run(
        [sys.executable, str(script), str(path), *LIMITS],
        capture_output=True,
        text=True,
        check=False,
    )


def test_checker_as_downloaded(tmp_path: Path) -> None:
    """The course ZIP, individual ZIP and editable script must agree on success and failure."""
    with ZipFile(KIT / "Fernway_Sample_Nonprofit_Kit.zip") as kit:
        assert kit.testzip() is None
        for name in kit.namelist():
            assert kit.read(name) == (KIT / name).read_bytes()
        with ZipFile(io.BytesIO(kit.read("grant-editor.zip"))) as packaged:
            name = "grant-editor/scripts/word_count.py"
            assert packaged.read(name) == (KIT / name).read_bytes()
            checker = tmp_path / "word_count.py"
            checker.write_bytes(packaged.read(name))
    actual = check(checker, KIT / "Fernway_HumanityAI_Draft_Proposal.docx")
    assert actual.returncode == 1
    rows = [row.split() for row in actual.stdout.splitlines() if row.startswith("Q")]
    assert [row[:2] for row in rows] == [
        ["Q20a", "16"],
        ["Q21", "270"],
        ["Q22", "163"],
        ["Q23", "117"],
        ["Q24", "162"],
    ]
    assert "OVER by 70" in actual.stdout
    path = tmp_path / "proposal.md"
    for content, expected, message in [
        ("Welcome\nBudget\nNext meeting", 2, "missing heading"),
        ("Q21. Problem\nQ22. Approach\nSome content", 2, "empty answer"),
        ("Q21. Problem\nSome words\nQ21. Again", 2, "duplicate heading"),
        ("\n".join(f"Q{i}. Question\nAn answer." for i in range(21, 25)), 2, "Q20a"),
        (
            "Q20a. Models\nOne model.\n"
            + "\n".join(f"Q{i}. Question\nAn answer." for i in range(21, 25)),
            0,
            "ok",
        ),
    ]:
        path.write_text(content, encoding="utf-8")
        result = check(checker, path)
        assert result.returncode == expected
        assert message in result.stdout + result.stderr


@pytest.mark.parametrize("participants", [8, 9, 10])
def test_new_pilot_records(tmp_path: Path, participants: int) -> None:
    """Every participant gets a rotated baseline and three fresh decision types at follow-up."""
    packet = tmp_path / "cohort"
    subprocess.run(
        [
            sys.executable,
            str(ROOT / "scripts/make_pilot_packet.py"),
            str(packet),
            "--participants",
            str(participants),
        ],
        check=True,
    )
    with (packet / "scoring.csv").open(newline="", encoding="utf-8") as stream:
        rows = list(csv.DictReader(stream))
    assert len(rows) == 4 * participants
    assert len({r["constituent"] for r in rows}) == len(rows)
    key = (packet / "key.html").read_text()
    for number in range(1, participants + 1):
        code = f"P{number:02}"
        group = [r for r in rows if r["participant"] == code]
        assert len([r for r in group if r["visit"] == "baseline"]) == 1
        assert {r["case_type"] for r in group if r["visit"] == "week-one"} == {
            "recent",
            "clean",
            "unresolved",
        }
        for row in group:
            sheet = (packet / f"{code}-{row['visit']}.html").read_text()
            assert row["constituent"] in sheet and row["constituent"] in key
            assert "key.html" not in sheet
            assert not row["response_status"]
