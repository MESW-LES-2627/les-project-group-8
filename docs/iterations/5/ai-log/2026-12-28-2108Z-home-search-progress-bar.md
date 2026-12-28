# Home shows that a search is loading

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.6), started by a coordinating agent in T3 Code, with Matt Pocock's `implement`, `code-review` and `pr` skills.
- **Outcome:** The progress bar shows while a Home search by name, Creator or Member loads, and text typed meanwhile is kept ([#801](https://github.com/MESW-LES-2627/les-project-group-8/issues/801)).
- **Delegated:** the whole ticket: design, tests, code and the pull request.
- **Where it was wrong:** the first version of the end-to-end test looked for the Member filter box under the wrong name and timed out. The first version of the fix for the typed text failed the type check. Both were corrected before the first commit.
- **How we checked:** component tests, and end-to-end tests that hold the server's answers back. They record every bar added to the page, so a filter that flashes one fails the test.
- **Notes:** SvelteKit 3.1.0 types `navigating.shallow` but never sets it, so the bar asks `beforeNavigate` instead. A trial test found that an older search put its text back in the box when it finished loading; that is fixed here. It also found that a filter clicked while a search loads drops the search but leaves its text in the box. That was so before this change, and it is not fixed.
