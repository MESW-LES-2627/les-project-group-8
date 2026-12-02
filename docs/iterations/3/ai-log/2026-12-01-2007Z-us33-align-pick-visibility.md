# Align open-ended Bet pick visibility with login requirement

- **Who:** Alef Keuffer.
- **Tools:** Antigravity (Gemini 4 Neon) in T3 Code, `receiving-code-review` skill, pytest, Vitest, Svelte Check.
- **Outcome:** Removed the unauthenticated `GET /pools/<pool_id>/resolved-text-picks` endpoint and aligned open-ended Bet pick visibility with multiple-choice Bets (`GET /pools/<pool_id>/picks` behind `@login_required`) on [PR #256](https://github.com/MESW-LES-2627/les-project-group-8/pull/256).
- **Delegated:** Read review comment [#discussion_r4759152820](https://github.com/MESW-LES-2627/les-project-group-8/pull/256#discussion_r4759152820), removed `GET /pools/<pool_id>/resolved-text-picks` from `backend/picks/routes.py`, `PickService.list_resolved_text_picks` from `backend/picks/service.py`, `listResolvedTextPicks` from `frontend/src/lib/server/api.ts`, and the unauthenticated fallback from `frontend/src/routes/pools/[id]/+page.server.ts`; updated `BetPicks.svelte`, `BetCard.svelte`, `docs/iterations/3/i03.d007.openapi.yaml`, `docs/iterations/3/i03.d003-user-stories.md`, and backend, component, and E2E tests.
- **How we checked:** Ran `pytest` (220 passed, 2 skipped), `pnpm check` (0 errors, 0 warnings), and `pnpm test` (13 test files, 108 passed); local Supabase was not running so Playwright E2E was not executed locally.
