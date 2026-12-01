# Integrate staging and keep US33 Resolution atomic

- **Who:** Denis Dunaev(`denisdpt`).
- **Tools:** Codex (GPT-6), Git, GitHub CLI, pytest, Svelte Check, Vitest with Chromium and PGlite.
- **Outcome:** Integrated staging into [PR #256](https://github.com/MESW-LES-2627/les-project-group-8/pull/256) and replaced the SQL RPC and deadline trigger with Flask validation and a conditional update to the Bet.
- **Delegated:** Resolved the story and acceptance documentation conflicts, kept both US32 and US33 captures, fixed the hidden 409 message and updated the OpenAPI contract.
- **How we checked:** Backend pytest passed 221 tests with two hosted RLS tests skipped. Svelte Check reported no errors or warnings and 113 frontend tests passed. PGlite verified that existing choice writes still work, empty Bets resolve and a second conditional write leaves published judgements intact.
- **Notes:** Without a shared transaction with Pick submissions, a save that passed the deadline check before closing can still race the Resolution snapshot. The conditional Bet update guards AC 33.7 against concurrent confirmations.
- **Review follow-up:** Removed the Picks pagination loop. A single exact-count query rejects incomplete Resolution when the PostgREST response is capped. Confirmed [AC 33.1 in #180](https://github.com/MESW-LES-2627/les-project-group-8/issues/180) already specifies signed-in Users. Backend pytest passed 222 tests with two hosted RLS tests skipped. A mocked HTTP transport confirmed the exact count for empty and capped responses.
- **Review follow-up:** Addressed six inline comments in PR #256. Injected the shared Bet serializer at app wiring, clarified the authorization guard and request type names, unified the conditional repository write, shared winning Outcome helpers, and updated the E2E title and signed-out context names. Verified 222 backend tests, 113 frontend tests, Svelte Check and Playwright scenario discovery.
- **Review follow-up:** Marked US33 Done in d003, fixed the Unicode characters in its d011 evidence row and updated the three local links to its new heading. Verified the resulting heading anchor and code points locally.
