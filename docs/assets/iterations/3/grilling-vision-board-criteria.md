# Grilling session: the vision board and the criteria behind it

- **Date:** 2026-12-01.
- **Who:** Alef Keuffer, with Claude Code (Claude Opus 5.5) running the
  `grill-with-docs` skill (`grilling` + `domain-modeling`) from Matt Pocock's
  [Skills For Real Engineers](https://github.com/mattpocock/skills).
- **Input:** the AI review of the board,
  [vision-board-review-2026-12-01.md](vision-board-review-2026-12-01.md), and
  Alef's own assessment, made before that review.
- **Result:** the plan below, for one PR into `staging` that rewrites
  [`i03.d001-vision.md`](../../../iterations/3/i03.d001-vision.md). Tickets
  come from `/to-tickets`.

This is a structured record of the session, written from the Claude Code
session log. Alef's messages are quoted word for word. The AI's questions are
shortened to their decision and its recommended answer.

## 1. How it started

> there are things that I think are wrong in our vision. They shouldn't be
> there, this was my assessment before doing this ai review. Now I also want to
> improve based on this feedback. Is the criteria used in the review recorded
> somewhere? Since our goal is to get a good grade, we should make as clear as
> possible to the graders why we did the things we did. That means they should
> have a clear understanding of oure criteria and how what we did meets the
> criteria. Remember that everything flows from the CLAIM.md too.

## 2. Facts the AI looked up

- The review criteria are recorded in two places, and a grader can reach
  neither. Pichler's checklist is verbatim in
  [`.claude/skills/vision-board-review/SKILL.md`](../../../../.claude/skills/vision-board-review/SKILL.md).
  The course rubric's Product Vision line is in
  [`docs/evaluation.md`](../../../evaluation.md); its 8–10 band reads
  "Concise; non-goals explicit; all the product vision board items are filled,
  clear and defendable."
- The graders "follow only its permalinks" from `CLAIM.md` and "do not browse
  the repository". The vision file cites the board PDF in its References but
  never says which criteria we used or how the board meets them.
- `iter-2` is tagged. `docs/iterations/3/i03.d001-vision.md` already exists on
  `staging` and differs from the iteration 2 board only in its MVP link. The
  iteration 3 `CLAIM.md` links it as "Vision".
- The glossary lists "Prediction" under _Avoid_ for **Pick**.
- No review feedback from the professor is recorded in the repository. The
  board says "Monetization is outside the course release."
- Pools have no event-type field, only a free-text name and description.

## 3. Questions and answers

### Round 1

| Q | Question | AI recommended |
| :- | :- | :- |
| Q1 | Alef's own assessment: what is wrong in the vision | (no recommendation; Alef's judgement) |
| Q2 | Where the changes land | Create `i03.d001-vision.md` from the iteration 2 file |
| Q3 | Which criteria we claim | Both layers: the course rubric first, then Pichler's checklist as the meaning of "clear and defendable" |
| Q4 | Where graders see the criteria | (a) A "How this board meets the criteria" section in the vision file; criterion names only, linked to the PDF |
| Q5 | Validated, Shared, Needs-first | Shared: every member approves the PR, linked. Validated: list open hypotheses honestly. Needs-first: link the iteration 0 vision before the MVP |
| Q6 | Record the AI review | Save it under `docs/assets/iterations/3/`, linked from the criteria section |
| Q7 | Who edits the board | One PR into `staging`, every member reviewing, João included |

> Q1 I thought these parts didn't make much sense, but I'm open to suggestions
> and opinions:
>
> In the Target Group, these two lines:
> - The Pool's creator sets up and manages the Pool, and is its Decider; the
>   creator can also make Picks.
> - Users make Picks and compare their Records.
>
> Also I don't know how much sense does it make to use our specialized glossary
> terms in the product board.
>
> Q2 I don't understand what you mean by create. It already exists,
> https://github.com/MESW-LES-2627/les-project-group-8/blob/staging/docs/iterations/3/i03.d001-vision.md
>
> Q3 yes
>
> Q4 yes. Make sure when we implement this change to clarify that we're adding
> this to meet the grading criteria of "defendable"
>
> Q5 yes. Q6 yes. Q7 yes

### Round 2

| Q | Question | AI recommended |
| :- | :- | :- |
| Q8 | The two role lines in Target group | Delete both; add one subgroup line for the organiser, the friend who collects guesses and keeps score by hand |
| Q9 | Glossary terms on the board | (a) Plain words in Vision, Target group, Needs and Business goals; glossary terms only in Product, first use linked to `GLOSSARY.md`; glossary unchanged |
| Q10 | Narrow the target group | "Groups of friends, mostly 18–35, who already predict outcomes together in a group chat (football matches, award shows, reality TV) and keep score by hand." |
| Q11 | The vision statement | Keep it unchanged; defend it in the criteria section |
| Q12 | Needs wording | 1. Enjoy the events more by competing on who called them right, without anyone tallying by hand; checked by whether groups come back. 2. Trust the result. 3. Less work for the organiser |
| Q13 | Product block | Name the alternatives; merge to three coarse features; move the feasibility link to `iter-2` |
| Q14 | Business goal target | At least 3 friend groups outside the team run a second Pool before the final review, from the production database, labelled a hypothesis |

> Q8 yes. Q9 (a). Q10 yes. Q11 yes. Q12 yes. Q13 yes. Q14 yes, the professor
> said our business goal is lacking and we should have some kind of plan related
> to monetization, even if it's data collection

### Round 3

| Q | Question | AI recommended |
| :- | :- | :- |
| Q15 | Record the professor's feedback | A "Review feedback" row in the criteria section |
| Q16 | What "data collection" means, and the goals | (a) Data to choose a revenue model, not data as the revenue. Goals in order: repeat use; learn what to charge for; future revenue (freemium for organisers, sponsored Pools) |
| Q18 | How the data is collected | Counts from existing production tables only; no new tracking code; no MVP change |

