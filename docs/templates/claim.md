# Claim template

Copy everything below the horizontal rule into `docs/iterations/N/CLAIM.md`, replace `N`, `N-1` and the placeholders, and keep every link a permalink through the `iter-N` tag ([evaluation](../evaluation.md#rules-that-cap-scores)).

## Format rules

- **The claim is the reading surface.** It is the only page a grader reads; there is no site ([ADR 0018](../adr/0018-the-claim-is-the-reading-surface-there-is-no-site.md)).
- **One `##` section per line, in sheet order.** The Finale's claim adds `## Product Delivery` last.
- **Links, not prose.** Each section names what to open and links it. Never type a figure the CI generates ([ADR 0014](../adr/0014-generated-views-are-published-never-committed.md)); embed the badge instead.
- **No self-score.** No score, band or "meets 8–10" label.

---

# CLAIM — Iteration N

Team: Group 8 — PoolWithFriends

[![MVP progress](https://mesw-les-2627.github.io/les-project-group-8/iter-N/badge.svg)](https://github.com/MESW-LES-2627/les-project-group-8/releases/tag/iter-N#product-increment)

| What | Link |
| --- | --- |
| This tag | [`iter-N`](https://github.com/MESW-LES-2627/les-project-group-8/tree/iter-N) |
| Changes since previous tag | [`iter-(N-1)...iter-N`](https://github.com/MESW-LES-2627/les-project-group-8/compare/iter-(N-1)...iter-N) |
| Generated views | [Release `iter-N`](https://github.com/MESW-LES-2627/les-project-group-8/releases/tag/iter-N) and its [Pages copy](https://mesw-les-2627.github.io/les-project-group-8/iter-N/) |
| Vision | [Vision](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-N/docs/vision.md) |
| MVP and Definition of Done | [MVP](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-N/docs/mvp.md) |
| Stories in this increment | [Iteration backlog](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-N/docs/iterations/N/iNN.d008-iteration-backlog.md) |
| Tests, policy and how to run | [Testing](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-N/docs/testing.md) |
| Data model | [Data model](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-N/docs/data-model.md) |
| API contract | [API contract](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-N/docs/openapi.yaml) |
| Pipeline | [`docs/pipeline.md`](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-N/docs/pipeline.md) |
| Retrospective | [Retrospective](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-N/docs/iterations/N/iNN.d009-retrospective.md) |
| AI critique | [AI critique](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-N/docs/iterations/N/iNN.d010-ai-critique.md) |
| Raw AI log | [Session entries](https://github.com/MESW-LES-2627/les-project-group-8/tree/iter-N/docs/iterations/N/ai-log) |
| Production | [Production app](https://les-frontend.les-h.workers.dev) |
| Staging | [Staging app](https://les-frontend-staging.les-h.workers.dev) |

## Product Vision

Link the Vision (the Product Vision Board and its non-goals) and the MVP (its outcomes and the Definition of Done).

## User Stories

Link the stories in this increment: the iteration backlog, the generated story index, and the iteration board.

## Acceptance Tests

Link the generated AC-to-test matrix and the CI jobs on the tag that run the acceptance suites.

## Unit Tests

Link the testing policy (what is tested and what is not, and why) and the metrics report.

## Sprint Retrospective

Link the retrospective, and the previous retrospective's "Do differently" items it checks against the compare.

## Product Increment

State the review verdict ("accept", "accept with debt" or "a different product") and its reason, and link the Release's Product Increment and the compare.

## Staging/Production server

Link production and staging, and the deployment section of `docs/pipeline.md` that maps each to its branch.

## CI/CD

Link the workflows, the extra checks and the required status checks in `docs/pipeline.md`.

## Repository health

Link the board, the ruleset and the pull requests that brought the increment in.

## AI critique

Link this iteration's AI critique and its raw session entries.
