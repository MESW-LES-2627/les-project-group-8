# Iteration 3 tagging-time evidence draft

- **Who:** Alef Keuffer.
- **Tools:** T3 Code / Antigravity (Gemini 4 Neon).
- **Outcome:** Draft PR for [#247](https://github.com/MESW-LES-2627/les-project-group-8/issues/247), stacked on [PR #275](https://github.com/MESW-LES-2627/les-project-group-8/pull/275): finalised the ["Delivered in `iter-3`" table](../i03.d008-iteration-backlog.md#delivered-in-iter-3) (all four selected stories Done, with supplementary GIF links) and cleaned up [`CLAIM.md`](../CLAIM.md) for tagging, leaving only the two final board PNGs and the post-PR-#256 `screenshots` commit SHA to drop in once [PR #256](https://github.com/MESW-LES-2627/les-project-group-8/pull/256) merges.
- **Delegated:** Read issue #247, §5 of the [grilling record](../../../assets/iterations/3/grilling-professor-feedback.md), PR #275, PR #256, `origin/screenshots`, and the Iteration 3 project board; identified that `stories/US33.gif` and final board screenshots depend on PR #256 merging first; updated `i03.d008-iteration-backlog.md` and `CLAIM.md` on a branch stacked on PR #275; ran the offline `lychee` docs link check; opened a draft PR.
- **What we decided ourselves, and why:** Confirmed PR #256 (US33) will merge before tagging and chose to prepare a draft PR stacked on PR #275 now rather than waiting or pinning a pre-US33 `screenshots` SHA, keeping the offline link check green until the final board PNGs and `screenshots` commit exist.
- **How we checked:** Ran `lychee --offline --include-fragments` with the `docs-links.yml` `iter-N` remap over all Markdown files.
