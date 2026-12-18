# Grill posting the iteration 4 board screenshots into a generated board history

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.5), `grill-with-docs` skill, `gh`, git.
- **Outcome:** The [board history grilling record](../../../assets/iterations/4/grilling-board-history.md): final board screenshots plus a CI-generated board history in place of an initial screenshot, for [issue #675](https://github.com/MESW-LES-2627/les-project-group-8/issues/675).
- **Delegated:** Found the screenshot precedent from iterations 1 and 3, the claim placeholders, and the retrospective rows on `staging`. Read issue #675 and the GitHub timelines of the stories, and found that the "initial" images had been restaged on 2026-12-18. Found that GraphQL timeline events record every status change on the board, and when each story joined it. Ran three rounds of questions with recommended answers, and wrote the record.
- **What we decided ourselves, and why:** Alef proposed replacing manual screenshots with a script run in CI that rebuilds the board from GitHub's events, so the evidence can't be staged. He also chose a table with both per-item rows and a status column at one time T.
- **Where it was wrong:** The AI first proposed committing the restaged images labelled as a reconstruction. It also said the initial Technical work state was "gone", when only a picture of it is gone and its data is in the timelines. Both are corrected in the same [grilling record](../../../assets/iterations/4/grilling-board-history.md).
- **How we checked:** Each fact was checked against `gh api` timeline output. Alef answered every question and confirmed the design.
