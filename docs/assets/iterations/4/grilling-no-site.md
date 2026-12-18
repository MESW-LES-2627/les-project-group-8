# Grilling session: after the site redesign, no site

- **Date:** 2026-12-17 to 2026-12-18.
- **Who:** Alef Keuffer, with Claude Code (Claude Opus 5.5) running the
  `grill-with-docs` skill.
- **Result:** [ADR 0018](../../../adr/0018-the-claim-is-the-reading-surface-there-is-no-site.md),
  which supersedes [ADR 0017](../../../adr/0017-the-site-is-the-reading-surface-the-claim-is-the-contract.md),
  and the decisions below.

This is a structured record of the session. Alef's messages are quoted word for
word. The AI's questions are shortened to their decision and recommended answer.

## 1. How it started

Alef ran `/grill-with-docs` on
[#665](https://github.com/MESW-LES-2627/les-project-group-8/pull/665)
("feat(site): Pages site redesign, the site is the reading surface"):

> Ignoring the github pages part.

The AI first read this as "grill everything in #665 except the site" and asked
about the shared colour tokens, the story stills and splitting the pull request
into a stack. Alef corrected it:

> We aren't gonna have a site anymore. What are you talking about?

## 2. Facts the AI looked up

- #665 was closed unmerged on 2026-12-17. It closed 19 issues: the epic #636
  and #637–#654.
- #643 (every deliverable opens with an executive summary) is closed as
  completed. Its rule is in `docs/writing.md` on `staging`, and its check is
  `site/src/lib/summaries.test.ts`, which hardcodes iteration 4 and the
  `i04.d008`/`i04.d009` file names.
- The other 18 issues were still open.
- `#665`'s fix that drops Obsolete stories from the Product Increment
  (`scripts/product_increment.py`) is not on `staging`.
- On `staging`: `site/` is built and deployed by `publish.yml`, with
  `site-ci.yml` and site captures in `screenshots.yml`.
  `docs/templates/claim.md` and `docs/iterations/4/CLAIM.md` open with a
  "Start here" link to the site. The claim's badge and "Pages copy" links point
  at what `publish.yml` generates on `gh-pages` (ADR 0014).

## 3. Decisions

| # | Decision | Answer |
| :--- | :--- | :--- |
| 1 | What "no site" removes | The `site/` app: no build, deploy, CI or captures. `gh-pages` keeps only `publish.yml`'s generated views and `badge.svg`, so ADR 0014 holds. (Q12) |
| 2 | ADR 0017 | Superseded by ADR 0018. "Start here" leaves the claim template and `docs/iterations/4/CLAIM.md`. The template's "headings exactly as below" rule goes; one section per line in sheet order stays as convention. Site mentions in `evaluation.md`, `pipeline.md`, `testing.md`, `AGENTS.md` and `writing.md` are fixed. (Q13) |
| 3 | Story stills | Dropped, with the same-still gate, the gallery `stills` field and the story edits made for distinct last frames. Nothing reads them. (Q14) |
| 4 | Executive summaries | Kept: every deliverable opens with `## Summary`. The check moves out of `site/` to `scripts/test_summaries.py` on traceability CI. (Q15) |
| 5 | Which iteration the check reads | Derived: the highest `docs/iterations/N/`, its deliverables found by pattern, the living documents listed, plus every `.md` the claim links. Never hardcoded. (Q7) |
| 6 | Human review of summaries | Not before merging. Before `iter-N` is tagged, in the same pass that fills the claim's "_To fill before tagging_" items. `writing.md` says so. (Q4, Q9, Q19) |
| 7 | Shared colour tokens | Not needed: they existed for the site. (Q5, Q8, moot) |
| 8 | The 18 open issues from #665 | Closed as not planned, each with a comment linking ADR 0018. (Q16, Q18) |
| 9 | What is salvaged | Two standalone pull requests to `staging`: the summaries check move (with decisions 5 and 6), and the Obsolete-story fix in `product_increment.py`. (Q16, Q17) |

Superseded during the session: decisions to warn rather than fail on two equal
stills (Q1) and to limit a recording's extra steps to its own outcome (Q2) fell
away with decision 3. The stacked-PR layering (Q6, Q10, Q11) fell away with
decision 1.

## 4. In Alef's words

> Our goal is progressive disclosure and not overwhelming the reader.

Why the site was dropped:

> The reason the site was dropped was because the team heavily disagreed.
> There was a whole other conversation in another claude session about it

At Alef's request, the AI read that other session and summarized the team's
objections in ADR 0018: size, scope, evaluation risk and process. The
interpersonal parts of that conversation are left out on purpose.
