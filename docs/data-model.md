# Data models

## Summary

- [Migrations](#migrations): the SQL files that define the tables and constraints.
- [Pools and Bets](#pools-and-bets-issue-29): the Pool, Bet, Outcome and Pick tables and their rules.
- [Open-ended Bets](#open-ended-bets-issues-179-and-180): how a Bet takes and resolves a free-text answer.
- [Members](#members-issue-353): who belongs to a Pool, and who asked to join.

## Overview

A Pool holds Bets. A Bet holds ordered Outcomes, or takes a free-text answer when it is open-ended. A Pick is one User's answer to one Bet, and a second answer replaces the first. A membership makes a User a Member of a Pool, or holds their Join request. Flask is the only door to these tables: [how it connects, and how row-level security refuses everyone else](architecture.md#database-access-flask-is-the-only-door).

## Migrations

The SQL migrations are the reference for tables and constraints. They run in this order ([how to run one](architecture.md#database-access-flask-is-the-only-door)):

| Migration | What it adds |
| --- | --- |
| [`001_init.sql`](../backend/migrations/001_init.sql) | `users`, `pools`, `outcomes` and `picks` |
| [`002_create_pool_fn.sql`](../backend/migrations/002_create_pool_fn.sql) | `outcomes.position`, and a function that nothing used, dropped again by the #29 migration |
| [`003_enable_rls.sql`](../backend/migrations/003_enable_rls.sql) | Row-level security on those four tables |
| [`003a_create_user_on_signup.sql`](../backend/migrations/003a_create_user_on_signup.sql) | The rule for `users.name`, and the trigger that creates a User for each new Account |
| [`003b_remove_guest_user.sql`](../backend/migrations/003b_remove_guest_user.sql) | Removes the Guest User, and ties each User to its Account |
| [`004_multiple_choice.sql`](../backend/migrations/004_multiple_choice.sql) | The order of the Outcomes, and the presentation |
| [`20261104210948_pool_contains_bets.sql`](../backend/migrations/20261104210948_pool_contains_bets.sql) | `bets`, between `pools` and its Outcomes and Picks ([Pools and Bets](#pools-and-bets-issue-29)) |
| [`20261125120000_open_ended_bets.sql`](../backend/migrations/20261125120000_open_ended_bets.sql) | Free-text answers ([Open-ended Bets](#open-ended-bets-issues-179-and-180)) |
| [`20261201141000_resolve_open_ended_bets.sql`](../backend/migrations/20261201141000_resolve_open_ended_bets.sql) | The Resolution of a free-text Bet ([Open-ended Bets](#open-ended-bets-issues-179-and-180)) |
| [`20261205140000_memberships.sql`](../backend/migrations/20261205140000_memberships.sql) | `memberships` and `pools.listed` ([Members](#members-issue-353)) |
| [`20261210145244_confirm_before_resolution.sql`](../backend/migrations/20261210145244_confirm_before_resolution.sql) | `users.confirm_before_resolution` ([Users](#users)) |
| [`20261215120000_pool_pick_lock.sql`](../backend/migrations/20261215120000_pool_pick_lock.sql) | `pools.lock_at` ([Pools and Bets](#pools-and-bets-issue-29)) |
| [`20261216120000_pool_pick_visibility.sql`](../backend/migrations/20261216120000_pool_pick_visibility.sql) | `pools.pick_visibility` and `pools.reveal_at` ([Pools and Bets](#pools-and-bets-issue-29)) |

The [Supabase project](https://supabase.com/dashboard/project/xtaralttpdpluhkffryk) shows the tables, if you have access.

## Users

`users.id` is the id of the User's Account, and the database creates the row at sign-up
([session flow](architecture.md#frontend-session-flow)). `users.confirm_before_resolution`
(US53) says whether the User is asked to confirm before a Resolution; it is true by default.

## Pools and Bets (issue #29)

See [ADR 0004](adr/0004-pools-contain-bets.md) for the design decisions.

- `pools` holds the name, description, creator, decider, creation date and shared
  deadline. A new Pool has no Bets. `new_pool()` in `pools/models.py` makes the
  creator the decider; this is not a database default.
- `pools.lock_at` (US46) is when Picks lock. It is never after the deadline, and
  empty means at the deadline.
- `pools.pick_visibility` (US48) is one of the four settings of
  [Pick visibility](architecture.md#request-flow-creating-a-pool), `at_bet_deadline`
  by default. `pools.reveal_at` holds a time only when the setting is `at_reveal_time`,
  which requires one.
- `bets.pool_id` links each Bet to its Pool. `bets` holds the statement,
  presentation (`radio` by default, or `dropdown`) and optional winning Outcome.
- `outcomes.bet_id` links each option to its Bet.
- `outcomes.position` stores the authored order, starting at 0. The repository
  sorts by it so clients receive options in the order the organizer entered them.
- `pools/answers.py`, not the database, checks that a Bet has between 2 and 10
  options, unique and non-empty; the frontend mirrors the same rules.
- `picks` stores one answer per `(bet_id, user_id)`. A second submission
  replaces the row (`UNIQUE (bet_id, user_id)`), so changing a Pick never
  duplicates it. [Saving a Pick](architecture.md#request-flow-saving-a-pick) says
  who may do it and when.
- Composite foreign keys ensure a Pick and a winning Outcome refer to an
  Outcome of the same Bet. Deleting a Pool cascades to its Bets, Outcomes and Picks.

The #29 migration creates one Bet per existing Pool, reusing the old Pool ID.
It preserves Pool URLs, Outcome/Pick IDs, option order, presentation and winners.
Applied to the shared database and verified on staging on 2026-11-05.

## Open-ended Bets (issues #179 and #180)

- `20261125120000_open_ended_bets.sql` (#179, US28) adds `bets.answer_type`
  (`'choice'` by default, or `'text'`), keeping `presentation` a choice-only
  concern. On `picks`, `outcome_id` becomes nullable and `answer_text` is added,
  with check constraints ensuring each Pick stores either an `outcome_id` or an
  `answer_text` (never both) and that `answer_text` is 1–500 characters with no
  leading or trailing whitespace.
- `20261201141000_resolve_open_ended_bets.sql` (#180, US33) adds
  `bets.text_judgements` (`JSONB`) and a stored generated column `bets.resolved`
  (`winning_outcome_id IS NOT NULL OR text_judgements IS NOT NULL`), with a
  check constraint ensuring choice Bets keep `text_judgements` null and text
  Bets keep `winning_outcome_id` null with `text_judgements` either null or a
  JSON object.

## Members (issue #353)

`memberships` (US35, [ADR 0011](adr/0011-every-join-needs-the-creators-approval.md)) holds one row
per Pool and User: a pending Join request (`requested`) or a Member (`member`). Rejecting or
cancelling a request, leaving and removal delete the row. Two triggers keep the Creator a Member:

- `AFTER INSERT` on `pools` adds the Creator as a Member.
- `BEFORE UPDATE OR DELETE` on `memberships` refuses to remove or demote the Creator while the
  Pool exists. Deleting the Pool still cascades.

The migration made a Member of the Creator of each existing Pool and of every User with a Pick in it.

`pools.listed` (US37) defaults to false: a new Pool is unlisted. The migration listed the
Pools that existed.
