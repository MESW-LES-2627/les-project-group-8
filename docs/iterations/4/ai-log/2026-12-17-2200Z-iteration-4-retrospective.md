# Fill the iteration 4 retrospective

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.5), `implement`, `code-review` and `pr` skills, run as a sub-agent of an orchestrating Claude Code session in T3 Code; `gh` CLI.
- **Outcome:** the [iteration 4 retrospective](../i04.d009-retrospective.md) filled for [#674](https://github.com/MESW-LES-2627/les-project-group-8/issues/674): outcomes for I3-DD1–I3-DD4, four went-well bullets, I4-DD1 and I4-DD2, three puzzles, the next action and the Summary.
- **Delegated:** The AI read the Iteration 4 board (assignees, `Estimate`, status), the blocked-by links of every board issue, the pull requests merged since `iter-3` with their review decisions, the `staging and main` ruleset and the AI-log entries, and drafted every row from those figures.
- **Where it was wrong:** It first counted "70 pull requests into `staging` or `main`" behind a search link that shows only `staging`; the sentence now gives 67 into `staging` and 3 into `main` separately.
- **Notes:** I4-DD3 is a placeholder row for teammates' own problems, which the repository, issues and logs cannot supply; the site's parser skips it until it is filled. The owners and the I4-DD1 rule are a draft for the team to confirm at the review. Figures are as of 2026-12-17 and read against `staging`, since `iter-4` is not tagged yet.
- **How we checked:** `site/src/lib/retro.test.ts` and `summaries.test.ts` pass, and `retroChain` over the real iteration 3 and 4 files reads I3-DD1 `Not done`, I3-DD2 `Done`, I3-DD3 `Partly`, I3-DD4 `Done`, and I4-DD2 carrying I3-DD1 and I3-DD3.
