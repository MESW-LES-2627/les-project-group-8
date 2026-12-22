# Cover the test gaps of the Pick and Resolution components

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.5) as a sub-agent of the multi-agent run, `implement`, `code-review` and `pr` skills, Vitest browser mode.
- **Outcome:** 28 new component tests for `BetCard`, `BetPicks` and `ResolveControl`, for [#751](https://github.com/MESW-LES-2627/les-project-group-8/issues/751).
- **Delegated:** The AI listed each uncovered branch from the coverage JSON, wrote the tests in new files, compared coverage before and after, and reviewed the diff itself.
- **Where it was wrong:** Its first tests for submitting during another save pressed Enter on a radio button. Chromium does not submit a form without a submit button that way, so the tests proved nothing. An added check that Enter works after the save exposed this, before any commit. The tests now click a button twice, or click Change answer during a withdrawal.
- **How we checked:** `pnpm test` and `pnpm check` pass, and the new files passed four repeat runs. Of 12 deliberate faults put into the components, the new tests caught 10. The other two removed guards that back each other up, which changes nothing a User can see.
- **Notes:** The work showed a bug that it does not fix: when withdrawing a free-text answer fails, the text box goes empty although the answer is still saved.
