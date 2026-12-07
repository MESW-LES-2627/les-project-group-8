# Grilling session B: Creator Pool management

- **Date:** 2026-12-05 UTC.
- **Who:** Alef Keuffer, with Claude Code (Claude Opus 5.5) running the
  `grill-with-docs` skill (`grilling` + `domain-modeling`) from Matt Pocock's
  [Skills For Real Engineers](https://github.com/mattpocock/skills).
- **Result:** the rules for editing, deleting, timing and revealing Pools and
  Bets, twelve stories for a new epic E9 (Manage a Pool), and
  [ADR 0009](../../../adr/0009-picks-lock-and-reveal-apart-from-the-deadline.md).
  To be ticketed with `/to-tickets`.
- **Summary:** see the session entry
  [2026-12-05-1300Z-creator-pool-management-grilling.md](../../../iterations/4/ai-log/2026-12-05-1300Z-creator-pool-management-grilling.md).

This is a structured record of the session. Alef's messages are quoted word for
word. The AI's questions are shortened to their decision and its answer.

## 1. How it started

> Session B of iteration 4: Creator Pool management. Start from
> grilling-iteration-4-scope.md, section "Follow-up grilling sessions" → B.
> Scope: edit and delete Pools and Bets, change the deadline, close picking
> early, a confirm step before Resolution, a cue for Bets awaiting Resolution,
> a warning for a Pool with no Bets, an "all Bets resolved" Pool state, and
> (lower priority) withdrawing a Pick. Removing Members belongs to session A;
> read its record if it exists. Mind the blind-picks rule (Picks hidden until
> the deadline) when deciding deadline changes.

Session B of the [iteration 4 scope](grilling-iteration-4-scope.md#follow-up-grilling-sessions).
Session A's [record](grilling-participation.md) left three notes: a Pool closed
early can be resolved at once; editing a Pool switches its settings; closing
early makes the Pool Closed.

## 2. Facts the AI looked up

At commit `783ca94`:

- **One deadline drives everything.** A Pool is `OPEN` before its deadline and
  `LOCKED` after it (`backend/pools/states.py`). `LOCKED` makes Picks public,
  stops Picks and new Bets, and allows Resolution.
- **No edit or delete.** No PUT, PATCH or DELETE for Pools, Bets, Picks or
  Resolutions. Saving a Pick upserts on `(bet_id, user_id)`.
- **Deletes cascade.** Deleting a Pool deletes its Bets, Outcomes and Picks;
  deleting a Bet deletes its Outcomes and Picks.
- **Only the Creator adds Bets,** and only while the Pool is open. The Decider
  is always the Creator.
- **Resolution has no confirm step:** `ResolveControl.svelte` submits at once.
- **Session A was revised in the issues on 2026-12-05,** after its record:
  every Pool needs approval to join (no approval-only setting; #344 merged into
  #343), and new Pools are unlisted by default (#345). The glossary still had
  Approval-only Pool. The two "E8: Participation" epics are not a live
  duplicate: #300 is already closed as `duplicate`, and #342 is the epic.

## 3. Decisions

### Editing and deleting

| # | Question | Answer |
| :- | :- | :- |
| Q1 | Who | The Creator only, from the Creator's section on the Pool page. |
| Q2, Q41 | Edit Pool | Name, description and Listed, at any time, even after the deadline. Approval-only no longer exists (§2), so Q15 and Q23 are void. |
| Q5 | Delete Pool | Hard delete with a confirm step, allowed only while none of its Bets has a Resolution, so other Users' wins can't be erased (as in [ADR 0008](../../../adr/0008-picks-outlive-membership.md)). |
| Q6, Q28 | Edit Bet | Only while the Bet is open. With no Picks, every field; with Picks, only the statement and the presentation. |
| Q7 | Delete Bet | At any time until it is resolved, even after its deadline (to void a cancelled event), taking its Picks; the confirm step shows how many. |
| Q17 | Pick counts | The Creator sees a Bet's Pick count, never who picked what, in the edit form and the delete confirm. Then: "The creator can hide who picked what for everyone or allow everyone to see everyone's picks before close." See Q20. |
| Q15, Q23 | Join requests | "I don't think so, we should have an approve all button and a change to approval mode only applies to future approvals." After session A's revision, only **Approve all** remains, in the Creator's section. |

### Deadline, lock and reveal

| # | Question | Answer |
| :- | :- | :- |
| Q3 | Change the deadline | Only before it passes, to any future time, earlier or later. A Closed Pool never reopens: its Picks have been seen. Alef: "I think we could add a user story in a different grilling session about reopening a pool like reusing a template." |
| Q4, Q16 | Close picking early | Sets the deadline to now, with a confirm step; no separate flag. The deadline is a field of the Edit Pool form, and "Close picking now" a separate button. |
| Q11, Q12 | Withdraw a Pick, and a lock | Withdrawing is a stretch story, "but creator should be able to lock picks at some point before the deadline of the pool". The AI offered three readings; Alef chose (b), a **Pick lock** separate from the deadline, and added "the creator shall have an option to hide what other people chose too." |
| Q19 | How the lock works | Like the deadline: an optional lock time in Edit Pool (empty means the deadline), no later than the deadline, and "Lock picks now". The Creator can move it later or clear it until the deadline, which unlocks Picks. |
| Q20 | Pick visibility | A Pool setting on the create form and in Edit Pool, shown to whoever can read the Pool. Its values are extended in Q33. |
| Q21, Q31 | What the lock stops | Saving, changing and withdrawing Picks, adding Bets, editing Outcomes, and Join requests and approvals. Deleting Bets, editing the statement, moving the deadline and Resolution stay. Alef: "remember that each bet can potentially have a different deadline". |
| Q26 | Per-Bet deadlines | The AI recommended keeping them out of iteration 4 (session A's Q27). Alef: "no, let's add it". |
| Q27 | Bet times | Each Bet has an optional lock time and deadline, no later than the Pool's deadline. Its effective time is the earlier of its own and the Pool's, so the Pool's "now" buttons act on every Bet. Existing Bets have none and behave as today. |
| Q28 | Per Bet | Picks freeze at the Bet's lock; Resolution from its deadline; its times move only before its deadline. Pick visibility, adding Bets and Resolved Pool stay Pool-level. Alef: "we should also allow hiding bet's picks even after it's closed, so they are postponed until the pool closes or a later time for a dramatic revelation." |
| Q29 | Per-Bet buttons | "Lock picks now" and "Close picking now" on each Bet card, with a confirm step. |
| Q30 | Leaderboard | Appears once any Bet is closed. |
| Q31 | Joining | Join requests and approvals until the Pool's lock, even if some Bets are already locked. |
| Q33 | Reveal | Pick visibility has four values: always, at the Bet's deadline (default), at the Pool's deadline, at a set reveal time. A Bet reveals at the later of its deadline and that moment. "Reveal now" makes it immediate; a revealed Bet never hides again. |
| Q34 | Per-Bet visibility | No: one Pool-level setting. |
| Q35 | Resolution before the reveal | Allowed once the Bet closes. Until the reveal, its result is hidden from everyone but the Creator and counts in no Record or Leaderboard. The Decider sees a closed Bet's Picks, to resolve it. |
| Q36 | Your own Pick | Always shown to you; a resolved, unrevealed Bet shows "Resolved: results at the reveal". |
| Q22 | States | Open, Locked, Closed and Resolved, worked out from times. `PoolStatus.LOCKED` (today "past the deadline") becomes `CLOSED`, and `LOCKED` means past the Pick lock. Locked Pools count as Open in session A's filter. |
| Q25 | ADR | [ADR 0009](../../../adr/0009-picks-lock-and-reveal-apart-from-the-deadline.md), superseding ADR 0004's single deadline. |

### Resolution and cues

| # | Question | Answer |
| :- | :- | :- |
| Q8 | Confirm before Resolution | An inline second step, not `confirm()`: "Brazil wins. Resolve? Yes / Cancel"; for free text, "3 correct, 2 incorrect. Resolve?". No undo. Alef: "add an option somewhere to skip confirmation." |
| Q13, Q24 | Skipping it | Alef chose (b) over the AI's per-device checkbox: a setting on the User, "Ask before resolving a Bet", on by default, on the Account page, also turned off from a "Don't ask again" link in the confirm step. Only the Resolution confirm can be skipped; deletes and close or lock always confirm. |
| Q9 | All Bets resolved | **Resolved Pool**: a Closed Pool with at least one Bet, all resolved. A `RESOLVED` status and badge. A Closed Pool with no Bets stays Closed. |
| Q14, Q32 | Awaiting Resolution | After a Bet's deadline the Creator sees "Awaiting resolution" on each unresolved Bet and a count in the Creator's section. On home, the Creator's Pool card shows "Needs resolution" whenever any Bet is closed and unresolved. |
| Q18 | Filter | Resolved Pools count as Closed; no new filter option. |
| Q10 | No Bets | An open Pool with no Bets shows its Creator a warning banner; nothing is blocked. |

### Tickets

| # | Question | Answer |
| :- | :- | :- |
| Q37 | Epic | New **E9: Manage a Pool (Iteration 4)**: "As a Creator, I can fix, time and reveal my Pool." |
| Q38 | Stories | The twelve in §5. |
| Q39 | Priority | Stories 1, 9, 11, 10; then 5 to 8; then session C; then 2, 3, 4; then session A's stretch stories (US43, US44); then 12. |
| Q40 | Templates | "Reuse a Pool as a template" is a candidate for a later grilling session, no ticket now. |
| Q42 | Glossary drift | This branch brings the glossary in line with session A's revision, and session A's record gets a note. |

## 4. Glossary and ADR changes

In [`GLOSSARY.md`](../../../../GLOSSARY.md): **Pick lock**, **Pick
visibility**, **Reveal**, **Locked Pool** and **Resolved Pool** added; **Closed
Pool** redefined as past the deadline, closable early and never reopened;
**Pool** gains the Pick lock and Pick visibility, and is unlisted by default;
**Bet** gains its own Pick lock and deadline and its open, locked and closed
states; **Pick** can be withdrawn while open; **Resolution** needs the Bet
closed; **Record** counts only revealed Bets; **Leaderboard** appears once a
Bet is closed. From session A's revision: **Approval-only Pool** removed, and
**Member** and **Join request** say every Pool takes Members only through
approved Join requests.

[ADR 0009: Picks lock and reveal apart from the deadline](../../../adr/0009-picks-lock-and-reveal-apart-from-the-deadline.md).

## 5. What comes next

### Stories (epic E9, Manage a Pool)

Epic goal: "As a Creator, I can fix, time and reveal my Pool." Each story is
one issue with Contract, Backend, Frontend and Acceptance Tasks, the Contract
only where a shape or the schema changes
([`issue-tracker.md`](../../../agents/issue-tracker.md)).

1. **Change the deadline and close picking early.** The deadline field in Edit
   Pool and "Close picking now" (Q3, Q4, Q16). The Contract renames
   `PoolStatus.LOCKED` to `CLOSED`.
2. **Lock picks.** The Pool's lock time, "Lock picks now", the `LOCKED`
   status, and Join requests and approvals stopping at the lock (Q19, Q21,
   Q31).
3. **Per-Bet lock and deadline.** A Bet's own times with the earlier-time
   rule, the per-Bet "now" buttons, Resolution per Bet, and the Leaderboard at
   the first closed Bet (Q27 to Q30).
4. **Pick visibility and reveal.** The four values, the reveal time, "Reveal
   now", results hidden until the reveal, and your own Pick always shown (Q20,
   Q33 to Q36).
5. **Edit a Pool.** Name, description and Listed, plus "Approve all" (Q2,
   Q15, Q41).
6. **Edit a Bet,** by Bet state, with the Pick count (Q6, Q17, Q28).
7. **Delete a Bet** (Q7).
8. **Delete a Pool** (Q5).
9. **Confirm before Resolution,** with the "Ask before resolving a Bet"
   setting on the User and `/me` (Q8, Q13, Q24).
10. **Bets awaiting Resolution and Resolved Pools.** Badges, the count,
    "Needs resolution" on the card, and `RESOLVED` (Q9, Q14, Q18, Q32).
11. **Warn about a Pool with no Bets** (Q10).
12. **Withdraw a Pick** (Q11), stretch.

Dependencies: the Contracts of 1, 2, 3 and 4 form a chain, since they share the
Pool's status and timeline schema. 6, 7 and 10 wait for 3's Contract. 5 waits
for session A's US35 (#343) and US37 (#345). 9 changes only the User and
`/me`.

### Candidate for a later grilling session

- Reuse a Pool as a template, the way to "reopen" a Closed Pool (Q3, Q40).
