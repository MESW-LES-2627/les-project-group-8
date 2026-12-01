# Grilling session: acting on the professor's feedback before `iter-3`

- **Date:** 2026-12-01.
- **Who:** Alef Keuffer, with Claude Code (Claude Opus 5.5) running the
  `grill-with-docs` skill (`grilling` + `domain-modeling`) from Matt Pocock's
  [Skills For Real Engineers](https://github.com/mattpocock/skills).
- **Input:** Alef's notes from a feedback talk with the professor in the lab on
  Friday 2026-11-27, and the iteration 3
  [`CLAIM.md`](../../../iterations/3/CLAIM.md).
- **Result:** the plan below, for work on branches stacked on
  [PR #238](https://github.com/MESW-LES-2627/les-project-group-8/pull/238)
  (branch `t3-alef/professor-feedback`), merging into `staging` before tag
  `iter-3`. Tickets come from `/to-tickets`. The session also committed
  [ADR 0007](../../../adr/0007-required-checks-filter-paths-inside-the-job.md)
  and the two initial board screenshots below.

This is a structured record of the session, written from the Claude Code
session log. Alef's messages are quoted word for word. The AI's questions are
shortened to their decision and its recommended answer.

## 1. How it started

> Friday I discussed with the professor about our project to get some feedback. These are the quick notes I gathered:
>
> Today in the lab
>
> Acceptance Tests -> The teacher missed our coded acceptance tests during review. We probably can make that more clear.
> CI/CD -> Should point to a file that links and describes our github actions, and our deployment (especially Render because it's not an action, that helps us get a 10 in Staing/Production server). For extra checks, we have deadlink detection in CI.
> Repository health -> We need to always have reviewers on merge requests. We also need the final screenshot of the board have assignees and those assignees need to batch what we decided at the start
> User Stories -> We need to have the user stories issues assigned at the start so the first screenshot already has the people assigned
> Product Increment -> We probably should make clear how we're incrementing in a document just so it's easy for the professor to notice.
> Sprint retrospective -> I think we're already doing the headings. Make sure to have them. He asked us to use bullet points. We need to be more concise.
> Unit Tests -> We didn't have reports. Now we have.
>
> I want to act upon the feedback. Everything flows from the claim.md, so things need to be easy to find and understand so it's easy for the professors to grade us

## 2. Facts the AI looked up

- The iteration 3 `CLAIM.md` is one flat table. Its row "Tests, policy and
  how to run" links
  [`i03.d004-testing.md`](../../../iterations/3/i03.d004-testing.md), where the
  acceptance-criteria-to-tests map sits near the end of a long document.
- The claim's CI/CD row links only the Actions page. No document describes the
  ten workflows, the Cloudflare Workers deploys, or Render
  ([`render.yaml`](../../../../render.yaml), `autoDeployTrigger: checksPass`),
  which deploys outside GitHub Actions.
- `staging` and `main` have no branch protection, and the repository rulesets
  are the organisation's two classroom rulesets. 27 of the last 30 merged PRs
  had a review; 3 had none. Alef is a repository admin. The repository is
  public.
- `backend-ci.yml`, `frontend-ci.yml` and `e2e.yml` filter with `paths:`;
  `docs-links.yml` runs on every pull request. Recent runs took about 30 s
  (backend) and about 2 min (e2e).
- GitHub's
  [troubleshooting page for required status checks](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/collaborating-on-repositories-with-code-quality-features/troubleshooting-required-status-checks):
  a workflow skipped by path filtering leaves its checks "Pending" and blocks
  merging; a job skipped by an `if:` conditional "reports 'Success'".
- Board screenshots in the repository exist only for iteration 1. Alef had the
  iteration 3 initial screenshots outside the repository: the story view shows
  four unassigned stories, the technical work view only #31 assigned. By this
  session, #183 and #184 were assigned to PedroLunet and #185 and #186 to
  Alef; stories #179–#182 were assigned.
- The iteration 3 retrospective has its three headings and nothing under them.
  The iteration 2 retrospective is written in paragraphs.
- The backlog's story column links anchors in `i03.d003-user-stories.md`, not
  the story issues.
- The per-story GIFs from `stories.yml` live on the `screenshots` branch, not
  on the tag.
- The pytest suite the repository calls "acceptance" is also the source of the
  backend coverage report, so it is evidence for two graded lines.
- `GLOSSARY.md` covers the product language only.

## 3. Questions and answers

### Round 1

| Q | Question | AI recommended |
| :- | :- | :- |
| Q1 | Target | The iteration 3 claim before `iter-3`, plus `docs/templates/claim.md` and `docs/templates/retrospective.md`; iterations 0–2 untouched |
| Q2 | Claim structure | One section per graded line, in the sheet's order, with the required permalinks under their line; no self-scores |
| Q3 | Acceptance tests | Split into their own `i03.d011-acceptance-tests.md`; `d004` keeps policy and coverage; both say the pytest suite does both jobs |
| Q4 | Pipeline doc | A living `docs/pipeline.md`: every workflow, the extra checks, and deployment including Render |
| Q5 | Required reviews | A ruleset on `staging` and `main`: pull request with 1 approval from someone other than the author |
| Q6 | Red build as a stop | Require `backend-ci`, `frontend-ci`, `e2e` and `docs-links`, and drop their path filters |
| Q7 | Board screenshots | Assign at planning before `initial-board.png`; `final-board.png` before tagging; iteration 3 gets a final screenshot and an honest note |
| Q8 | Product increment | A "Delivered in `iter-3`" table in the backlog document |
| Q9 | Retrospective format | Three headings, bullets only, at most 5 per heading, process first, the previous "Do differently" checked, a named next action |
| Q10 | Unit test report | The claim links the testing policy, the coverage tables and their two CI runs |

> Q1 CLAIM.md already exists. We should work on a different branch towards merging on staging. We'll build on top of #238. So what do you mean adding `claimd.md`?
>
> Q2 yes. But keep the table because that is given by the template
>
> Q3 yes.
>
> Q4 yes
>
> Q5 yes.
>
> Q6 No, I don't want to remove the path filters, they are good practice for efficient CI. Can't we find a better solution?
>
> Q7 I do have the screenshots, we just don't have the habit of assigning people at the start.
>
> Q8 yes
>
> Q9 Actually, we should have a Puzzle section too for things that puzzle us and we haven't quite figured out
>
> Q10 yes

### Round 2

| Q | Question | AI recommended |
| :- | :- | :- |
| Q1 | Templates | A retrospective template only; no claim template, since iteration 4 copies iteration 3's claim |
| Q2 | Claim layout | The table as the template gives it, then one `##` section per graded line below it |
| Q3 | Required checks with path filters | Move the filter into the jobs: a `changes` job with `dorny/paths-filter`, real jobs with `needs` and `if:`; require all four |
| Q4 | ADR for Q3 | Yes, ADR 0007 |
| Q5 | Ruleset bypass | No bypass, admins included |
| Q6 | Iteration 3 board evidence | Commit the initial screenshots; the team assigns #183–#186; final screenshots before tagging; the claim says assignment happened during the iteration |
| Q7 | Where the assign-at-planning rule lives | A "Do differently" bullet in the iteration 3 retrospective and its next action |
| Q8 | Puzzles heading | Fourth, after the three graded headings, same bullet rules |
| Q9 | Story GIF links | A permalink to the `screenshots` branch commit at tagging, labelled supplementary |

> Q1 We still haven't delivered iteration 3, the work we're doing now is for iteration 3. Yes add the template for retrospective.
>
> Q2 yes. What we're doing for the "Product Increment" component of the grade? Where are we pointing it to?
>
> Q3 will that add a lot of time to our CI?
>
> Q4 I think we should keep our efficiency level and try to find another way.
>
> Q5 yes
>
> Q6 183-186 are already assigned I think
>
> Q7 yes
>
> Q8 yes
>
> Q9 yes

The AI answered: the Product Increment section points to the "Delivered in
`iter-3`" table, the `iter-2...iter-3` compare and production. Actions minutes
are free on a public repository; the `changes` job adds about 10–15 s before
the real jobs on a relevant PR, and on an unrelated PR it runs alone instead of
nothing. It read the Q4 answer as meant for Q3 and asked it again.

### Round 3

| Q | Question | AI recommended |
| :- | :- | :- |
| Q1 | Required-check mechanism | (A) a `changes` job, about +10–15 s; (B) a filter step inside each job, about +2–3 s, an `if:` on every step; (C) no enforcement. Recommended A |
| Q2 | ADR | Yes, ADR 0007 for A or B |
| Q3 | Stories link issues | The "Delivered" table and `d011` link each story's issue first, then its criteria anchor |

> 10 to 15 seconds when a job requires 30 seconds (backend) is a lot. Even for 2min that's 5%
>
> Q1 A
>
> Q2 yes
>
> Q3 yes

The AI answered that most of the delay is runner start-up, and that
`dorny/paths-filter` reads the changed files from the API on `pull_request`
events, so the `changes` job needs no checkout and lands nearer 5–8 s. It
rejected a stub `paths-ignore` workflow with the same job name, because a PR
touching both areas would report two checks under one name.

### Round 4

| Q | Question | AI recommended |
| :- | :- | :- |
| Q1 | Who writes the iteration 3 retrospective | The AI drafts it from evidence; the team edits it; the ticket is done when every member has reviewed the PR |

> Q1 yes

## 4. Where Alef changed the plan

- **No claim template.** The claim for iteration 4 copies iteration 3's.
- **The claim's table stays** as the course template gives it; the line
  sections go below it.
- **Path filters stay.** Instead of dropping them, the filtering moves inside
  the jobs, so the checks can be required (ADR 0007).
- **A Puzzles heading** joins the retrospective.
- **The initial screenshots existed**; the gap is the habit of assigning at
  planning.
- **CI latency counts.** Alef weighed the `changes` job's delay against 30 s
  and 2 min runs before choosing it.

## 5. The plan

All of it lands in `staging` before tag `iter-3`. Order: the job-level filters
(4) merge before the ruleset (5) requires their checks; the documents the claim
links (2, 3, 7, 8) exist before the claim (1) links them; the final screenshots
(6) are taken last.

1. **[`CLAIM.md`](../../../iterations/3/CLAIM.md).** The table stays as the
   course template gives it. Below it, one `##` section per graded line, in the
   sheet's order (Product Vision, User Stories, Acceptance Tests, Unit Tests,
   Sprint Retrospective, Product Increment, Staging/Production server, CI/CD,
   Repository health, AI critique). Each section has one or two sentences on
   what to open and what it shows, and the deep links the table lacks. No
   self-scores.
   - User Stories: the story issues and the initial and final board
     screenshots.
   - Acceptance Tests: `i03.d011-acceptance-tests.md`.
   - Unit Tests: the testing policy (`d004#testing-policy`), the coverage
     tables (`d004#coverage`) and the two CI runs they come from.
   - Product Increment: the "Delivered in `iter-3`" table, the
     `iter-2...iter-3` compare and production.
   - Staging/Production server and CI/CD: `docs/pipeline.md`.
   - Repository health: the board screenshots, one line saying the initial
     screenshots show unassigned issues and assignment happened during the
     iteration, and the ruleset.
   - Story GIFs, wherever linked: a permalink to the `screenshots` branch
     commit taken at tagging, labelled supplementary.
2. **`i03.d011-acceptance-tests.md`**, split from `d004`: a per-story summary
   (story issue first, then its criteria anchor; its ACs; the pytest and
   Playwright tests covering them; the CI job that runs them), the full
   AC-to-test map moved from `d004`, and the GIF gallery link. `d004` keeps the
   testing policy and coverage. Both say that the backend pytest suite is the
   acceptance suite and also the source of the backend coverage. Links to the
   moved sections are fixed.
3. **`docs/pipeline.md`**, a living document linked at the tag: a table of
   every workflow (file, trigger, what it runs, whether it blocks a merge); the
   extra checks (type-check, coverage reports, the docs dead-link check,
   screenshot diffs, story GIFs); deployment (branch to environment, the
   frontend on Cloudflare Workers through `deploy.yml` and
   `deploy-staging.yml`, the backend on Render through `render.yaml` with
   `checksPass`, not an Action, and how a tag reaches production); the ruleset.
4. **Job-level path filtering** in `backend-ci.yml`, `frontend-ci.yml` and
   `e2e.yml`, per
   [ADR 0007](../../../adr/0007-required-checks-filter-paths-inside-the-job.md):
   a `changes` job with `dorny/paths-filter` and the same globs, no checkout on
   `pull_request`; the real jobs with `needs: changes` and `if:` on its output.
5. **A ruleset on `staging` and `main`:** a pull request with at least 1
   approval, the real jobs of the three workflows above and `docs-links` as
   required checks, no bypass. `staging` first; `main` once (4) has reached it.
6. **Board evidence.**
   [`initial-board.png`](initial-board.png) and
   [`initial-technical-work.png`](initial-technical-work.png) are committed.
   `final-board.png` and `final-technical-work.png` are captured just before
   tagging.
7. **Product increment:** a "Delivered in `iter-3`" table in
   [`i03.d008-iteration-backlog.md`](../../../iterations/3/i03.d008-iteration-backlog.md):
   story (issue first, then its criteria anchor), MVP outcome, status on the
   tag (done, cut or carried over), where to see it on production (route and
   GIF), known debt.
8. **Retrospective.** `docs/templates/retrospective.md` holds the format:
   - the three graded headings, in order, then **Puzzles**;
   - bullets only, at most 5 per heading, one sentence each with a link to
     evidence; process before product;
   - a first bullet checking the previous "Do differently" items against the
     compare;
   - a closing **Next action:** line naming an owner;
   - each Puzzles bullet is one open question; once resolved, it moves to a
     later retrospective's other headings.

   The AI drafts
   [`i03.d009-retrospective.md`](../../../iterations/3/i03.d009-retrospective.md)
   in this format from the evidence (board history, PRs, the iteration 2 "Do
   differently" items, this feedback), and the team edits it. Its "Do
   differently" includes "assign every selected issue, stories and technical
   work alike, before the initial screenshot is taken at planning", which is
   also the next action for iteration 4 planning. Done when every member has
   reviewed the PR.

**Not changed:** iterations 0–2 and their claims (bound, on their tags), and
the glossary ("claim", "ruleset" and "retrospective" are course and process
vocabulary, not product language).
