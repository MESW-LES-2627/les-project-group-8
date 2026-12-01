# Vision board review, after the rewrite (2026-12-01)

- **Board rated:** [`i03.d001-vision.md`](../../../iterations/3/i03.d001-vision.md)
  at commit `4eff5ee`, the rewrite. Two findings were then fixed on the board
  (Needs Focused, Business goals Outcome-based); its
  [criteria section, since removed,](https://github.com/MESW-LES-2627/les-project-group-8/blob/4662284/docs/iterations/3/i03.d001-vision.md#how-this-board-meets-the-criteria)
  says how each finding rated below the "before" review was handled.
- **How:** Claude Code (Claude Opus 5.5) running the team's
  [`vision-board-review`](../../../../.claude/skills/vision-board-review/SKILL.md)
  skill, which rates the board against Roman Pichler's
  [Product Vision Board checklist](https://www.romanpichler.com/downloads/tools/Product-Vision-Board-with-Checklist.pdf).
  It ran in a fresh subagent whose input was only the board and the skill. It
  did not read the ["before" review](vision-board-review-2026-12-01.md) or the
  grilling record, and it treated the board's criteria section as a claim, not
  as evidence.

The report below is the skill's output, unedited except for one link: the
MVP link in the Connected evidence, repointed so it resolves from this folder.

## Vision

| Criterion | Verdict | Evidence | Fix |
| :- | :- | :- | :- |
| Inspiring | Met | "Bring friends closer through playful competition around the events they love." | None |
| Shared | Met | "Bring friends closer through playful competition around the events they love." | None |
| Ethical | Met | "A web application for zero-money competition within existing friend groups, on any event." | None |
| Concise | Met | "Bring friends closer through playful competition around the events they love." | None |
| Ambitious | Partly | "Bring friends closer through playful competition around the events they love." | Drop or widen "through playful competition around the events they love", which ties the goal to this product's means and makes it smaller than "bring friends closer". |
| Enduring | Met | "Bring friends closer through playful competition around the events they love." | None |

## Target group

| Criterion | Verdict | Evidence | Fix |
| :- | :- | :- | :- |
| Clear | Met | "Groups of friends, mostly 18–35, who already predict outcomes together in a group chat (football matches, award shows, reality TV) and keep score by hand." | None |
| Specific | Met | "who already predict outcomes together in a group chat (football matches, award shows, reality TV) and keep score by hand." | None |
| Cohesive | Met | "Within each group, the organiser: the friend who collects everyone's guesses and keeps score." | None |

## Needs

| Criterion | Verdict | Evidence | Fix |
| :- | :- | :- | :- |
| Outcome-based | Met | "Enjoy the events more by competing on who called them right, without anyone tallying by hand." | None |
| Specific | Met | "Checked by whether groups come back for another round." | None |
| Focused | Partly | "Enjoy the events more by competing on who called them right, without anyone tallying by hand." | Remove "without anyone tallying by hand" from need 1: it repeats need 3 ("no counting scores by hand") and splits the main need into two benefits. |
| Prioritised | Met | "1. Enjoy the events more by competing on who called them right, without anyone tallying by hand." | None |

## Product

| Criterion | Verdict | Evidence | Fix |
| :- | :- | :- | :- |
| Type | Met | "A web application for zero-money competition within existing friend groups, on any event." | None |
| Differentiated | Met | "Alternatives: group-chat polls and shared spreadsheets, which neither hide Picks until the deadline nor keep a Leaderboard; and betting or fantasy apps, which use real money and cover sports only." | None |
| Focused | Met | "Three key features:" | None |
| Big | Met | "Pools on any event, shared by link." | None |

## Business goals

| Criterion | Verdict | Evidence | Fix |
| :- | :- | :- | :- |
| Outcome-based | Partly | "Repeat use: at least 3 friend groups outside the team run a second Pool before the final review." | Goals 1 and 2 are user-behaviour and learning targets, and the only business benefit (revenue, goal 3) is deferred; state the benefit to the team each goal serves, for example the evidence needed to decide whether to continue the product. |
| Specific | Partly | "Learn what to charge for: counts from the tables production already has (Pools, Bets, Picks, Users), such as how often a group comes back." | Give goals 2 and 3 a rough target, as goal 1 has, for example which counts decide the revenue option and by when. |
| Prioritised | Met | "1. Repeat use: at least 3 friend groups outside the team run a second Pool before the final review." | None |

## Overall criteria

| Criterion | Verdict | Evidence | Fix |
| :- | :- | :- | :- |
| Needs-first | Not met | The linked [iteration 0 vision](../../../iterations/0/i00.d001-vision.md): "For friends who want to make prediction pools without money, our PoolWithFriends is the pooling app that connects them." | The linked evidence states the want as the product ("make prediction pools"), not as a need; link a record that shows the needs were captured before the product and features, or drop the claim. |
| Validated | Not met | "This is a hypothesis, not yet met." | Validate the target group, needs and business goals with target users (interviews, observed Pools, repeat-use counts) and link the results; only feasibility is shown, by the Iteration 2 release. |
| Adaptive | Met | `2026-12-01 4eff5ee docs: rewrite iteration 3 vision board and add criteria section` | None |
| Shared | Unverifiable | "_To be added: links to the approvals of the pull request that made this rewrite._" | Link the pull request approvals, or another record that the team and key stakeholders reviewed the board. |
| Connected | Met | "By the end of the course, the [MVP](../../../iterations/3/i03.d002-mvp.md) should support the complete journey" | None |

The review opened the linked [iteration 0 vision](../../../iterations/0/i00.d001-vision.md),
the board's evidence for Needs-first, and ran `git log` on the board to rate
Adaptive. It did not open the MVP or the Iteration 2 release.
