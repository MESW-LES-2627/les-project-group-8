# Grilling session: labels on pull requests

- **Date:** 2026-12-01.
- **Who:** Alef Keuffer, with Claude Code (Claude Opus 5.5) running the
  `grill-with-docs` skill (`grilling` + `domain-modeling`) from Matt Pocock's
  [Skills For Real Engineers](https://github.com/mattpocock/skills).
- **Result:** the plan below. Tickets come next, from `/to-tickets`.
- **Summary:** see the
  [raw AI-log entry](../../../iterations/3/ai-log/2026-12-01-1610Z-pr-labels-grilling.md).

This is a structured record of the session, written from the Claude Code
session log. Alef's messages are quoted word for word. The AI's questions are
shortened to their decision and its recommended answer.

## 1. How it started

> We should have labels not only for issues, but also applied to PRs whenever
> possible and makes sense. This should be standard in this repo

## 2. Facts the AI looked up

- The repo has 18 labels. Issues use `user-story`, `epic`, the triage labels
  (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`) and
  `enhancement`.
- Of the last 40 PRs, 4 had a label: `user-story` on 2 and
  `Object Oriented Design` on 2 (#230 and #232, created by a teammate).
- The repo has 134 PRs. 91 titles have a Conventional Commit prefix (`docs` 44,
  `feat` 17, `test` 11, `ci` 11, `fix` 3, `refactor` 2, `probe` 2), and 43 have
  none.
- `GLOSSARY.md` holds product terms only, so labels stay out of it.
- `docs/agents/issue-tracker.md` sets "PRs as a request surface" to `no`.
- [`evaluation.md`](../../../evaluation.md), practice line 9 (Repository health), asks
  for "a few labels".

## 3. Round 1

| # | Decision | Recommended | Answer |
| :- | :- | :- | :- |
| Q1 | What a PR label answers: kind, area, issue traceability, or a mix | Kind, one per PR | Kind, and area too |
| Q2 | Reuse existing labels, add only missing kinds in lowercase kebab-case | Yes | Yes |
| Q3 | Triage labels and `epic` never go on PRs; request-surface flag stays `no` | Yes | Yes |
| Q4 | Every PR gets a label, promotion and throwaway PRs included | Yes | Yes |
| Q5 | Keep `Object Oriented Design` untouched, outside the standard | Yes | Yes |

> Can we label previous PRs too?

Yes: GitHub allows labels on closed and merged PRs. Adding one only writes a
timeline entry.

## 4. Round 2

| # | Decision | Recommended | Answer |
| :- | :- | :- | :- |
| Q6 | Kind mapping (see the plan) | Yes | Yes (answered in round 3) |
| Q7 | Area labels `area:frontend`, `area:backend`, `area:database` from paths; none for docs or CI | Yes | Yes |
| Q8 | How labels are applied: by hand, by workflow, or workflow with a manual fallback | Workflow with fallback | Workflow with fallback, "we can make the fallback be on the AI Agent" |
| Q9 | Fail when no kind label: visible but not a required check | Yes | Yes |
| Q10 | Backfill all PRs with a one-off script, after a dry-run table | Yes | Yes |
| Q11 | Standard in a new `docs/agents/pr-labels.md`, pointer in `AGENTS.md`, no ADR, no glossary entry | Yes | Yes |

## 5. Rounds 3 and 4

Q12 first proposed that the agent label the PR when it opens it.

> why make the agent do it before if the ci already does it?

The AI agreed this was redundant. The revised Q12: the agent acts only when
the kind check fails, or to swap in `deployment` or `accessibility`, which the
workflow can't infer.

Q13 proposed that the workflow only adds area labels, never removes them.

> yes, but we should still get some kind of warning to know that it doesn't
> touch the area

So the workflow warns about each area label with no matching paths left.

| # | Decision | Recommended | Answer |
| :- | :- | :- | :- |
| Q12′ | Agent labels only as a fallback | Yes | Yes |
| Q13 | Area labels are add-only, with a warning for stale ones | Yes | Yes, with the warning |
| Q14 | Kind is never overwritten; warn when it no longer matches the title prefix | Yes | Yes |
| Q15 | Run on `opened`, `edited`, `synchronize`, `reopened`, for every base branch | Yes | Yes |

## 6. The plan

1. **Kind labels**, one per PR:

   | When | Label |
   | :- | :- |
   | The PR closes a user story | `user-story` |
   | Other `feat` | `enhancement` |
   | `fix` | `bug` |
   | `docs` | `documentation` |
   | `ci` | `ci` (new) |
   | `test` | `test` (new) |
   | `refactor` | `refactor` (new) |
   | Promotion from `staging` into `main` | `release` (new) |
   | CI probes and "do not merge" demos | `do-not-merge` (new) |

   `deployment` and `accessibility` are set by hand when they fit better.
   `user-story` wins over `enhancement`.
2. **Area labels**, zero or more per PR: `area:frontend` (`frontend/`),
   `area:backend` (`backend/`), `area:database` (`supabase/`). Docs and CI
   changes get none.
3. **Never on PRs:** the triage labels and `epic`. "PRs as a request surface"
   stays `no`. `Object Oriented Design` stays untouched and outside the
   standard.
4. **Workflow** `.github/workflows/pr-labels.yml`, on `pull_request` with
   types `opened`, `edited`, `synchronize`, `reopened`, for every base branch:
   - `actions/labeler` adds area labels and never removes them. A
     `::warning::` names each area label whose paths no longer appear in the
     diff.
   - It sets a kind only when the PR has none. A `::warning::` flags a kind
     that no longer matches the title prefix.
   - It fails when the PR still has no kind. It is not a required check.
5. **Agent fallback:** the agent does not label when it opens a PR. It adds
   a kind when the check fails, and swaps in `deployment` or `accessibility`
   when one fits better.
6. **Backfill:** a one-off script over all 134 PRs sets kind from the title
   prefix and area from changed files, and proposes a kind for the 43 PRs
   without a prefix. Alef reviews a dry-run table before it is applied. The
   script is not committed.
7. **Docs:** a new `docs/agents/pr-labels.md` with the label table and rules,
   and a pointer section in `AGENTS.md` next to "Triage labels". No ADR: the
   decision is easy to reverse. No glossary entry: labels aren't product
   terms.

> yes
