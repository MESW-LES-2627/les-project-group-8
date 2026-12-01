# Plan for labels on pull requests

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.5), `grill-with-docs` skill (`grilling` + `domain-modeling`) from Matt Pocock's Skills For Real Engineers.
- **Outcome:** a plan for kind and area labels on every PR, applied by a workflow, recorded in [grilling-pr-labels.md](../../../assets/iterations/3/grilling-pr-labels.md).
- **Delegated:** looking up the repo's labels, how past PRs were labelled and titled, and the existing label docs; proposing the label set, the workflow behaviour and the backfill; writing the grilling record.
- **What we decided ourselves, and why:** area labels as well as kind labels; backfilling the old PRs; the AI agent as the fallback when the workflow can't infer a kind; a warning when an add-only area label goes stale.
- **Where it was wrong:** it first proposed that the agent label each PR when opening it, which duplicates the workflow. Alef caught it, and the plan keeps the agent as a fallback only ([grilling record, rounds 3 and 4](../../../assets/iterations/3/grilling-pr-labels.md)).
- **How we checked:** Alef answered each round and confirmed the final plan.
