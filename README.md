# Pooling With Friends

A SvelteKit 3 frontend with TypeScript, Tailwind CSS 4 and Vite, plus a Flask
backend.

The **frontend** is built for and deployed to **Cloudflare Workers**. The
**backend** is a Flask modular monolith backed by Supabase, deployed to
**Render** (`render.yaml`). See [docs/architecture.md](docs/architecture.md)
for how it is organized and why.

The [design report](docs/design.md) records domain discovery, models, architecture
and design decisions by iteration.

## Requirements

- Node 22+
- [pnpm](https://pnpm.io/)
- Python 3.13 recommended (the version used by CI and Render)
- Docker and the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started), for the end-to-end tests (`frontend/README.md`) and the backend's database tests

## Getting started

### Frontend

```bash
cd frontend
pnpm install
cp .env.example .env  # API_URL must match the local flask port
pnpm dev        # http://localhost:5173
```

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env   # then fill in the values below
flask run --port 5001  # http://127.0.0.1:5001/api/health
pytest -v              # acceptance tests; database tests skip without DATABASE_URL
```

| Variable | Value |
| -------- | ----- |
| `JWKS_URL` | The public keys that sign Supabase access tokens: the project URL (Supabase → Project Settings → API) followed by `/auth/v1/.well-known/jwks.json` ([ADR 0001](docs/adr/0001-verify-supabase-tokens-locally.md)). Locally: `http://127.0.0.1:54321/auth/v1/.well-known/jwks.json` |
| `DATABASE_URL` | Postgres connection string through Supavisor in **transaction** mode, port 6543 (Supabase → Connect → Transaction pooler). It holds the database password: server-only, never exposed to the frontend or committed ([ADR 0012](docs/adr/0012-flask-reaches-postgres-directly.md)) |

The app refuses to start if either variable is missing. Flask reads and writes
every table through `DATABASE_URL` with Psycopg and does not use the `supabase`
library, so it needs no Supabase API key. On Render, set both in each service's
Environment tab (`les-backend`, `les-backend-staging`).

The database tests in `backend/tests/integration` write to the database, so they
run only against the throwaway local Supabase ([ADR 0005](docs/adr/0005-e2e-tests-use-a-throwaway-local-supabase.md))
and refuse any other host. `scripts/local-supabase.sh` starts and migrates it,
as for the e2e specs and in Backend CI. From the repository root:

```bash
scripts/local-supabase.sh start                          # a fresh stack, every migration applied
set -a; eval "$(scripts/local-supabase.sh env)"; set +a  # DATABASE_URL, JWKS_URL, SUPABASE_* of the stack
(cd backend && pytest -v tests/integration)
supabase stop --no-backup                                # when you are done
```

The exported values win over `backend/.env`, so a `flask run` from the same
shell also uses the local stack.

`SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` are for `test_rls_back_door.py`
only, which knocks on Supabase's REST API with the `supabase` library
(installed by `requirements-dev.txt`). Flask never reads them.

Backend CI does the same on every run and fails if they are skipped. Endpoints are described
in [docs/openapi.yaml](docs/openapi.yaml), and tests
in [docs/testing.md](docs/testing.md).

The example frontend configuration uses `API_URL=http://127.0.0.1:5001`.
Keep it aligned with Flask's port.

Creating a pool requires login: Flask makes the logged-in User its creator and
decider. The Pool starts empty with a shared deadline; its creator adds Bets
while it is open, with 2–10 ordered options or a free-text answer. Each Member can
save, change or withdraw one Pick per Bet while the Pool is open. Users are created
only by the sign-up trigger (`backend/migrations/003a_create_user_on_signup.sql`).

Local, staging and production share one database, so a migration run in the
Supabase SQL editor reaches all three at once. Write it so that the deployed
backend keeps working, or apply it together with the backend that needs it, as
[ADR 0004](docs/adr/0004-pools-contain-bets.md) did. Most files in
`backend/migrations/` open with a comment that says what they depend on. Rounds
remain future scope.

## Deploying the frontend

The frontend uses `@sveltejs/adapter-cloudflare`. Log in to Cloudflare once, then
deploy:

```bash
npx wrangler login
cd frontend
pnpm deploy     # vite build && wrangler deploy
```

The Worker config lives in `frontend/wrangler.jsonc`.

### Automatic deploys (GitHub Actions)

Pushing to `main` deploys automatically via `.github/workflows/deploy.yml`. It
needs two repository secrets (Settings → Secrets and variables → Actions):

