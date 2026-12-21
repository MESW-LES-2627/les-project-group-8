# §5.3 Dependency Injection rewritten as a snapshot

- **Who:** João Cerqueira.
- **Tools:** Claude Code (Claude Opus 5.5), `design-md-doo` skill.
- **Outcome:** [§5.3](../../../design/5-design-patterns.md#53-dependency-injection--choosing-each-services-collaborators-in-one-place) now describes the injection at `c0b733f`, with a short History note instead of the Iteration 4 subsection, links pinned there and its Mermaid figure, which now shows the Postgres repository instead of the Supabase one.
- **Delegated:** The AI checked that no class outside `create_app` builds its collaborators or reads the environment, wrote the section and the diagram, and checked the claims against the git history.
- **What we decided ourselves, and why:** No refactoring was needed before the rewrite.
- **How we checked:** A script checked every pinned line range, commit, relative link and anchor. The three Psycopg commits were read to confirm they changed one comment in the services.
- **Notes:** After review, the section brought back the code that read the system time and the US15 test that patched it, the clock injected into services while the Pool only receives the instant, the US34 example, and the Psycopg commits as links. It now separates what injection and the Repository pattern each contribute, names implicit interfaces (not injection) as the cause of the missing-method risk. A PlantUML version of the figure showing `get_connection` was tried and dropped, because it was harder to read than the Mermaid one, and `dependency-injection.puml` was removed. Problem in context now starts from the problem that brought the pattern in `b704aaf` (#11), where each endpoint chose between a test store, Supabase and a silent in-memory fallback, with the clock as the same flaw later.
