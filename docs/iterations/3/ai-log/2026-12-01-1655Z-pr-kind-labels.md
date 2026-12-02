# Workflow that sets a kind label on every PR

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.5), `implement` and `code-review` skills from Matt Pocock's Skills For Real Engineers.
- **Outcome:** [`pr-labels.yml`](../../../../.github/workflows/pr-labels.yml), [`docs/agents/pr-labels.md`](../../../agents/pr-labels.md) and the labels `ci`, `test`, `refactor`, `release` and `do-not-merge`, for [#263](https://github.com/MESW-LES-2627/les-project-group-8/issues/263).
- **Delegated:** writing the workflow, the standard and its `AGENTS.md` pointer, the `pipeline.md` row, creating the five labels, and a two-axis review by sub-agents.
- **Where it was wrong:** the first draft forgot the `pipeline.md` row and stayed silent when a prefix changed to one with no kind, such as `chore:`. The review caught both, and they were fixed before the commit.
- **How we checked:** the step's script ran locally against a stubbed `gh` for each case in the acceptance criteria. Not yet run on GitHub: the PR's own run is the first live check.
- **Notes:** "CI probes and do-not-merge demos" are detected by "do not merge" in the title, as every past probe PR has it.
