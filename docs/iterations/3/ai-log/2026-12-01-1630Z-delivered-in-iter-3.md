# The "Delivered in `iter-3`" table

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.5), with Matt Pocock's `implement` and `code-review` skills.
- **Outcome:** A "Delivered in `iter-3`" section in [`i03.d008-iteration-backlog.md`](../i03.d008-iteration-backlog.md#delivered-in-iter-3), for [#244](https://github.com/MESW-LES-2627/les-project-group-8/issues/244): one row per iteration 3 story, with provisional statuses from the board.
- **Delegated:** Read the plan, the stories, the MVP outcomes, the iteration 3 board, the `screenshots` branch gallery and the frontend routes; wrote the table; ran a standards review and a spec review in parallel sub-agents and applied the glossary fixes.
- **Where it was wrong:** The first draft used "open-ended" and "text" Bets where the glossary says "free-text Bet", and linked the MVP outcomes to iteration 2's MVP file; the link was fixed before the first commit and the terms after review.
- **How we checked:** `lychee --offline --include-fragments` over `docs/**/*.md`; the spec review checked each route, GIF and status against the code, the `screenshots` branch and the board.
- **Notes:** The ticket said to stack on PR #238, but the plan's branch had already merged into `staging` (#248), so the branch is stacked on #258 (stack 259) instead. The GIF links point at the `screenshots` branch; #247 swaps them for a permalink at tagging.
