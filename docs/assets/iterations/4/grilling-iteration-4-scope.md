# Grilling session: iteration 4 scope and gaps

- **Date:** 2026-12-04 UTC.
- **Who:** Alef Keuffer, with Claude Code (Claude Opus 5.5) running the
  `grill-with-docs` skill (`grilling` + `domain-modeling`) from Matt Pocock's
  [Skills For Real Engineers](https://github.com/mattpocock/skills).
- **Result:** the iteration 4 scope, split into three follow-up grilling
  sessions (A, B, C), one scoreboard story and a batch of polish Tasks and
  Bugs, to be ticketed with `/to-tickets`.
- **Summary:** see the session entry
  [2026-12-04-1400Z-iteration-4-scope-grilling.md](../../../iterations/4/ai-log/2026-12-04-1400Z-iteration-4-scope-grilling.md).

This is a structured record of the session. Alef's messages are quoted word for
word. The AI's questions are shortened to their decision and its recommended
answer.

## 1. How it started

> We have several usability issues in our application and gaps. Two gaps are
> critical: participation (having a view for public and pools you're
> participating is part of that) because and personal scoreboard because both
> are part of the MVP. For usability, a user right now can't reset a password,
> doesn't get email confirmation (but that can be enabled with Supabase). We
> should be able to search and update (and delete) pools and bets. An
> organizer should be to close pick selections before the deadline and change
> the deadline. I want you to help me find other gaps and after plan the user
> stories for this iteration, and then the issues. The issues should be
> modular so we don't have to worry about conflicts or depending on the work
> of others. If it makes more sense, suggest doing a separate grilling
> sessions for each topic you deem appropriate so we don't get the context
> polluted

Iteration 3 is tagged (`iter-3`), so this plans iteration 4, whose review theme
is "Ship: pre-release, last increment plus current practice health"
([`docs/evaluation.md`](../../../evaluation.md)).

## 2. Facts the AI looked up

A read-only sweep of the code, at commit `1f5ddc2`:

- **No edit or delete anywhere.** The API has no PUT, PATCH or DELETE for
  Pools, Bets, Picks or Resolutions. The deadline can't change, picking can't
  close early, and a Resolution can't be undone.
- **No membership or visibility.** The schema has no members table and no
  listed/unlisted flag. `GET /pools` takes no parameters, embeds every Bet of
  every Pool, and PostgREST cuts it silently at 1000 rows.
- **The combined record (US32) is the personal scoreboard, but:** it is
  reachable only from Leaderboard names, its Pool picker lists every closed
  Pool rather than the ones the User picked in, and selecting an open Pool
  fails the whole request with a 409 (`backend/scores/service.py`).
- **Accounts:** no password reset, email confirmation off
  (`supabase/config.toml`, [ADR 0002](../../../adr/0002-no-email-confirmation-for-the-demo.md)),
  no change of email or password, no account deletion (it would fail anyway:
  `pools.creator_id` has no cascade), and the Account's email is shown nowhere.
- **Supabase's built-in mailer is for testing only.** On hosted projects it
  delivers only to members of the Supabase organization's team, at about 2
  emails per hour ([docs](https://supabase.com/docs/guides/auth/auth-smtp)).
  Password reset and email confirmation both need a custom SMTP sender, which
  needs a domain we can verify.
- **Contract.** The iteration's OpenAPI file already describes response bodies
  (`components/schemas`), but the frontend uses hand-written copies in
  `frontend/src/lib/types.ts`, and nothing checks either against what Flask
  returns.
- **Polish.** Deadlines are entered in local time but shown in UTC
  (`frontend/src/lib/format.ts`), against US6.2. No `+error.svelte`. The footer
  says "Iteration 1" and the default `<title>` is "LES". On mobile the header
  doesn't wrap and the Leaderboard table doesn't scroll. Field errors carry
  `aria-invalid` but no `aria-describedby`. "Resolve bet" has no confirm step.

## 3. Decisions

| # | Question | Answer |
| :- | :- | :- |
| Q1 | Split into sessions | Yes: this session sets scope, terms and boundaries; follow-up sessions grill each topic's rules. |
| Q2 | What "participating" means | Superseded by Q3 and Q10: membership is explicit. |
| Q3 | Pool privacy | Unlisted Pools (reachable only by link), and "the organizer should be able to approve the join and also kick people from the pool". |
| Q4 | Personal scoreboard | Superseded by Q15: "I misspoke. We have a combined record where we can see the personal scoreboard. However it shows pools we didn't participate." |
| Q5 | "Bets" in search, edit and delete | Bets, the statements in a Pool. Search finds Pools by name. Withdrawing a Pick is a separate small story. |
| Q6 | Priority | MVP gaps first (participation, scoreboard), then password reset, then deadline change and close-early, then edit and delete, then email confirmation. "We should have SMTP." |
| Q7 | Ticket shape | Vertical slices rejected: "vertical issues was what we criticized in the first iteration, it sucks to work in parallel. We need one issue as a user story, but several sub issues to determine the implementation steps." See Q12. |
| Q8 | Extra gaps | The polish items become independent Tasks and Bugs, no grilling. Account deletion and email or password change are cut publicly. |
| Q9 | Invites | The share link is the invite. No in-app or email invites this iteration. |
| Q10 | Membership | Explicit: **Member** and **Join request** join the glossary, and "Users have no Pool memberships" is struck. The detailed rules go to session A. |
| Q11 | Scoreboard session | Superseded by Q15: no session D. |
| Q12 | Sub-issues | Each story is one issue with Task sub-issues by layer: Contract, Backend, Frontend, Acceptance. Contract blocks Backend and Frontend; Acceptance waits for both. Asked: "what if the OpenAPI doesn't change?" Then there is no Contract Task. |
| Q13 | Points | On the Task sub-issues only; a story's points are their sum. |
| Q14 | Order | A, then B, then C, each a fresh session that ends with `/to-tickets`. |
| Q15 | Scoreboard story | One story here: the record's Pool picker offers only closed Pools where that User has at least one Pick, and the header links to my own record. "Played in" means having a Pick, not being a Member. |
| Q16 | Home filter | Goes to session A: "my Pools" (created or Member) with an open/closed filter. |
| Q17 | "Organizer" vs "creator" | **Creator**, added to the glossary; "organizer" is avoided. "Organiser" stays only as the Vision's persona. |
| Q18 | Contract trigger | Asked: "frontend might rely on certain structures from the backend not on openapi?" The Contract Task exists when the story changes any request or response shape the frontend relies on, or the schema. It holds the OpenAPI schemas, the matching `types.ts` types and the migration. |

### Q12 and Q18: how a story splits into Tasks

The AI first proposed one vertical-slice PR per story, each in its own route
and test file. Alef rejected it from the iteration 1 experience: one person
per story blocks parallel work. The rule, now in
[`docs/agents/issue-tracker.md`](../../../agents/issue-tracker.md):

1. **Contract** (only when a shape the frontend relies on, or the schema,
   changes): OpenAPI request and response schemas, `frontend/src/lib/types.ts`,
   migration. Merges first.
2. **Backend:** service and endpoint; API tests assert the documented shape.
3. **Frontend:** UI coded against `types.ts`, with the API faked in its tests.
4. **Acceptance:** e2e acceptance tests and the story recording. Its PR also
   closes the story.

Generating `types.ts` from the OpenAPI, or validating responses against it,
would remove the hand copy. That is a new practice, filed as an optional
`needs-triage` Task.

## 4. Glossary changes

In [`GLOSSARY.md`](../../../../GLOSSARY.md): **Member**, **Join request**,
**Creator** and **Unlisted Pool** added; **Pool** is listed or unlisted;
**User** loses "Users have no Pool memberships".

## 5. What comes next

### This session's tickets

**Story: see my record over the Pools I played** (amends US32, epic E6). The
combined record's Pool picker offers only closed Pools where the selected User
has at least one Pick, and the header shows a "My record" link to the
logged-in User's own record.

**Polish Tasks and Bugs** (no story, each independent):

1. **Bug:** deadlines are shown in UTC, but US6.2 says local time.
2. **Task:** a `+error.svelte` page for 404s and other errors.
3. **Task:** footer still says "Iteration 1"; default `<title>` is "LES".
4. **Task:** on mobile, wrap the header and let the Leaderboard table scroll.
5. **Task:** tie field errors to their fields with `aria-describedby`.
6. **Task** (`needs-triage`, optional): generate `types.ts` from the OpenAPI,
   or validate API responses against it.

### Follow-up grilling sessions

**A. Participation and Pool visibility** (MVP gap). Member, Join request
approval and rejection, removing a Member, listed and unlisted Pools, the
"my Pools" view with its open/closed filter, and Pool search by name. Open
questions to start from:

- Does a listed Pool need approval to join too?
- What can a User with a pending Join request see? Can a logged-out visitor
  still read an unlisted Pool by its link (US7.2)?
- Must a User be a Member to make Picks?
- What happens to a removed Member's Picks and Record?
- Is the Creator a Member automatically?
- Which existing Users become Members of existing Pools (for example, everyone
  with a Pick)?
- Does the Pool list need pagination (the 1000-row cap)?

Recorded in [grilling-participation.md](grilling-participation.md).

**B. Creator Pool management.** Edit and delete Pools and Bets, change the
deadline, close picking early, a confirm step before Resolution, a cue for
Bets still awaiting Resolution, a warning for a Pool with no Bets, an "all Bets
resolved" Pool state, and (lower priority) withdrawing a Pick. Removing Members
stays in A.

**C. Account lifecycle.** A custom SMTP sender and the domain it needs, email
confirmation (supersedes ADR 0002) and password reset. Starts from: which
domain do we own, and which provider?

### Public cuts for iteration 4

Account deletion, changing email or password, email or in-app invites,
invite-only Pools, searching Bets across Pools, and multiple rounds (US29 stays
Later).
