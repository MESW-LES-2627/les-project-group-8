# Add missing showcase screens and story tests for US30 and US32

- **Who:** Alef Keuffer.
- **Tools:** T3 Code / Antigravity (Gemini 4 Neon).
- **Outcome:** Added `/account` and `/no-user` to [screens.showcase.ts](https://github.com/MESW-LES-2627/les-project-group-8/blob/d1c0fbad7d025361e34b99b804e5958002a3ce7e/frontend/e2e/screens.showcase.ts) and added `US30 Rename my User` and `US32 See a record over several pools` to [stories.story.ts](https://github.com/MESW-LES-2627/les-project-group-8/blob/83e8f618c80d3e0c63b8543e0aae18b0ff43a938/frontend/e2e/stories.story.ts).
- **Delegated:** reading the existing showcase, story, and e2e specs, adding `no-user.png` (captured before sign-up so the header does not show a signed-in User name) and `account.png` (captured after Ana signs up) to the showcase spec, adding the `US30` and `US32` story recordings using unique Pool names so they do not collide in the shared story database, running local verification, and opening the PR targeting `staging`.
- **How we checked:** ran `pnpm check` (0 errors, 0 warnings), `SHOWCASE=desktop pnpm test:e2e --update-snapshots=all` (2 passed; visually inspected `account.png` and `no-user.png`), and `STORIES=1 pnpm test:e2e -g "US30|US32"` (2 passed, generating both `.webm` recordings).
