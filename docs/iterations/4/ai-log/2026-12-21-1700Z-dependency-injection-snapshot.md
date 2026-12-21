# §5.3 Dependency Injection rewritten as a snapshot

- **Who:** João Cerqueira.
- **Tools:** Claude Code (Claude Opus 5.5), `design-md-doo` skill.
- **Outcome:** [§5.3](../../../design/5-design-patterns.md#53-dependency-injection--choosing-each-services-collaborators-in-one-place) now describes the injection at `c0b733f`, with a short History note instead of the Iteration 4 subsection, links pinned there and an SVG figure from `docs/diagrams/3/dependency-injection.puml`, which now shows the Postgres repository and `use_request_transaction` instead of the Supabase repository.
- **Delegated:** The AI checked that no class outside `create_app` builds its collaborators or reads the environment, wrote the section and the diagram, and checked the claims against the git history.
- **What we decided ourselves, and why:** No refactoring was needed before the rewrite. The clock passed to two route factories is kept and named as a cost.
- **How we checked:** A script checked every pinned line range, commit, relative link and anchor. The three Psycopg commits were read to confirm they changed one comment in the services. The figure was rendered and looked at.
