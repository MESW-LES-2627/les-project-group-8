# Bring #480 up to date with staging and tighten §6.4's status and §6.5's evidence

- **Who:** João Cerqueira.
- **Tools:** Claude Code desktop (Claude Opus 5.5).
- **Outcome:** [#480](https://github.com/MESW-LES-2627/les-project-group-8/pull/480) merged with `staging` after [#481](https://github.com/MESW-LES-2627/les-project-group-8/pull/481), with §6.5's evidence reworded and §6.4's status linked to [`fc3cc97`](https://github.com/MESW-LES-2627/les-project-group-8/commit/fc3cc97773e7eadde65245ed453498eed95a64b5).
- **Delegated:** Checked Denis's changes to §6.4 and §6.5 against the earlier review, and his loader refactoring against the code before it and its CI run. Merged `staging` into `code-smells-Denis`, keeping #481's naming sentence, 6.3 row and 6.3 status, and adding §6.4 and §6.5 after them. Reworded §6.5's evidence to the data the function reads, and pinned §6.4's status links to `fc3cc97`. After #480 merged, merged `staging` into #482 and raised §6.4's and §6.5's headings to the levels §6.1–§6.3 have there.
- **What we decided ourselves, and why:**
  - João judged the refactoring good enough to merge, so that #480 is in `staging` before Denis reviews [#482](https://github.com/MESW-LES-2627/les-project-group-8/pull/482).
  - Of the remaining review points, he kept §6.5's evidence, which argued coupling instead of Feature Envy's definition, and §6.4's links to the working file. He left the full Pool's page data, still written apart, and the session cleanup's copies in the layout and Record loaders.
- **How we checked:** CI on `fc3cc97` passed the type check, the unit tests and e2e. After the merge, the code is `staging`'s backend and `fc3cc97`'s frontend, unchanged, and `design.md` differs from `staging` only in §6. The §5.1 and `architecture.md` anchors exist, and the `fc3cc97` line range was read back. On #482, a script checked every local link and anchor in `design.md` and in the AI logs that link to it.