| Secret | Value |
| ------ | ----- |
| `CLOUDFLARE_API_TOKEN` | API token with **Workers Scripts: Edit** (the "Edit Cloudflare Workers" template works) |
| `CLOUDFLARE_ACCOUNT_ID` | Your account ID (Workers & Pages overview → Account Details) |

You can also run it manually from the **Actions** tab (`workflow_dispatch`).

### Environments

| Environment | Branch    | Worker                 | URL |
| ----------- | --------- | ---------------------- | --- |
| Production  | `main`    | `les-frontend`         | https://les-frontend.les-h.workers.dev |
| Staging     | `staging` | `les-frontend-staging` | https://les-frontend-staging.les-h.workers.dev |

Both deploy automatically via GitHub Actions (`.github/workflows/deploy.yml` and
`deploy-staging.yml`) and share the `CLOUDFLARE_API_TOKEN` /
`CLOUDFLARE_ACCOUNT_ID` repository secrets. Promote a change by merging
`staging` into `main`.

Staging-only config (for example the server-only `API_URL`) goes under `env.staging` in
`frontend/wrangler.jsonc`. Wrangler environments inherit `main`, `assets` and
`compatibility_*`, but **not** `vars` or bindings.

> Pushing that only *creates* a branch at an existing commit produces no file
> diff, so path-filtered workflows are skipped. Use **Actions → Run workflow**
> for the first deploy of a new environment.

## Scripts (frontend)

| Command           | Description                        |
| ----------------- | ---------------------------------- |
| `pnpm dev`        | Start the dev server               |
| `pnpm build`      | Build for production               |
| `pnpm preview`    | Preview the production build       |
| `pnpm test`       | Unit and component tests (Vitest)  |
| `pnpm test:e2e`   | End-to-end tests (Playwright)      |
| `pnpm check`      | Type-check with svelte-check       |
| `pnpm deploy`     | Build and deploy to Cloudflare     |
| `pnpm cf-typegen` | Generate Cloudflare binding types  |

## Structure

```
frontend/
├── e2e/                    # Playwright specs, story recordings and screenshots, and their helpers
├── src/
│   ├── app.css             # Tailwind entrypoint
│   ├── app.d.ts            # App namespace typings
│   ├── app.html            # HTML shell
│   ├── env.ts              # The environment variables the server reads
│   ├── hooks.server.ts     # Reads and checks the session on every request
│   ├── lib/                # Imported via the `#lib` alias
│   │   ├── *.ts            # Pure modules: formatting, validation, redirects, URL queries
│   │   ├── assets/favicon.svg
│   │   ├── components/     # Svelte components
│   │   └── server/         # Server-only: calls to Flask, session, shared form actions
│   └── routes/
│       ├── +layout.svelte  # Header and footer around every page
│       ├── +page.svelte    # Home: Explore and My Pools
│       ├── +error.svelte
│       ├── account/        # Name and settings of the logged-in User
│       ├── auth/confirm/   # Where the links in our emails land
│       ├── login/, logout/, signup/, forgot-password/, reset-password/
│       ├── no-user/        # For an Account that has no User
│       ├── pools/new/
│       ├── pools/[id]/     # A Pool, with manage/ and members/ below it
│       ├── record/[userId]/
│       └── users/          # User search for the filters (JSON)
├── static/                 # Served as-is at the root
├── wrangler.jsonc          # Cloudflare Worker config (assets + SSR)
├── playwright.config.ts
├── tsconfig.json
└── vite.config.ts          # Uses @sveltejs/adapter-cloudflare; also the Vitest config
backend/
├── app.py                  # create_app(): wires modules together
├── shared/                 # token verifier, Postgres pool, clock, errors, input checks
├── users/                  # models, service, repository, routes
├── pools/                  # models, service, repository, routes, and the rules of answers and states
├── picks/                  # models, service, repository, routes
├── resolutions/            # service, routes: the Decider resolves a Bet
├── scores/                 # models, service, routes: Records and Leaderboards
├── migrations/             # SQL run in the Supabase SQL editor; new tables need RLS on (ADR 0003)
├── tests/acceptance/       # the user stories' acceptance criteria, over HTTP
├── tests/integration/      # repositories, transactions and RLS, against the local Supabase
├── tests/fakes/            # in-memory repositories and clock for the acceptance tests
├── requirements.txt
└── requirements-dev.txt    # also what the tests need
```

[docs/architecture.md](docs/architecture.md#modules) describes the backend's files
one by one.

## SvelteKit 3 notes

- The lib alias is `#lib/...` and imports include the file extension,
  e.g. `#lib/assets/favicon.svg`.
- Config lives in `vite.config.ts`; there is no `svelte.config.js`.
