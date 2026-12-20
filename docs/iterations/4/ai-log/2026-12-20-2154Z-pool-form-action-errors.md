# Share session and error handling across Pool form actions

- **Who:** Denis Dunaev.
- **Tools:** Codex (GPT-6), Git, GitHub CLI, Vitest and Svelte Check.
- **Outcome:** Implemented [code smell §6.10](../../../design/6-code-smells.md#610-duplicate-code--repeated-action-session-and-error-handling-on-the-pool-page) on `refactoring-updates`.
- **Delegated:** Extracted shared handling of expired sessions, missing Users and API failures. Kept each action's return URL and the Pick form's status mapping. Updated the design report and added regression tests.
- **How we checked:** All 242 server tests and 218 browser component tests passed. Svelte Check reported zero errors and warnings. Action tests cover 409 when adding a Bet to a closed Pool, missing Users, ordinary 403 responses and expired sessions.
