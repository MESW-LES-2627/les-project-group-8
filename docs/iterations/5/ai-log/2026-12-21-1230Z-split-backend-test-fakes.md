# Split the backend test fakes into one module per feature

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.5) as an implementation sub-agent of a multi-agent run, `implement`, `code-review` and `pr` skills, `gh`, git.
- **Outcome:** `backend/tests/fakes/` holds `users.py`, `pools.py`, `picks.py` and `clock.py` in place of one `fakes.py` ([#739](https://github.com/MESW-LES-2627/les-project-group-8/issues/739), [ADR 0019](../../../adr/0019-shared-registries-are-one-file-per-entry.md)).
- **Delegated:** The AI moved the code, updated the imports and the three documents that name the module, and ran the tests. Two sub-agents reviewed the change against the repo's standards and against the ticket.
- **What we decided ourselves, and why:** The split and its modules were decided in the [grilling record](../../../assets/iterations/5/grilling-multi-agent-run.md) and the ticket, so that parallel pull requests don't edit the same file.
- **How we checked:** A comparison of the old and new files shows only docstrings, imports and blank lines differ. The acceptance and integration suites, run against a local Supabase, pass with 592 tests on both `staging` and the branch.
