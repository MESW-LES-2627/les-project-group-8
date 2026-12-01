# Resolve an open-ended Bet with no answers

- **Who:** Denis (`denisdpt`).
- **Tools:** Codex (GPT-6), Git, GitHub CLI, pytest, Svelte Check, Vitest with Chromium, Playwright and PGlite.
- **Outcome:** Implemented AC 33.8 of [US33](https://github.com/MESW-LES-2627/les-project-group-8/issues/180).
- **Delegated:** Enabled the Decider to confirm an empty text Bet and allowed the existing atomic Resolution to accept an empty judgement map when the Bet has no Picks. Added coverage for unchanged published Picks and Records.
- **How we checked:** Backend pytest passed 219 tests with two hosted RLS tests skipped. Svelte Check reported no errors or warnings and 107 frontend tests passed. PGlite applied all migrations and verified that an empty judgement map resolves an empty Bet, is rejected for a Bet with Picks and does not change existing judgements. Playwright discovered the expanded scenario. Its full execution requires local Docker and Supabase.
