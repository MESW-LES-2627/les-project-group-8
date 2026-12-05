# Every join needs the Creator's approval, and new Pools are unlisted

A User becomes a Member of a Pool only when its Creator approves their Join
request, in every Pool. A new Pool is unlisted: only its Members can read it,
and anyone else with its link sees only enough to ask to join. The Creator can
make it listed, so it shows in Explore and anyone can read it. Pools created
before this decision stay listed, because anyone can read them today. This
supersedes grilling Q1, Q19 and Q21 of the
[participation grilling](../assets/iterations/4/grilling-participation.md),
which made approval an opt-in "Approval-only" setting and listed the default.
US36 (#344) was merged into US35 (#343).

We chose this because the Creator should control who plays in every Pool, and
a Pool shared by link should not be readable by everyone who gets the link.

Members and Join requests are one table, `memberships`, keyed by Pool and User,
with a status of `requested` or `member`. Rejecting or cancelling a request,
leaving and removal delete the row, so nothing is kept to ban a User. The
database keeps the Creator a Member: a trigger adds them when the Pool is
inserted and refuses to delete or demote their row while the Pool exists.

## Considered options

- **Approval as an opt-in setting per Pool** (the grilling's answer): a Creator
  who forgets the setting lets anyone with the link play.
- **Every Pool unlisted, with no Explore:** loses the public Pools anyone can
  find and read, which home's "Explore" tab shows.
- **A separate Join requests table:** the same two keys and almost the same
  rules as memberships, and a User would need a check across two tables to be in
  only one state.

## Consequences

- There is no `approval_only` column and no "Approval-only Pool" in the
  glossary; Join is always "Request to join".
- Listed Pools stay readable by logged-out visitors, so US7.2 holds for them.
- Membership is checked in Flask (ADR 0003); `memberships` has RLS on and no
  policies, like the other app tables.
- [ADR 0008](0008-picks-outlive-membership.md) still holds: a former Member's
  Picks stay and count.
