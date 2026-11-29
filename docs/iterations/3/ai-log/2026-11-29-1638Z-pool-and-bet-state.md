# Implement State for Pools and Bets

- **Who:** denisdpt (local Git username).
- **Tools:** Codex (GPT-6) and pytest 9.1.1.
- **Outcome:** Added [state behavior for Pools and Bets](../../../../backend/pools/states.py) and delegated the deadline and Resolution rules to those states.
- **Delegated:** Reviewed the existing rules, implemented state selection from the Pool deadline and winning Outcome, and wired the state methods into the Pool, Pick and Score services.
- **How we checked:** 166 backend acceptance and JWKS integration tests passed. They cover the exact deadline boundary, Pick visibility, Leaderboard availability, a migrated Bet with a winner inside an open Pool, and repeated Resolution.
