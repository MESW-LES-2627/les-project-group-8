# Grilling session A: participation and Pool visibility

- **Date:** 2026-12-04 UTC.
- **Who:** Alef Keuffer, with Claude Code (Claude Opus 5.5) running the
  `grill-with-docs` skill (`grilling` + `domain-modeling`) from Matt Pocock's
  [Skills For Real Engineers](https://github.com/mattpocock/skills).
- **Result:** the rules for joining, leaving and reading Pools, ten stories for
  a new epic E8 (Participation), one reminder Task, notes for session B, and
  [ADR 0008](../../../adr/0008-picks-outlive-membership.md). To be ticketed with
  `/to-tickets`.
- **Summary:** see the session entry
  [2026-12-04-1530Z-participation-grilling.md](../../../iterations/4/ai-log/2026-12-04-1530Z-participation-grilling.md).

> **Revised 2026-12-05,** after this session, in the issues
> ([#342](https://github.com/MESW-LES-2627/les-project-group-8/issues/342),
> [#343](https://github.com/MESW-LES-2627/les-project-group-8/issues/343)): every
> Pool needs the Creator's approval to join, so there is no approval-only
> setting and story 2 is merged into story 1 (Q1 and Q19 are superseded); new
> Pools are unlisted by default; home's tabs are "My Pools" and "Explore". The
> glossary follows the revision since
> [session B](grilling-creator-pool-management.md).

This is a structured record of the session. Alef's messages are quoted word for
word. The AI's questions are shortened to their decision and its answer.

## 1. How it started

Session A of the [iteration 4 scope](grilling-iteration-4-scope.md#follow-up-grilling-sessions),
started from its open questions. Already settled there: membership is explicit
(Member, Join request, Creator, Unlisted Pool); the share link is the invite;
the Creator approves or rejects Join requests and removes Members; home gets a
"my Pools" view with an open/closed filter, plus Pool search by name. Out of
scope: email or in-app invites, invite-only Pools, Bet search.

## 2. Facts the AI looked up

At commit `35bab49`:

- `GET /pools/{id}` and `GET /pools/{id}/leaderboard` need no login;
  `GET /pools/{id}/picks` needs one and returns everyone's Picks once the Pool
  is past its deadline (`backend/picks/service.py`).
- US7.2 promises a friend opening a Pool link "see[s] the pool without signing
  up" ([iteration 1 stories](../../../iterations/1/i01.d003-user-stories.md)).
- **Bets have no deadline of their own.** [ADR 0004](../../../adr/0004-pools-contain-bets.md):
  "The Pool's deadline closes Picks for all its Bets." Statuses are `OPEN` and
  `LOCKED` (`backend/pools/states.py`).
- **A Bet can't be resolved while its Pool is open:** `backend/pools/states.py:44`
  refuses with "This bet cannot be resolved before the pool deadline."
- **User ids are permanent:** a User shares its Supabase Account's UUID, set
  once at signup (`backend/migrations/003a_create_user_on_signup.sql`). Display
  names are not unique and can change (`PATCH /me`). No endpoint searches Users.
- **The backend reaches the database only through PostgREST** (the `supabase`
  client), whose nested `and()`/`or()`/`not.` filters work only on the Pool's own
  columns. [#31](https://github.com/MESW-LES-2627/les-project-group-8/issues/31)
  (open) replaces the Data API repositories with Psycopg.

## 3. Decisions

### Joining, leaving and removing

| # | Question | Answer |
| :- | :- | :- |
| Q1, Q19 | Approval for every Pool? | No: "I don't think we need approval for public pools, there should have an option to say that a pool is approval-only." A Pool has two independent settings chosen at creation: **Listed/Unlisted** and **Approval-only**. All four combinations exist; defaults are Listed and not approval-only. Without approval, Join makes you a Member at once. |
| Q2 | Creator is a Member? | Yes, from creation. The Creator can't leave or be removed. |
| Q3 | Picking needs membership? | Yes. A non-Member gets a 403 from the API; the page offers Join instead of the pick form. |
| Q5, Q23 | A removed Member's Picks | "you can kick people but you should have an option to keep their picks." Removal asks keep or delete, default keep; kept Picks still count and can't be changed. |
| Q24 | A Member who leaves | (a) Picks are kept and still count: "if the creator wants, they can remove it." |
| Q25 | When can a Member leave? | At any time, even after the deadline. |
| Q31 | Deleting a former Member's Picks | The Creator's section lists "Former Members with Picks", each with Delete Picks and a confirm step, allowed at any time, even after Resolutions. |
| Q6 | Ask again after rejection or removal | Yes; a rejection isn't kept, no ban list. |
| Q7, Q30 | Joining after the deadline | Joining, Join requests and approval only before the deadline. Pending requests are left as they are at the deadline, with Approve disabled. |
| Q8, Q26 | Cancel a Join request | "No, they should be able to cancel. On that note, they should also be able to leave the pool." Cancel at any time deletes the request. |
| Q9 | Logged-out Join | Login, then back to the Pool through the `sameSitePath` return link, and click again. |
| Q10 | Creator's management view | A section on the Pool page, for the Creator only: pending Join requests (Approve, Reject), Members (Remove) and former Members with Picks (Delete Picks). No notifications. |
| Q11 | Who sees the Members list | Everyone who can read the Pool. |
| Q12 | Settings on the create form | Checkboxes on the create-Pool form; changing them later is session B (edit Pool). |
| Q13 | Backfill | Every Creator becomes a Member of their Pools, and so does every User with a Pick there. Existing Pools stay listed and not approval-only. |

### Reading a Pool

| # | Question | Answer |
| :- | :- | :- |
| Q4, Q20 | Unlisted Pools and non-Members | "you shouldn't be able to see unlisted pools if you are not a member, even if you have the link." The link shows a non-Member only a join page: name, description, Creator, and Join or Request to join. **US7.2 is amended: it holds for listed Pools only.** |
| Q21 | Listed Pools and non-Members | Fully readable by anyone, logged out included. Membership controls picking, not reading. |
| Q22 | Leaderboard and record for unlisted Pools | A non-Member gets 404, not 403, so the Pool's existence isn't revealed. Another User's record leaves out unlisted Pools the viewer isn't a Member of. |
| Q33 | Former Members of an unlisted Pool | (a) "if you were removed, you're not a member, so you don't see the pool." Their own record leaves it out too, even though their Picks still count there. |
| Q34, Q39 | Marking former Members | A plain "former Member" tag beside the name on the Leaderboard and on their Picks after the deadline. It doesn't say whether they left or were removed. |
| Q40 | The record's Pool picker | Story 3 owns the unlisted rule for records. The scoreboard story from the scope session stays as written. |
| Q18 | Leaderboard is still "Users with a Pick" | Yes; former Members with kept Picks stay on it. |

### Finding Pools

| # | Question | Answer |
| :- | :- | :- |
| Q15 | Home layout | Two tabs: "My Pools" (created or Member, default when logged in) and "All Pools" (listed). Logged-out visitors see only All Pools. Results only ever hold Pools the viewer may read. |
| Q16, Q28 | Open and closed | "Closed means past deadline." **Closed Pool**: Picks can no longer change, because the deadline passed or the Creator closed it. Session A builds the deadline half; session B's close-early fills in the rest. |
| Q27 | Per-Bet deadlines | Asked: "do bets have deadlines? They should have I think." Out of iteration 4; they would need their own grilling and an ADR superseding part of ADR 0004. |
| Q14 | List size | The list stops embedding Bets, with no pagination. "file an issue so we remember this might be a problem." |
| Q17, Q29, Q32 | Name search | "I think we should allow regex search", then "we should have a toggle for regex mode." Off (default): case-insensitive "contains", special characters taken literally. On: case-insensitive POSIX regex, at most 100 characters, an invalid pattern shown as "Invalid search pattern"; the statement timeout guards against slow patterns. |
| Q38 | Filter by Creator and Member | "We should also be able to filter pools by the creator and member." (c) both: a role filter on My Pools (All / Created by me / Joined), and "Created by" and "Member" filters for any User. |
| Q41 | The User picker | Asked: "it should be a search right?" Yes: type-ahead fields; 2+ characters call a new `GET /users?name=…` (case-insensitive contains, at most 10 Users, id and name only). The full list of Users is never loaded. Asked whether a Pool named "alef" and a User named "alef" are told apart: yes, the search box matches Pool names only, and the User fields are separate controls. |
| Q42 | Who can search Users | "let guests search users." No login needed. |
| Q43 | Duplicate names | (a) When results hold a duplicate name, show a tag from the User id, e.g. "alef #3f9a": the shortest prefix of at least 4 characters that tells the shown Users apart. Asked: "these ids are going to be permanent right?" Yes (see §2). |
| Q44, Q46 | Combining filters | "you should combine them however you want with predicates AND and OR." The AI proposed OR within a field and AND across fields; Alef chose "(c) with (b)": a visual builder with nested AND/OR/NOT groups, plus a text query language. |
| Q48 | Priority of the query stories | Stretch: last in the iteration, below sessions B and C. |
| Q49 | Grammar | Fields `name:` (`name:cup` contains, `name:/^cup/` POSIX regex, a bare word means `name:`), `creator:`, `member:`, `status:open\|closed`; `AND`, `OR`, `NOT`, parentheses; side by side means AND; AND binds tighter than OR; `"..."` quotes; `me` is the logged-in User, so no `role:` field. Errors give a 400 with the position. "on the ticket it should reviewed to check if appropriate." |
| Q50 | Users in text | `creator:alef` matches every User named exactly "alef", case-insensitive; `creator:alef#3f9a` pins one by id prefix; an unknown name or an ambiguous prefix gives a 400. The type-ahead inserts the pinned form. |
| Q51, Q56 | Text and builder | The text is the source of truth and the only form in the URL (`?q=…`). The builder rewrites the text; the text rebuilds the builder when it parses, and greys it out when it doesn't. Simple controls are the default; "Advanced" opens the builder; inside it, a "Text" toggle swaps in the text box: "the text mode should be toggled as advanced." |
| Q52 | Simple controls stay | Yes. "Advanced" opens pre-filled with the simple controls' query, all ANDed. Stories 5 to 8 don't wait for 9 and 10. |
| Q53, Q55 | How the query reaches the database | Membership is a table of Pool id and User id. The AI first proposed mirroring Member ids into an array on `pools`, to fit PostgREST. Alef: "Why are you talking about a column with an array, we should have a new table with user id and pool id right?" and "We have psycopg as an issue right? Wouldn't that solve the problem?" It does: Flask compiles the query to parameterized SQL with `EXISTS` subqueries. (a) Story 9 adds only the Psycopg connection and uses it for the Pool query; [#31](https://github.com/MESW-LES-2627/les-project-group-8/issues/31) moves the rest later, and "if it makes sense, we could also further split #31 into subissues." |

## 4. Glossary and ADR changes

In [`GLOSSARY.md`](../../../../GLOSSARY.md): **Member** rewritten (joins or is
approved, can leave or be removed, Picks stay, the Creator is one from the
start); **Join request** limited to Approval-only Pools and cancellable;
**Pool** may be approval-only; **Listed Pool**, **Approval-only Pool** and
**Closed Pool** added; **Unlisted Pool** readable by Members only.

[ADR 0008: Picks outlive membership](../../../adr/0008-picks-outlive-membership.md).

## 5. What comes next

### Stories (epic E8, Participation)

Epic goal: "I can join the Pools I want, and the Creator controls who plays."
Each story is one issue with Contract, Backend, Frontend and Acceptance Tasks
([`issue-tracker.md`](../../../agents/issue-tracker.md)).

1. **Join and leave a Pool.** The members table and its backfill (Q13), the
   Creator as a Member, Join, Leave, and picking needing membership (403).
2. **Approval-only Pools.** The create-form checkbox, Join requests, Approve,
   Reject and Cancel, and the deadline rule (Q7, Q30).
3. **Unlisted Pools.** The create-form checkbox, the join page for non-Members,
   404 on the Pool page, Leaderboard and picks for non-Members, and the record
   leaving out unlisted Pools the viewer isn't a Member of (Q22, Q33, Q40).
   Amends US7.2.
4. **Manage Members.** Remove (keep or delete Picks), delete a former Member's
   Picks, the public Members list, and the "former Member" tag.
5. **My Pools and All Pools on home.** Tabs, the Open/Closed/All filter, the
   role filter, and the list no longer embedding Bets. Amends US3 to listed
   Pools.
6. **Search Pools by name**, with the regex toggle.
7. **Filter Pools by Creator.** `GET /users?name=…`, the User type-ahead with
   the id tag, and the Creator filter.
8. **Filter Pools by Member.** Reuses the type-ahead; adds the Member filter.
9. **Query Pools with a text query** (stretch). Parser, compiler to SQL through
   Psycopg (the connection setup from #31 only), `?q=`, positioned errors, `me`
   and `name#tag`. Its ticket starts with reviewing the grammar (Q49).
10. **Build a Pool query visually** (stretch). Nested AND/OR/NOT groups that
    read and write story 9's text, behind "Advanced", with the "Text" toggle.

Dependencies: story 1's Contract blocks the Contracts of 2, 3 and 4. Story 5's
Contract blocks 7's; 7's blocks 8's; 8's blocks 9's; 9's blocks 10's.

### Other tickets

- **Task** (`needs-triage`): the Pool list may need pagination. Without
  embedded Bets the 1000-row PostgREST cap is far off, but nothing pages.
- **#31:** note that story 9 adds the Psycopg connection. Consider splitting
  #31 into sub-issues, for example one per module's repository plus the
  pool-creation transaction.

### Notes for session B

- A Pool closed early can be resolved at once; today Resolution waits for the
  deadline (`backend/pools/states.py:44`).
- Editing a Pool lets the Creator switch Listed and Approval-only.
- Close-early makes the Pool Closed, so session A's filters pick it up.
