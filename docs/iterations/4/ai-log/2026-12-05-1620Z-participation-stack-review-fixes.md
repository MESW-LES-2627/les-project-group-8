# Review feedback addressed across the Participation stack

- **Who:** Alef Keuffer.
- **Tools:** T3 Code; Gemini via Antigravity (first part, until its quota ran out), then Claude Code with Claude Opus 5.5 and a reviewer subagent.
- **Outcome:** One fix commit per PR of stack 399, rebased onto `staging` and force-pushed: #397 (`32b3f1e`), #398 (`292b82f`), #406 (`2921b50b`), #463 (`7aec7f2`), #476 (`641e8e7`). The stale ADR 0009 links in the #397, #398 and #406 descriptions now point to ADR 0011.
- **Delegated:** Rebasing the stack and resolving one import conflict in `backend/pools/service.py`. Addressing every inline and summary review comment, one PR at a time, each on its own branch. A final review of all five fix commits against the comments.
- **What we decided ourselves, and why:** One agent per PR plus a final reviewer, not one agent for the whole stack, so each fix lands on its PR. Rebase first, so the fixes start from current `staging`. `resolve_bet` reads the Pool the way `login_required` routes do (`read_pool`), so unlisted Pools give no 404-vs-403 oracle.
- **Where it was wrong:** The final reviewer said the #406 Record fix went against our decision. It had mixed up two comments: the Record comment asked for a logged-out fallback, which the fix does. A bulk edit of the PR descriptions also stripped all backslashes; checked against GitHub's edit history, the old descriptions had none.
- **How we checked:** Backend pytest (289 passed, 4 skipped), frontend vitest (165 passed) and svelte-check (0 errors) at the top of the stack before pushing. The reviewer subagent checked each comment against the diffs.
- **Notes:** Still open, for the author: the #406 question on whether #291 tracks filtering played Pools by `Pool.readable_by`.
