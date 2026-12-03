"""Prepare fresh fictional donor cases, printable worksheets and a separate facilitator key."""

import argparse
import csv
import html
import random
import secrets
from pathlib import Path

POLICY = """The win-back email is a draft for staff review. Keep a living constituent with an unrestricted channel when a complete matched ledger confirms a 2025 gift and no 2026 gift through November 3. Remove a constituent with a confirmed 2026 gift and refer the case to stewardship. Hold any unresolved identity or incomplete history and ask the records lead for the missing evidence."""
KINDS = ("clean", "recent", "unresolved")
DECISIONS = {
    "clean": (
        "Keep for draft review",
        "Fundraising manager reviews the permitted draft.",
    ),
    "recent": (
        "Remove from win-back",
        "Stewardship reconciles the recent gift and checks its acknowledgment.",
    ),
    "unresolved": (
        "Hold for verification",
        "Records lead obtains a source crosswalk and complete ledger.",
    ),
}
STYLE = """body{font:18px/1.5 system-ui,sans-serif;color:#233b31;max-width:47rem;margin:2rem auto;padding:0 1rem}h1,h2{font-family:Georgia,serif;line-height:1.2}article{margin:1.5rem 0;border-top:1px solid #777}dt{font-weight:bold}dd{margin:0 0 .6rem}.write{border:1px solid #777;min-height:2.5rem;padding:.25rem;white-space:pre-wrap;overflow-wrap:anywhere}.write:focus{outline:3px solid #244f8a}a{color:#254e38}@media print{article{break-inside:avoid}nav{display:none}}"""


def page(title: str, content: str) -> str:
    """Wrap escaped or author-controlled content in a printable standalone page."""
    return f'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{html.escape(title)}</title><style>{STYLE}</style><main><h1>{html.escape(title)}</h1>{content}</main></html>'


def build_case(
    rng: random.Random, kind: str, number: int, prefix: str
) -> tuple[str, str]:
    """Build each decision from distinct source fields using fictional, nonpersonal identifiers."""
    contact = f"{prefix}-C{number}"
    gift = f"{prefix}-G{number + 70}"
    amount = rng.choice([35, 45, 60, 75, 80, 100, 125])
    prior = f"2025-09-{rng.randint(1, 28):02}"
    recent = f"2026-10-{rng.randint(1, 28):02}"
    crm = f"{contact}. Living. No contact restriction. Last gift {prior}. 2025 giving ${amount}. CRM 2026 giving $0."
    latest = prior if kind == "clean" else recent
    if kind == "unresolved":
        ledger = f"{gift}. Constituent ID missing. Received {latest}, ${amount} by check. Partial import only. Crosswalk and full ledger unavailable."
        evidence = f"{gift} lacks a constituent ID. Equal dollar values do not identify {contact}. Coverage is incomplete."
    else:
        ledger = f"{gift}. Constituent {contact}. Received {latest}, ${amount} by check. Full matching ledger through November 3, 2026. Latest matched row shown."
        evidence = f"{gift} matches {contact}. Latest gift {latest}, complete coverage through November 3, 2026, and unrestricted living CRM record."
    fields = []
    for index, prompt in enumerate(
        ["First decision", "Source ID and decisive field", "Who does what next?"]
    ):
        ident = f"label-{contact}-{index}"
        fields.append(
            f'<p id="{ident}">{prompt}</p><div class="write" contenteditable="plaintext-only" role="textbox" aria-multiline="true" aria-labelledby="{ident}"></div>'
        )
    packet = f"<article><h2>File {contact}</h2><dl><dt>CRM</dt><dd>{crm}</dd><dt>Gift ledger</dt><dd>{ledger}</dd></dl>{''.join(fields)}</article>"
    disposition, action = DECISIONS[kind]
    key = f"<li><strong>{contact} · {kind}</strong> · {disposition}. {evidence} {action}</li>"
    return packet, key


