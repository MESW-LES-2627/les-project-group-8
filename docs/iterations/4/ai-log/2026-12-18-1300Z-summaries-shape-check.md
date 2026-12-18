# The summaries check enforces the short summary shape

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.5), `implement`, `tdd` and `code-review` skills.
- **Outcome:** [`scripts/summaries.py`](../../../../scripts/summaries.py) now fails when a summary holds anything but bullets, has a bullet without a link, has other than 1 to 4 bullets, or has more than 50 words, for [#709](https://github.com/MESW-LES-2627/les-project-group-8/issues/709).
- **Delegated:** The AI wrote the tests one rule at a time, then the check, then updated `docs/writing.md` and the traceability workflow comments. Two review sub-agents checked the change against the repo's standards and the issue.
- **How we checked:** `scripts/test_summaries.py` (12 tests), the check on this branch (passes) and on `origin/staging` docs (fails until the #707 and #708 rewrites land).
- **Notes:** Links with a title, link text holding `]`, reference-style links and autolinks fail the "each bullet has a link" rule. The documented form is `[target](link)`, so they were left unsupported.
