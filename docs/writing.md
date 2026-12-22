# Writing guide

## Summary

- [The summary](#the-summary): the bullet form, and which documents need it.
- [Deliverables](#deliverables-the-executive-summary): the `## Summary` heading, its review and its check.
- [Why](#why): the professor's feedback behind the rule.

## The summary

Only a deliverable, a document the iteration claim (`docs/iterations/N/CLAIM.md`, see [evaluation](evaluation.md)) links to, must open with a summary. ADRs, grilling records and every other document are exempt.

The summary is short and points the reader to useful information instead of repeating it. The graders open a document and want to find the detail quickly. What the document is, the title already says.

The summary is 1 to 4 bullets. Each bullet is one link plus a few words on what its target explains:

```markdown
- [target](link): what it explains
```

- The link goes to a heading in the same document or to another file.
- The summary has at most 50 words. Link text counts; URLs do not.
- The summary holds only its bullets. Lists, tables, `<details>` blocks and extra paragraphs go under their own `##` heading after it.

Detail sits one click away from the summary, in one of two ways:

- **A heading in the same file**, for detail that belongs with the document. Long tables, evidence and reasoning can fold into a `<details>` block under that heading:

  ```html
  <details>
  <summary>See more</summary>

  The long tables, evidence and reasoning go here.

  </details>
  ```

  Leave a blank line after `<summary>` and before `</details>` so GitHub renders the Markdown inside.

- **A linked file**, for detail that stands on its own or is long enough to need its own page.

## Deliverables: the executive summary

Every deliverable opens with an executive summary in the form [above](#the-summary), so a reader who opens it from the claim finds the detail first:

- The first `##` heading after the `#` title is exactly `## Summary`.
- The summary is everything from that heading to the next `##` heading.
- Nothing but blank lines sits between the `#` title and `## Summary`. Text that used to open the document moves under its own heading after the summary.

A deliverable not written yet, such as a retrospective before the review, still links to the empty heading and says when it will be filled:

```markdown
- [What went well](#what-went-well): filled in after the review.
```

The AI agent that writes or updates a deliverable writes or updates its summary in the same change, so the summary always matches the document. A human reviews it before `iter-N` is tagged, in the same pass that fills the claim's "_To fill before tagging_" items, not before each pull request merges. That review judges whether each bullet points somewhere useful. Summaries are never generated at build time: those would be unreviewed claims about our evidence that are not on the tag. The iteration's AI critique discloses that the AI writes the summaries.

The API contract, [`openapi.yaml`](openapi.yaml), is YAML, not Markdown: its summary is the first paragraph of `info.description`, in the same bullet form. Only the human review before tagging checks it.

[`scripts/summaries.py`](../scripts/summaries.py) runs on traceability CI and fails when a document of the current iteration does not open with `## Summary`, or when its summary breaks the [bullet form](#the-summary): the section holds anything but bullets and blank lines, a bullet has no link, it has fewer than 1 or more than 4 bullets, or it has more than 50 words, counting link text and not URLs. Each failure names the document and the rule it breaks. The current iteration is the highest `docs/iterations/N/`. The check covers its deliverables (`iNN.dNNN-*.md`), the living documents the script lists, and every `.md` the iteration's claim links. An earlier iteration's documents the claim links, such as the previous retrospective, are frozen and exempt. Whether each bullet points somewhere useful is left to the review.

Decided in decision 15 of the [Pages site redesign grilling record](https://github.com/MESW-LES-2627/les-project-group-8/blob/8a61199f6df4ad3176f7c0faa0ba8d94635c62b8/docs/assets/iterations/4/grilling-staging-site-redesign.md) and in [ADR 0017](https://github.com/MESW-LES-2627/les-project-group-8/blob/8a61199f6df4ad3176f7c0faa0ba8d94635c62b8/docs/adr/0017-the-site-is-the-reading-surface-the-claim-is-the-contract.md). The check's move to traceability CI and the review before tagging are decisions 4 to 6 of the [no-site grilling record](assets/iterations/4/grilling-no-site.md), under [ADR 0018](adr/0018-the-claim-is-the-reading-surface-there-is-no-site.md). The bullet form, the 50-word cap and the check that enforces them are decided in the [short summaries grilling record](assets/iterations/4/grilling-short-summaries.md). That only deliverables need one is decision R4 of the [multi-agent run grilling record](assets/iterations/5/grilling-multi-agent-run.md).

## Why

Alef summed up the professor's iteration 3 feedback in the grilling record (Q3) as asking for "a very succinct summary, where if I wanted to understand more about it, I could be pointed to a more detailed version". Long documents overload the reader, human or agent: the point gets lost, and an agent spends its context on detail it did not need. Alef later asked that summaries "point to useful information instead of repeating it", because "we want to help the graders".

Decided in Q14 and Q14b, and quoted from Q3, of the [link-maxxing grilling record](assets/iterations/4/grilling-link-maxxing.md).
