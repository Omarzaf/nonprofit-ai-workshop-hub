"""Package the editable grant checker and the downloadable staff practice kit."""

from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

KIT = Path(__file__).resolve().parents[1] / "kit"
GRANT = KIT / "grant-editor.zip"
BUNDLE = KIT / "Fernway_Sample_Nonprofit_Kit.zip"
FILES = (
    "AI_Use_Policy_Starter.docx",
    "Fernway_HumanityAI_Draft_Proposal.docx",
    "README.md",
    "fernway_donors_export_2026-11-03.csv",
    "fernway_gifts_export_2026-11-03.csv",
    "grant-editor.zip",
    "nsf_science_of_science_awards.csv",
    "nsf-search-practice.csv",
    "sosdci_linkedin_analytics_SYNTHETIC_2026-01-01_2026-10-31.xlsx",
    "staff-pilot-brief.md",
)


def package_kit() -> None:
    """Build both ZIPs from explicit inputs so the two download routes deliver the same files."""
    with ZipFile(GRANT.with_suffix(".tmp"), "w", ZIP_DEFLATED) as archive:
        for path in sorted((KIT / "grant-editor").rglob("*")):
            if path.is_file() and path.suffix in {".md", ".py"}:
                archive.write(path, path.relative_to(KIT))
    GRANT.with_suffix(".tmp").replace(GRANT)
    with ZipFile(BUNDLE.with_suffix(".tmp"), "w", ZIP_DEFLATED) as archive:
        for name in FILES:
            archive.write(KIT / name, name)
    BUNDLE.with_suffix(".tmp").replace(BUNDLE)


if __name__ == "__main__":
    package_kit()
