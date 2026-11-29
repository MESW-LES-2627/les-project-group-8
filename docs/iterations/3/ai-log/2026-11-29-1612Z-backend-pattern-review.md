# Review design patterns for the backend

- **Who:** denisdpt (local Git username).
- **Tools:** Codex (GPT-6).
- **Outcome:** Proposed a Unit of Work for [Bet creation](../../../../backend/pools/repository.py) and a small state-based policy for [Pool and Bet operations](../../../../backend/pools/models.py).
- **Delegated:** Reviewed the Flask service and repository layers and identified concrete places where these patterns could improve atomicity and make domain rules easier to follow.
- **How we checked:** Read the domain glossary, the Pool aggregate ADR, and the acceptance tests for the shared deadline, Pick visibility, and one-time Resolution. This was a static review.
