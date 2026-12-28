# The app shows that a page is loading

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.6), started by a coordinating agent in T3 Code, with Matt Pocock's `implement`, `tdd`, `code-review` and `pr` skills.
- **Outcome:** A progress bar shows while a page loads, and the Explore and My Pools tabs switch as soon as they are clicked ([#524](https://github.com/MESW-LES-2627/les-project-group-8/issues/524)).
- **Delegated:** the whole ticket: design, tests, code and the pull request.
- **How we checked:** component tests, and an end-to-end test that holds the server's answers back to see what shows while waiting.
- **Notes:** the ticket calls Home's search client-side, but it reloads the list from the server. It shows no bar, as the ticket asks, even when that reload is slow.
