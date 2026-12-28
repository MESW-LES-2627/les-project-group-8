# How to run tests

## Summary

- [Running them](#running-them): where each suite's commands are.
- [Testing policy](#testing-policy): what each layer checks, what is left out and why, and the known gaps.
- [Coverage](#coverage): line and branch coverage per file, from CI.
- [End-to-end tests](#end-to-end-tests): what the Playwright specs check in the real app.

## Overview

Five automated layers check the product: backend acceptance and integration tests (pytest), frontend unit and component tests (Vitest), and end-to-end tests (Playwright) through the real app and a throwaway local Supabase. CI runs each layer on the pull requests that touch it, and a red run blocks the merge. Coverage is reported per file, not enforced. The [testing policy](#testing-policy) says what each layer covers, what is left out and why, and the known gaps with their issues.

## Running them

| Suite | How to run it |
| :- | :- |
| Backend: acceptance and integration (pytest) | [Below](#backend-tests) |
| Frontend: unit and component (Vitest) | [frontend/README.md](../frontend/README.md#unit-and-component-tests) |
| End to end (Playwright) | [frontend/README.md](../frontend/README.md#end-to-end-tests) |
| Scripts (`unittest`) | From the repository root: `python3 -m unittest discover -s scripts -p 'test_*.py'` |

[Pipeline](pipeline.md#workflows) says when CI runs each one and [which reports it writes](pipeline.md#extra-checks).

### Backend tests

Set up the backend first ([README](../README.md#backend)). Then, in `backend/` with its environment active:

```bash
pytest -v                           # the integration tests skip without DATABASE_URL
pytest -v tests/integration         # these need the local stack's values, below
pytest --cov --cov-report=html      # with line and branch coverage, in htmlcov/ (backend/.coveragerc)
```

Acceptance tests need no database. The integration tests write to one, so they run only against the [local Supabase stack](#local-supabase-stack) and refuse any other host. Only the [RLS back door](#the-back-door-integration) reads `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`. Backend CI runs the same tests against a fresh stack, where a missing variable fails them instead of skipping.

### Local Supabase stack

A throwaway Supabase on your machine, so no test writes to the shared project ([ADR 0005](adr/0005-e2e-tests-use-a-throwaway-local-supabase.md)). It needs Docker, running, and the Supabase CLI ([requirements](../README.md#requirements)). The end-to-end script starts and stops one by itself. For the integration tests or to use the app on it, from the repository root:

```bash
scripts/local-supabase.sh start                          # a fresh stack
set -a; eval "$(scripts/local-supabase.sh env)"; set +a  # DATABASE_URL, JWKS_URL, SUPABASE_* of the stack
supabase stop --no-backup                                # when you are done
```

The stack has every file of `backend/migrations/` applied in sorted order. Like the hosted project, it signs tokens with ES256 keys and asks for email confirmation; Mailpit catches its emails, where the end-to-end specs read the links.

The exported values win over `backend/.env` and `frontend/.env`. To use the app on the stack, run both `flask run` and `pnpm dev` in shells that exported them: with only Flask on it, the frontend still logs in to the hosted project, and Flask refuses the token.

- **One stack per machine.** Starting one stops this project's other stack, so two runs can't share a machine, not even from two worktrees.
- **On Colima**, starting one also stops the VM's NTP client until the VM restarts, so the VM keeps the host's time and Flask accepts new tokens ([#766](https://github.com/MESW-LES-2627/les-project-group-8/issues/766)).

## Testing policy

The decisions behind this policy are in the [grilling record](assets/iterations/3/grilling-testing-policy-and-coverage.md).

### Tested, by layer

| Layer | Where | What it is responsible for |
| :- | :- | :- |
| Acceptance (pytest) | `backend/tests/acceptance/` | Every route, service, validation rule and JSON shape, over HTTP, with in-memory repositories and real token verification ([below](#acceptance-tests)) |
| Integration (pytest) | `backend/tests/integration/` | Each Postgres repository method, the per-request transaction (commit under 400, rollback otherwise, all-or-nothing writes across repositories) and two requests at once on one Pool, against the local Supabase Postgres ([ADR 0012](adr/0012-flask-reaches-postgres-directly.md), [below](#repositories-and-the-request-transaction-integration)); RLS refuses the publishable key ([ADR 0003](adr/0003-flask-is-the-only-door-to-app-tables.md)); the JWKS key set is fetched once for many tokens, and an unreachable one is not blamed on the caller ([ADR 0001](adr/0001-verify-supabase-tokens-locally.md)); a missing `DATABASE_URL` or `JWKS_URL` fails clearly |
| Unit (Vitest) | `frontend/src/**/*.test.ts` except `*.svelte.test.ts`, and `frontend/e2e/**/*.test.ts` | In Node: the modules in `src/lib/*.ts` and `src/env.ts`, the `load` functions and form actions of several routes, the server-rendered HTML of some pages and components, and the e2e helpers `e2e/screenshot-diff.mjs` and `e2e/ac-tags.ts` ([below](#frontend-unit-tests)) |
| Component (Vitest browser mode) | `frontend/src/**/*.svelte.test.ts` | Each Svelte component with a branch, and the account and error pages, rendered in Chromium: what it shows in each case, its validation messages and its user actions ([below](#component-tests)) |
| Scripts (Python `unittest`) | `scripts/test_*.py` | The scripts behind the generated views, the board and the documentation checks, such as `scripts/traceability.py` and `scripts/summaries.py` ([pipeline](pipeline.md#extra-checks)) |
| End to end (Playwright) | `frontend/e2e/` | The browser, SvelteKit routes and server code, Flask and a local Supabase built from every migration, together ([below](#end-to-end-tests)) |

### Not tested, and why

Each entry is an exclusion in a coverage config and names the automated layer that covers it.

| Excluded | Config | Covered by |
| :- | :- | :- |
| `tests/*`, `.venv/*` | `backend/.coveragerc` | Not product code |
| SvelteKit routes (`src/routes/**`) | `frontend/vite.config.ts` (not in `include`) | End to end; unit tests also check the `load` functions and form actions of several routes |
| `src/hooks.server.ts` | `frontend/vite.config.ts` (not in `include`) | End to end: `session.spec.ts` (expired and forged sessions, login redirect) |
| `src/lib/server/**` | `frontend/vite.config.ts` (not in `include`) | End to end |
| `src/lib/components/*.ts` | `frontend/vite.config.ts` (not in `include`) | Component: `enhance.ts` and `segmented.ts` run in the tests of the components that use them; the rest are test mocks |
| `src/app.d.ts`, `src/lib/types.ts`, `src/lib/index.ts` | `frontend/vite.config.ts` (`include` / `exclude`) | Nothing to run: types and re-exports only; `pnpm check` type-checks them |
| `**/*.test.ts` | `frontend/vite.config.ts` (`exclude`) | Not product code |

Known gaps, each with an open issue: whether a migration keeps the existing rows, AC 25.4 and 35.11 ([#198](https://github.com/MESW-LES-2627/les-project-group-8/issues/198)), and who picked the winning Outcome of a resolved Bet, AC 23.2 and 23.3 ([#208](https://github.com/MESW-LES-2627/les-project-group-8/issues/208)). Before a merge, only component tests check those two; the [recording of US23](../frontend/e2e/stories/US23.story.ts) also checks 23.2, after it. E2E specs check AC 23.1, the winning Outcome. No test names any of the three. The generated [AC-to-test matrix](#acceptance-tests) lists every AC with no test, those of stories not built yet included.

### Rules

- A PR that changes behaviour carries its tests, or says here why not ([PR template](../.github/pull_request_template.md)).
- A PR that ships a UI user story adds its recording to a `*.story.ts` spec, and a PR that adds or changes a UI screen, panel, modal or collapsed state captures it in a `*.showcase.ts` spec ([PR template](../.github/pull_request_template.md)).
- A new coverage exclusion is added to the table above in the same PR, naming the automated layer that covers it.
- A hand check is a gap with an open issue, never a reason something counts as covered.
- Coverage is reported, not enforced: no threshold fails a build.

### Coverage

Line and branch coverage per file, copied on 2026-12-28 from the latest CI runs on `staging`, below. It is refreshed in the PR that prepares the `iter-N` tag; each CI run's job summary has the current numbers.

**Backend** (pytest, acceptance and integration), commit [`9d1ad35`](https://github.com/MESW-LES-2627/les-project-group-8/commit/9d1ad35d2c39f2a6ee54d0c2a208a8becf8312d6), [CI run 51458569999](https://github.com/MESW-LES-2627/les-project-group-8/actions/runs/51458569999). Domain services first; `__init__.py` files, which hold no statements, are left out.

| File | Statements | Line % | Branches | Branch % |
| :- | -: | -: | -: | -: |
| `pools/service.py` | 111 | 99% | 16 | 94% |
| `picks/service.py` | 83 | 100% | 22 | 100% |
| `resolutions/service.py` | 18 | 100% | 0 | – |
| `scores/service.py` | 51 | 100% | 12 | 100% |
| `users/service.py` | 34 | 100% | 10 | 100% |
| `app.py` | 45 | 100% | 4 | 100% |
| `picks/models.py` | 22 | 100% | 0 | – |
| `picks/repository.py` | 37 | 100% | 4 | 100% |
| `picks/routes.py` | 47 | 100% | 2 | 100% |
| `pools/answers.py` | 122 | 99% | 24 | 96% |
| `pools/changes.py` | 15 | 100% | 0 | – |
| `pools/listing.py` | 97 | 100% | 22 | 100% |
| `pools/locks.py` | 5 | 100% | 0 | – |
| `pools/models.py` | 387 | 99% | 84 | 96% |
| `pools/repository.py` | 152 | 100% | 38 | 100% |
| `pools/requests.py` | 81 | 100% | 26 | 100% |
| `pools/routes.py` | 127 | 100% | 4 | 100% |
| `pools/serializers.py` | 36 | 100% | 10 | 100% |
| `pools/states.py` | 144 | 100% | 10 | 100% |
| `resolutions/routes.py` | 15 | 100% | 0 | – |
| `scores/models.py` | 69 | 100% | 8 | 100% |
| `scores/routes.py` | 24 | 100% | 0 | – |
| `shared/auth.py` | 69 | 100% | 6 | 100% |
| `shared/clock.py` | 5 | 100% | 0 | – |
| `shared/db.py` | 40 | 100% | 12 | 100% |
| `shared/error_handlers.py` | 30 | 100% | 0 | – |
| `shared/errors.py` | 5 | 100% | 0 | – |
| `shared/json.py` | 3 | 100% | 0 | – |
| `shared/validation.py` | 41 | 100% | 16 | 100% |
| `users/models.py` | 6 | 100% | 0 | – |
| `users/repository.py` | 19 | 100% | 0 | – |
| `users/routes.py` | 24 | 100% | 0 | – |
| **Total** | **1964** | **99%** | **330** | **98%** |

**Frontend** (Vitest), commit [`e7282e5`](https://github.com/MESW-LES-2627/les-project-group-8/commit/e7282e5234d8d05f13be2318d99b1143c77cda39), [CI run 52325421515](https://github.com/MESW-LES-2627/les-project-group-8/actions/runs/52325421515).

| File | Line % | Branch % |
| :- | -: | -: |
| `e2e/screenshot-diff.mjs` | 100% | 100% |
| `src/env.ts` | 100% | 100% |
| `src/lib/account.ts` | 100% | 100% |
| `src/lib/form.ts` | 100% | 100% |
| `src/lib/format.ts` | 100% | 100% |
| `src/lib/pool.ts` | 100% | 100% |
| `src/lib/poolQuery.ts` | 100% | 100% |
| `src/lib/record.ts` | 100% | 100% |
| `src/lib/redirect.ts` | 100% | 100% |
| `src/lib/site.ts` | 100% | 100% |
| `src/lib/userSearch.ts` | 100% | 94% |
| `src/lib/components/BetAnswerTypeInput.svelte` | 100% | 100% |
| `src/lib/components/BetCard.svelte` | 100% | 97% |
| `src/lib/components/BetForm.svelte` | 100% | 100% |
| `src/lib/components/BetOptionsInput.svelte` | 100% | 83% |
| `src/lib/components/BetPicks.svelte` | 100% | 97% |
| `src/lib/components/BetPresentationInput.svelte` | 100% | 100% |
| `src/lib/components/BetStatementInput.svelte` | 100% | 100% |
| `src/lib/components/DeadlineInput.svelte` | 100% | 100% |
| `src/lib/components/DeleteBetControl.svelte` | 100% | 96% |
| `src/lib/components/EditBetControl.svelte` | 100% | 100% |
| `src/lib/components/EmptyPoolWarning.svelte` | 100% | 100% |
| `src/lib/components/Form.svelte` | 100% | 100% |
| `src/lib/components/FormerMemberTag.svelte` | – | – |
| `src/lib/components/FormerMembers.svelte` | 100% | 100% |
| `src/lib/components/JoinRequests.svelte` | 100% | 100% |
| `src/lib/components/Leaderboard.svelte` | 100% | 100% |
| `src/lib/components/LocalTime.svelte` | 100% | 75% |
| `src/lib/components/LockAtInput.svelte` | 100% | 100% |
| `src/lib/components/ManagePool.svelte` | 100% | 99% |
| `src/lib/components/MembersLink.svelte` | 100% | 100% |
| `src/lib/components/MembersPanel.svelte` | 100% | 100% |
| `src/lib/components/MembershipPanel.svelte` | 100% | 93% |
| `src/lib/components/NavigationProgress.svelte` | 100% | 100% |
| `src/lib/components/PasswordInput.svelte` | 100% | 91% |
| `src/lib/components/PickVisibilityInput.svelte` | 100% | 94% |
| `src/lib/components/PoolCard.svelte` | 100% | 93% |
| `src/lib/components/PoolChooser.svelte` | 100% | 80% |
| `src/lib/components/PoolCreated.svelte` | 100% | 100% |
| `src/lib/components/PoolDescriptionInput.svelte` | 100% | 100% |
| `src/lib/components/PoolFilters.svelte` | 100% | 100% |
| `src/lib/components/PoolForm.svelte` | 100% | 100% |
| `src/lib/components/PoolListedInput.svelte` | 100% | 50% |
| `src/lib/components/PoolNameInput.svelte` | 100% | 100% |
| `src/lib/components/RecordFigures.svelte` | 100% | 100% |
| `src/lib/components/RecordFilters.svelte` | 100% | 100% |
| `src/lib/components/ResendEmail.svelte` | 100% | 100% |
| `src/lib/components/ResolveControl.svelte` | 100% | 98% |
| `src/lib/components/StatusBadge.svelte` | 100% | 92% |
| `src/lib/components/UserTypeahead.svelte` | 100% | 100% |
| **All files** | **100%** | **98%** |

`FormerMemberTag.svelte` is static markup, so there is nothing to measure. A file with no branches reports 100% branch coverage.

## Acceptance tests

The backend pytest suite (`backend/tests/acceptance/`) is the acceptance suite: it checks the acceptance criteria in the [story files](stories/README.md) through the public HTTP API. The same pytest run, with the integration tests, is also the source of the backend [coverage](#coverage) report. Each test [names the ACs it checks](pipeline.md#extra-checks), and CI generates the AC-to-test matrix from those ids and the test results: see the summary of any [Traceability run](https://github.com/MESW-LES-2627/les-project-group-8/actions/workflows/traceability.yml). Nobody edits the matrix by hand ([ADR 0014](adr/0014-generated-views-are-published-never-committed.md)).

We test through HTTP because the API is the contract the frontend relies on. Payloads are built by test fixtures; the suite does not run SvelteKit or prove that its actual requests match the API. Tests are written as **Given / When / Then** comments and named after the behavior (`test_pool_naming_its_creator_is_rejected`).

Behaviour of a library we configure, such as PyJWT's key refetch and cooldown, is not tested; we test only that our code configures it. These tests protect the listed behaviors during refactoring; passing them doesn't establish complete OpenAPI conformance or deployed end-to-end functionality.

## Fake repositories

`create_app(user_repo=..., pool_repo=..., pick_repo=...)` accepts the repositories it should use. In production it builds the Postgres ones on the request's connection. In tests, `conftest.py` passes in-memory fakes from [`tests/fakes/`](../backend/tests/fakes/), one module per feature (`users.py`, `pools.py`, `picks.py`), with the same methods as the Postgres repositories. Two have one method more, for the tests: the fake user repository has `add`, which `sign_in` uses to seed Users the way the sign-up trigger creates them (the app itself never creates Users), and the fake Pick repository has `get`, which reads one stored Pick.

`create_app(..., clock=...)` also takes the clock the services read the time from. `conftest.py` passes a `FakeClock` (`tests/fakes/clock.py`) that returns the real time until a test sets `clock.now`, so the deadline boundaries are tested by setting the time instead of patching a module.

As a result, everything above the database is real in every test: routes, services, validation, and JSON. The only thing replaced is the storage. Tests are fast, independent, and don't touch the shared Supabase database. The fakes live only in `tests/` and are never used by the running app.

The fakes do not cover SQL queries, SQL constraints or migration data preservation. The integration tests below run the repositories' queries against a local Supabase built from every migration, and the end-to-end suite runs the whole app against one; migration data preservation is a [known gap](#not-tested-and-why).

## Repositories and the request transaction (integration)

The tests in [`backend/tests/integration/`](../backend/tests/integration/) call each method of the Postgres repositories on a connection of their own, then read the result from a second, autocommit connection (the `observer` fixture), so a write only counts once it is committed. Shared setup lives in `tests/integration/conftest.py`: `make_account` creates Accounts the way Supabase Auth does, so the sign-up trigger creates their Users, and deletes them afterwards; `make_pool` and `make_bet` commit the rows a test starts from.

`test_request_transaction.py` drives Flask, to check what only a whole request can show:

- **One transaction per request.** A response under 400 is committed. A handled error, an unhandled exception or a failed commit rolls back. A request that never reads the database takes no connection.
- **All or nothing.** Creating a Bet, editing one, or removing a Member with `picks=delete` leaves nothing half-saved when a database trigger refuses a write partway.

`test_concurrent_requests.py` checks two requests at once on one Pool. It does not go through Flask: it runs the services of each request on a connection of its own, and commits each one itself. The second request waits for the first and answers from the Pool as the first one left it ([#782](https://github.com/MESW-LES-2627/les-project-group-8/issues/782)). Members saving Picks do not wait for each other.

## The back door (integration)

`tests/integration/test_rls_back_door.py` uses the local stack's publishable key to read and insert `pools` and `memberships` straight through Supabase's REST API, and checks that row-level security [refuses both](architecture.md#database-access-flask-is-the-only-door). The insert names a User that does not exist, so even if RLS were turned off the foreign key would stop the row being saved and the test would fail with `23503` instead. The read tests first commit a Pool and its Creator's membership through `DATABASE_URL`, so an empty answer proves RLS hid them. They do not check the hosted project.

## Access tokens

`create_app(..., token_verifier=...)` also accepts the verifier for Supabase access tokens. `conftest.py` passes one that trusts a throwaway ES256 key pair generated in `tests/acceptance/steps.py`, and the steps sign real tokens with its private half, so the real verification runs. `sign_in(user_repo, name)` seeds a User in the fake repository and returns it with valid auth headers. `expired_token`, `wrong_audience_token` and `forged_token` (signed by a key the app doesn't trust) build the invalid variants.

Fetching Supabase's published key set (`TokenVerifier.from_env()`) is covered by `tests/integration/test_jwks_verifier.py`, against a local key-set server that counts requests: repeated tokens cause one fetch, an unreachable key set is not reported as a bad token, and a missing `JWKS_URL` fails clearly.

## Frontend unit tests

[Vitest](https://vitest.dev/) runs with no backend. Its config is the `test` block in `frontend/vite.config.ts`, which has two projects: `server` runs the unit tests in Node, and `client` runs the [component tests](#component-tests) in Chromium. Coverage measures `src/lib/*.ts`, `src/env.ts`, `e2e/screenshot-diff.mjs` and the components in `src/lib/components/`. What it leaves out, and why, is in the [Testing policy](#not-tested-and-why). A measured file with no test stays in and shows as a gap.

Each test file sits next to the module it tests, in [`frontend/src/`](../frontend/src/) or [`frontend/e2e/`](../frontend/e2e/):

- **Modules** (`src/lib/*.ts`, `src/env.ts`): for example field limits and validation, dates and timezones, redirects that stay on this site, the URL queries of Home and the Record, the User search with `fetch` mocked, and the environment variables.
- **Routes** (`page.server.test.ts`): what a `load` function asks Flask for and returns, and what a form action sends and answers on success and on each error, with the API module or the Supabase client mocked.
- **Server-rendered HTML** (`*.ssr.test.ts` and some page tests): what a page shows before, or without, JavaScript.
- **E2E helpers**: the image diff of `screenshots.yml`, and the rule that each acceptance spec names its ACs.

### Component tests

The `client` project renders Svelte components in Chromium, through [Vitest browser mode](https://vitest.dev/guide/browser/) with the Playwright provider and [`vitest-browser-svelte`](https://github.com/vitest-community/vitest-browser-svelte). Each test file is `<Component>.svelte.test.ts`, next to its component in [`frontend/src/lib/components/`](../frontend/src/lib/components/); cases added later to raise its coverage are in `<Component>.gaps.svelte.test.ts`. The tests of the account and error pages are in `src/routes/`.

A component gets tests when it has a branch: something shown only in some cases, input validation, or a user action. `Form` and the single-field inputs with no test file of their own, such as `PoolNameInput`, are tested through the forms that use them. Tests set the route's data by mocking `page` from `$app/state`. `src/lib/components/page.mock.ts` is that mock, and `fixtures.mock.ts` beside it holds the sample User and Bets. `src/lib/components/form-actions.mock.ts` stands in for `enhance` and `invalidateAll`, so a submit stays pending until the test finishes it as a success or a failure; the real round trip to the server is e2e's.

The tests check what each component shows for each state of its Pool or Bet and for each kind of viewer, that a failed submission keeps what the User typed and shows its errors, and that a button is disabled while its action runs.

## End-to-end tests

[Playwright](https://playwright.dev/) drives Chromium through the real app: SvelteKit, Flask and a throwaway local Supabase ([ADR 0005](adr/0005-e2e-tests-use-a-throwaway-local-supabase.md)).

Each test creates the Accounts it needs, so tests never share data. A spec that needs a state the UI cannot reach quickly, such as a passed deadline or a resolved Bet, writes it straight to the local database with its secret key (`e2e/seed.ts`).

The specs are the `*.spec.ts` files in [`frontend/e2e/`](../frontend/e2e/). Most check a story's acceptance criteria in the browser, and the [AC-to-test matrix](#acceptance-tests) lists which test checks which AC. The rest check what no story has an AC for, and say so: for example error pages, field errors that a screen reader announces, and the layout on a phone.
