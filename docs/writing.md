# Writing guide

Every document opens with a succinct summary. Detail sits one click away.

## The rule

Start each document with a short summary: what it is, the answer or decision, and the one figure or link the reader needs. Put everything else one click away, in one of two ways:

- **A `<details>` block** in the same file, for detail that belongs with the summary:

  ```html
  <details>
  <summary>See more</summary>

  The long tables, evidence and reasoning go here.

  </details>
  ```

  Leave a blank line after `<summary>` and before `</details>` so GitHub renders the Markdown inside.

- **A linked file**, for detail that stands on its own or is long enough to need its own page. The summary links to it.

This applies to every document, not only those the iteration claim (`docs/iterations/N/CLAIM.md`, see [evaluation](evaluation.md)) links to. Existing documents follow the rule when they are next changed; there is no sweep.

## Deliverables: the executive summary

A deliverable is a document the iteration claim links. Every deliverable opens with an executive summary in this form, which the [Pages site](pipeline.md#the-site) is to read as the summary:

- The first `##` heading after the `#` title is exactly `## Summary`.
- The summary is everything from that heading to the next `##` heading. Keep it to one or two short paragraphs: what the document is, its answer or decision, and the one figure or link the reader needs.
- Nothing but blank lines sits between the `#` title and `## Summary`. Text that used to open the document moves under its own heading after the summary.

The AI agent that writes or updates a deliverable writes or updates its summary in the same change, so the summary always matches the document. A human reviews it before `iter-N` is tagged, in the same pass that fills the claim's "_To fill before tagging_" items, not before each pull request merges. Summaries are never generated at build time: those would be unreviewed claims about our evidence that are not on the tag. A deliverable not written yet, such as a retrospective before the review, says in its summary what will be filled in. The iteration's AI critique discloses that the AI writes the summaries.

The API contract, [`openapi.yaml`](openapi.yaml), is YAML, not Markdown: its summary is the first paragraph of `info.description`.

[`scripts/summaries.py`](../scripts/summaries.py) runs on traceability CI and fails when a document of the current iteration does not open with `## Summary`. The current iteration is the highest `docs/iterations/N/`. The check covers its deliverables (`iNN.dNNN-*.md`), the living documents the script lists, and every `.md` the iteration's claim links. An earlier iteration's documents the claim links, such as the previous retrospective, are frozen and exempt.

Decided in decision 15 of the [Pages site redesign grilling record](https://github.com/MESW-LES-2627/les-project-group-8/blob/8a61199f6df4ad3176f7c0faa0ba8d94635c62b8/docs/assets/iterations/4/grilling-staging-site-redesign.md) and in [ADR 0017](https://github.com/MESW-LES-2627/les-project-group-8/blob/8a61199f6df4ad3176f7c0faa0ba8d94635c62b8/docs/adr/0017-the-site-is-the-reading-surface-the-claim-is-the-contract.md). The check's move to traceability CI and the review before tagging are decisions 4 to 6 of the [no-site grilling record](assets/iterations/4/grilling-no-site.md), under [ADR 0018](adr/0018-the-claim-is-the-reading-surface-there-is-no-site.md).

## Why

Alef summed up the professor's iteration 3 feedback in the grilling record (Q3) as asking for "a very succinct summary, where if I wanted to understand more about it, I could be pointed to a more detailed version". Long documents overload the reader, human or agent: the point gets lost, and an agent spends its context on detail it did not need.

Decided in Q14 and Q14b, and quoted from Q3, of the [link-maxxing grilling record](assets/iterations/4/grilling-link-maxxing.md).
