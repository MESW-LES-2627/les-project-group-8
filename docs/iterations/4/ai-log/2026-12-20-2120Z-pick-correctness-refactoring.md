# Pick correctness in the Bet's answer strategy

- **Who:** Denis Dunaev.
- **Tools:** Codex (GPT-6), Git, GitHub CLI, pytest and Import Linter.
- **Outcome:** Implemented [code smell §6.5](../../../design/6-code-smells.md#65-feature-envy--scoring-knows-how-a-resolution-determines-correctness) in a separate commit and renamed the branch to `refactoring-updates`.
- **Delegated:** Moved choice comparison and text judgement lookup into the answer strategies. Updated scoring and Pick responses to call the Bet, and recorded the implementation in the design report.
- **How we checked:** Backend pytest finished with 489 passed and 103 skipped. Import Linter kept all five contracts. US33 and US48 cover judgement visibility and scoring after Reveal. An added US48 assertion checks that public choice Picks omit `is_correct`.
