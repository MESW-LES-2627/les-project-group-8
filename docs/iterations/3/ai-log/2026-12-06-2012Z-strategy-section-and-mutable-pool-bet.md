# Rewrite design.md §5.1, write §5.2 and make Pool and Bet mutable

- **Who:** João Cerqueira.
- **Tools:** Claude Code desktop (Claude Opus 5.5).
- **Outcome:** [design.md §5.1](../../../design.md#51-strategy--validating-a-picks-answer-by-the-bets-answer-type) rewritten shorter and [§5.2 State](../../../design.md#52-state--what-a-pool-and-a-bet-allow-in-each-phase) written in the same form, with links pinned to `232377a`; `Pool` and `Bet` are no longer frozen (branch `joao/mutable-pool-bet`).
- **Delegated:** Rewrote §5.1 into the template's three parts, around the code: where the strategy is chosen (`_to_bet`) and where it is used (`Pool.answer`, `Pool.resolve`), with the Resolution parsing that [#479](https://github.com/MESW-LES-2627/les-project-group-8/pull/479) added. Explained what a Resolution is, `dataclasses.replace` and `frozen`, and ran the tests on a copy of the backend without `frozen` to see what it protects today. Removed `frozen` from `Bet` and `Pool`, made `Bet.resolve` set its Resolution, made the fake pool repository return copies, and updated `answer-strategy.puml` to match the figure. Reworded the §5.1 disadvantage on the code that still branches on the answer type, and the advantage title next to it. Wrote §5.2 State: the phases of a Pool and a Bet, where the state is derived and where it is used, the code before the pattern at `6227ce4`, and `pool-bet-state.puml`.
- **What we decided ourselves, and why:**
  - João asked for a shorter §5.1 without user stories, acceptance criteria, tests or Python details: motivated by answer types being an open set, and showing the choice of a strategy apart from its use, which the professor values.
  - He edited the rationale paragraph himself and dropped the book citation.
  - He asked for §5.2 in the same direct form as §5.1, with the frontend where the Pool's phase reaches it, and with the next iteration's early closing as a reason for more phases.
  - He chose to remove `frozen` and `replace` only from `Pool` and `Bet`, the Contexts of the patterns, and to keep the plain dataclasses frozen.
- **Where it was wrong:**
  - Presented the costs of dropping `frozen` as consequences of mutability. João pointed out that they depend on how the code is written, which holds for all of them except aliasing and hashing.
  - Described the Bet's in-memory switch to resolved as if the resolve request used it. Nothing reads it again in that request, and the page discards the response, reloads the Pool and reads `resolution` itself.
- **How we checked:** `pytest` (289 passed, 4 skipped). Without `frozen` anywhere, the suite still passed, so nothing hashes or changes the domain objects today. With `Bet.resolve` changing the Bet but the fake unchanged, 11 resolution tests failed and 3 errored with 409, because the fake handed out the Bets it stored; returning copies fixed them. Each §5.1 link's line range was read back with `git show`, and each `#anchor` checked against the headings; the same for §5.2, where one range was off by a line and was fixed.
- **Notes:** §6.2 still says that "the objects stay immutable"; left for João to decide.
