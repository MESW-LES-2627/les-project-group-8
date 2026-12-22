# Split the showcase captures into one file per screen

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.6) as a worker of the [multi-agent run](../../../assets/iterations/5/grilling-multi-agent-run.md), following the `implement`, `code-review` and `pr` skills from Matt Pocock's [Skills For Real Engineers](https://github.com/mattpocock/skills).
- **Outcome:** `screens.showcase.ts` became one file per screen in `frontend/e2e/showcase/` and a shared helper, for [#740](https://github.com/MESW-LES-2627/les-project-group-8/issues/740). The snapshot names are the same, and the guards for the base app are gone.
- **Delegated:** The AI split the file, moved its setup from the UI to the database, removed the guards from the shared helpers, and compared every image with the base's.
- **What we decided ourselves, and why:** Repoint the links to the deleted file in older AI logs and one grilling record to a permalink, because the link check is required.
- **Where it was wrong:** The first version changed more images than it had to: it captured some screens from another scroll or mouse position than the base. Following the base's steps for those screens fixed them.
- **How we checked:** Two captures of the base and four of the branch, in both viewports, compared image by image.
- **Notes:** The text that shifts by a pixel between runs of the same code comes from Google Fonts, which answered about 1 request in 30 with other font files. The showcase specs now ask again when that happens.
