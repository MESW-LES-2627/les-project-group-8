# Require story recordings and showcase screens for new UI stories and routes

- **Who:** Alef Keuffer.
- **Tools:** T3 Code / Antigravity (Gemini 4 Neon), `grilling` and `domain-modeling` skills (`grill-with-docs`).
- **Outcome:** Added the visual-captures rule to [i03.d004-testing.md](../i03.d004-testing.md#rules), [.github/pull_request_template.md](../../../../.github/pull_request_template.md), and [AGENTS.md](../../../../AGENTS.md#visual-captures).
- **Delegated:** Investigating why US30 and US32 appeared to have no story GIFs (finding that [PR #274](https://github.com/MESW-LES-2627/les-project-group-8/pull/274) and `screenshots` commit `9073082` had just published both, while [i03.d008-iteration-backlog.md](../i03.d008-iteration-backlog.md) was written earlier and already updated in draft [PR #276](https://github.com/MESW-LES-2627/les-project-group-8/pull/276)), grilling on the process gap, and applying the docs/template edits.
- **What we decided ourselves, and why:** Keep the guard lightweight (policy rule, PR template checkbox, and `AGENTS.md` note) rather than adding a brittle CI check; cover both `stories.story.ts` and `screens.showcase.ts`; leave the stale backlog rows for PR #276 to clean up at tagging.
- **How we checked:** Checked relative links with `lychee --offline --include-fragments` and reviewed `git diff`.
