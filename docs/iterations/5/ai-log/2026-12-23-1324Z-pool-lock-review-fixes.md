# Fix the Pool locking review findings

- **Who:** Denis Dunaev (`denisdpt`).
- **Tools:** Codex (GPT-6), Git, GitHub CLI with `gh stack`, pytest and Import Linter.
- **Outcome:** Addressed the [PR #791 review](https://github.com/MESW-LES-2627/les-project-group-8/pull/791#pullrequestreview-6480047575) on a follow-up branch targeting `joao/lock-pool-on-read`.
- **Delegated:** Stop locked lookups when the lock statement finds no Pool. Reject edits to resolved Bets in the Bet state and cover the lock-miss, Outcomes edit and Member removal scenarios in regression tests.
- **How we checked:** All 474 local acceptance and marker tests passed. Import Linter kept all seven contracts, and `git diff --check` passed. The PostgreSQL cases use the throwaway Supabase stack in Backend CI.
