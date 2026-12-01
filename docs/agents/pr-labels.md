# PR labels

Every pull request from a branch in this repo, on any base branch, has exactly one **kind** label. `.github/workflows/pr-labels.yml` sets it when a PR is opened, edited, synchronized or reopened. A PR from a fork gets a read-only token, so its check fails and the kind is added by hand.

## Kinds

| When | Label |
| :- | :- |
| The PR closes a user story | `user-story` (wins over `enhancement`) |
| Other `feat` | `enhancement` |
| `fix` | `bug` |
| `docs` | `documentation` |
| `ci` | `ci` |
| `test` | `test` |
| `refactor` | `refactor` |
| Promotion from `staging` into `main` | `release` |
| CI probes and "do not merge" demos | `do-not-merge` |
| Deployment and environment changes, set by hand | `deployment` |
| Accessibility fixes, set by hand | `accessibility` |

The prefix is the Conventional Commits type in the PR title, such as `fix(auth): ...`. A PR closes a user story when its body says `Closes #<n>` (or `Fixes`, `Resolves`) for an issue labelled `user-story`. A title containing "do not merge" gets `do-not-merge`. Precedence, highest first: `do-not-merge`, `release`, `user-story`, then the title prefix. So a `fix:` PR that closes a story gets `user-story`.

## What the workflow does

- It sets a kind only when the PR has none. It never overwrites a kind.
- It warns (`::warning::`) when the title has a prefix and the existing kind no longer matches it, for example after a title change from `feat:` to `chore:`. It doesn't warn about `deployment` or `accessibility`.
- It fails when the PR still has no kind, such as a title with no prefix or a `chore:` prefix. The check is not required, so the PR can still merge. Add a kind by hand and re-run the check.

## Never on PRs

- The triage labels (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`) and `epic` are for issues only.
- `Object Oriented Design` is outside this standard. Leave it as it is.

## Agent fallback

The agent doesn't label a PR when it opens it; the workflow does. When the check fails, the agent adds the kind that fits. When `deployment` or `accessibility` fits better than the kind the workflow set, the agent swaps it in.
