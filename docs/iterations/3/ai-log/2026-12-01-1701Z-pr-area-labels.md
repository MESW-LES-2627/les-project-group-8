# Workflow that adds area labels to PRs from changed paths

- **Who:** Alef Keuffer.
- **Tools:** T3 Code / Antigravity (Gemini 4 Neon).
- **Outcome:** [`.github/labeler.yml`](../../../../.github/labeler.yml), [`pr-labels.yml`](../../../../.github/workflows/pr-labels.yml), [`docs/agents/pr-labels.md`](../../../agents/pr-labels.md), [`docs/pipeline.md`](../../../pipeline.md), and the labels `area:frontend`, `area:backend` and `area:database`, for [#264](https://github.com/MESW-LES-2627/les-project-group-8/issues/264).
- **Delegated:** moving `#264` to In progress, branching from `#263`'s local branch, creating the three area labels, configuring `actions/labeler@v7` and the stale-area warning step, updating `pr-labels.md` and `pipeline.md`, and running local verification tests.
- **How we checked:** validated `.github/labeler.yml` and `.github/workflows/pr-labels.yml` with Ruby's YAML parser, verified the three labels exist via `gh label list`, and ran the stale-area warning script locally against a stubbed `gh` across seven cases (matching path, docs-only, reverted path, multiple stale areas, similar-prefix non-match, nested path, empty file list). Not yet run on GitHub: the PR's own run is the first live check.
