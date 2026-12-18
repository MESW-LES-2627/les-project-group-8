# Grilling session: promote staging to main as a pre-release

- **Date:** 2026-12-18.
- **Who:** Alef Keuffer, with Claude Code (Claude Opus 5.5) running the
  `grill-with-docs` skill.
- **Result:** the decisions below. No ADR and no glossary entry: the
  promotion follows [`docs/pipeline.md`](../../../pipeline.md#deployment).

This is a structured record of the session. Alef's messages are quoted word for
word. The AI's questions are shortened to their decision and recommended answer.

## 1. How it started

Alef ran `/grill-with-docs` with:

> I want to promote staging to main

## 2. Facts the AI looked up

- `main` (`26d69339`, the #556 merge) is an ancestor of `staging`
  (`f23010e6`): 0 commits ahead, 444 behind.
- [`docs/pipeline.md`](../../../pipeline.md#deployment) already fixes the
  process: a PR from `staging` into `main`, label `release`, merged with a merge
  commit, 1 approval and the 4 required checks; tag `iter-N` goes on the merge
  commit.
- `render.yaml` on `staging` replaces `SUPABASE_URL` and `SUPABASE_KEY` with
  `DATABASE_URL` and `JWKS_URL` (Psycopg, ADR 0012). Both are `sync: false`, so
  production's `les-backend` needs them set in the Render dashboard.
- `supabase/config.toml` turns `enable_confirmations` on. It configures only
  the local stack; the hosted project is set in its dashboard (ADR 0010).
- Three PRs into `staging` were open and awaiting review: #723, #655 and #624.
- `/api/health` answers without touching the database, so it cannot prove that
  `DATABASE_URL` works.
- `story-estimates.yml` has a daily cron. GitHub runs schedules only from the
  default branch, so it starts once it reaches `main`. `traceability.yml` runs
  on push to `main`; `publish.yml` does not.

## 3. Decisions

| # | Decision | Answer |
| :--- | :--- | :--- |
| 1 | Purpose | A pre-release, "to see how things are going to go". No `iter-4` tag on this merge. (Q1) |
| 2 | Scope | Promote `staging` as it is. #723, #655 and #624 wait for the next promotion. (Q2) |
| 3 | Render env vars | Alef believes `DATABASE_URL` and `JWKS_URL` are already set on `les-backend`. Not verified before the merge; the smoke check covers it. (Q3) |
| 4 | Hosted email confirmation | Alef believes production matches staging, since emails are delivered. Covered by the smoke check. (Q4) |
| 5 | PR shape | Head `staging` directly, title "Promote staging to main (pre-release)", a grouped changelog as in #547, label `release`, merge commit, and a line saying no tag goes on this merge. The unused local branch `chore/promote-staging-main` is deleted. (Q5, Q9) |
| 6 | Smoke check | Listed in the PR body, run after the deploy: the production frontend loads, a page that reads the database works, a login works, a sign-up email arrives. (Q6) |
| 7 | Rollback | Left open. The option on record: roll back in the Render and Cloudflare dashboards first, then fix forward on `staging`. (Q7) |
| 8 | Story-estimates cron | Starting the daily cron from `main` is intended. (Q8) |

## 4. In Alef's words

On the purpose:

> Q1 not the release. More like a pre-release to see how things are going to
> go.

On the env vars and email:

> Q3 I think I already set them. Q4 I think so, emails are being delivered.
