# Share session and error handling across Pool form actions

- **Who:** Denis Dunaev.
- **Tools:** Codex (GPT-6), Git, GitHub CLI, Vitest and Svelte Check.
- **Outcome:** Implemented [code smell §6.10](../../../design/6-code-smells.md#610-duplicate-code--repeated-action-session-and-error-handling-on-the-pool-page) on `refactoring-updates`.
- **Delegated:** Extracted shared handling of expired sessions, missing Users and API failures. Kept each action's return URL and the Pick form's status mapping. Updated the design report and added regression tests.
- **How we checked:** All 242 server tests and 218 browser component tests passed before review. Svelte Check reported zero errors and warnings. After the review fixes, all 243 frontend server tests and 30 backend US29 tests passed.
- **Where it was wrong:** The report and test described a mocked 409 as the closed-Pool response. During [PR review](https://github.com/MESW-LES-2627/les-project-group-8/pull/736), João pointed out the 400 contract in [US29](../../../../backend/tests/acceptance/test_us29_pool_bets.py). The corrected [action tests](../../../../frontend/src/routes/pools/%5Bid%5D/page.server.test.ts) cover that response and a separate simulated 409.
