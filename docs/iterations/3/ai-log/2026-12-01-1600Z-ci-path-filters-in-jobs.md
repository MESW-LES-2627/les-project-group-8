# CI path filters moved inside the jobs

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.5), with Matt Pocock's `implement` skill and Claude Code's `code-review`.
- **Outcome:** [#240](https://github.com/MESW-LES-2627/les-project-group-8/issues/240), in PR [#250](https://github.com/MESW-LES-2627/les-project-group-8/pull/250): `backend-ci.yml`, `frontend-ci.yml` and `e2e.yml` run on every pull request, and a `changes` job ([ADR 0007](../../../adr/0007-required-checks-filter-paths-inside-the-job.md)) skips their real jobs when the old globs don't match.
- **Delegated:** Read the ticket, ADR 0007 and §5 of the grilling record; added the `changes` job (`dorny/paths-filter@v4`, no checkout) and the `needs`/`if:` gates to the three workflows; linked the branch onto the #238 → #248 stack; opened two throwaway draft PRs (docs-only #251, backend-only #252) to see which jobs ran.
- **What we decided ourselves, and why:** The agent kept the `paths:` filters on the `push` triggers and lets `workflow_dispatch` run everything, so push and manual runs behave as before; the filter step runs only on `pull_request`.
- **How we checked:** The workflows parse as YAML (no local actionlint); `code-review` found nothing; on #251 the `test`, `verify` and `e2e` jobs were skipped, on #252 `verify` was skipped while `test` and `e2e` ran, and on #250 all three ran. The `changes` job took 3–11 s.
