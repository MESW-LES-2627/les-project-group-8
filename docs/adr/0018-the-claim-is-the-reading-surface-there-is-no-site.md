# The claim is the reading surface; there is no site

`docs/iterations/N/CLAIM.md` on the `iter-N` tag is the only surface a grader
reads. The SvelteKit site in `site/` is removed: it is no longer built,
deployed to `gh-pages` or captured in screenshots, and the claim has no
"Start here" link. `gh-pages` keeps only what `publish.yml` generates, the
views and `badge.svg`, because the claim's badge and "Pages copy" links depend
on them ([ADR 0014](0014-generated-views-are-published-never-committed.md)).
We dropped the site because the team disagreed heavily about it. That
discussion happened outside this record, and the site redesign (#665) was
closed unmerged on 2026-12-17.

Progressive disclosure stays the goal, without a site: every deliverable opens
with an executive summary, the first `##` section headed exactly `## Summary`
([writing guide](../writing.md)). A script test on traceability CI enforces
it, for the living documents and the current iteration's deliverables.
Summaries are reviewed by a human before the tag is pushed.

## Considered options

- **The site is the reading surface, the claim is the contract** (ADR 0017,
  now superseded): a styled site per tag walking the ten grading lines, with
  deliverables rendered as pages and GitHub snapshotted. It was built in #665
  and closed unmerged.
- **Remove every Pages artefact, including the generated views and badge:** it
  breaks the claim's badge and its "Pages copy" links, and ADR 0014 with them.
- **Keep the old `site/` app that renders `CLAIM.md`:** it repeats the claim in
  worse form ([redesign grilling record](../assets/iterations/4/grilling-staging-site-redesign.md),
  section 2).

## Consequences

- Everything that existed only for the site goes too: the story stills, the
  gallery `stills` field in `product_increment.py`, and the shared
  `tokens.css`.
- The claim template keeps one `##` section per grading line in sheet order as
  a convention. The "headings exactly as below" rule existed so the site could
  parse them, and it goes.
