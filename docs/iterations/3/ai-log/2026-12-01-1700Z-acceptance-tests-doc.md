# Acceptance tests split into their own document

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.5), with Matt Pocock's `implement` and `code-review` skills.
- **Outcome:** [#243](https://github.com/MESW-LES-2627/les-project-group-8/issues/243): [`i03.d011-acceptance-tests.md`](../i03.d011-acceptance-tests.md) holds a per-story summary (issue, criteria anchor, ACs, pytest and Playwright tests, CI job), the AC-to-test map moved from [`i03.d004-testing.md`](../i03.d004-testing.md), and the story GIF gallery as supplementary evidence.
- **Delegated:** Read the ticket and §5 of the [grilling record](../../../assets/iterations/3/grilling-professor-feedback.md); wrote d011; cut d004's acceptance sections down to a pointer that keeps the `#acceptance-tests` anchor; repointed `i03.d003-user-stories.md`. Rebased the branch onto `staging`, since its parent #248 had already merged.
- **Where it was wrong:** The first commit moved the acceptance-test rules (Given / When / Then, test through HTTP, library behaviour untested) out of d004, though the ticket keeps the policy there; the spec review caught it, and [1db5e97](https://github.com/MESW-LES-2627/les-project-group-8/commit/1db5e97) moved them back. While moving the map it found that `test_us15_reveal_picks.py`, `test_us17_resolve_bet.py` and `test_us22_leaderboard.py` had no rows, and that the test tree was stale; it added the rows and refreshed the tree.
- **How we checked:** `lychee --offline --include-fragments` over every Markdown file (0 errors), with a probe confirming it rejects a bad anchor into d003; a two-axis `code-review` (standards, spec).
- **Notes:** The map still has no rows for US1's 1.2–1.6 or for US6, US7 and US9; d011 says so instead of filing issues.
