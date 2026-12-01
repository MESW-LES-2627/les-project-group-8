# Vision board review, before the rewrite (2026-12-01)

- **Board rated:** [`i02.d001-vision.md`](../../../iterations/2/i02.d001-vision.md),
  the iteration 2 board. The iteration 3 copy,
  [`i03.d001-vision.md`](../../../iterations/3/i03.d001-vision.md), differs only
  in its MVP link, so every verdict below applies to it too.
- **How:** Claude Code (Claude Opus 5.5) running the team's
  [`vision-board-review`](../../../../.claude/skills/vision-board-review/SKILL.md)
  skill, which rates the board against Roman Pichler's
  [Product Vision Board checklist](https://www.romanpichler.com/downloads/tools/Product-Vision-Board-with-Checklist.pdf).
- **Before the review:** Alef had already judged the two role lines in Target
  group and the use of glossary terms on the board to be wrong. The plan that
  merges both assessments is in
  [grilling-vision-board-criteria.md](grilling-vision-board-criteria.md).

The report below is the skill's output, unedited.

## Vision

| Criterion | Verdict | Evidence | Fix |
| :- | :- | :- | :- |
| Inspiring | Met | "Bring friends closer through playful competition around the events they love." | None |
| Shared | Met | "Bring friends closer through playful competition around the events they love." | None |
| Ethical | Met | "Bring friends closer through playful competition around the events they love." | None |
| Concise | Met | "Bring friends closer through playful competition around the events they love." | None |
| Ambitious | Partly | "Bring friends closer through playful competition around the events they love." | Tying the goal to "playful competition" makes it reachable. State the bigger change, such as friends staying connected, and leave competition as the means. |
| Enduring | Met | "Bring friends closer through playful competition around the events they love." | None |

## Target group

| Criterion | Verdict | Evidence | Fix |
| :- | :- | :- | :- |
| Clear | Partly | "Groups of friends who enjoy making Picks on sports, entertainment or everyday events." | Add demographics such as age range, group size and setting (students, colleagues). Only behaviour is given now. |
| Specific | Partly | "Groups of friends who enjoy making Picks on sports, entertainment or everyday events." | "Sports, entertainment or everyday events" covers almost anyone. Narrow it to a test that can exclude people. |
| Cohesive | Partly | "Groups of friends who enjoy making Picks on sports, entertainment or everyday events." | Pick one primary segment, such as friend groups who follow sports together, or split the board into subgroups. |

## Needs

| Criterion | Verdict | Evidence | Fix |
| :- | :- | :- | :- |
| Outcome-based | Partly | "Compare Picks fairly: Picks are recorded before the deadline, so everyone can see what was chosen and how it turned out." | Need 2 describes a product mechanism. Restate it as the user's outcome, such as "trust that no one changed their answer after the fact". |
| Specific | Partly | "Make shared events more fun through friendly competition" | "More fun" cannot be validated as written. Say what users would report or do differently. |
| Focused | Met | "1. Make shared events more fun through friendly competition: friends put their Picks to the test and enjoy finding out who was right." | None |
| Prioritised | Met | "If you identify several needs, prioritise them and move the most important one to the top." (template prompt). The three needs below it are numbered 1–3. | None |

## Product

| Criterion | Verdict | Evidence | Fix |
| :- | :- | :- | :- |
| Type | Met | "A web application for flexible, zero-money competition within existing friend groups" | None |
| Differentiated | Partly | "A web application for flexible, zero-money competition within existing friend groups" | Name the alternatives it beats, such as group-chat polls, spreadsheets or betting apps, and say why. |
| Focused | Met | "with four key capabilities" | None |
| Big | Partly | "2. Joining through a shared link." | Joining by link is a fine-grained detail. Merge it into a coarser capability such as "Pools friends create and share". Do the same for the deadline and hidden-pick details in item 3. |

## Business goals

| Criterion | Verdict | Evidence | Fix |
| :- | :- | :- | :- |
| Outcome-based | Met | "Primary goal: establish repeat use among friend groups, providing evidence that the product merits continued development." | None |
| Specific | Partly | "Primary goal: establish repeat use among friend groups" | Add a rough target, such as N groups running a second Pool within M weeks. |
| Prioritised | Met | "Primary goal: establish repeat use among friend groups, providing evidence that the product merits continued development." | None |

## Overall criteria

| Criterion | Verdict | Evidence | Fix |
| :- | :- | :- | :- |
| Needs-first | Unverifiable | None | Link a record showing the needs were set before the features, such as early drafts or a grilling or interview note. |
| Validated | Unverifiable | `Feasibility: we have already presented a working vertical slice, the [Iteration 1 release](…)` | The release proves feasibility only, not that the target group, needs or goals were validated. Link interview notes or usage results. |
| Adaptive | Met | `2026-11-18 2a88fe0 docs: restructure the vision board to Pichler's blocks` | None |
| Shared | Unverifiable | None | Link a review record showing stakeholders and the team agreed on the board. |
| Connected | Met | `By the end of the course, the [MVP](i02.d002-mvp.md) should support the complete journey` | None |

The review did not open the linked MVP or the Iteration 1 release. "Connected"
rests only on the board linking to the MVP, not on a roadmap.
