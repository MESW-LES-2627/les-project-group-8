# Prediction Pools

Friends create Pools containing Bets. Each person can save one Pick per Bet.

## Language

### People

**Account**:
The sign-in identity of a person: the email and password they log in with.
_Avoid_: Login, credentials, auth user

**User**:
The person as the app knows them, with a display name; the one who creates pools and makes picks. Each Account has exactly one User, and each User exactly one Account. Users have no friendships: outside a Pool, any other User is just another User.
_Avoid_: Profile, application profile, player, friend

**Member**:
A User who belongs to a Pool and may make Picks in it. A User becomes a Member by joining the Pool, or, in an Approval-only Pool, when the Creator approves their Join request. The Creator is a Member from the start. A Member can leave, and the Creator can remove a Member; either way, the User's Picks stay.
_Avoid_: Participant, joiner, player

**Join request**:
A User's request to become a Member of an Approval-only Pool. The Pool's Creator approves or rejects it, and the User can cancel it while it is pending.
_Avoid_: Invite, application

### Pools

**Pool**:
A container created empty, with a name, description, creator, decider and one shared deadline for its Bets. A Pool is listed or unlisted, and may be approval-only.

**Creator**:
The User who created a Pool. The Creator approves or rejects Join requests, removes Members and is the Pool's Decider.
_Avoid_: Organizer, owner, admin, host

**Listed Pool**:
A Pool shown in the list of Pools and in search, which anyone can read.

**Unlisted Pool**:
A Pool left off the list of Pools and out of search. Only its Members can read it; anyone else with its link sees only enough to join.
_Avoid_: Private pool, hidden pool

**Approval-only Pool**:
A Pool that Users join through a Join request instead of joining directly.
_Avoid_: Private pool, invite-only pool

**Closed Pool**:
A Pool whose Picks can no longer change: its deadline has passed, or its Creator closed it. A Pool that is not closed is open.
_Avoid_: Finished pool

**Bet**:
A statement inside a Pool with an answer type. A multiple-choice Bet has 2–10 ordered Outcomes, radio/dropdown presentation and an optional winning Outcome; a free-text Bet has no Outcomes and takes a written answer of up to 500 characters.
_Avoid_: Question

**Pick**:
A User's answer to one Bet: one Outcome for a multiple-choice Bet, or a written answer for a free-text Bet. Each User has at most one Pick per Bet.
_Avoid_: Prediction, bet, vote

**Decider**:
The one User of a Pool allowed to resolve its Bets. Today the Decider is always the Pool's creator.
_Avoid_: Judge, admin, owner

**Resolution**:
The Decider's final decision for one Bet, made once the Pool deadline has passed. The Decider selects a winning Outcome for a multiple-choice Bet or classifies every submitted Pick as correct or incorrect for a free-text Bet. A Bet is resolved at most once.
_Avoid_: Resolving a pool, settling, result

### Scores

**Record**:
A User's wins and losses over the resolved Bets they picked on within a set of Pools, usually a single Pool. A correct Pick is a win, and an incorrect Pick is a loss. Bets without a Resolution don't count.
_Avoid_: Score, stats

**Leaderboard**:
The Users with a Pick in a Pool, ordered by their Records in that Pool: most wins first, then fewest losses. Users with equal wins and losses share a rank. A Pool has no Leaderboard until its deadline has passed.
_Avoid_: Standings, ranking, results
