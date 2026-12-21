# There is no site: #691

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.5) in T3 Code, as an implementation sub-agent, with the `implement`, `code-review` and `pr` skills; `gh`, `actionlint`, `lychee`.
- **Outcome:** [#691](https://github.com/MESW-LES-2627/les-project-group-8/issues/691): `site/`, `site-ci.yml`, the publish job's site build, link check and tag fetch, the `area:site` label rule, `scripts/iteration_panel.py` and `increment.json`'s `gifs` removed; `publish_views.py` writes each Pages directory's `index.html` again; the claim template, the iteration 4 claim and the living docs no longer describe a site.
- **Delegated:** The AI found what only the site used, restored the pre-site index page by reverting the commit that dropped it, edited the workflows and docs, ran the script tests, `actionlint` and an offline lychee run, and ran a two-axis review whose fixes it applied.
- **Where it was wrong:** Its first commit split put the pre-staged deletions into the wrong commit; it rebuilt the three commits before pushing.
- **How we checked:** `python3 -m unittest` on every `scripts/test_*.py`, `scripts/summaries.py`, `actionlint` on the changed workflows, and `lychee --offline --include-fragments` with the docs-links arguments (0 errors).
- **Notes:** The Pages root now has no page; the publish job deletes the old site's `versions.json` and `index.html` there on each run until that `shortcut:` line is removed. The `staging and main` ruleset still required the `site` check, which nothing reports once `site-ci.yml` is gone, so #700 stayed blocked; a follow-up session removed `site` from the ruleset's required checks, leaving the five in `pipeline.md`.
