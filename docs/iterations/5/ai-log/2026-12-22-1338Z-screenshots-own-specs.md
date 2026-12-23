# Capture each revision's screenshots with its own showcase specs

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.6) as a worker of the [multi-agent run](../../../assets/iterations/5/grilling-multi-agent-run.md), following the `implement` and `pr` skills from Matt Pocock's [Skills For Real Engineers](https://github.com/mattpocock/skills).
- **Outcome:** `screenshots.yml` no longer replaces the base's specs with the pull request's ([#548](https://github.com/MESW-LES-2627/les-project-group-8/issues/548)). `frontend/README.md` says how screenshot names and fixtures affect the comparison, and `AGENTS.md` no longer asks for guards.
- **Delegated:** The AI removed the workflow step, updated the docs, and replayed the failure of [#547](https://github.com/MESW-LES-2627/les-project-group-8/pull/547) locally.
- **Where it was wrong:** Its first local run of the `Publish` step showed no diff images and listed an unchanged screen. It first took the missing diffs for the redesign fallback. The cause was a symlink in its own test harness, which kept `screenshot-diff.mjs` from running.
- **How we checked:** Base 051206e and head 13e80cc were each captured with their own specs, in both viewports, and all four runs passed. The workflow's `Publish` script then ran on those images against a fake `gh` and a local remote: shared screens paired, new screens showed after only, and a missing base gave the after-only comment. An edited copy of one screen gave a diff image. The AI reviewed its own diff, with no separate review agent.
