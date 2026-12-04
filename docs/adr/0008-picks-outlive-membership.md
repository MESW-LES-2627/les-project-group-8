# Picks outlive membership

When a Member leaves a Pool, or its Creator removes them, their Picks stay and
keep counting on the Leaderboard and in Records. Removing a Member asks the
Creator whether to keep or delete the Picks (keep is the default), and the
Creator can delete a former Member's Picks later. Leaving never deletes Picks.
We chose this so a User cannot erase their losses by leaving after the
Resolutions, and so a Creator's mistake in removing someone does not destroy
results. The cost: a Leaderboard can list Users who are no longer Members, so
it marks them as former Members.

## Considered options

- **Removal and leaving delete Picks:** a clean roster, but leaving becomes a
  way to wipe losses, and a removal cannot be undone.
- **The leaving User chooses:** the same loophole as deleting.

## Consequences

- The Leaderboard stays "Users with a Pick", not "Members".
- A former Member of an Unlisted Pool can no longer read it, even though their
  Picks still count there; their own record leaves that Pool out.
