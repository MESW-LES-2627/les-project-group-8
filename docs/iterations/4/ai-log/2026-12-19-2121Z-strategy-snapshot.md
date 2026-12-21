# §5.1 Strategy rewritten as a snapshot of the current code

- **Who:** João Cerqueira.
- **Tools:** Claude Code (Claude Opus 5.5), `design-md-doo` skill.
- **Outcome:** [design.md §5.1](../../../design/5-design-patterns.md#51-strategy--validating-a-picks-answer-by-the-bets-answer-type) describes the refactored code at `7343eaa` only (each answer type's Outcomes, answers and Resolutions in its strategy), with a short history note, in about 1,000 words instead of 1,700, and the [PlantUML source](../../../diagrams/3/answer-strategy.puml) matches the code again. [§6.5](../../../design/6-code-smells.md#65-feature-envy--scoring-knows-how-a-resolution-determines-correctness) records the refactoring as implemented, in the Resolution rather than in the strategy it had planned.
- **Delegated:** The AI read the strategy code, rewrote the section, pinned every link there, checked each line range and anchor, and updated the PlantUML source.
- **What we decided ourselves, and why:** Patterns describe the latest code, and only a two- or three-sentence history says how each pattern was first thought out, so the section stays short and the timeline lives in §4.
- **Where it was wrong:** The first rewrite argued that a Bet subclass would have to be replaced to change its type (US50), but the repository rebuilds the Bet either way, so the argument was dropped.
- **How we checked:** A script confirmed every pinned line range exists at `7343eaa` and every `#anchor` exists. João reviews the text.
- **Notes:** The professor's review added four changes, which we applied. The Problem says that a new answer type would change the methods with the shared rules, "no caller tests the type" became the narrower claim about `Pool.answer` and `Pool.resolve` (`_bet_changes` compares types), the figure shows `answer_type` as a derived attribute, and an Advantage cites US45, which changed the Pool without touching `answers.py` (checked with `git diff 232377a b1216dd`).
- **Figure:** The Mermaid block was replaced by an SVG rendered from `answer-strategy.puml` with PlantUML 1.2026.10 (Smetana layout, no Graphviz), as in the other patterns, so the section has one source for its diagram.
