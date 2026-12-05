# Grill account lifecycle (iteration 4, session C)

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.5), `grill-with-docs` skill (`grilling` + `domain-modeling`).
- **Outcome:** The [grilling record](../../../assets/iterations/4/grilling-account-lifecycle.md): a Gmail SMTP sender, email confirmation and password reset, with two stories for epic E1 and three Tasks. [`GLOSSARY.md`](../../../../GLOSSARY.md)'s Account gains confirmation and reset. [ADR 0010](../../../adr/0010-confirm-email-through-a-team-gmail-account.md) supersedes [ADR 0002](../../../adr/0002-no-email-confirmation-for-the-demo.md).
- **Delegated:** The AI read the scope session's record, ADR 0002 and the auth code, `supabase/config.toml`, the deployment docs and the e2e helpers for facts (through a read-only sub-agent); asked three rounds of questions with recommended answers; and wrote the glossary change, the ADR and the record.
- **What we decided ourselves, and why:** Alef chose Gmail SMTP with the team's Gmail account over the AI's recommendation to buy a domain and send through Resend, avoiding cost and DNS work; and rejected the AI's rollout order (promote the confirmation code to `main` before flipping the shared Supabase switch), since production is not critical and can be inconsistent for a while.
- **How we checked:** Code facts cite file paths at commit `3d68dd4`. Gmail's daily cap and Supabase's 30-per-hour custom-SMTP default came from the AI's memory of their docs and were not checked in this session.
