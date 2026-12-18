# Grilling session: the iteration 4 board screenshots and a generated board history

- **Date:** 2026-12-18.
- **Who:** Alef Keuffer, with Claude Code (Claude Opus 5.5) running the
  `grill-with-docs` skill.
- **Result:** the design below. Tickets come next, from `/to-tickets`, for
  [issue #675](https://github.com/MESW-LES-2627/les-project-group-8/issues/675)
  and the claim.

This is a structured record of the session. Alef's messages are quoted word for
word. The AI's questions are shortened to their decision and recommended answer.

## 1. How it started

> these are the screenshots for the initial board [3 images]. These are the end
> board [3 images]. I want to add them for this iteration

## 2. Facts the AI looked up

- Iterations 1 and 3 keep board screenshots as
  `docs/assets/iterations/<N>/initial-board.png` and `final-board.png`.
- On `staging`, [`CLAIM.md`](../../../iterations/4/CLAIM.md) holds
  `_To fill before tagging_` placeholders for the initial and final board
  screenshots, and issue #675 asks for `initial-board.png`,
  `initial-technical-work.png`, `final-board.png` and `final-technical-work.png`.
- The [retrospective](../../../iterations/4/i04.d009-retrospective.md) says, in
  I3-DD1 and I4-DD2, that no initial board screenshot was taken at planning.
- The three "initial" images were not taken at the start of the iteration. The
  issue timelines show the closed stories reopened and moved back to To do on
  2026-12-18 between 12:39Z and 12:43Z, then closed and moved back to Done
  between 12:49Z and 12:50Z. The staged board also shows assignees that came
  later: US58 [#472](https://github.com/MESW-LES-2627/les-project-group-8/issues/472)
  was first assigned on 2026-12-16.
- The three "final" images match the live board: 21 stories Done (183 points),
  US47 [#413](https://github.com/MESW-LES-2627/les-project-group-8/issues/413)
  closed but In review with
  [PR #663](https://github.com/MESW-LES-2627/les-project-group-8/pull/663)
  open, and 3 stories in Backlog (42 points).
- GitHub's GraphQL timeline records, for each issue, every
  `ProjectV2ItemStatusChangedEvent` with its previous and new status and its
  project, plus when the issue was added, assigned, opened and closed.
  Replaying those events up to a time gives the board at that time. Estimate
  changes are not in the timeline.
- Every story joined the board on the planning day, in three batches that match
  the three planning grillings: US34 on 2026-12-04T14:53Z (carried over),
  US35–US44 at 2026-12-05T12:15Z, US45–US56 at 14:42–14:52Z, and US57–US58 at
  15:16–15:17Z. No story joined after 2026-12-05. The first story to leave To
  do was US35 [#343](https://github.com/MESW-LES-2627/les-project-group-8/issues/343),
  at 2026-12-05T13:38:16Z.
- [`scripts/board.py`](../../../../scripts/board.py) already reads the board,
  [`scripts/iteration_backlog.py`](../../../../scripts/iteration_backlog.py)
  builds `backlog.md` from it, and
  [`publish.yml`](../../../../.github/workflows/publish.yml) publishes that
  file with `PROJECT_TOKEN` to Pages under `/<ref>/` and as a Release asset.

## 3. Round 1

| # | Decision | Recommended | Answer |
| :- | :- | :- | :- |
| Q1 | Which images are the end board | The three referenced ones; drop the unreferenced "Done 22" image | Images 1–3 are the start, 5–7 the end |
| Q2 | File layout for multi-part captures | Numbered parts, not stitched | Yes |
| Q3 | Technical work view | Only the board view now | Only user stories now |
| Q4 | Where they get linked | Assets only | Against `staging`, where the claim exists |

Alef's answer:

> Iteration 4 has CLAIM.md, we're talking about staging here. Q1 I want the
> images 1,2,3 as the screenshots for what the board looked like at the start of
> the iteration 4. I want images 5,6,7 as what the board looked like at the end.
> Q2 sure. Q3 we'll only add for the user stories now. Q4 we're doing this
> against staging

## 4. Round 2

| # | Decision | Recommended | Answer |
| :- | :- | :- | :- |
| Q5 | #675's scope | `Refs #675`, edit its criteria to the files we add | Asked what is missing: the Technical work view and the file names |
| Q6 | The retrospective's "no initial screenshot" rows | Depends on when images 1–3 were taken | Asked the AI to check the repo |
| Q7 | Fill the claim placeholders | Yes | Yes |

The AI found that images 1–3 were restaged on 2026-12-18 (section 2), so no
single moment matches them, and declined to present them as captured at the
start: the claim is graded evidence. Alef asked whether a screenshot of the
original state could be generated. The AI declined to draw an imitation of
GitHub's board, and proposed a table rebuilt from GitHub's recorded events.

> Is it possible to get initial board state through a script and generate a
> table through it? We could even explain that it leaves no room for faking.

## 5. Round 3

| # | Decision | Recommended | Answer |
| :- | :- | :- | :- |
| Q12 | Table shape | One row per item | Both: one row per item, with a status-at-T column |
| Q13 | Where the script lives | `scripts/board_history.py` on `board.py`, run by `publish.yml`, published to Pages and the Release (Actions artifacts expire and need a sign-in) | Yes |
| Q14 | Images 1–3 | Leave them out of the repo | Yes, and keep them locally |
| Q15 | Retrospective I3-DD1 and I4-DD2 | Keep the fact; change I4-DD2's action to the generated history | Keep the fact; CI does this better than manual screenshots |
| Q16 | Which items | Every item, one table per view: Iteration 4 board and Technical work | Yes |
| Q17 | The time T | One second before the first story left To do, computed by the script, with a computed header line for stories that joined later that day | Yes |
| Q18 | Local copy | `~/Documents/les-iteration-4-board/` | Yes |

Alef's answers:

> Sure, no need to remove. We say it wasn't taken because we can do better than
> manual screenshots. We can have ci do that work for us. We then can link to an
> artifact

> Q17 A, but did we really take that long to add most stories? Or did we just
> add one there after? We can add stories during iteration.

The AI answered with the three batches in section 2, and noted that the
retrospective should not say skipping the screenshot was deliberate: I3-DD1
promised one. "We replaced the manual step with CI" is the true version.

## 6. Round 4: the docs that show what was built

> Does any of tickets remember to update our documentation to showcase what we
> did?

| # | Decision | Recommended | Answer |
| :- | :- | :- | :- |
| Q19 | The pipeline doc | The board history PR also updates [`docs/pipeline.md`](../../../pipeline.md): the publish step, and a row in the published-files table | No tickets in this session; `/to-tickets` must not miss it |
| Q20 | Showcase in the iteration backlog | Link the board history from [`i04.d008`](../../../iterations/4/i04.d008-iteration-backlog.md)'s Summary and its "generated from the board" paragraph | Asked whether it makes sense: yes, `i04.d008` is where the plan is read and already links the generated `backlog.md` |
| Q21 | The Release body | Link `board-history.md` from the Release body instead of appending it | Agreed |

## 7. The design

1. **Final board.** Images 5–7 go in as `final-board-1.png` to
   `final-board-3.png` under `docs/assets/iterations/4/`, the user-story view
   only.
2. **Initial board.** No screenshot in the repo. The restaged images stay in
   Alef's local copy.
3. **Board history.** A new `scripts/board_history.py`, built on `board.py`,
   with a `scripts/test_board_history.py` self-check, replays the timeline
   events of every item on the board. It writes one table per view, the
   Iteration 4 board (`user-story`) and Technical work. Each row shows when the
   item joined, its first In progress, its Done, its first assignment and to
   whom, its linked PR, its current estimate, and its status at T.
   - T is one second before the first `user-story` item left To do
     (2026-12-05T13:38:15Z for iteration 4). The script computes and prints it.
   - A computed header line says how many stories joined later on the same day,
     after work had begun. The header also says estimates are current values.
4. **CI.** `publish.yml` runs it next to `iteration_backlog.py` with
   `PROJECT_TOKEN`, and publishes `board-history.md` and `board-history.json`
   to Pages under `/<ref>/` and as Release assets. The Release body links
   `board-history.md` and does not append it.
   - **Docs in the same change:** `docs/pipeline.md` gets the publish step and a
     `board-history.md`, `board-history.json` row in its published-files table,
     saying what a row holds, how T is computed, and that estimates are current
     values.
5. **Claim and iteration backlog.** The initial-board placeholders link `iter-4/board-history.md`. The
   final-board placeholders link the three PNGs and the history.
   [`i04.d008`](../../../iterations/4/i04.d008-iteration-backlog.md) links the
   `staging` and frozen `iter-4` copies of the history from its `## Summary`
   (a 4th bullet) and from its "generated from the board" paragraph, with one
   sentence saying it is rebuilt from GitHub's recorded events, so anyone can
   rerun it.
6. **Retrospective.** I3-DD1 and I4-DD2 keep "no initial screenshot was taken at
   planning". I4-DD2's action becomes "CI generates the board history from
   GitHub's recorded events", and I3-DD1's row points to it.
7. **#675.** The pull request says `Refs #675`. The issue lists the three final
   PNGs and the board history, which covers the Technical work view.

To check first: whether `PROJECT_TOKEN` can read issue timelines as well as the
board.

Rejected:

- Committing images 1–3 as the start-of-iteration board, with or without a
  date: they were restaged on 2026-12-18, so no moment of the iteration matches
  them.
- Rendering an image that imitates GitHub's board from the event data: it would
  be a generated board presented as a screenshot.
- Restaging the Technical work view the same way: it reopens and moves about 100
  closed issues on the live board.
- A fixed T such as 2026-12-05T00:00Z, or one passed by hand: the first leaves
  out nearly every story, and the second lets someone pick a flattering moment.

No glossary entries: this is evidence tooling, outside the domain. No ADR: easy
to reverse.
