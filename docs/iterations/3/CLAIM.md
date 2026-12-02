# CLAIM — Iteration 3

Team: Group 8 — PoolWithFriends

Tag: [`iter-3`](https://github.com/MESW-LES-2627/les-project-group-8/tree/iter-3).
Previous tag: [`iter-2`](https://github.com/MESW-LES-2627/les-project-group-8/tree/iter-2).

| What | Link |
| --- | --- |
| This tag | [`iter-3`](https://github.com/MESW-LES-2627/les-project-group-8/tree/iter-3) |
| Changes since previous tag | [`iter-2...iter-3`](https://github.com/MESW-LES-2627/les-project-group-8/compare/iter-2...iter-3) |
| Vision | [Vision](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/iterations/3/i03.d001-vision.md) |
| MVP and Definition of Done | [MVP](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/iterations/3/i03.d002-mvp.md) |
| Stories in this increment | [Iteration backlog](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/iterations/3/i03.d008-iteration-backlog.md) |
| Story criteria | [User stories](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/iterations/3/i03.d003-user-stories.md) |
| Tests, policy and how to run | [Testing](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/iterations/3/i03.d004-testing.md) |
| Data model | [Data model](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/iterations/3/i03.d006-data-model.md) |
| API contract | [API contract](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/iterations/3/i03.d007.openapi.yaml) |
| Retrospective | [Retrospective](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/iterations/3/i03.d009-retrospective.md) |
| AI critique | [AI critique](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/iterations/3/i03.d010-ai-critique.md) |
| Raw AI log | [Session entries](https://github.com/MESW-LES-2627/les-project-group-8/tree/iter-3/docs/iterations/3/ai-log) |
| Production | [Production app](https://les-frontend.les-h.workers.dev) |
| Staging | [Staging app](https://les-frontend-staging.les-h.workers.dev) |
| CI/CD Pipeline | [GitHub Actions](https://github.com/MESW-LES-2627/les-project-group-8/actions) |

## Product Vision

Open [`i03.d001-vision.md`](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/iterations/3/i03.d001-vision.md) for the filled-in Product Vision Board (vision, target group, prioritised needs, product, and business goals with explicit non-goals) and stakeholders. Open [`i03.d002-mvp.md`](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/iterations/3/i03.d002-mvp.md) for the six MVP outcomes, core user journey, and Definition of Done.

## User Stories

Open the four selected story issues — [#179](https://github.com/MESW-LES-2627/les-project-group-8/issues/179) (US28), [#180](https://github.com/MESW-LES-2627/les-project-group-8/issues/180) (US33), [#181](https://github.com/MESW-LES-2627/les-project-group-8/issues/181) (US30), and [#182](https://github.com/MESW-LES-2627/les-project-group-8/issues/182) (US32) — alongside [`i03.d008-iteration-backlog.md`](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/iterations/3/i03.d008-iteration-backlog.md) and [`i03.d003-user-stories.md`](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/iterations/3/i03.d003-user-stories.md) for estimates, MVP-outcome links, and acceptance criteria. Compare the initial board screenshots ([`initial-board.png`](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/assets/iterations/3/initial-board.png), [`initial-technical-work.png`](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/assets/iterations/3/initial-technical-work.png)) against the final board screenshots ([`final-board.png`](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/assets/iterations/3/final-board.png), [`final-technical-work.png`](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/assets/iterations/3/final-technical-work.png)) and the [iteration 3 board](https://github.com/orgs/MESW-LES-2627/projects/26).

## Acceptance Tests

Open [`i03.d011-acceptance-tests.md`](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/iterations/3/i03.d011-acceptance-tests.md) for the per-story summary and full AC-to-test map covering the backend pytest acceptance suite (`backend/tests/acceptance/`, CI job `test`) and Playwright end-to-end specs (`frontend/e2e/`, CI job `e2e`). The [story GIF gallery](https://github.com/MESW-LES-2627/les-project-group-8/blob/ea489a8e9dc57bd238ceefe08313a16365a5cfaa/stories/README.md) (supplementary) shows each recorded user story in the running app.

## Unit Tests

Open the [testing policy](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/iterations/3/i03.d004-testing.md#testing-policy) for what each test layer covers and what is excluded (and why), and the [coverage tables](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/iterations/3/i03.d004-testing.md#coverage) for per-file line and branch coverage. The tables come from [Backend CI run 45598570704](https://github.com/MESW-LES-2627/les-project-group-8/actions/runs/45598570704) (pytest, which also serves as the acceptance suite) and [Frontend CI run 45610819107](https://github.com/MESW-LES-2627/les-project-group-8/actions/runs/45610819107) (Vitest unit and component tests).

## Sprint Retrospective

Open [`i03.d009-retrospective.md`](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/iterations/3/i03.d009-retrospective.md) for the bullet-point retrospective (What went well, What did not go well, Do differently, and Puzzles), starting with a check of [iteration 2's "Do differently"](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/iterations/2/i02.d009-retrospective.md#do-differently) against the compare and closing with a named next action.

## Product Increment

Open the ["Delivered in `iter-3`" table](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/iterations/3/i03.d008-iteration-backlog.md#delivered-in-iter-3) for each selected story's MVP outcome, status on the tag, production route, and known debt, alongside the [story GIF gallery](https://github.com/MESW-LES-2627/les-project-group-8/blob/ea489a8e9dc57bd238ceefe08313a16365a5cfaa/stories/README.md) (supplementary). Review the full change set in [`iter-2...iter-3`](https://github.com/MESW-LES-2627/les-project-group-8/compare/iter-2...iter-3) and try the running increment on [production](https://les-frontend.les-h.workers.dev).

## Staging/Production server

Open [production](https://les-frontend.les-h.workers.dev) and [staging](https://les-frontend-staging.les-h.workers.dev), and see [Deployment in `docs/pipeline.md`](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/pipeline.md#deployment) for how each branch maps to its Cloudflare Workers frontend and Render backend ([`render.yaml`](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/render.yaml), which deploys via `checksPass` outside GitHub Actions) and how tag `iter-3` reaches production through a promotion PR.

## CI/CD

Open [`docs/pipeline.md`](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/pipeline.md) for the table of all eleven [GitHub Actions](https://github.com/MESW-LES-2627/les-project-group-8/actions) workflows, [extra checks](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/pipeline.md#extra-checks) (type-check, coverage reports, offline Markdown dead-link check, PR screenshot diffs, and story GIFs), and the [required status checks](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/pipeline.md#ruleset) that block a red build from merging.

## Repository health

Open the initial board screenshots ([`initial-board.png`](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/assets/iterations/3/initial-board.png), [`initial-technical-work.png`](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/assets/iterations/3/initial-technical-work.png)), the final board screenshots ([`final-board.png`](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/assets/iterations/3/final-board.png), [`final-technical-work.png`](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/assets/iterations/3/final-technical-work.png)), the [iteration 3 board](https://github.com/orgs/MESW-LES-2627/projects/26), and the [`staging and main` ruleset](https://github.com/MESW-LES-2627/les-project-group-8/rules/28493042) (documented in [`docs/pipeline.md#ruleset`](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/pipeline.md#ruleset)), which requires an approving review and all four checks with no bypass. The initial screenshots show unassigned issues because assignment happened during the iteration rather than at planning.

## AI critique

Open [`i03.d010-ai-critique.md`](https://github.com/MESW-LES-2627/les-project-group-8/blob/iter-3/docs/iterations/3/i03.d010-ai-critique.md) for the group's iteration 3 disclosure (tools used, key human decision, concrete miss with fix link, and verdict), backed by the raw session entries in [`docs/iterations/3/ai-log/`](https://github.com/MESW-LES-2627/les-project-group-8/tree/iter-3/docs/iterations/3/ai-log).
