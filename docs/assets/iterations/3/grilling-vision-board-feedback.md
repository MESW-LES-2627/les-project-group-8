# Grilling session: team feedback on the vision board's criteria section

- **Date:** 2026-12-01.
- **Who:** Alef Keuffer, with Claude Code (Claude Opus 5.5) running the
  `grill-with-docs` skill (`grilling` + `domain-modeling`) from Matt Pocock's
  [Skills For Real Engineers](https://github.com/mattpocock/skills).
- **Input:** the team's feedback on
  [PR #238](https://github.com/MESW-LES-2627/les-project-group-8/pull/238),
  posted there as a comment, and the "How this board meets the criteria"
  section of [`i03.d001-vision.md`](../../../iterations/3/i03.d001-vision.md).
- **Result:** the section is replaced by a short "How we built this board"
  section, in one commit on the PR #238 branch. No ticket: the commit
  describes the change.

This record replaces the criteria section planned in
[grilling-vision-board-criteria.md](grilling-vision-board-criteria.md) and the
verdict column planned in
[grilling-vision-board-verdicts.md](grilling-vision-board-verdicts.md). Both
records stay unchanged, as history.

This is a structured record of the session, written from the Claude Code
session log. Alef's messages are quoted word for word. The AI's questions are
shortened to their decision and its recommended answer.

## 1. How it started

> Related to pr #238, I got some feedback, I added it in the comments. I want
> to address it

The feedback, from João Luiz Cerqueira, paraphrased: the section adds a layer
where we grade ourselves and defend ourselves. It is as long as the board
itself, and it adds no value to the board. A shorter section on the Pichler
principles we use is fine. Explicitly naming graders and their criteria is
not, because it reads as a self-evaluation built so the teacher cannot
disagree. Pedro Lunet had agreed with Alef earlier in the thread. Alef agreed
to remove the section from the board, while still holding that the reasons
for the work should be written down, so that the grader does not have to
infer them.

## 2. Facts the AI looked up

- The section was about 60 lines: a course rubric table, a table of Pichler's
  criteria with Met, Partly or Not met verdicts, and "Choices we defend".
- [`docs/evaluation.md`](../../../evaluation.md) says "The claim carries no
  self-score." That rule is about `CLAIM.md`, but a table of verdicts we gave
  ourselves is close to a self-score, wherever it sits.
- The "before" and "after" reviews are already kept in this folder as review
  records.

## 3. Questions and answers

### Round 1

| Q | Question | AI recommended | Answer |
| :- | :- | :- | :- |
| 1 | Delete the section, replace it with 5 to 8 lines without verdicts, or keep cut-down tables? | Replace with a short section | Replace |
| 2 | Stop naming graders, the rubric, the 8–10 band and "defendable" on the board? | Yes | Yes |
| 3 | Keep the before and after reviews unchanged as the evidence, linked in one line? | Yes | Yes |
| 4 | Ship as a new commit on the PR #238 branch, retitle the PR, update its body and reply on the PR? | Yes | Yes |

### Round 2

| Q | Question | AI recommended | Answer |
| :- | :- | :- | :- |
| 5 | Use the drafted section (method, four choices, links to the reviews) in place of the tables and "Choices we defend"? | Yes | Yes |
| 6 | Drop the "Shared" claim that every team member approved the board? | Yes: it was written before the approvals, which already show on the PR | Yes |
| 7 | Keep the earlier grilling records unchanged and add this record, with an AI-log entry? | Yes | Yes, with no separate ticket |

## 4. Decision

The board keeps only what a reader cannot work out from the board itself: the
method (Pichler's checklist), why the people blocks use plain words, why the
vision statement is unchanged, how the business goals answer the Iteration 2
review, and which parts are open hypotheses. The criterion-by-criterion
assessment stays in the review records, one link away.
