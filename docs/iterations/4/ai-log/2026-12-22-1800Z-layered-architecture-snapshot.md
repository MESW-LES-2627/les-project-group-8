# §5.4 Layered Architecture rewritten as a snapshot, on a domain free of Flask

- **Who:** João Cerqueira.
- **Tools:** Claude Code (Claude Opus 5.6), `design-md-doo` skill.
- **Outcome:** The Flask error handlers moved from `shared/errors.py` to `shared/error_handlers.py`, and a new Import Linter contract keeps the domain modules free of the other layers, Flask and Psycopg. [§5.4](../../../design/5-design-patterns.md#54-layered-architecture--separating-business-rules-from-http-and-storage) now describes the layers at `6313fc2`, with a short History note, one mapping table and one figure.
- **Delegated:** The AI compared the old section with the code, proposed the refactoring and the outline, implemented both, and redrew `layered-architecture.puml` with the Postgres repositories.
- **What we decided ourselves, and why:** João approved the refactoring before the text, so that the section describes a domain without the Flask import instead of explaining it as an exception. He asked whether cutting about 2,400 words would lose nuance, so each argument of the old section was checked before it was dropped.
- **How we checked:** `pytest` (489 passed, and the 103 integration tests were skipped because no local Supabase ran) and `lint-imports` (6 contracts kept). The new contract failed on the code before the split. A script checked every pinned line range, commit, relative link and anchor, and the figure was rendered and looked at. Evans's page 10 was read for the claims about the pattern.
- **Notes:** The old table of direct domain tests was dropped because those tests no longer exist. The guarded writes that repeat a rule in SQL are a cost the old section did not mention.
