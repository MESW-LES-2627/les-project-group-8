# Ruleset on staging: approval and CI checks required

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.5) with the `implement` skill, `gh api`.
- **Outcome:** The [`staging and main` ruleset](https://github.com/MESW-LES-2627/les-project-group-8/rules/28493042) on `staging` and a "Ruleset" section in [`docs/pipeline.md`](../../../pipeline.md), for [#242](https://github.com/MESW-LES-2627/les-project-group-8/issues/242).
- **Delegated:** Reading the plan and the stack, finding the check names from the CI probe PRs, writing the ruleset payload, creating it with `gh api`, and editing `pipeline.md`.
- **What we decided ourselves, and why:** Alef merged the stack with the job-level filters into `staging` before the ruleset was created, so docs-only PRs are not blocked. The ruleset was then created as active. The AI had asked first, because an active ruleset on the old workflows would have blocked docs-only PRs.
- **How we checked:** The check names and the Actions app id (15368) came from the check runs of the docs-only and backend-only probe PRs, where skipped jobs report `skipped`. `gh api .../rules/branches/staging` lists both rules.
- **Where it was wrong:** The first draft of `pipeline.md` said the ruleset already targets `main`; the code review caught it before the PR.
- **Notes:** `main` is added to the ruleset once the job-level filters are promoted to it.
