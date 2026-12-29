# §5.2 State rewritten as a snapshot of the refactored states

- **Who:** João Cerqueira.
- **Tools:** Claude Code (Claude Opus 5.5), `design-md-doo` skill.
- **Outcome:** [§5.2](../../../design/5-design-patterns.md#52-state--what-a-pool-and-a-bet-allow-in-each-phase) now describes the State at `244c8be`, with a short History note, a table of what each phase allows, the role table and an SVG figure generated from `docs/diagrams/3/pool-bet-state.puml`, which now shows the four Pool states, `pool_state_at`, `PoolListItem` and the two behaviour methods.
- **Delegated:** The AI wrote the section and the diagram, pinned the links and checked their line ranges and anchors.
- **What we decided ourselves, and why:** The text says openly that nine of the eleven operations are checks, and argues the pattern from the two that compute something different in each phase and from the derived, never stored, state. Pick visibility is named as outside the State.
- **How we checked:** A script checked every pinned line range, commit and relative link, and every anchor that points into the patterns file. The figure was rendered and looked at.
