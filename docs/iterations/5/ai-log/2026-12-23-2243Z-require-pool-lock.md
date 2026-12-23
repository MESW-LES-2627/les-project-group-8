# Require every Pool read to say which lock it needs

- **Who:** João Cerqueira.
- **Tools:** Claude Code (Claude Opus 5.6), Git, pytest and Import Linter.
- **Outcome:** `PoolService.get_pool` and `PoolService.read_pool` no longer have a default lock. The seven calls that only read now pass `lock=None`, so a use case that forgets the lock fails at once.
- **Delegated:** Find every caller, change the two signatures and the seven reads, and update [architecture.md](../../../architecture.md).
- **What we decided ourselves, and why:** Two independent AI reviews of the design report asked why a service could forget the lock without an error. João chose to change the code instead of describing the weakness in the report.
- **How we checked:** All 477 acceptance and unit tests passed, and Import Linter kept its seven contracts. The 112 integration tests need Postgres and were skipped on this machine. With the lock taken out of `create_bet` on purpose, 13 tests of US29 failed with a `TypeError`.
- **Notes:** A caller can still name the wrong lock, or `None` in a use case that writes. The tests with two connections cover the writes of today.
