# Local end-to-end tests no longer fail intermittently

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.6), started by a coordinating agent in T3 Code, with Matt Pocock's `implement`, `diagnosing-bugs` and `pr` skills.
- **Outcome:** `scripts/local-supabase.sh` restarts Auth once Kong is up and keeps Colima's clock on the host's ([#766](https://github.com/MESW-LES-2627/les-project-group-8/issues/766)).
- **Delegated:** the whole ticket: finding both causes, the fix, its checks and the pull request.
- **Where it was wrong:** the first clock fix only stopped the VM's NTP client. A measurement showed the clock still gaining about 0.2 ms per second, because the kernel kept the rate that client had set, so the script now resets that too.
- **How we checked:** each cause was reproduced on `staging` without pull request #760, then the affected specs ran repeatedly on fresh stacks. The numbers are in the pull request.
