# Vision poster v3 embedded in the living vision board

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.5), `implement` and `code-review` skills, headless Chrome for the exports.
- **Outcome:** #694: [`vision-poster.html`](../../../assets/vision-poster.html) with its [PNG](../../../assets/vision-poster.png) and [PDF](../../../assets/vision-poster.pdf), shown in [`docs/vision.md`](../../../vision.md) before the Vision block.
- **Delegated:** the AI found the only worktree holding poster v3, copied its HTML, changed the footer to "Full board: docs/vision.md", exported the PNG (1588×1123) and the A3 PDF with headless Chrome, wrote the alt text and the print link, added the poster to the `## Summary`, ran the docs-links check and ran a two-axis review.
- **What we decided ourselves, and why:** Alef confirmed the source worktree before the AI copied from it.
- **Where it was wrong:** the standards reviewer flagged the podium What panel as breaking the grilling's Q8 and Q14; the ticket ships v3 as it is and leaves the new panel to #695, so the finding was dismissed.
- **How we checked:** lychee with the CI's arguments over every Markdown file (0 errors); the AI looked at the exported PNG; the review checked each acceptance criterion.
- **Notes:** the Pages site renders the image through the document renderer on `feat/implement-spec-636`, which rewrites a relative image path to `https://github.com/<repo>/raw/<target>/docs/assets/vision-poster.png`, so the poster shows once the rendered ref contains the PNG. The `## Summary` change waits for a human review in the PR.
