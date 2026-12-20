# Extract membership rules from Pool

- **Who:** Denis Dunaev.
- **Tools:** Codex (GPT-6), Git, GitHub CLI, pytest and Import Linter.
- **Outcome:** Implemented [code smell §6.7](../../../design/6-code-smells.md#67-large-class--pool-handles-lifecycle-bets-membership-and-join-requests) on `refactoring-updates`.
- **Delegated:** Extracted membership queries and the Creator guard into an immutable value object. Updated repository mapping, callers and test fixtures. Kept the Pool's lifecycle checks and preserved the order of its authorization, lookup and state checks.
- **How we checked:** Backend pytest finished with 489 passed and 103 PostgreSQL integration tests skipped locally. Import Linter kept all five contracts. Reviewed the acceptance coverage for requests, unlisted Pools, former Members and bulk approvals.
