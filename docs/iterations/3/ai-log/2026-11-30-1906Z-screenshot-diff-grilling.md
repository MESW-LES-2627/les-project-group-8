# A plan for a screenshot diff that ignores moved content

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.5), with the `grill-with-docs` skill (`grilling` + `domain-modeling`).
- **Outcome:** A plan to replace Playwright's diff image in the PR screenshot comment with a row-aligned diff. Record: [grilling-screenshot-diff.md](../../../assets/iterations/3/grilling-screenshot-diff.md). Ticket: [#233](https://github.com/MESW-LES-2627/les-project-group-8/issues/233).
- **Delegated:** Found why the Diff column on [#229](https://github.com/MESW-LES-2627/les-project-group-8/pull/229) was mostly red: Playwright compares by pixel position, and an 83px insertion moved every row below it. Tested a row-by-row alignment on the #229 images (over 99% of rows matched). Compared component-level and hosted visual-diff tools, and which need an account. Proposed the decisions and wrote the record. Later, with `/to-tickets`, drafted the ticket and created #233 on the Iteration 3 board.
- **What we decided ourselves, and why:** Alef asked whether our own script makes the pipeline brittle. We kept Playwright for detecting changed screens and added a fallback to its diff image when under 50% of rows match. Alef asked about component-level diffs and accounts. We kept the current setup because those tools also compare by pixel position. Alef chose one ticket over two, and an estimate of 2.
- **How we checked:** The alignment was run on the real before and after PNGs of #229, desktop and mobile.
- **Notes:** The 6-row (desktop) and 4-row (mobile) changed blocks were not opened to see what they are.
