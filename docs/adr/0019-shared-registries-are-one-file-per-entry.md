# Shared registries are one file per entry, so parallel PRs merge in any order

Files that many pull requests add an entry to are split into one file per
entry, which a glob finds: screenshot captures in
`frontend/e2e/showcase/<screen>.showcase.ts`, story recordings in
`frontend/e2e/stories/<USn>.story.ts`, and test fakes in one module per
feature instead of `backend/tests/fakes.py`. We chose this so that pull
requests written in parallel by several agents add files rather than edit the
same one, and so merge cleanly in any order. Since October,
`backend/tests/fakes.py`, `frontend/e2e/stories.story.ts` and
`frontend/e2e/screens.showcase.ts` were among the files changed most often
(55, 49 and 39 commits). In the run this was decided for, three ready tickets
(#297, #298 and #524) each add or change a capture in `screens.showcase.ts`,
and the backend test tickets would each edit `fakes.py`. No ticket in that run
touches `stories.story.ts`; it is split for the same reason, but blocks
nothing. The [AI log](../ai-log.md) already works this way:
one raw entry file per session.

## Considered options

- **Waves planned from each ticket's predicted files** (a "Touches" list):
  a guess made before the code exists, and every pull request that adds a
  screen or story would still have to wait for the others.
- **`.gitattributes` `merge=union`** on the registry files: it merges
  appended lines blindly, which can leave invalid TypeScript or Python.
- **One registry file, merged one pull request at a time**: it works, but
  every merge forces the other open pull requests to rebase.

## Consequences

- A showcase or story file shares no data with another: it seeds its own
  Users and Pools, uses its own snapshot names, and shows only rows it
  seeded, narrowing a list or masking other rows. That lets the files run in
  parallel on CI's 4 workers.
- Real overlaps in product code, such as two changes to the same layout, are
  not removed by this. A multi-agent run finds them with `git merge-tree`
  on the finished pull requests
  ([grilling record](../assets/iterations/5/grilling-multi-agent-run.md)).
- Splitting must not change what reviewers see: every snapshot keeps its name,
  because the screenshot workflow pairs base and pull request images by name.
  Only captures of the Home list may change, since they now show fewer Pools.
- The rules that tell authors where to add a capture or recording (`AGENTS.md`,
  `docs/testing.md`, the pull request template) name the pattern, a
  `*.showcase.ts` or `*.story.ts` spec, not a file. They hold before and after
  the split, so no split has to edit them.
