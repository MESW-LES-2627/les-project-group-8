# Tests for the coverage gaps of the Pool form and Manage pool modules

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.5), started by a coordinating agent as one worker of the multi-agent run; `implement`, `tdd`, `code-review` and `pr` skills.
- **Outcome:** Six new test files for the gaps listed in [#752](https://github.com/MESW-LES-2627/les-project-group-8/issues/752).
- **Delegated:** The AI wrote the tests, compared the coverage reports before and after, and had two sub-agents review the diff against the repo's standards and the ticket.
- **Where it was wrong:** The AI first judged the "no input element" branch of `LockAtInput` unreachable. The review sub-agent showed that a click in the same task as the mount reaches it, so it now has a test.
- **How we checked:** The code already existed, so the tests passed at first. The AI then broke the covered lines on purpose and confirmed that the tests failed. `pnpm test` and `pnpm check` pass.
- **Notes:** The test for a form without `reveal_at` would still pass without the check it covers in `PickVisibilityInput`: the code after that check drops the field too.
