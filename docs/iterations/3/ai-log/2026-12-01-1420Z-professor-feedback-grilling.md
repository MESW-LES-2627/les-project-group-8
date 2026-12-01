# Plan for acting on the professor's feedback before `iter-3`

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.5), `grill-with-docs` skill (`grilling` + `domain-modeling`).
- **Outcome:** the [grilling record](../../../assets/iterations/3/grilling-professor-feedback.md), [ADR 0007](../../../adr/0007-required-checks-filter-paths-inside-the-job.md) and the iteration 3 [initial board](../../../assets/iterations/3/initial-board.png) and [technical work](../../../assets/iterations/3/initial-technical-work.png) screenshots.
- **Delegated:** reading the claim, testing, retrospective and backlog documents, the workflows, `render.yaml`, branch protection, PR reviews, issue assignees and GitHub's docs on required checks; asking four rounds of questions with recommended answers; writing the record and the ADR.
- **What we decided ourselves, and why:** keep the path filters for efficient CI and move them inside the jobs, so the checks can be required (ADR 0007); keep the claim's table as the course template gives it; add a Puzzles heading to the retrospective; no claim template.
- **Where it was wrong:** it recommended dropping the path filters from three workflows so they could be required checks; Alef refused, and the session found job-level filtering instead (see the record, round 1 Q6). It called the `changes` job's 10–15 s "almost none"; Alef pointed out that is a lot next to a 30 s backend run (round 3).
- **How we checked:** Alef answered every question; the AI checked GitHub's troubleshooting page for required status checks before recommending job-level filtering.
