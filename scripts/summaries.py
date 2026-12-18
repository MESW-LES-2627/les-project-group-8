"""Fail when a document of the current iteration does not open with `## Summary`, or its summary breaks the bullet form:
only bullets and blank lines, a link in each bullet, 1 to 4 bullets, at most 50 words (docs/writing.md).

The current iteration is the highest docs/iterations/N/. Checked: its deliverables (iNN.dNNN-*.md), the living
documents, and every .md its CLAIM.md links on the iter-N tag, except an earlier iteration's frozen documents.

    python3 scripts/summaries.py [repo root]
"""

import re
import sys
from pathlib import Path

LIVING = ["docs/vision.md", "docs/mvp.md", "docs/testing.md", "docs/data-model.md", "docs/pipeline.md"]

# Only blank lines between the `#` title and `## Summary`.
OPENS_WITH_SUMMARY = re.compile(r"# .*\n(\s*\n)*## Summary\n")

LINK = re.compile(r"\[([^\]]+)\]\([^)\s]+\)")


def documents(root):
    iterations = root / "docs/iterations"
    n = max(int(d.name) for d in iterations.iterdir() if d.is_dir() and d.name.isdigit())
    here = f"docs/iterations/{n}/"
    paths = set(LIVING) | {here + p.name for p in (root / here).glob(f"i{n:02d}.d[0-9][0-9][0-9]-*.md")}
    claim = root / here / "CLAIM.md"
    if claim.exists():
        for path in re.findall(rf"/blob/iter-{n}/([^)#?\s]+\.md)", claim.read_text()):
            # An earlier iteration's documents are frozen and not this iteration's deliverables.
            if not re.match(r"docs/iterations/\d+/", path) or path.startswith(here):
                paths.add(path)
    return sorted(paths)


def missing(root):
    # A linked file that does not exist has no summary either.
    return [p for p in documents(root) if not ((root / p).is_file() and OPENS_WITH_SUMMARY.match((root / p).read_text()))]


def summary_lines(text):
    # The Summary section: from `## Summary` to the next `##` heading.
    section = text.split("\n## Summary\n", 1)[1]
    return re.split(r"^## ", section, maxsplit=1, flags=re.M)[0].splitlines()


def rules_broken(lines):
    if any(line.strip() and not line.startswith("- ") for line in lines):
        yield "the summary holds only bullets and blank lines"
    bullets = [line for line in lines if line.startswith("- ")]
    if not all(LINK.search(bullet) for bullet in bullets):
        yield "each bullet has a link"
    if not 1 <= len(bullets) <= 4:
        yield "the summary has 1 to 4 bullets"
    # A link counts as its text; the bullet marker is not a word.
    if sum(len(LINK.sub(r"\1", bullet[2:]).split()) for bullet in bullets) > 50:
        yield "the summary has at most 50 words; link text counts, URLs do not"


def broken(root):
    """`path: rule` for each shape rule a summary breaks; documents without a summary are `missing`'s."""
    lacking = set(missing(root))
    return [
        f"{path}: {rule} (docs/writing.md)"
        for path in documents(root) if path not in lacking
        for rule in rules_broken(summary_lines((root / path).read_text()))
    ]


if __name__ == "__main__":
    root = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent)
    bad = missing(root)
    for path in bad:
        print(f"{path}: missing, or the first `##` section after the title must be `## Summary` (docs/writing.md)")
    shape = broken(root)
    for failure in shape:
        print(failure)
    sys.exit(1 if bad or shape else 0)
