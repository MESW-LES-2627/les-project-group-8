# Write the pointing-bullets summary rule into the writing guide

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.5), `implement` and `code-review` skills, `gh`, git, lychee.
- **Outcome:** [`docs/writing.md`](../../../writing.md) and [`docs/openapi.yaml`](../../../openapi.yaml) follow the short summaries rule, for [#706](https://github.com/MESW-LES-2627/les-project-group-8/issues/706).
- **Delegated:** Rewrote the guide's rule and deliverable sections for 1 to 4 pointing bullets within 50 words, gave the guide its own bullet summary, added the example for a deliverable not written yet, pointed to [#709](https://github.com/MESW-LES-2627/les-project-group-8/issues/709) for the check, and put three pointing bullets at the top of `openapi.yaml`'s `info.description`. Two sub-agents reviewed the change against the repo's standards and the issue.
- **How we checked:** Counted the summary words without URLs, parsed `openapi.yaml` with Ruby's YAML, ran `scripts/summaries.py` and lychee offline on the guide.
- **Notes:** `info.description` switched from a folded (`>`) to a literal (`|`) block so the bullets keep their line breaks.
