# Grill and open the pre-release promotion of staging to main

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.5), `grill-with-docs` skill, `gh`, git, `curl`.
- **Outcome:** The [promotion grilling record](../../../assets/iterations/4/grilling-promote-staging-pre-release.md) and the promotion PR from `staging` into `main`, a pre-release with no tag.
- **Delegated:** Compared `main` and `staging`, read the promotion rules in `docs/pipeline.md` and the #547 promotion PR, found the deploy-relevant changes (`render.yaml` env vars, `supabase/config.toml`, new workflows), checked both backends' `/api/health`, ran two rounds of questions with recommended answers, wrote the record, and opened the promotion PR.
- **What we decided ourselves, and why:** Alef made this a pre-release instead of the AI's proposed `iter-4` release, "to see how things are going to go", and left the rollback plan open.
- **Where it was wrong:** The AI first assumed the promotion was the iteration 4 release.
- **How we checked:** Alef answered every question and confirmed the summary of decisions. The smoke check in the PR body runs after the deploy.
