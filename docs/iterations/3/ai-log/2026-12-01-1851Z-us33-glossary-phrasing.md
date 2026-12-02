# Use glossary phrasing in ResolveControl confirmation note

- **Who:** Alef Keuffer.
- **Tools:** Antigravity (Gemini 4 Neon) in T3 Code, Vitest, Svelte Check.
- **Outcome:** Updated the free-text Bet resolution notice in `frontend/src/lib/components/ResolveControl.svelte` to use glossary phrasing (`"Confirming makes the resolution public and final."`) on [PR #256](https://github.com/MESW-LES-2627/les-project-group-8/pull/256) and resolved the review thread.
- **Delegated:** Read the PR #256 review thread on `ResolveControl.svelte` and `GLOSSARY.md`, checked `frontend/src/` for other UI occurrences of `result`/`results`, replaced `"results"` with `"resolution"` in `ResolveControl.svelte`, ran the frontend checks and tests, pushed the commit to `us33-resolve-an-open-ended-bet`, and replied to and resolved the review thread.
- **How we checked:** Ran `pnpm check` (0 errors, 0 warnings) and `pnpm test` (13 test files, 107 tests passed).
