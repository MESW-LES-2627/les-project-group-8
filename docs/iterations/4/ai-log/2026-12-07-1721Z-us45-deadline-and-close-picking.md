# US45: change the deadline and close picking early

- **Who:** João Cerqueira.
- **Tools:** Claude Code (Claude Opus 5.5) in the desktop app, its built-in browser, `gh` 2.102.1 with `gh stack`, Redocly CLI 2.87.0, Vitest.
- **Outcome:** The Contract Task [#403](https://github.com/MESW-LES-2627/les-project-group-8/issues/403) of US45 ([#402](https://github.com/MESW-LES-2627/les-project-group-8/issues/402)). The [iteration 4 OpenAPI](../i04.d007.openapi.yaml) gains `PATCH /pools/{pool_id}` (the deadline, for now) and `POST /pools/{pool_id}/close`, and renames the status `LOCKED` to `CLOSED`, as [ADR 0009](../../../adr/0009-picks-lock-and-reveal-apart-from-the-deadline.md) asks. The frontend types follow.
- **Delegated:** The AI read US45, its four Tasks, ADR 0009, the Creator Pool management grilling, the glossary and the code, and checked the status badge on staging with the built-in browser. It reported that the story matches the app, listed what the rename touches, proposed the look of Edit Pool and "Close picking now", and explained what US45 means for the State pattern. It wrote the contract, the types, the `'LOCKED'` → `'CLOSED'` changes the type check asked for, and this entry.
- **What we decided ourselves, and why:**
  - **The look.** A "Manage pool" section for the Creator on the Pool page. "Edit pool" stays folded until wanted and holds the create form's deadline input. "Close picking now" is a separate button with an inline confirm step. On a Closed Pool, the deadline shows read-only with "A closed pool never reopens." The badge reads "Open" or "Closed", like the home filter.
  - **The State pattern.** João asked what US45 changes in it. Closing early needs no state code, since the state is derived from the deadline. Moving the deadline and closing early share one new state method, `require_deadline_change`, which an open Pool allows and a Closed Pool refuses with 409. João agreed. The pattern can't stop a race between reading the Pool and saving the deadline, so the repository saves only while the deadline is still ahead.
  - **No change to `docs/design.md`.** Its State section still calls the past-the-deadline phase "Locked". João chose to leave it.
  - **409 for a Closed Pool, on both endpoints.** Closing a Pool that is already Closed is refused rather than repeated, since repeating it would move a past deadline later.
- **How we checked:**
  - On staging, the badge read "Picks open" and "Picks closed", and the home filter already said Open and Closed.
  - Redocly lint: valid, with the same 2 warnings as on `staging`.
  - `pnpm check`: 0 errors. Vitest: 170 passed.
- **Notes:** Until the Backend Task ([#404](https://github.com/MESW-LES-2627/les-project-group-8/issues/404)) merges, Flask still sends `LOCKED`, which the frontend no longer knows. So the contract and the backend should reach `staging` together.
