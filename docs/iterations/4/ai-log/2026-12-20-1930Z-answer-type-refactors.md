# The answer strategies own every domain rule of an answer type, and a Resolution judges its Picks

- **Who:** João Cerqueira.
- **Tools:** Claude Code (Claude Opus 5.5), `design-md-doo` skill and one review sub-agent (Claude Opus 5.5, high effort).
- **Outcome:** Three refactorings in `backend/`. `Bet` takes its strategy and presentation without defaults. The Outcomes and presentation of a new or edited Bet are checked by its `AnswerStrategy` (`parse_shape`, `parse_shape_changes`). `ChoiceResolution.judge` and `TextResolution.judge` decide whether a Pick is correct, so scoring no longer reads `pick.is_correct` ([§6.5](../../../design/6-code-smells.md#65-feature-envy--scoring-knows-how-a-resolution-determines-correctness)).
- **Delegated:** The AI proposed the refactorings, a sub-agent reviewed the proposal against the code, and the AI implemented the revised version.
- **What we decided ourselves, and why:** Correctness went to the Resolution value objects, not to the strategy, because neither rule uses the strategy (the review showed the first idea only moved the Feature Envy). The Pick response is unchanged, and only text Picks carry `is_correct`, since a choice Pick's result follows from the winning Outcome.
- **Where it was wrong:** The first proposal put correctness in `AnswerStrategy` and kept Bet shape validation out of it "to avoid a Type Object". The review rejected both arguments.
- **How we checked:** `pytest` (489 passed, and the 103 integration tests were skipped because no local Supabase ran) and `lint-imports` (5 contracts kept). Behaviour is unchanged, so the acceptance tests of US28, US33, US31, US48 and US50 are the safety net.
