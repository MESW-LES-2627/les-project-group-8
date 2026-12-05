# Catch missed issue links on stacked PRs

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.5) in T3 Code, `gh` CLI.
- **Outcome:** `link-closing-issues.yml` also runs on `synchronize`, `ready_for_review`, an hourly sweep and by hand, and the stacked-PR rules say to check each PR's linked issues after `gh pr edit`.
- **Delegated:** Found why stack 399's PRs #463 and #476 showed no issues under Development: GitHub started no workflow run for their body edits. Linked their issues with the same GraphQL mutation the workflow uses, then added the triggers and the sweep and updated `docs/agents/stacked-prs.md` and `docs/agents/issue-tracker.md`.
- **What we decided ourselves, and why:** A trigger that catches missed links, not only a rule at creation, because the dropped events were outside our control.
- **How we checked:** Ran the link step locally with the mutation replaced by `echo`: the sweep found nothing missing, all 23 stack issues with the skip turned off, and #476's 5 in single-PR mode. `gh pr view --json closingIssuesReferences` on #463 and #476 after linking.
- **Notes:** Why GitHub dropped the events is still unknown. `schedule` and `workflow_dispatch` only run once the workflow is on `main`.
