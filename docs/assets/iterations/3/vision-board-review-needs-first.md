# Vision board review, after the needs-first rebuild (2026-12-01)

- **Board rated:** [`i03.d001-vision.md`](../../../iterations/3/i03.d001-vision.md)
  at commit `218d8f7`, after recording João Cerqueira's needs interview and
  rebuilding the Target group and Needs blocks.
- **How:** Antigravity in T3 Code (Gemini 4 Neon) running the team's
  [`vision-board-review`](../../../../.claude/skills/vision-board-review/SKILL.md)
  skill, which rates the board against Roman Pichler's
  [Product Vision Board checklist](https://www.romanpichler.com/downloads/tools/Product-Vision-Board-with-Checklist.pdf).
  It ran in a fresh subagent whose input was only the board, the files it links,
  and the skill. It did not read the ["before" review](vision-board-review-2026-12-01.md),
  the ["after" review](vision-board-review-after.md), or the grilling records.

The report below is the skill's output, unedited except for heading levels
(`##` under the document title) and relative links (including the `[glossary]`
reference) repointed so they resolve from this folder.

## Vision

| Criterion | Verdict | Evidence | Fix |
| :- | :- | :- | :- |
| Inspiring | Met | "Bring friends closer through playful competition around the events they love." | None |
| Shared | Met | "Bring friends closer through playful competition around the events they love." | None |
| Ethical | Met | "Bring friends closer through playful competition around the events they love." / "**Product boundary:** no real-money stakes, odds or monetary prizes." | None |
| Concise | Met | "Bring friends closer through playful competition around the events they love." | None |
| Ambitious | Met | "Bring friends closer through playful competition around the events they love." | None |
| Enduring | Met | "Bring friends closer through playful competition around the events they love." | None |

## Target group

| Criterion | Verdict | Evidence | Fix |
| :- | :- | :- | :- |
| Clear | Met | "First, the organiser: the person who runs a group's predictions today with Google Forms, spreadsheets, slides and a shared Drive, and who gets everyone else onto the app." / "Then, the friend groups they bring in: mostly 18–35, who already predict outcomes together around major events (sports tournaments, gaming events, film awards, reality TV)." | None |
| Specific | Met | "First, the organiser: the person who runs a group's predictions today with Google Forms, spreadsheets, slides and a shared Drive, and who gets everyone else onto the app." / "Then, the friend groups they bring in: mostly 18–35, who already predict outcomes together around major events (sports tournaments, gaming events, film awards, reality TV)." | None |
| Cohesive | Met | "First, the organiser: the person who runs a group's predictions today with Google Forms, spreadsheets, slides and a shared Drive, and who gets everyone else onto the app." / "Then, the friend groups they bring in: mostly 18–35, who already predict outcomes together around major events (sports tournaments, gaming events, film awards, reality TV)." | None |

## Needs

| Criterion | Verdict | Evidence | Fix |
| :- | :- | :- | :- |
| Outcome-based | Partly | "2. One place for participants to see their Picks, scores, the Leaderboard and their history." / "4. Trust the result: Picks stay hidden until the deadline, so nobody can change their guess after seeing others' guesses or the outcome." | Rewrite needs 2 and 4 purely as user outcomes (tracking predictions/standings easily; trusting no one cheated) without prescribing UI or mechanism details like Picks, Leaderboard, or hiding until a deadline. |
| Specific | Met | "1. Less work for the organiser, and less reliance on one person: no chasing answers, cross-checking results, or building scores and slides by hand." / "3. Enjoy the events more by competing on who called them right. Checked by whether groups come back for another round." | None |
| Focused | Met | "1. Less work for the organiser, and less reliance on one person: no chasing answers, cross-checking results, or building scores and slides by hand." through "4. Trust the result: Picks stay hidden until the deadline, so nobody can change their guess after seeing others' guesses or the outcome." | None |
| Prioritised | Met | "1. Less work for the organiser..." through "4. Trust the result... Note: João's interview does not raise this need." | None |

## Product

| Criterion | Verdict | Evidence | Fix |
| :- | :- | :- | :- |
| Type | Met | "A web application for zero-money competition within existing friend groups, on any event." | None |
| Differentiated | Met | "Alternatives: group-chat polls and shared spreadsheets, which neither hide Picks until the deadline nor keep a Leaderboard; and betting or fantasy apps, which use real money and cover sports only." | None |
| Focused | Met | "Three key features: 1. [Pools][glossary] on any event, shared by link. 2. [Picks][glossary] kept hidden until the deadline. 3. [Resolutions][glossary] by the [Decider][glossary] and a trustworthy [Leaderboard][glossary]." | None |
| Big | Met | "1. [Pools][glossary] on any event, shared by link." / "2. [Picks][glossary] kept hidden until the deadline." / "3. [Resolutions][glossary] by the [Decider][glossary] and a trustworthy [Leaderboard][glossary]." | None |

## Business goals

| Criterion | Verdict | Evidence | Fix |
| :- | :- | :- | :- |
| Outcome-based | Met | "1. Repeat use: at least 3 friend groups outside the team run a second Pool before the final review, as evidence that the product is worth continuing." / "2. Learn what to charge for: counts from the tables production already has (Pools, Bets, Picks, Users), such as how often a group comes back, so that usage, not a guess, picks the revenue option to test." / "3. Future revenue, not built in the course: offer organisers extra features, such as templates, multiple rounds and richer stats, and sponsored Pools hosted by a bar or brand." | None |
| Specific | Partly | "1. Repeat use: at least 3 friend groups outside the team run a second Pool before the final review, as evidence that the product is worth continuing." / "2. Learn what to charge for: counts from the tables production already has (Pools, Bets, Picks, Users), such as how often a group comes back, so that usage, not a guess, picks the revenue option to test." / "3. Future revenue, not built in the course: offer organisers extra features, such as templates, multiple rounds and richer stats, and sponsored Pools hosted by a bar or brand." | Add a concrete decision threshold to goal 2 (what usage count selects each revenue option) and a rough target to goal 3 (e.g. target conversion or number of sponsored Pools if pursued). |
| Prioritised | Met | "1. Repeat use..." / "2. Learn what to charge for..." / "3. Future revenue, not built in the course..." | None |

## Overall criteria

| Criterion | Verdict | Evidence | Fix |
| :- | :- | :- | :- |
| Needs-first | Partly | [iteration 0 chat log](../0/_chat.txt): "[08/10/2026, 14:22:16] João Luiz Cerqueira: It was mine" and [needs interview 1](needs-interview-joao-cerqueira.md): "Written down: 2026-12-01." (board: "Note: João's interview does not raise this need.") | Capture and validate user needs before defining features, and either validate need 4 with users or drop it until research supports it. |
| Validated | Partly | [needs interview 1](needs-interview-joao-cerqueira.md): "Participant: João Cerqueira (team member, speaking about his friend group's existing prediction pools)." / "The friend who acts as organiser is not named." and board: "This is a hypothesis, not yet met." / "Note: João's interview does not raise this need." | Interview and observe external target users (including actual organisers outside the team) and run goal 1's repeat-use test to validate target group, needs 3–4, and business goals. |
| Adaptive | Met | `2026-12-01 218d8f7 docs: record João's needs interview and rebuild vision board needs` | None |
| Shared | Unverifiable | None (the linked `docs/assets/iterations/0/_chat.txt` predates the vision board and `docs/assets/iterations/3/needs-interview-joao-cerqueira.md` records only one team member's problem statement; no team sign-off or stakeholder review record for this board was verifiable from the opened files). | Link a team review or stakeholder sign-off record (such as PR approvals or review notes) showing shared understanding of the current board. |
| Connected | Met | "By the end of the course, the [MVP](../../../iterations/3/i03.d002-mvp.md) should support the complete journey: create a Pool containing Bets, invite friends, make Picks before the deadline, resolve Bets and compare Records." | None |

The review opened the linked [MVP](../../../iterations/3/i03.d002-mvp.md),
[needs interview 1](needs-interview-joao-cerqueira.md), and
[iteration 0 chat log](../0/_chat.txt), and ran `git log` on the board to rate
Adaptive. It did not open the glossary, the earlier reviews, the grilling
records, or external URLs.

[glossary]: ../../../../GLOSSARY.md
