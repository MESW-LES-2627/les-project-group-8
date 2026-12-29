# The Pool's states decide its phase, what closing picking changes and how many Bets await a Resolution

- **Who:** João Cerqueira.
- **Tools:** Claude Code (Claude Opus 5.5), `design-md-doo` skill.
- **Outcome:** Three refactorings in `backend/pools`. `pool_state_at` is the one rule for a Pool's phase, used by `Pool.state` and by `PoolListItem`, which no longer repeats the Closed and Resolved rule. `close_picking` and `awaiting_resolution_count` are methods of each `PoolState`. `PoolChanges` and `UNSET` moved to `pools/changes.py` so the states can return a `PoolChanges` without an import cycle.
- **Delegated:** The AI assessed the State against the git history and the code, proposed the refactorings and implemented them in the reviewed order (one derivation, closing, the count).
- **What we decided ourselves, and why:** We stopped after these three. The scoring checks of the deadline stay in `scores`, and the Pick visibility of US48 stays out of the State because it depends on a per-Pool policy and each Bet's deadline, not on the Pool's phase. The count is passed as a function so that an open Pool reads no Bets, and `ResolvedPoolState` gets no override of its own because a Resolved Pool already counts zero.
- **Where it was wrong:** João remembered that `resolve` had left the State. The history shows the State was made of checks from its first commit (`a50632e`), and the method that left was `reveal`, in US48 (`a01603e`).
- **How we checked:** `pytest` (489 passed, and the 103 integration tests were skipped because no local Supabase ran) and `lint-imports` (5 contracts kept). Behaviour is unchanged, and the acceptance tests of US45, US46, US39 and US54 cover it.
