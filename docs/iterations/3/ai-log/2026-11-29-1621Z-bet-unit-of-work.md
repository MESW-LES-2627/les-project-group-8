# Implement Unit of Work for Bet creation

- **Who:** denisdpt (local Git username).
- **Tools:** Codex (GPT-6), pytest 9.1.1, and PGlite 0.3.14.
- **Outcome:** Added an [atomic Bet creation migration](../../../../backend/migrations/20261129162100_create_bet_with_outcomes.sql), wired it through the [Pool repository](../../../../backend/pools/repository.py), and added a [database regression check](../../../../backend/tests/integration/create_bet_unit_of_work.sql) to the local Supabase E2E runner.
- **Delegated:** Replaced separate Supabase writes and manual cleanup with a service-role RPC that commits the Bet and its ordered Outcomes together.
- **How we checked:** 166 pytest tests passed. Applied all migrations and ran the regression check against isolated PGlite with the Supabase roles and an Auth table fixture. Verified the SDK request and response mapping with a mock HTTP transport. Playwright was not run because Docker and the Supabase CLI were unavailable locally.
