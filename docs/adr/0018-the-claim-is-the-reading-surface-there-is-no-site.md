# The claim is the reading surface; there is no site

`docs/iterations/N/CLAIM.md` on the `iter-N` tag is the only surface a grader
reads. The SvelteKit site in `site/` is removed: it is no longer built,
deployed to `gh-pages` or captured in screenshots, and the claim has no
"Start here" link. `gh-pages` keeps only what `publish.yml` generates, the
views and `badge.svg`, because the claim's badge and "Pages copy" links depend
on them ([ADR 0014](0014-generated-views-are-published-never-committed.md)).
We dropped the site because the team disagreed heavily with the redesign
(#665), which was closed unmerged on 2026-12-17. It was about 25k lines across
145 files, mostly AI-generated. Three of the four other members were against
merging it, and none were for it. Their objections:

- **Size:** it would bloat the repository.
- **Scope:** a site that presents the docs is code, not documentation, and is
  outside what the course asks for.
- **Evaluation risk:** any member may be asked to explain any line in the
  repository, so generated code nobody else wrote adds work for everyone before
  the defense and invites questions about AI use.
- **Process:** something this large should have been agreed with the team
  before it was built.

Alef kept the redesign in a personal repository, built from this repository's
public docs. It is not part of the team's submission.

Progressive disclosure stays the goal, without a site: every deliverable opens
with an executive summary, the first `##` section headed exactly `## Summary`
([writing guide](../writing.md)). A script test on traceability CI enforces
it, for the living documents and the current iteration's deliverables.
Summaries are reviewed by a human before the tag is pushed.

## Considered options

- **The site is the reading surface, the claim is the contract** (ADR 0017,
  now superseded): a styled site per tag walking the ten grading lines, with
  deliverables rendered as pages and GitHub snapshotted. It was built in #665
  and closed unmerged for the reasons above.
- **Ask the professors to decide:** the team holds that its own agreement is
  what gates a change like this, not a professor's approval.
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
