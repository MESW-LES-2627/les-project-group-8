# Grilling session: the vision poster on the vision board

- **Date:** 2026-12-18.
- **Who:** Alef Keuffer, with Claude Code (Claude Opus 5.5) running the
  `grill-with-docs` skill (`grilling` + `domain-modeling`) from Matt Pocock's
  [Skills For Real Engineers](https://github.com/mattpocock/skills).
- **Input:** the professor's feedback on the Product Vision Board: go beyond
  the template, make it inspirational, something he can print and put on a
  wall. An earlier session drew posters v1 to v9 in response. Alef attached
  v3 to this session.
- **Result:** the decisions below. No glossary term or ADR came out of the
  session.

This is a structured record of the session, written from the Claude Code
session log. Alef's messages are quoted word for word. The AI's questions are
shortened to their decision and its recommended answer.

## 1. How it started

> I want to add this to the product vision board following the professor's
> feedback

The attached image was poster v3: the vision statement as its title; Who,
Why and What panels; a Goals band; and a "no real money. ever." card. The
earlier session's files are untracked in another worktree as
`docs/assets/iterations/3/vision-poster-v1` to `v9` (`.html`, `.png`, `.pdf`)
and `vision-poster-research.md`.

## 2. Decisions

| # | Question | Decision |
| --- | --- | --- |
| Q1 | Poster or replacement | The poster sits alongside the Markdown board; the text stays the full board |
| Q2 | Which file | The living [`docs/vision.md`](../../../vision.md) ([ADR 0015](../../../adr/0015-living-documents-have-one-file-bound-documents-one-per-iteration.md)), on a branch from `staging`; the frozen `i03.d001-vision.md` is untouched |
| Q3 | Placement | Inside "Product Vision Board", before the Vision block |
| Q4 | What the What panel shows | Not the Product block. Alef: "The What should be aspirational, something we can't reach that fits in our vision, it could be even our vision represented visually." |
| Q5 | Footer link | "Full board: docs/vision.md", replacing the `i03` path |
| Q6, Q9 | Files that ship | `vision-poster.html` as the editable source, `vision-poster.png` embedded in `docs/vision.md` with alt text, and `vision-poster.pdf` linked as the print version, under `docs/assets/` |
| Q7, Q12 | A note under the poster saying the text wins | None. Alef: "they represent different aspects and someone might interpret something that's not a clash as a clash." |
| Q8 | Which poster | v3 with a new What panel drawn from scratch. Alef: "none of the others satisfied me." v8 and v9, which drew the vision across time (2017, today, 2045, ∞), were rejected |
| Q10 | Goals band | Kept as in v3, including "organiser extras, sponsored pools" |
| Q11 | Iteration record | Only the final poster is committed, not v1 to v9 or the research file |
| Q13 | Where the work lives | The files are brought onto this branch; the other session's branch is left alone |
| Q14 | The What panel's idea | Option 1 of four sketches: a globe with friend circles in different cities, linked by arcs to one shared trophy. Icons: "every event", "any distance", "for life" |

## 3. The four sketches for Q14

1. **Every event, any distance, for life:** the globe. Chosen.
2. **The year that never ends:** a calendar ring of event icons around the
   app's envelope.
3. **The pull:** two friends drifting apart, pulled back together by the
   envelope.
4. **The full couch:** every seat taken, one friend by video, a child on the
   floor.

The AI recommended option 1: it is the hardest to reach, it echoes the Who
panel's hub-and-spoke picture at world scale, and it reads at panel size.

## 4. Left for implementation

- How the GitHub Pages site ([ADR 0017](../../../adr/0017-the-site-is-the-reading-surface-the-claim-is-the-contract.md))
  renders an image in `docs/vision.md`.
- Whether the Figma file the earlier session created holds anything newer
  than v9.
