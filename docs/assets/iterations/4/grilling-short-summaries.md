# Grilling session: short summaries that point

- **Date:** 2026-12-18.
- **Who:** Alef Keuffer, with Claude Code (Claude Opus 5.5) running the
  `grill-with-docs` skill.
- **Result:** the decisions below. No ADR: the rule is cheap to reverse. No
  glossary entry: summaries are a writing convention, not domain language.

This is a structured record of the session. Alef's messages are quoted word for
word. The AI's questions are shortened to their decision and recommended answer.

## 1. How it started

Alef ran `/grill-with-docs` with:

> I feel like the summaries we have are too big. They should be 1 to 2
> sentences max

## 2. Facts the AI looked up

- The summaries are the `## Summary` sections that
  [`docs/writing.md`](../../../writing.md) requires at the top of every
  deliverable and living document. It asks for "one or two short paragraphs:
  what the document is, its answer or decision, and the one figure or link the
  reader needs".
- [`scripts/summaries.py`](../../../../scripts/summaries.py) checks only that
  the heading is there. On `staging` at `803a3b37` it covers 8 documents. Their
  summaries run from 49 to 174 words:

  | Document | Words |
  | :- | -: |
  | `docs/iterations/4/i04.d008-iteration-backlog.md` | 174 |
  | `docs/iterations/4/i04.d009-retrospective.md` | 164 |
  | `docs/vision.md` | 116 |
  | `docs/iterations/4/i04.d010-ai-critique.md` | 95 |
  | `docs/pipeline.md` | 81 |
  | `docs/testing.md` | 77 |
  | `docs/data-model.md` | 68 |
  | `docs/mvp.md` | 49 |

- The backlog's Summary section also holds its start date, sprint goal and
  backlog links, because the section runs to the next `##` heading.
- `openapi.yaml`'s summary is the first paragraph of `info.description`, which
  the script does not read.

After the first round, Alef changed the shape:

> One other thing, they should be bullet points. And probably should point to
> useful information instead of repeating it.

## 3. Decisions

| # | Decision | Answer |
| :--- | :--- | :--- |
| 1 | Scope | Every `## Summary`, the general rule that every document opens with a short summary, and the first paragraph of `openapi.yaml`'s `info.description`. (Q1) |
| 2 | Limit | A word cap only, with no sentence count: at most 50 words in total. Link text counts and URLs do not. (Q2, Q9) |
| 3 | Content | The summary points to information instead of repeating it. Each bullet says what its target explains. "What the document is" is left to the title. (Q3) |
| 4 | Shape | 1 to 4 bullets. Each bullet is one link plus a few words: `[target](link): what it explains`. The link goes to a heading in the same document or to another file. (Q7, Q8) |
| 5 | Nothing else in the section | The Summary section holds only its bullets. Lists, tables, `<details>` and extra paragraphs move under their own `##` heading after it. (Q4) |
| 6 | Enforcement | `scripts/summaries.py` fails unless the section is only bullets and blank lines, each bullet has a link, there are 1 to 4 bullets and there are at most 50 words. The human review before `iter-N` is tagged still judges whether each bullet is useful. (Q5, Q10) |
| 7 | A deliverable not written yet | It still links to the empty heading and says when it will be filled, for example `- [What went well](#what-went-well): filled in after the review.` (Q11) |
| 8 | `openapi.yaml` | Same bullet form, checked only by the human review. (Q12) |
| 9 | Existing summaries | The 8 summaries above are rewritten now. The frozen documents of earlier iterations stay as they are. (Q6) |

## 4. In Alef's words

Why the summaries point:

> we want to help the graders.
