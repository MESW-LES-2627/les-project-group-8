import tempfile
import unittest
from pathlib import Path

from summaries import LIVING, broken, missing

SUMMARY = "# Title\n\n## Summary\n\n- [Detail](#detail): what it explains.\n\n## Detail\n"
NO_SUMMARY = "# Title\n\nWhat it is.\n\n## Detail\n"
BLOB = "https://github.com/o/r/blob"


class Missing(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        for path in LIVING:
            self.write(path, SUMMARY)

    def write(self, path, text):
        (self.root / path).parent.mkdir(parents=True, exist_ok=True)
        (self.root / path).write_text(text)

    def test_deliverables_that_open_with_a_summary_pass(self):
        self.write("docs/iterations/3/i03.d009-retrospective.md", NO_SUMMARY)
        self.write("docs/iterations/4/i04.d008-iteration-backlog.md", SUMMARY)
        self.write("docs/iterations/4/CLAIM.md", f"[b]({BLOB}/iter-4/docs/iterations/4/i04.d008-iteration-backlog.md)\n")
        self.assertEqual(missing(self.root), [])

    def test_a_deliverable_of_the_highest_iteration_without_a_summary_fails(self):
        self.write("docs/iterations/4/i04.d008-iteration-backlog.md", SUMMARY)
        self.write("docs/iterations/10/i10.d009-retrospective.md", NO_SUMMARY)
        self.assertEqual(missing(self.root), ["docs/iterations/10/i10.d009-retrospective.md"])

    def test_text_between_the_title_and_the_summary_fails(self):
        self.write("docs/iterations/4/i04.d008-iteration-backlog.md", SUMMARY)
        self.write(LIVING[0], "# Title\n\nIntro.\n\n## Summary\n")
        self.assertEqual(missing(self.root), [LIVING[0]])

    def test_an_iteration_with_no_claim_yet_checks_its_deliverables_and_the_living_documents(self):
        self.write("docs/iterations/5/i05.d008-iteration-backlog.md", SUMMARY)
        self.write(LIVING[-1], NO_SUMMARY)
        self.assertEqual(missing(self.root), [LIVING[-1]])

    def test_the_claim_adds_this_iterations_linked_documents_but_not_frozen_earlier_ones(self):
        self.write("docs/iterations/3/i03.d009-retrospective.md", NO_SUMMARY)
        self.write("docs/extra.md", NO_SUMMARY)
        self.write("docs/iterations/4/CLAIM.md", (
            f"[old]({BLOB}/iter-4/docs/iterations/3/i03.d009-retrospective.md#do-differently)\n"
            f"[extra]({BLOB}/iter-4/docs/extra.md)\n"
            f"[api]({BLOB}/iter-4/docs/openapi.yaml)\n"
            f"[gone]({BLOB}/iter-4/docs/gone.md)\n"
        ))
        self.assertEqual(missing(self.root), ["docs/extra.md", "docs/gone.md"])


def doc(summary):
    return f"# Title\n\n## Summary\n\n{summary}\n## Detail\n\nText.\n"


class Broken(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        for path in LIVING:
            (self.root / path).parent.mkdir(parents=True, exist_ok=True)
            (self.root / path).write_text(SUMMARY)
        (self.root / "docs/iterations/4").mkdir(parents=True)

    def check(self, summary):
        (self.root / LIVING[0]).write_text(doc(summary))
        return broken(self.root)

    def test_a_summary_of_linked_bullets_passes(self):
        two = "- [Goals](#goals): what we aim for.\n\n- [Risks](risks.md): what can go wrong.\n"
        self.assertEqual(self.check(two), [])

    def test_anything_but_bullets_and_blank_lines_fails(self):
        self.assertEqual(
            self.check("What it is.\n\n- [Goals](#goals): what we aim for.\n"),
            [f"{LIVING[0]}: the summary holds only bullets and blank lines (docs/writing.md)"],
        )

    def test_a_bullet_without_a_link_fails(self):
        self.assertEqual(
            self.check("- [Goals](#goals): what we aim for.\n- Risks: what can go wrong.\n"),
            [f"{LIVING[0]}: each bullet has a link (docs/writing.md)"],
        )

    def test_four_bullets_pass_and_five_fail(self):
        four = "".join(f"- [Part {n}](#part-{n}): one part.\n" for n in range(4))
        self.assertEqual(self.check(four), [])
        self.assertEqual(
            self.check(four + "- [Part 4](#part-4): one part.\n"),
            [f"{LIVING[0]}: the summary has 1 to 4 bullets (docs/writing.md)"],
        )

    def test_an_empty_summary_fails(self):
        self.assertEqual(self.check(""), [f"{LIVING[0]}: the summary has 1 to 4 bullets (docs/writing.md)"])

    def test_fifty_words_pass_and_fifty_one_fail_counting_link_text(self):
        # Link text is 2 words; the bullet marker is not a word.
        fifty = "- [Link text](#link-text): " + " ".join(["word"] * 48) + "\n"
        self.assertEqual(self.check(fifty), [])
        self.assertEqual(
            self.check(fifty.replace("word", "two words", 1)),
            [f"{LIVING[0]}: the summary has at most 50 words; link text counts, URLs do not (docs/writing.md)"],
        )

    def test_a_long_url_does_not_count_toward_the_fifty_words(self):
        url = f"{BLOB}/iter-4/docs/" + "/".join(["a-very-long-path segment"] * 20) + ".md"
        self.assertEqual(self.check(f"- [Link text]({url.replace(' ', '-')}): " + " ".join(["word"] * 48) + "\n"), [])


if __name__ == "__main__":
    unittest.main()
