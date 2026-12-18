import tempfile
import unittest
from pathlib import Path

from summaries import LIVING, missing

SUMMARY = "# Title\n\n## Summary\n\nWhat it is.\n\n## Detail\n"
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


if __name__ == "__main__":
    unittest.main()
