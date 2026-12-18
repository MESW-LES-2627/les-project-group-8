# Vision moved to the living `docs/vision.md`

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.5), `implement`, `code-review` and `pr` skills, run as a sub-agent of a T3 Code thread.
- **Outcome:** [`docs/vision.md`](../../../vision.md), moved with `git mv` from `i04.d001-vision.md` for [#670](https://github.com/MESW-LES-2627/les-project-group-8/issues/670), with the frozen banner on the iteration 0–3 copies.
- **Delegated:** moved the file and fixed its relative links for the new folder, pointed its MVP link at the living `docs/mvp.md`, repointed the claim, the claim template, the summary check, the `vision-board-review` skill and the living MVP and design docs, ran a standards and a spec review in sub-agents, and wrote the PR body.
- **Where it was wrong:** the first commit put the banner only on `i03.d001-vision.md`; the standards review pointed out that ADR 0015 asks for it on every iteration 0–3 copy. Fixed in the review commit.
- **How we checked:** `lychee --offline --include-fragments` with the docs-links remap (0 errors), `vitest run` in `site/`, `git log --follow docs/vision.md`, and the two review sub-agents.
