# Split the story recordings into one file per story

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.6) as a worker of the [multi-agent run](../../../assets/iterations/5/grilling-multi-agent-run.md), following the `implement`, `code-review` and `pr` skills from Matt Pocock's [Skills For Real Engineers](https://github.com/mattpocock/skills).
- **Outcome:** `stories.story.ts` became 50 files in `frontend/e2e/stories/` and a shared helper, for [#741](https://github.com/MESW-LES-2627/les-project-group-8/issues/741). The recorded titles are the same.
- **Delegated:** The AI split the file with a script, moved the shared code to the helper, and narrowed Home's Explore list in the US39, US41 and US42 recordings.
- **What we decided ourselves, and why:** Repoint six links to the deleted file in older AI logs to a permalink, although the ticket kept the docs unchanged, because the link check is required.
- **How we checked:** A script compared every test body with the original: only US3 (a comment), US39, US41 and US42 differ. A temporary probe logged each Pool linked on camera and its Creator, and found none from another story. `STORIES=1 pnpm test:e2e --workers=4` then passed three times in a row. The AI reviewed its own diff, with no separate review agent.
- **Notes:** Two earlier runs failed when the local Docker VM stopped. In another, right after the VM restarted, US42 timed out in its first off-camera login, before the lines this change touches. Its trace was overwritten, so the cause is not known; it did not happen again in the next four runs.