> Q15 yes. Q16 agree. Q18 yes

### Round 4

| Q | Question | AI recommended |
| :- | :- | :- |
| Q15b | Date and wording of the feedback | (Alef's facts) |
| Q17 | Non-goals and Horizon | Non-goals: "no real-money stakes, odds or monetary prizes, and no selling of personal data". Monetisation line: "No paid features are built during the course". Horizon: call templates, rounds and stats the planned paid features |
| Q19 | An "after" review | Run the skill again on the new board, saved next to the "before" report |
| Q20 | What this session records | This grilling record only; no glossary change, no ADR |

> Q15b Friday. Q17 don't add the not selling of personal data. Don't say they
> are paid things. Q19 yes. Q20 yes

The AI took "Friday" as 2026-11-27, the last Friday before the session, and
asked one more question to settle the conflict between Q16's "paid templates"
and Q17.

### Round 5

| Q | Question | AI recommended |
| :- | :- | :- |
| Q21 | The revenue plan without "paid" | Goal 3: "Future revenue, not built in the course: offer organisers extra features, such as templates, multiple rounds and richer stats, and sponsored Pools hosted by a bar or brand. Goal 2's data decides which, if any." Horizon unchanged. Non-goals: "no real-money stakes, odds or monetary prizes." Monetisation line: "No revenue features are built during the course; goal 3 is what we would test next." |

> Q21 yes

The AI then restated the plan and asked for confirmation.

> yes

## 4. Where Alef changed the plan

| Q | AI recommended | Alef decided |
| :- | :- | :- |
| Q1 | (asked for Alef's list) | Remove the two role lines from Target group; question glossary terms on the board |
| Q2 | Create the iteration 3 file | It already exists on `staging`; edit it |
| Q4 | A criteria section in the vision file | Yes, and it must say it was added to meet the rubric's "defendable" |
| Q14 | A repeat-use target | Yes, and the professor asked for a monetisation plan, even if only data collection |
| Q17 | Add "no selling of personal data"; call future features paid | Add nothing to Non-goals; never call the features paid |

All other recommendations were accepted as given.

## 5. The plan

**One PR into `staging`**, reviewed by every team member, João included. Its
approvals are the record for Pichler's overall **Shared** criterion.

**`docs/iterations/3/i03.d001-vision.md`, board blocks**

- **Vision:** unchanged.
- **Target group**, in plain words: the two role lines are deleted. The
  primary segment is "Groups of friends, mostly 18–35, who already predict
  outcomes together in a group chat (football matches, award shows, reality
  TV) and keep score by hand." A subgroup line names the organiser: the friend
  who collects everyone's guesses and keeps score.
- **Needs**, in plain words and this order:
  1. Enjoy the events more by competing on who called them right, without
     anyone tallying by hand. Checked by whether groups come back for another
     round.
  2. Trust the result: nobody can change their guess after seeing others'
     guesses or the outcome.
  3. Less work for the organiser: no chasing guesses across messages, and no
     counting scores by hand.
- **Product**, in glossary terms, the first use of each linked to
  `GLOSSARY.md`: names the alternatives (group-chat polls, shared spreadsheets,
  betting or fantasy apps with real money and sports only); three coarse
  features: (1) Pools on any event, shared by link; (2) Picks kept hidden until
  the deadline; (3) Resolutions by the Decider and a trustworthy Leaderboard.
  The feasibility link moves from `iter-1` to the `iter-2` release.
- **Business goals**, in order:
  1. Repeat use: at least 3 friend groups outside the team run a second Pool
     before the final review. Labelled a hypothesis not yet met.
  2. Learn what to charge for: counts from the tables production already has
     (Pools, Bets, Picks, Users), such as how often a group comes back. No new
     tracking code and no MVP change.
  3. "Future revenue, not built in the course: offer organisers extra
     features, such as templates, multiple rounds and richer stats, and
     sponsored Pools hosted by a bar or brand. Goal 2's data decides which, if
     any."
  - "Monetization is outside the course release." becomes "No revenue features
    are built during the course; goal 3 is what we would test next."

**Same file, other sections**

- **Non-goals:** "no real-money stakes, odds or monetary prizes." Only
  "payments" is dropped.
- **Horizon:** unchanged.
- **New section, "How this board meets the criteria".** It opens by saying it
  was added so graders can see why the board is "defendable" under the
  rubric's 8–10 band. Then:
  - Layer 1: the course rubric (concise, non-goals explicit, all items filled,
    clear and defendable).
  - Layer 2: Pichler's checklist, one row per criterion: its name only (the
    checklist is "© 2024 Roman Pichler", not CC), a link to the PDF, where the
    board meets it, and why.
  - Rows that explain plain words in the people blocks versus glossary terms in
    Product, and defend keeping the vision statement as it is.
  - Shared: links this PR's approvals. Validated: lists the open hypotheses
    (the segment, the needs, the repeat-use goal, the revenue plan).
    Needs-first: links the iteration 0 vision, which came before the MVP locked
    at Iter 0.
  - A "Review feedback" row: Iteration 2 review, 2026-11-27, paraphrased:
    business goals lacking; plan monetisation, even if only data collection.
    Response: Business goals rewritten.
  - Links to the before and after reviews.

**`docs/assets/iterations/3/`**

- [`vision-board-review-2026-12-01.md`](vision-board-review-2026-12-01.md):
  the "before" report, written by this session.
- `vision-board-review-after.md`: the same skill run on the rewritten board,
  in the same PR.

**Not changed:** the glossary (Q9 changes no definition) and the ADRs (every
choice here is content that is easy to reverse).
