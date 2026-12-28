# Pipeline

## Summary

- [Ruleset](#ruleset): how a change reaches `staging` or `main`, and its five required checks.
- [Workflows](#workflows): what each workflow runs, when, and whether it blocks a merge.
- [Deployment](#deployment): how a merge reaches staging and a tag reaches production.
- [Generated views](#generated-views): what `publish.yml` publishes on each push and tag.

## Overview

A change reaches `staging` or `main` only through a pull request with one approval and five passing required checks (`test`, `verify`, `e2e`, `lychee`, `traceability`), and nobody can bypass them. Production and staging each run a Cloudflare Workers frontend and a Render backend. Each merge to `staging` deploys the staging environment; a promotion pull request takes `staging` to `main` and production, and the `iter-N` tag marks that merge commit. On each push to `staging` and each tag, `publish.yml` publishes the generated views.

## Environments

How a change is checked and how it reaches staging and production. This is a
living document: update it in the same PR that changes a workflow or the
Render Blueprint, and whenever the branch rules change.

| Environment | Frontend (Cloudflare Workers) | Backend (Render) |
| --- | --- | --- |
| Production | <https://les-frontend.les-h.workers.dev> | <https://les-backend-ocd4.onrender.com> |
| Staging | <https://les-frontend-staging.les-h.workers.dev> | <https://les-backend-staging.onrender.com> |

## Workflows

Every workflow in [`.github/workflows/`](../.github/workflows/). Feature PRs
target `staging`; `staging` is promoted to `main` by a PR (see
[Deployment](#deployment)).

| File | Trigger | What it runs | Blocks a merge |
| --- | --- | --- | --- |
| [`backend-ci.yml`](../.github/workflows/backend-ci.yml) | Every PR; push to `main` or `staging` changing `backend/`, `supabase/`, the scripts it uses or the workflow; manual; called by `publish.yml` | pytest with line and branch coverage (`test` job) | Yes: required check `test` |
| [`frontend-ci.yml`](../.github/workflows/frontend-ci.yml) | Every PR; push to `main` or `staging` changing `frontend/` or the workflow; manual | Type-check, Vitest with coverage, build (`verify` job) | Yes: required check `verify` |
| [`e2e.yml`](../.github/workflows/e2e.yml) | Every PR, skipping its job unless the PR changes `frontend/`, `backend/`, `supabase/`, the scripts it uses or the workflow; manual; called by `publish.yml` | Playwright against a throwaway local Supabase ([ADR 0005](adr/0005-e2e-tests-use-a-throwaway-local-supabase.md)) (`e2e` job) | Yes: required check `e2e` |
| [`docs-links.yml`](../.github/workflows/docs-links.yml) | Every PR; manual | lychee over every Markdown file, offline (`lychee` job) | Yes: required check `lychee` |
| [`traceability.yml`](../.github/workflows/traceability.yml) | Every PR; push to `main` or `staging`; manual | The AC-to-test matrix in the run's summary, failing on a test that names an unknown or superseded AC, and the summaries check ([Extra checks](#extra-checks)) (`traceability` job) | Yes: required check `traceability` |
| [`publish.yml`](../.github/workflows/publish.yml) | Push to `staging`; push of an `iter-*` tag; manual on one of those refs | The [generated views](#generated-views) to GitHub Pages, and for a tag the GitHub Release (`find` and `publish` jobs; calls Backend CI and E2E on a miss) | No (runs after merge or tag) |
| [`screenshots.yml`](../.github/workflows/screenshots.yml) | PR changing `frontend/` or the workflow | Before and after screenshots of each changed screen, in a PR comment | No, by design |
| [`stories.yml`](../.github/workflows/stories.yml) | Push to `staging` changing `frontend/`, `backend/`, `supabase/`, `scripts/local-supabase.sh` or the workflow; manual | One GIF per user story, published to the `screenshots` branch | No (runs after merge) |
| [`deploy-staging.yml`](../.github/workflows/deploy-staging.yml) | Push to `staging` changing `frontend/` or the workflow; manual | Builds and deploys the staging frontend | No (runs after merge) |
| [`deploy.yml`](../.github/workflows/deploy.yml) | Push to `main` changing `frontend/` or the workflow; manual | Builds and deploys the production frontend | No (runs after merge) |
| [`link-closing-issues.yml`](../.github/workflows/link-closing-issues.yml) | PR into any branch but `main` opened, edited, reopened, synchronized, ready for review or closed; hourly; manual | Links the issues the PR body closes, and closes them once its commits are in `staging` ([ADR 0006](adr/0006-stories-close-on-merge-into-staging.md)) | No |
| [`board-in-review.yml`](../.github/workflows/board-in-review.yml) | PR into any branch but `main` opened, edited, reopened, synchronized or ready for review; hourly; manual | Requests the reviewers in [`.github/reviewers.txt`](../.github/reviewers.txt) except the author, and sets `In review` on issues the PR body closes when they are still `To do` or `In progress` ([Issue tracker](agents/issue-tracker.md)) | No |
| [`close-epic.yml`](../.github/workflows/close-epic.yml) | Issue closed; called by `link-closing-issues.yml` | Closes an epic once all its stories are closed | No |
| [`pr-labels.yml`](../.github/workflows/pr-labels.yml) | PR into any branch opened, edited, synchronized or reopened | Sets a kind label when the PR has none (failing when it still has none) and adds area labels from changed paths ([PR labels](agents/pr-labels.md)) (`kind` and `area` jobs) | No |
| [`story-estimates.yml`](../.github/workflows/story-estimates.yml) | Daily at 05:17 UTC; manual (`dry_run` input); PR changing the script, `scripts/board.py`, their tests or the workflow | Sets each story's `Estimate` on the open iteration board to the sum of its Tasks ([Issue tracker](agents/issue-tracker.md)); PR runs only test | No |
| CodeQL (a repository setting, no file) | Push to `main`; PR into `main`; weekly once one of those has run | GitHub's code scanning ([Extra checks](#extra-checks)) | No |

A PR into `staging` or `main` merges only once the five required checks pass and
the PR is approved (see [Ruleset](#ruleset)).

Backend CI, Frontend CI, E2E and Traceability run on every PR but filter paths inside the
job: a small `changes` job decides, and a real job that has nothing to check
is skipped, which GitHub reports as success. A workflow skipped by `paths:`
would leave a required check pending forever
([ADR 0007](adr/0007-required-checks-filter-paths-inside-the-job.md)).

## Extra checks

Besides the tests, CI does the following.

- **Type-check.** `pnpm check` (svelte-check) in
  [`frontend-ci.yml`](../.github/workflows/frontend-ci.yml), before the tests.
- **Coverage reports.** [`backend-ci.yml`](../.github/workflows/backend-ci.yml)
  and [`frontend-ci.yml`](../.github/workflows/frontend-ci.yml) write a line
  and branch coverage table to the run's summary and upload the HTML report as
  an artifact (`backend-coverage-html`, `frontend-coverage-html`). Report
  only: no threshold fails the run.
- **JUnit results by key.** [`backend-ci.yml`](../.github/workflows/backend-ci.yml)
  uploads its JUnit XML as artifact `junit-<key>-backend`, and
  [`e2e.yml`](../.github/workflows/e2e.yml) as `junit-<key>-e2e`, kept 90
  days. The key, from [`scripts/test-key.sh`](../scripts/test-key.sh), is the
  git tree hash of what the tests depend on, so a docs-only commit keeps it.
  Both suites require every acceptance test to name the acceptance criteria it
  checks, or to say why it checks none. In the backend, each test under an
  `acceptance/` directory has the pytest marker `ac` or `no_ac` with a reason
  ([`backend/tests/ac_markers.py`](../backend/tests/ac_markers.py)), or
  collection fails. In the E2E suite, each test in a spec that imports
  [`frontend/e2e/ac-tags.ts`](../frontend/e2e/ac-tags.ts) starts its title with
  its AC ids and has one Playwright tag `@ac:<id>` per id, or has the
  annotation `{ type: 'no-ac', description: '<reason>' }`; a test with
  neither, or with both, fails. In both XMLs each id is an `ac` property of the
  test; an E2E `no-ac` reason is a `no-ac` property.
- **AC-to-test matrix.** [`traceability.yml`](../.github/workflows/traceability.yml)
  runs [`scripts/traceability.py`](../scripts/traceability.py) and writes its
  matrix (story, AC, tests, result) and its gaps to the run's summary. It reads
  the [story files](stories/README.md), the AC ids the tests name, and the
  `junit-<key>-backend` and `junit-<key>-e2e` artifacts of the commit's key
  when they exist. It never waits for them: a suite with no artifact yet shows
  its tests as "no result yet", and a rerun picks the results up. The summary
  names the run and commit each suite's results came from. It fails when a test
  names an unknown or superseded AC, a story file misses a required field, an
  AC id cell is not a valid id, or an AC id belongs to another story or is
  listed twice. An AC with no test is a gap, not a failure; the story file's
  `manual:` field can give the reason it is checked by hand.
  Above the matrix, the summary shows each story's [derived status](#story-status-and-mvp-progress)
  and the MVP progress, overall and per outcome, each as "N of M stories".
- **Executive summaries.** The same job runs
  [`scripts/summaries.py`](../scripts/summaries.py), which fails when a
  living document the script lists, a deliverable of the current iteration or
  a document its claim links does not open with `## Summary`, or when the
  summary is not a few short bullets with a link each
  ([the executive summary](writing.md#deliverables-the-executive-summary)).
  An earlier iteration's documents are exempt.
  Its paths filter includes Markdown under `docs/`.
- **Docs dead-link check.** [`docs-links.yml`](../.github/workflows/docs-links.yml)
  checks every local link and `#anchor` in every Markdown file. Links to the
  `iter-N` tags resolve to the checkout, so a claim's permalinks are checked
  before the tag exists.
- **The scripts' own tests.** Each `scripts/test_*.py` runs in at least one of
  [`traceability.yml`](../.github/workflows/traceability.yml),
  [`publish.yml`](../.github/workflows/publish.yml) and
  [`story-estimates.yml`](../.github/workflows/story-estimates.yml), before the
  scripts that the workflow uses, so a failing test stops the run.
- **Screenshot diffs.** A changed pixel never fails
  [`screenshots.yml`](../.github/workflows/screenshots.yml). It fails when it can't
  capture the PR's screens, such as when a showcase spec fails, or can't publish
  the comment. The [frontend README](../frontend/README.md#showcase-screenshots)
  says how it captures the screens and pairs the images.
- **Story GIFs.** [`stories.yml`](../.github/workflows/stories.yml) records
  each test in the `*.story.ts` specs on every push to `staging` that changes
  the app, and rewrites the
  [story gallery](https://github.com/MESW-LES-2627/les-project-group-8/blob/screenshots/stories/README.md)
  on the `screenshots` branch. A failed story is left out and fails the run.
- **Code scanning.** GitHub's CodeQL default setup, on since 2026-12-28, scans
  the Python, the JavaScript and TypeScript, and the workflows. It does not run
  on pull requests into `staging`, so a change is first scanned in its
  [promotion](#deployment) to `main`. Its runs are under
  [CodeQL in the Actions tab](https://github.com/MESW-LES-2627/les-project-group-8/actions/workflows/github-code-scanning/codeql).

## Generated views

[`publish.yml`](../.github/workflows/publish.yml) publishes the views that are
generated, never committed ([ADR 0014](adr/0014-generated-views-are-published-never-committed.md)):
the [Product Increment](#product-increment), the MVP progress, the AC-to-test matrix, the story index, the epic map,
the iteration backlog and the board history.

| Ref | Pages directory | Release |
| --- | --- | --- |
| `staging`, on each push | `/staging/`, replaced each time | None |
| Tag `iter-N`, when pushed | `/iter-N/`, frozen | `iter-N`, titled "Iteration N" |

Each directory is served under `https://mesw-les-2627.github.io/les-project-group-8/`, such as <https://mesw-les-2627.github.io/les-project-group-8/staging/>; the root has no page. Pages
serves the `gh-pages` branch, and each run replaces only its own directory,
so the `/iter-N/` directories accumulate. The first run creates `gh-pages`;
after it, an admin sets Settings > Pages to deploy from the `gh-pages` branch,
`/` (root), once. A manual run publishes the ref it runs on:
`gh workflow run publish.yml --ref iter-N`. Any other ref fails.

1. **`find`** picks the directory and computes the [test results key](#extra-checks).
   For each suite it looks for a `junit-<key>-<suite>` artifact whose
   uploading job passed (`test` for backend, `e2e` for E2E), with
   [`scripts/junit-artifacts.sh`](../scripts/junit-artifacts.sh) `--passed`:
   a failed job uploads its XML too, so its results are not reused. Results
   reused from a PR run name their commit "PR head `<sha>`".
2. **`backend`** and **`e2e`** run only for a suite with no such artifact:
   they call [`backend-ci.yml`](../.github/workflows/backend-ci.yml) and
   [`e2e.yml`](../.github/workflows/e2e.yml), which have a `workflow_call`
   trigger for this. Reusing a passed run avoids a flaky E2E rerun at tag
   time, which would leave no Release and dead claim links (grilling Q21).
3. **`publish`** runs [`scripts/traceability.py`](../scripts/traceability.py)
   with `--json` on the reused results, or on the results the called suites
   uploaded in this run, even if they failed. It fails, publishing nothing,
   when the generator reports errors. Then
   [`scripts/product_increment.py`](../scripts/product_increment.py) writes the
   [Product Increment](#product-increment), and
   [`scripts/iteration_backlog.py`](../scripts/iteration_backlog.py) reads the
   board through `PROJECT_TOKEN`: on tag `iter-N`, the board "Group 8 —
   Iteration N"; on `staging`, a manual run (`workflow_dispatch`) or a tag
   with no iteration folder, the open board. With no `PROJECT_TOKEN`, the step
   warns and runs neither this script nor the next; with no such board, or
   when the board read fails, the script warns. Either way there is no
   backlog, and the other views still publish. Next,
   [`scripts/board_history.py`](../scripts/board_history.py) reads the same
   board and writes the board history (`board-history.md` below), with the
   same warnings in the same cases. The run's log shows the T it computed. Then
   [`scripts/publish_views.py`](../scripts/publish_views.py) writes the
   directory, the step appends an "Iteration backlog" and a "Board history"
   section linking their Pages copies to `views.md`, and the job pushes the
   directory to `gh-pages`. On a tag, it creates the
   Release, or replaces the body and assets of an existing one that this
   workflow wrote. It fails rather than replace a Release whose body does not
   start with "Generated from", such as the hand-written `iter-1` to `iter-3`
   ones. A tag with no `docs/iterations/N/` folder, such as a test tag
   `iter-99`, gets a draft Release: not public, and never Latest.

Each directory holds:

| File | Content |
| --- | --- |
| `views.md` | The Release body: the ref, commit and run it came from, for a tag the claim and the compare link from the previous iteration, each suite's results run and commit, then the Product Increment, the matrix with each story's status (the MVP progress instead when there is no Product Increment), the story index and the epic map, then an "Iteration backlog" section linking the Pages copy of `backlog.md`, then a "Board history" section linking the Pages copy of `board-history.md`. A Release body holds 125,000 characters, so the long views are linked, not inlined. |
| `traceability.json` | The [JSON output](#the-json-output). Also a Release asset. |
| `badge.svg` | MVP progress, "N of M stories" or "not available". Also a Release asset. The claim embeds it from Pages ([evaluation](evaluation.md#rules-that-cap-scores)). |
| `increment.md` | The [Product Increment](#product-increment): the MVP progress block, then "Delivered in `<ref>`". |
| `increment.json` | The same as JSON: `ref`, `repo`, `progress` (as in [the JSON output](#the-json-output)), `board` (`title`, `url`), `gallery`, and `delivered[]`, each with `id`, `title`, `issue`, `outcome`, `status`, `route`, `gif` and `debt[]` (`number`, `title`); `delivered` is `null` when the board could not be read. Also a Release asset. |
| `backlog.md`, `backlog.json` | The iteration backlog (grilling Q27): one row per story on the board, with its epic (the parent issue), board Estimate, assignees, open blocked-by issues and outcome (from its story file); then a technical-work table of the Tasks and Bugs with no parent story, with their type, Estimate, assignees and open blockers (grilling Q25b). Also Release assets. |
| `board-history.md`, `board-history.json` | The board history, rebuilt from GitHub's recorded timeline events: one table for the story view (issues labelled `user-story`, not `epic`) and one for technical work (issue type Task or Bug). A row holds the issue, when it joined the board, its first `In progress`, its first `Done`, its first assignment and to whom, the PRs that close it, its Estimate and its status at T. T is one second before the first story on the board left `To do`. A story closed as not planned or as a duplicate when it left `To do` does not count: the board's workflow moves it to `Done`, but no work began. The script computes T and prints it, so nobody picks it. Estimates are current values, because the timeline does not record Estimate changes. Also Release assets. |
| `index.html` | A plain page with the badge, the ref, commit and run, linking every file above: what the claim's "Pages copy" link opens. |

There is no site ([ADR 0018](adr/0018-the-claim-is-the-reading-surface-there-is-no-site.md)): the publish job
removes the old site's `versions.json` and `index.html` from the `gh-pages` root.

### Product Increment

[`scripts/product_increment.py`](../scripts/product_increment.py) generates the
Product Increment (grilling Q3, Q28). It opens with a short block, the MVP
progress overall and per outcome as "N of M stories". Under a `<details>`
"See more" comes the "Delivered in `<ref>`" table, one row per story issue on
the iteration's board: for tag `iter-N` the "Group 8 — Iteration N" board,
otherwise the open one with the highest number. A story whose derived status
is `Obsolete` was dropped, so it has no row even while its issue stays on the
board. Each row has:

| Column | From |
| --- | --- |
| Story | The story file at the ref and its issue. |
| Outcome, Status | The story file's `outcome` and the [derived status](#story-status-and-mvp-progress). |
| Where to see it | The story file's `route`. |
| GIF | The [story gallery](https://github.com/MESW-LES-2627/les-project-group-8/blob/screenshots/stories/README.md), by story id, pinned to the `screenshots` commit it was read at. |
| Known debt | The story issue's open sub-issues labelled `debt` ([when to use it](agents/issue-tracker.md#known-debt)). |

It reads the board, the sub-issues and the gallery through `gh` with
`PROJECT_TOKEN`. Without the token, or when GitHub cannot be read, the table
says it is not available; the block still shows. Status is derived against the
open board, so a tag republished after its board closed shows its still-open
stories as `Later`.

Only the review verdict is hand-written: one of "accept", "accept with debt" or
"a different product" ([evaluation](evaluation.md#6-product-increment-bound)),
with its reason, in the "Product Increment" section of
`docs/iterations/N/CLAIM.md`. That section embeds the badge, which quotes the
overall figure, and links it to the Release's "Product Increment" heading,
`https://github.com/MESW-LES-2627/les-project-group-8/releases/tag/iter-N#product-increment`,
where the block and the generated table render. It repeats nothing the table
holds.

## Ruleset

The [`staging and main` ruleset](https://github.com/MESW-LES-2627/les-project-group-8/rules/28493042)
targets `staging` and `main`. A change reaches a targeted branch only through a
pull request that has:

- at least 1 approval from someone other than the PR's author;
- the required checks `test` (Backend CI), `verify` (Frontend CI), `e2e`
  (E2E), `lychee` (Docs links) and `traceability` (Traceability) passing,
  each from GitHub Actions.

The bypass list is empty, so admins follow the same rules. Nobody can push
to a targeted branch directly. GitHub reports a job skipped by its `changes`
filter as success, so a docs-only PR merges once approved. All three merge
methods are allowed. The promotion from `staging` to `main` uses a merge
commit. The PR branch does not have to be up to date with its base.

## Deployment

| Branch or tag | Frontend | Backend |
| --- | --- | --- |
| PR branch | Not deployed. E2E runs the app in CI. | Not deployed |
| `staging` | Worker `les-frontend-staging`, by [`deploy-staging.yml`](../.github/workflows/deploy-staging.yml) | Render `les-backend-staging`, by [`render.yaml`](../render.yaml) |
| `main` | Worker `les-frontend`, by [`deploy.yml`](../.github/workflows/deploy.yml) | Render `les-backend`, by [`render.yaml`](../render.yaml) |
| `iter-N` tag | Tags the promotion's merge commit on `main`, which production runs | Same |

**Frontend.** Both workflows build the SvelteKit app and run `wrangler deploy`
(staging with `--env staging`). They run only when the push changes
`frontend/` or the workflow; a manual run from the Actions tab deploys anyway.
A push that only creates a branch at an existing commit changes no file, so the
first deploy of a new environment needs a manual run. Each environment's settings
are in [`frontend/wrangler.jsonc`](../frontend/wrangler.jsonc), and deploying
without CI is in the [frontend README](../frontend/README.md#deploying-by-hand).
Both workflows need two repository secrets (Settings > Secrets and variables >
Actions):

| Secret | Value |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | A Cloudflare API token with **Workers Scripts: Edit** (the "Edit Cloudflare Workers" template works) |
| `CLOUDFLARE_ACCOUNT_ID` | The account ID (Workers & Pages overview > Account Details) |

**Backend.** The backend is not deployed by a GitHub Action. Render reads the
Blueprint in [`render.yaml`](../render.yaml): one web service per branch, each
with `autoDeployTrigger: checksPass`. On a push that changes `backend/` (the
`rootDir`), Render waits until the commit's GitHub checks pass, Backend CI
included, then builds and starts the new version. If a check fails, Render
keeps the previous version. Render shows its deploys in its own dashboard, not
in the Actions tab. That dashboard also holds each service's `JWKS_URL` and
`DATABASE_URL` ([their values](../README.md#backend)), in its Environment tab.

**How a tag reaches production.**

1. Feature PRs merge into `staging`. Staging redeploys and is checked there.
2. A PR from `staging` into `main` promotes it, merged with a merge commit.
3. The push to `main` runs `deploy.yml` if `frontend/` changed, and Backend CI
   if `backend/` changed, after which Render deploys `les-backend`.
4. Tag `iter-N` goes on that merge commit on `main`, so the tag is what
   production runs. None of these steps deploys by hand.

## Story status and MVP progress

[`scripts/traceability.py`](../scripts/traceability.py) derives each story's
status; nobody types it (grilling Q15, Q26). With `--github`, it reads the
story issues and the current iteration's project (the open "Group 8 —
Iteration" project with the highest number) through `gh`, with the
`PROJECT_TOKEN` secret in CI ([board access](agents/issue-tracker.md#board-access-from-workflows-project_token)).
Without that token, a story with an issue shows `Unknown`.

| Story | Status |
| --- | --- |
| Issue closed as completed | `Done` |
| Issue closed as not planned (or as a duplicate) | `Obsolete` |
| Issue open, labelled `stretch` | `Later` |
| Issue open, not on the current iteration's project, or `Not Planned` there | `Later` |
| Issue open, `To do` on the current iteration's project | `Next` |
| Issue open, `In progress`, `In review` or `Done` on it | `In progress` |
| No `issue:` in the story file | its frozen `status:` |

MVP progress is the stories `Done` out of the stories that have an `outcome`
and are not `Obsolete`, `Later` or labelled `stretch` (grilling Q2, Q25), per
outcome and overall. Each figure is written "N of M stories", never a bare
percentage. While a story it would count is `Unknown`, the figure is not
available: the summary says how many stories' issue states could not be read
rather than show a deflated count. An `Obsolete` story's ACs are not gaps.

### The JSON output

`--json <file>` writes what the publish job reads:

| Field | Value |
| --- | --- |
| `stories[]` | One per `docs/stories/USn.md`, in id order. |
| `stories[].id`, `.title` | `US58`, `Confirm my email`. |
| `stories[].frontmatter` | The story file's frontmatter as strings (`outcome`, `epic`, `issue`, `route`, `amends`, a legacy `status`), without `manual`. |
| `stories[].status` | The derived status: `Done`, `Obsolete`, `Later`, `Next`, `In progress` or `Unknown`. |
| `stories[].stretch` | `true` when the story's issue is labelled `stretch`. |
| `stories[].acs[]` | `id`, `superseded`, `live` (counted in the matrix), `manual` (the reason, or `null`) and `tests[]`, each with `suite` (`backend` or `e2e`), `name`, `result` (`passed`, `failed`, `skipped` or `no result yet`) and `file`, the test's repo path: from the source for a scanned test, from the JUnit classname for one with a result (pytest runs in `backend/`, Playwright's `testDir` is `e2e`). |
| `progress.available` | `false` when a story in scope is `Unknown`: then `done` undercounts, so show no figure. |
| `progress.overall` | `{"done": N, "total": M, "unknown": U}` for the MVP; `U` is the stories in scope that are `Unknown`. |
| `progress.outcomes` | The same per outcome: `{"O1": {"done": N, "total": M, "unknown": U}, …}`, for the outcomes with a story in scope; an outcome with `U` above 0 has no figure. |
| `gaps[]` | Each live AC with no test: `story`, `ac`, `manual`. |
| `errors[]` | The messages that fail the check. |
| `junit` | Per suite with results: the `key`, `run_id`, `head_sha` and `event` (`pull_request`, `push`, or empty when not given) they came from. |
