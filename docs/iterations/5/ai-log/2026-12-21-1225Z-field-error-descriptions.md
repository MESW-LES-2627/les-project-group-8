# Tie field errors to their fields with `aria-describedby`

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.5) as a worker in the [multi-agent run](../../../assets/iterations/5/grilling-multi-agent-run.md), `implement` and `pr` skills.
- **Outcome:** [#298](https://github.com/MESW-LES-2627/les-project-group-8/issues/298): every field that can show an error is described by its error text while the error shows.
- **Delegated:** The AI wrote the failing component tests, the change, the end-to-end spec for the route forms, and this entry, and reviewed its own diff.
- **Where it was wrong:** It started the first end-to-end run before creating the backend's virtual environment. That run also lost its shared Supabase stack part-way, so it was discarded and run again.
- **How we checked:** The nine component tests that check the new descriptions failed before the change and pass after it. Type check and the 457 Vitest tests pass. The full end-to-end run gave 142 passed and 12 failed on a machine overloaded by parallel agents; those 12 passed when run again with one worker.
- **Notes:** Log-in, account, Pick and resolve show one error for the whole form, so their fields point at that message. They do not get `aria-invalid`, which the ticket does not ask for.
