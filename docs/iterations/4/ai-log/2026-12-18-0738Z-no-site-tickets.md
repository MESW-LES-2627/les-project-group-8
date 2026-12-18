# No site: tickets from the grilling

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.5) in T3 Code, with the `to-tickets` skill; `gh`.
- **Outcome:** Four Tasks from the [grilling record](../../../assets/iterations/4/grilling-no-site.md): #690 (summaries check on traceability CI, stacked on #689), #691 (there is no site, blocked by #690, stacked on it), #692 (Obsolete-story fix, its own PR from `staging`) and #693 (close #665's open issues, after #689 merges). Estimates 3, 5, 1, 1. No parent epic.
- **Delegated:** The AI mapped the site's footprint on `staging`, found that the story stills never merged and that #649's fix only lives on the closed #665 branch, and drafted the slices and issue bodies.
- **What we decided ourselves, and why:** Alef chose to link ADR 0018 and the record by commit SHA before #689 merges, to keep the site removal and its doc fixes in one Task, and to keep the issue closures as a Task so they are recorded.
- **Where it was wrong:** The AI's first draft said 17 issues to close; #636, the epic, is still open and makes 18.
- **How we checked:** Issue states #636–#654 with `gh`; board estimates and the #690→#691 dependency set through `gh` and read back.
