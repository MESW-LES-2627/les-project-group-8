# Tickets for acting on the professor's feedback

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.5), with Matt Pocock's `to-tickets` skill.
- **Outcome:** Issues [#240](https://github.com/MESW-LES-2627/les-project-group-8/issues/240)–[#247](https://github.com/MESW-LES-2627/les-project-group-8/issues/247), from §5 of the [grilling record](../../../assets/iterations/3/grilling-professor-feedback.md).
- **Delegated:** Read the grilling record, the tracker docs and the open issues; proposed eight tickets with blocking edges and estimates; spotted that the ruleset ticket overlaps #197 and #139; created the issues as Tasks assigned to Alef, set GitHub's native blocked-by edges, and added them to the Iteration 3 board with their Estimates (20 points in all).
- **What we decided ourselves, and why:** Alef kept the eight-ticket granularity, kept `docs/pipeline.md` (#241) blocked by the job-level filters (#240) so it describes the final job layout, had the ruleset ticket (#242) close #197 and #139, and left it to an agent running with his admin credentials instead of doing it by hand.
- **Where it was wrong:** Nothing in the content. `gh issue create` failed with a GraphQL error after creating #240 without its issue type, then failed outright; the issues were created through the REST API instead and #240's type was set afterwards.
- **How we checked:** Alef approved the breakdown before any issue was created; the edges and board estimates were confirmed from the command output.
