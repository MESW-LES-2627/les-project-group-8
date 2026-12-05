# Picks lock and reveal apart from the deadline

A Pool, and each of its Bets, has three moments instead of one deadline. Picks
freeze at the **Pick lock**, the Bet closes and can be resolved at its
**deadline**, and its Picks and results go public at the **Reveal**, which the
Pool's Pick visibility sets: always, at the Bet's deadline (the default), at
the Pool's deadline, or at a set time. A Bet's own lock and deadline are
optional and no later than the Pool's; its effective time is the earlier of its
own and the Pool's, so the Pool's "now" buttons act on every Bet. We chose this
so a Creator can freeze Picks at kickoff and still keep them blind, run Bets
that close on different days, and save the results for one dramatic reveal.
This supersedes [ADR 0004](0004-pools-contain-bets.md)'s "The Pool's deadline
closes Picks for all its Bets."

Closing early, locking early and revealing early all set the moment to now; no
separate flag records them, so the planned time is lost. Moments only move
forward in effect: a closed Bet never reopens, and a revealed Bet never hides
again, because its Picks have been seen.

## Considered options

- **One deadline plus close-early:** one moment to reason about, but Picks
  either stay changeable until kickoff or go public at kickoff.
- **Pool-level times only:** fewer fields, but a Pool of matches on different
  days must close them all at once.
- **A `closed_at` flag beside the deadline:** keeps the planned deadline, but
  every time check becomes two.

## Consequences

- States are worked out from times, never stored: a Bet is open, locked, closed
  and then revealed; a Pool is open, locked, closed or resolved.
- Until a Bet is revealed, its Resolution counts in no Record or Leaderboard,
  since a result such as "Brazil wins" plus "alef: 1 win" would give away alef's
  Pick. The Decider still sees a closed Bet's Picks, to resolve it.
- The Leaderboard appears once any Bet is closed, not at the Pool's deadline.
- The existing `LOCKED` status, which meant "past the deadline", becomes
  `CLOSED`; `LOCKED` now means past the Pick lock.
