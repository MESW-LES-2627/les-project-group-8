# Add `main` to the repository ruleset and update `docs/pipeline.md`

- **Who:** Alef Keuffer.
- **Tools:** T3 Code (Antigravity / Gemini 4 Neon).
- **Outcome:** Added `refs/heads/main` to the [`staging and main` ruleset](https://github.com/MESW-LES-2627/les-project-group-8/rules/28493042), closed [#242](https://github.com/MESW-LES-2627/les-project-group-8/issues/242) and [#267](https://github.com/MESW-LES-2627/les-project-group-8/issues/267), and updated [`docs/pipeline.md`](../../../pipeline.md) to reflect that the ruleset now targets both `staging` and `main`.
- **Delegated:** Verified that `main` has the job-level path filters from PR #250 via promotion PR #279 and that `#267`'s vision board review landed on `staging` and `main`; updated ruleset `#28493042` via `gh api`; commented on and closed `#242` and `#267`; updated [`docs/pipeline.md`](../../../pipeline.md) and opened the PR into `staging`.
- **What we decided ourselves, and why:** Confirmed keeping the `iter-3` tag untouched and updating `docs/pipeline.md` as a living doc in a normal PR to `staging`, since `main` could only be added to the ruleset after `iter-3` promoted the job-level filters.
- **How we checked:** Verified the ruleset response from `gh api` and ran `lychee` offline on the changed Markdown files.
