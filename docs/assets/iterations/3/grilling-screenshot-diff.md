# Grilling session: a screenshot diff that ignores moved content

- **Date:** 2026-11-30 to 2026-12-01.
- **Who:** Alef Keuffer, with Claude Code (Claude Opus 5.5) running the
  `grill-with-docs` skill (`grilling` + `domain-modeling`) from Matt Pocock's
  [Skills For Real Engineers](https://github.com/mattpocock/skills).
- **Result:** the plan below, for the Publish step of
  [`screenshots.yml`](../../../../.github/workflows/screenshots.yml). Tickets
  come next, from `/to-tickets` or `/to-spec`.
- **Summary:** see the
  [raw AI-log entry](../../../iterations/3/ai-log/2026-11-30-1906Z-screenshot-diff-grilling.md).

This is a structured record of the session, written from the Claude Code
session log. Alef's messages are quoted word for word. The AI's questions are
shortened to their decision and its recommended answer.

## 1. How it started

> I noticed at https://github.com/MESW-LES-2627/les-project-group-8/pull/229
> that the screenshot diff added in the comments is noisy. We added an "answer
> type" section with two options "Multiple choice" or "Free text" but the diff
> shows a lot of things in red. I expected to see just the addition highlighted

## 2. Facts the AI looked up

- The Diff column is Playwright's `toHaveScreenshot` diff image, copied as
  `-diff.png` by the Publish step of `screenshots.yml`. Playwright compares the
  pixel at (x, y) in the before image with the pixel at (x, y) in the after
  image.
- In PR #229, `pool-open` grew from 1280×1610 to 1280×1693. The new section is
  83px tall, so every row below it moved down 83px and was marked red.
- Aligning the two images row by row, like a text diff aligns lines (exact
  match on whole rows, Python's `difflib.SequenceMatcher`), gave:

  | Screen | Before rows | After rows | Rows matched | Other changes |
  | :- | -: | -: | -: | :- |
  | `pool-open` | 1610 | 1693 | 99.6% | 83 rows inserted at row 1128; 6 rows changed at 1440–1446 |
  | `pool-open-mobile` | 1611 | 1694 | 99.75% | 83 rows inserted at row 1128; 4 rows changed at 1441–1445 |

- The repo has no Storybook. The showcase specs are
  `frontend/e2e/*.showcase.ts`.
- `pngjs@7.0.0` is already in `frontend/pnpm-lock.yaml`, pulled in by another
  package.
- Storybook needs no account. Chromatic and Argos, the hosted visual-review
  services, do. The Storybook test-runner with `jest-image-snapshot`, Lost
  Pixel's open-source mode and Loki need no account. All of them compare by
  pixel position too.

## 3. Round 1

| # | Decision | Recommended | Answer |
| :- | :- | :- | :- |
| Q1 | What the Diff column means | Content changes only; align rows vertically, so content that only moved down is not red | Yes, after the follow-up below |
| Q2 | How to get it | A: keep Playwright to detect changed screens; replace only its diff image with a row-aligned diff script | Questioned (see below) |
| Q3 | Glossary | Screen, showcase and diff are tooling terms; keep them out of `GLOSSARY.md` | Yes |

Alef's answer:

> Q1 yes, but what happens if content only moves sideways? Q2 won't that make
> everything brittle with our own custom made script? Also isn't there
> anything like component level diffs? Q3 yes

The AI's reply:

- **Sideways.** A row matches only when the whole row is identical. Content
  that moves sideways stays red, but only in its own rows. If the whole page
  moves sideways, every row is red, as it is today. Row alignment is never
  worse than the current diff.
- **Brittleness.** The script works only on two PNGs. Playwright still decides
  which screens changed and whether the run fails. It is unit-testable with
  small PNGs. When too few rows match, it falls back to Playwright's image.
- **Component-level diffs.** Playwright element screenshots
  (`expect(locator).toHaveScreenshot()`) work with the current setup. Storybook
  with Chromatic, Lost Pixel or Loki renders each component on its own. Both
  still compare by pixel position. In #229 the insertion is inside the "Add a
  bet" form, so everything below it in the form would still be red.

## 4. Round 2

| # | Decision | Recommended | Answer |
| :- | :- | :- | :- |
| Q2 | How to get it | A, with a fallback; element screenshots later, only if full pages get too tall to read | A |
| Q4 | Fallback | Use Playwright's diff when under 50% of the before image's rows match | Yes |

Alef also asked:

> Does storybook require an Account? Which solution would not require an
> account?

The answer is in section 2.

## 5. Round 3

| # | Decision | Recommended | Answer |
| :- | :- | :- | :- |
| Q5 | Diff image | Unified, like a text diff: matched rows faded, added rows tinted green, removed rows from the before image tinted red where they were removed; a changed block with the same height in both images shows red only on differing pixels, otherwise removed rows then added rows | Agree |
| Q6 | Location and test | `frontend/e2e/screenshot-diff.mjs`; `pngjs@7.0.0` moved into `devDependencies`; the Publish step calls it instead of copying `-diff.png`; one Vitest test with PNGs made inside the test (insert, delete, same-height change, fallback) | Yes |

## 6. The plan

1. Playwright still decides which screens changed and whether the run fails.
2. `frontend/e2e/screenshot-diff.mjs` aligns the before and after images row
   by row. Rows match only when they are identical. Alignment is vertical only.
3. It writes the unified diff image from Q5.
4. If fewer than 50% of the before image's rows match, the Publish step uses
   Playwright's `-diff.png` instead.
5. `pngjs@7.0.0` goes into `frontend/package.json` `devDependencies`.
6. One Vitest test covers insert, delete, a same-height change and the
   fallback.

Rejected:

- Removing the Diff column: it loses the highlight.
- Storybook with Chromatic or Argos: new tooling and an account, and it still
  compares by pixel position.
- Element screenshots: less noise, but no fix for moved content.

No glossary entries. No ADR: the change is easy to reverse and does not touch
the domain.
