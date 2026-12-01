# Grilling session: João's prediction-pool problem as the board's needs record

- **Date:** 2026-12-01.
- **Who:** Alef Keuffer, with Claude Code (Claude Opus 5.5) running the
  `grill-with-docs` skill (`grilling` + `domain-modeling`) from Matt Pocock's
  [Skills For Real Engineers](https://github.com/mattpocock/skills).
- **Input:** João Cerqueira's account of his friend group's prediction pools,
  pasted by Alef; the board,
  [`i03.d001-vision.md`](../../../iterations/3/i03.d001-vision.md); and the
  ["after" review](vision-board-review-after.md), which rated Needs-first
  "Not met".
- **Result:** the plan below. Tickets come from `/to-tickets`.

This is a structured record of the session, written from the Claude Code
session log. Alef's messages are quoted word for word. The AI's questions are
shortened to their decision and its recommended answer.

## 1. How it started

> One criteria we hadn't met was the needs-first for our product board.
> However there was a needs first from one of our members. Here is what he
> told me about his problem
>
> Creating and managing prediction pools has always been a hassle for me and
> my friends. Our friend group has a tradition of making predictions for major
> events, particularly sporting competitions such as the World Cup and the
> Premier League, gaming events like E3, and film awards such as the Oscars.
>
> Since we have not found an application that adequately supports our needs,
> one of our friends acts as the organizer. He creates prediction pools using
> Google Forms, which, despite supporting different question types such as
> open-ended, multiple-choice, and dropdown questions, is limited to
> collecting responses. Everything else is managed manually across several
> disconnected tools.
>
> Participation is tracked through Excel spreadsheets, actual event results
> are recorded in personal notes, scores and leaderboards are presented
> through PowerPoint presentations, and completed pools are archived as PDF
> files in a shared Google Drive folder.
>
> This fragmented approach creates several problems. The organizer spends a
> considerable amount of time collecting, cross-referencing, and updating
> information across different platforms, making the process tedious and
> prone to human error. Participants lack a centralized place to track their
> predictions, check their scores, follow leaderboard updates, or consult
> their participation history. Furthermore, the entire process depends
> heavily on a single person, creating an uneven distribution of
> responsibilities and making the tradition increasingly difficult to sustain
> as the number of participants and events grows.
>
> What should be a fun and engaging social activity becomes an unnecessarily
> demanding administrative task, reducing both the organizer's motivation to
> create new pools and the participants' engagement with them.
>
> Can we use that?

## 2. Facts the AI looked up

- Pichler's Needs-first criterion asks whether the needs were worked out
  before the product and its features. The "after" review rated it "Not met":
  the linked iteration 0 vision states the product, not a need.
- The [iteration 0 chat log](../0/_chat.txt), 08/10/2026: Denis wrote "The
  betting app is Alef's idea, if I remember correctly"; João replied "It was
  mine" and shared the team's proposals doc the same day. The idea was chosen
  at the pitch on 09/10. The first commit is from 16/10.
- In that proposals doc (created 2026-10-08, last modified 2026-10-22),
  João's section says the idea "comes from a group that currently uses Google
  Forms for these competitions". The rest of the section is a feature list.
- The statement differs from the board. It stresses the organiser's workload
  (the board's need 3, not need 1), adds needs the board lacks (one place for
  participants; the tradition depending on one person), does not mention
  hidden Picks (need 2), and names Google Forms, Excel, PowerPoint and Drive
  where the board's target group says "group chat".
- Bets have 2–10 fixed Outcomes; the statement mentions open-ended answers.

## 3. Decisions

| # | Decision | Answer |
| :- | :- | :- |
| Q1 | Was the problem recorded before the MVP? | No, but the product was chosen to solve it (see below) |
| Q2 | Use the statement as validation evidence | Yes: interview 1; Validated is partly met |
| Q3 | Change the board to match | Yes, and move the organiser's need to the top |
| Q4 | Save the statement | Yes, word for word, naming João, with his consent |
| Q5 | Open-ended Bets | Add as an MVP non-goal; no glossary change |
| Q6 | Copy João's section of the proposals doc into the repo | No |
| Q7 | Check the doc's version history for edits after 08/10 | No |
| Q8 | Interview file and Needs-first evidence | Yes |
| Q9 | New order of Needs | Yes |
| Q10 | Organiser first in Target group | Yes |
| Q11 | "Organiser" in the glossary | Leave the glossary unchanged |
| Q12 | Re-run `vision-board-review` afterwards | Yes, as a new record |
| Q13 | Link the proposals doc from the board | No |

Alef's answers, word for word:

> Q1 it was not recorded early. But we chose our product to solve his
> problem. We had classes before starting iteration 0 and his problem was the
> one we found the most promising.
>
> Q2 if possible yes. Q3 yes, I think it might make sense to move the
> organizer up because in the end they are the person that gets everyone else
> on the platform after creating the pools. Q4 It's João Cerqueira, we have
> his consent. We should note that he already has this flow has done this way
> before our class even started. Q5 yes

> Q6 I don't think it's necessary to copy part of the document. Q7 I don't
> think we need all that, we're just integrating his statement now but
> everyone knows about his problem from before. Q8 yes. Q9 yes. Q10 yes. Q11
> yes. Q12 yes

> Q13 I don't think we need to reference the google doc

## 4. The plan

1. **Interview file.** Save João's statement word for word as
   `docs/assets/iterations/3/needs-interview-joao-cerqueira.md`, with his
   consent. Say it was captured on 2026-12-01 and that his group ran this
   Google Forms flow before the course began. The organiser is not named.
2. **Needs**, in this order:
   1. Less work for the organiser, and less reliance on one person: no
      chasing answers, cross-checking results, or building scores and slides
      by hand.
   2. One place for participants to see their Picks, scores, the Leaderboard
      and their history.
   3. Enjoy the events more by competing on who called them right, still
      checked by repeat use.
   4. Trust the result: Picks stay hidden until the deadline. Note that João's
      interview does not raise this.
3. **Target group.** The organiser first, who runs a group's predictions
   today with Google Forms, spreadsheets, slides and a shared Drive; then the
   friend groups they bring in. The organiser gets everyone else onto the
   app.
4. **Non-goals.** Add open-ended Bets as out of scope for the MVP.
5. **"How we built this board".** Claim Needs-first, citing the 08/10 chat
   line in [`_chat.txt`](../0/_chat.txt) and the interview file: the product
   was chosen to solve João's problem, which his group had before the course;
   the statement was written down on 2026-12-01. Validated is partly met:
   interview 1, with goal 1's repeat-use count still the open test.
6. **Re-review.** Run `vision-board-review` on the changed board and save it
   as a new record. The existing "after" review stays as history.

No glossary change: "organiser" is a plain word for the people blocks, and in
the app that person is the Pool's creator and Decider. No ADR: nothing here is
hard to reverse.

## 5. Open risk

Without the proposals doc, the pre-MVP evidence is the chat line "It was
mine", which shows João proposed the idea but not his problem. A reviewer may
still rate Needs-first "Unverifiable". The re-review will show it.

## 6. Change after the session

While breaking the plan into tickets
([#266](https://github.com/MESW-LES-2627/les-project-group-8/issues/266) and
[#267](https://github.com/MESW-LES-2627/les-project-group-8/issues/267)), the
AI found that the iteration 3 backlog selects US28 and US33, the open-ended Bet
stories. Alef agreed to drop step 4: open-ended Bets are not a non-goal, and
the board notes instead that João's interview asks for open-ended answers.
