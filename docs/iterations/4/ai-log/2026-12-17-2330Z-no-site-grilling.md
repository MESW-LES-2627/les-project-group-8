# No site: grilling after #665, and ADR 0018

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.5) in T3 Code, with the `grill-with-docs`, `grilling`, `domain-modeling` and `pr` skills; `gh`.
- **Outcome:** [grilling record](../../../assets/iterations/4/grilling-no-site.md) and [ADR 0018](../../../adr/0018-the-claim-is-the-reading-surface-there-is-no-site.md), which supersedes ADR 0017. The `site/` app goes. `gh-pages` keeps the generated views and badge. The `## Summary` rule stays, and its check moves to `scripts/`. Summaries are reviewed before tagging. The 18 open issues from #665 close as not planned.
- **Delegated:** The AI read #665's diff, the earlier redesign record and the state of its issues. It ran four rounds of questions with recommended answers, then wrote the record and the ADRs.
- **What we decided ourselves, and why:** Alef decided there is no site. Alef kept the executive-summary rule because "our goal is progressive disclosure and not overwhelming the reader". Alef also chose to review summaries before tagging, not before merging.
- **Where it was wrong:** The AI read "Ignoring the github pages part" as "grill everything in #665 except the site". It spent two rounds on shared colour tokens, story stills and stacking #665 before Alef said there would be no site; those questions are listed as superseded in the record.
- **How we checked:** Issue and PR states with `gh`; `staging` checked for the summaries test, the Obsolete fix and the claim's site links.
