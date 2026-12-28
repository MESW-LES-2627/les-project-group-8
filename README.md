# Pooling With Friends

Friends create Pools of Bets on an event they follow, make one Pick per Bet, and
compare their results on a Leaderboard. No money is involved.

The **frontend** is SvelteKit 3 with TypeScript and Tailwind CSS 4, on
**Cloudflare Workers**. The **backend** is a Flask modular monolith on
**Render**, with Supabase for Auth and Postgres.

## Where to find what

| Page | What it holds |
| ---- | ------------- |
| [Product vision](docs/vision.md) and [MVP](docs/mvp.md) | Why the product exists and what it includes |
| [Glossary](GLOSSARY.md) | What each term means: Pool, Bet, Pick, Decider |
| [User stories](docs/stories/README.md) | What each story asks for, one file per story |
| [Frontend](frontend/README.md) | The frontend's commands, structure and configuration |
| [Backend architecture](docs/architecture.md) | The backend's modules, their rules and the request flows |
| [API contract](docs/openapi.yaml) | Every endpoint of the backend |
| [Data model](docs/data-model.md) | Tables, constraints and migrations |
| [Testing](docs/testing.md) | How to run the tests, the testing policy and the coverage |
| [Pipeline](docs/pipeline.md) | Environments and their URLs, CI checks and deploys |
| [Design report](docs/design.md) | Domain discovery, models, architecture and design decisions by iteration |

## Requirements

- Node 22.17+, 24 or 26+
- [pnpm](https://pnpm.io/)
- Python 3.13 recommended (the version used by CI and Render)
- Docker and the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started)
  (`brew install supabase/tap/supabase`), only for the
  [local Supabase stack](docs/testing.md#local-supabase-stack), which the tests that use a database need

## Getting started

### Frontend

```bash
cd frontend
pnpm install
cp .env.example .env  # API_URL must match the port of `flask run` below
pnpm dev              # http://localhost:5173
```

[frontend/README.md](frontend/README.md#environment-variables) says what each variable
in `.env` is.

### Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env   # then fill in the values below
flask run --port 5001  # http://127.0.0.1:5001/api/health
```

| Variable | Value |
| -------- | ----- |
| `JWKS_URL` | The public keys that sign Supabase access tokens: the project URL (Supabase → Project Settings → API) followed by `/auth/v1/.well-known/jwks.json` ([ADR 0001](docs/adr/0001-verify-supabase-tokens-locally.md)). Locally: `http://127.0.0.1:54321/auth/v1/.well-known/jwks.json` |
| `DATABASE_URL` | Postgres connection string through Supavisor in **transaction** mode, port 6543 (Supabase → Connect → Transaction pooler). It holds the database password: see [where it may live](docs/architecture.md#database-access-flask-is-the-only-door) |

The app refuses to start if either variable is missing. Local, staging and production
share one database, so a local backend reads and writes production data
([known limitation](docs/architecture.md#database-access-flask-is-the-only-door)). To
work on a throwaway one instead, start the
[local Supabase stack](docs/testing.md#local-supabase-stack) and give its values to both
`flask run` and `pnpm dev`.
