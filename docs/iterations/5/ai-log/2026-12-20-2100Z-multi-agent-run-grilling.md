# Grill which technical tasks a multi-agent run can do, and how its pull requests merge in any order

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.5), `grill-with-docs` skill, `gh`, git.
- **Outcome:** The [multi-agent run grilling record](../../../assets/iterations/5/grilling-multi-agent-run.md) and [ADR 0019](../../../adr/0019-shared-registries-are-one-file-per-entry.md).
- **Delegated:** A sub-agent mapped the open issues: readiness, likely files, conflicts, open pull requests, the US47 stack and the iteration 4 close tickets. The AI checked parent issues, coverage config, seeding code, CI worker count and the most-changed files in git history. It ran six rounds of questions with recommended answers, and wrote the ADR and the record.
- **What we decided ourselves, and why:** Alef asked three times for something better than the AI's proposal. First, he asked for an architecture where parallel tasks don't edit the same files, in place of waves scheduled around shared files; this became ADR 0019. Second, for something better than a hand-kept exclusions list, which turned out to be unnecessary. Third, for something better than predicted "Touches" lists, which became `git merge-tree` on the finished pull requests. He also ruled that run tickets can't be part of a user story, and that refined tickets join later waves of the same run.
- **Where it was wrong:** The AI's first plan kept the conflicts and scheduled around them. It first proposed per-ticket file lists that guess conflicts before code exists. Both are replaced in the [record](../../../assets/iterations/5/grilling-multi-agent-run.md).
- **How we checked:** Facts came from `gh`, `git log` and the repo's config files. Alef answered every question and confirmed the design. The speed claim for split showcase files (Q19) was not measured.

## Revision after the review of #737 (2026-12-21)

- **Outcome:** The record's [revision section](../../../assets/iterations/5/grilling-multi-agent-run.md) and an updated [ADR 0019](../../../adr/0019-shared-registries-are-one-file-per-entry.md), answering the review on [#737](https://github.com/MESW-LES-2627/les-project-group-8/pull/737).
- **Delegated:** The AI checked each review point against `staging` and GitHub, ran three rounds of questions, revised the documents, and drafted and posted the reply.
- **What we decided ourselves, and why:** Alef kept the stories split, which the AI proposed dropping, because the design is sound even though no ticket in the run needs it. Alef also limited the summary rule to graded documents instead of adding summaries here.
- **Where it was wrong:** The AI's first gate for the showcase split was an empty screenshot diff, which passes whatever changes, because the workflow captures the base with the pull request's specs. It also said #548 needed no order. Both are corrected in the record (R3, R5).
- **How we checked:** `screenshots.yml`, `playwright.config.ts` and `screens.showcase.ts` on `staging`, the board history of #296, and the step times of one Screenshots run.
