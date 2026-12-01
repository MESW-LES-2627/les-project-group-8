# Implement State for Pools and Bets

- **Who:** denisdpt (local Git username).
- **Tools:** Codex (GPT-6) and pytest 9.1.1.
- **Outcome:** Added [state behavior for Pools and Bets](../../../../backend/pools/states.py) and delegated the deadline and Resolution rules to those states.
- **Delegated:** Reviewed the existing rules, implemented state selection from the Pool deadline and winning Outcome, and wired the state methods into the Pool, Pick and Score services.
- **How we checked:** 166 backend acceptance and JWKS integration tests passed. They cover the exact deadline boundary, Pick visibility, Leaderboard availability, a migrated Bet with a winner inside an open Pool, and repeated Resolution.

## Follow-up on 2026-11-30

- **Outcome:** Limited the branch to the State implementation.
- **Delegated:** Removed the atomic Bet creation change and its SQL regression test, and restored the repository and E2E runner to their previous versions.
- **How we checked:** Reran the same 166 backend tests and reviewed the branch diff against its base.

## Follow-up on abstract state classes

- **Outcome:** Addressed PR #232 feedback by making the State base classes abstract and having the concrete states inherit from them explicitly.
- **How we checked:** Verified that both base classes are abstract and that all four concrete states are instances of their corresponding base classes. The same 166 backend tests passed.

## Merge conflict resolution on 2026-12-01

- **Outcome:** Integrated the combined Record from `staging` into the State branch for [PR #232](https://github.com/MESW-LES-2627/les-project-group-8/pull/232).
- **Delegated:** Preserved the combined Record calculation, applied the existing Pool state check to Record availability, and kept the backlog anchors for US30 and US32 from `staging`.
- **How we checked:** 184 backend acceptance and JWKS integration tests passed. Checked all four local story links in the backlog against the resulting headings.
