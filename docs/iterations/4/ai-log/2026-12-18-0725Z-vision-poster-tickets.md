# The vision poster split into two stacked tickets

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.5), `to-tickets` skill.
- **Outcome:** #694 (embed poster v3 in [`docs/vision.md`](../../../vision.md)) and #695 (redraw the What panel as the globe, blocked by #694), both Tasks under #668, stacked on #688, from the [grilling record](../../../assets/iterations/4/grilling-vision-poster.md).
- **Delegated:** the AI proposed the split, wrote the ticket bodies with stacking instructions, created the issues, made them sub-issues of #668, added the blocking edge and set the board estimates (2 and 3).
- **What we decided ourselves, and why:** Alef chose to stack the tickets on the unmerged grilling PR instead of merging it first, as `docs/agents/issue-tracker.md` asks; the tickets link the record by commit SHA so the links survive the merge. He kept two tickets although ticket 1 commits v3's old What panel before ticket 2 replaces it, and made both agent work after the AI had proposed `ready-for-human` for ticket 1.
- **Where it was wrong:** the AI's first board-estimate script split arguments the bash way, which zsh does not do, so no estimate was set; it reran with `--field Estimate` and checked the values on the board.
- **How we checked:** the AI read back each issue's type, labels, parent, blocking summary and board estimate.
- **Notes:** poster v3 is untracked in another local worktree, so #694 must run in a local session.