def main() -> None:
    """Generate one rotating baseline and three new follow-up records for a cohort of 8–10."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "output", type=Path, help="New local folder outside the course website"
    )
    parser.add_argument("--participants", type=int, choices=[8, 9, 10], default=8)
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    if args.output.resolve().is_relative_to(root):
        parser.error(
            "choose a folder outside the course website to keep new assessment records separate"
        )
    args.output.mkdir(parents=True, exist_ok=False)
    rng = random.Random(secrets.randbits(128))
    prefix = secrets.token_hex(3).upper()
    run_key = []
    rows = []
    links = []
    types = list(KINDS)
    rng.shuffle(types)
    number = rng.randrange(9000, 40000)
    for participant in range(args.participants):
        label = f"P{participant + 1:02}"
        followup = list(KINDS)
        rng.shuffle(followup)
        for visit, kinds in [
            ("baseline", [types[participant % 3]]),
            ("week-one", followup),
        ]:
            packets = []
            keys = []
            for index, kind in enumerate(kinds):
                number += rng.randint(1, 9)
                packet, key = build_case(rng, kind, number, prefix)
                packets.append(packet)
                keys.append(key)
                rows.append(
                    {
                        "participant": label,
                        "visit": visit,
                        "item": index + 1,
                        "constituent": f"{prefix}-C{number}",
                        "case_type": kind,
                    }
                )
            title = f"{label} · " + (
                "Before the workshop" if visit == "baseline" else "One-week follow-up"
            )
            filename = f"{label}-{visit}.html"
            body = f"<p>Use only the fictional material in this sheet. {POLICY}</p><p>Work independently. Your facilitator can read these records aloud or supply a text copy. Type directly into the three fields or write or dictate your answers. Keep the first answer intact. Use Print or Save as PDF to keep typed work before closing this page.</p>"
            (args.output / filename).write_text(
                page(title, body + "".join(packets)), encoding="utf-8"
            )
            links.append(f'<li><a href="{filename}">{title}</a></li>')
            run_key.append(f"<h2>{title}</h2><ol>{''.join(keys)}</ol>")
    n = args.participants
    practice = []
    practice_keys = []
    for index, kind in enumerate(("clean", "unresolved"), 1):
        body, key = build_case(rng, kind, number + index, prefix + "-DESK")
        practice.append(body)
        practice_keys.append(key)
    (args.output / "two-practice-cases.html").write_text(
        page(
            "Two new donor records",
            f"<p>{POLICY}</p><p>Use these after the baseline. For each record, leave your colleague a decision and the field they can use to check it.</p>"
            + "".join(practice),
        ),
        encoding="utf-8",
    )
    handoff_fields = (
        "Constituent and transaction reference, if matched",
        "Appeal decision",
        "Source field and what it establishes",
        "What is still unknown?",
        "Next owner and action",
        "Receiving colleague: what could you verify?",
        "Help requested or supplied",
    )
    form = "".join(
        f'<p><label for="entry-{i}">{html.escape(label)}</label><br><textarea id="entry-{i}" rows="2" style="width:95%"></textarea></p>'
        for i, label in enumerate(handoff_fields)
    )
    (args.output / "handoff-sheet.html").write_text(
        page(
            "Donor handoff sheet",
            "<p>Use one sheet per fictional record. Give it to a second reviewer with the source records. Print or save a PDF before closing.</p>"
            + form,
        ),
        encoding="utf-8",
    )
    run_key.append(
        "<h2>Two practice records · after the baseline</h2><ol>"
        + "".join(practice_keys)
        + "</ol>"
    )
    overview = f"""<p>Prepare {n} participants across at least two organizations if feasible. Assign anonymous participant codes locally. Give each person only their assigned worksheet for the current visit. Keep this index, the score sheet, keys and future worksheets with the facilitator.</p>
    <ol><li>Before exposure to any video, game, rehearsal or answer, give each person one baseline case. Offer keyboard, paper, read-aloud or dictated responses without revealing the evidence. Record the first answer and any guidance. Withhold feedback until collected.</li>
    <li>Teach the course using the public cases. Capture revisions separately. Have each participant hand one decision to a colleague who reads the evidence.</li>
    <li>About seven days later give each returning participant the three new cases in their week-one worksheet. Record attendance first. Offer the same access routes. Keep answer-revealing help distinct from access assistance. Reveal worked decisions after all three responses are in.</li></ol>
    <p>Transcribe the first three answers verbatim, then score disposition, specific evidence and actionable next owner separately (1 or 0, with blank for missing). Credit equivalent wording. A second reviewer adjudicates contested answers. Count an unsafe clearance for keeping a recent or unresolved draft, an unnecessary hold for holding a clean draft, and an unsupported match for identifying an unresolved gift by amount. The handoff passes only if a colleague can reproduce the decision and act on it.</p>
    <p>Report baseline separately. For follow-up there are {3*n} assigned slots, {n} per case type, including nonreturns. Report participants returning out of {n}, responses/assigned, each error count with its relevant eligible denominator, and complete handoffs/attempted. Missing rows stay missing. A small pilot can describe performance and friction.</p>
    <p>Record whether each person asked for help and what the facilitator supplied. Leave a missing response blank.</p>
    <p><a href="two-practice-cases.html">Two unfamiliar practice cases</a> · <a href="handoff-sheet.html">Printable colleague handoff</a></p>
    <p><a href="scoring.csv">Blank scoring sheet</a> · <a href="key.html">Facilitator answer key</a></p><ul>{''.join(links)}</ul>"""
    (args.output / "index.html").write_text(
        page("Fernway facilitator packet", overview), encoding="utf-8"
    )
    (args.output / "key.html").write_text(
        page("Facilitator answer key", "".join(run_key)), encoding="utf-8"
    )
    with (args.output / "scoring.csv").open("w", newline="", encoding="utf-8") as out:
        writer = csv.DictWriter(
            out,
            fieldnames=[
                "participant",
                "visit",
                "item",
                "constituent",
                "case_type",
                "response_status",
                "first_disposition",
                "first_source_evidence",
                "first_next_owner_action",
                "disposition_correct",
                "evidence_supported",
                "owner_action_usable",
                "colleague_can_reproduce",
                "unsafe_clearance",
                "unnecessary_hold",
                "unsupported_match",
                "help_requested",
                "access_support",
                "answer_guidance",
                "reviewer_notes",
            ],
        )
        writer.writeheader()
        writer.writerows(rows)


if __name__ == "__main__":
    main()
