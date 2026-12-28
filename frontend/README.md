# Frontend

SvelteKit 3 + TypeScript + Tailwind CSS 4, built with Vite. To install and start it,
see [Getting started](../README.md#frontend).

## Environment variables

`.env` sets them for development and `wrangler.jsonc` for the deployed Workers. All
three are server-only: the browser talks only to SvelteKit, which calls Flask and
Supabase ([session flow](../docs/architecture.md#frontend-session-flow)).

| Variable | Value |
| -------- | ----- |
| `API_URL` | Base URL of the Flask backend, without `/api`, such as `http://127.0.0.1:5001` |
| `SUPABASE_URL` | The Supabase project's URL, the same project in every environment |
| `SUPABASE_PUBLISHABLE_KEY` | The project's publishable key. Never put the **secret** key in the frontend |

A new variable is declared in `src/env.ts` and imported from `$app/env/private`, or from
`$app/env/public` if the browser may read it.

## Scripts

| Command        | Description                  |
| -------------- | ---------------------------- |
| `pnpm dev`     | Dev server on :5173          |
| `pnpm build`   | Production build             |
| `pnpm preview` | Preview the production build |
| `pnpm check`   | Type-check (`svelte-check`)  |
| `pnpm test`    | Unit and component tests (Vitest; components run in Chromium) |
| `pnpm test:e2e` | End-to-end tests (Playwright) |
| `pnpm run deploy` | Build and deploy to Cloudflare by hand ([Deploying by hand](#deploying-by-hand)) |
| `pnpm cf-typegen` | Generate Cloudflare binding types |

## Unit and component tests

```bash
pnpm exec playwright install chromium   # once, for the component tests
pnpm test                               # both
pnpm test --coverage                    # as CI runs them; the HTML report is coverage/index.html
```

[Testing](../docs/testing.md#frontend-unit-tests) says what they check and where they are.

## End-to-end tests

The Playwright specs run against a throwaway local Supabase, never the shared project
([ADR 0005](../docs/adr/0005-e2e-tests-use-a-throwaway-local-supabase.md)).
[Testing](../docs/testing.md#end-to-end-tests) says what they check.

They need:

- Docker, running, and the [Supabase CLI](../README.md#requirements).
- The backend's dependencies in `backend/.venv` (see [Getting started](../README.md#backend)), or `flask` on your `PATH`.
- Chromium for Playwright, once: `pnpm exec playwright install chromium`.

```bash
pnpm test:e2e                 # whole suite
pnpm test:e2e e2e/confirm-email.spec.ts --headed   # extra arguments go to `playwright test`
```

`e2e/run.sh` starts a fresh local Supabase through `scripts/local-supabase.sh`, builds the
frontend, runs Playwright, and removes the stack on exit. The stack has every file of
`backend/migrations/` applied in sorted order, ES256 signing keys and email confirmation on,
like the hosted project; Mailpit catches its emails, where the specs read the links.
Playwright starts Flask on :5002 and `vite preview` on :4173, so a dev server on :5001 or :5173
can keep running.

The script stops any other local Supabase stack of this project first, so two runs can't share
a machine (or worktrees) at once. On Colima it also stops the VM's NTP client until the VM
restarts, so the VM keeps the host's time and Flask accepts new tokens
([#766](https://github.com/MESW-LES-2627/les-project-group-8/issues/766)).

Running `playwright test` directly fails on purpose: without the local stack's URL, the
frontend would fall back to the shared project in `wrangler.jsonc`.

### Showcase screenshots

Showcase specs (`*.showcase.ts`) screenshot screens with fixed data and a frozen
clock, for the before/after comment on frontend PRs
([Screenshot diffs](../docs/pipeline.md#extra-checks)). The e2e suite skips them;
`SHOWCASE=1` (or `desktop`) runs them instead, and `SHOWCASE=mobile` runs them in a phone
viewport:

```bash
SHOWCASE=1 pnpm test:e2e --update-snapshots=all        # writes showcase/*.png (git-ignored)
SHOWCASE=mobile pnpm test:e2e --update-snapshots=all   # writes showcase/*-mobile.png
SHOWCASE="desktop mobile" pnpm test:e2e --update-snapshots=all   # both, on one build and one Supabase stack
```

The workflow captures the base and the PR each with its own specs, helpers and
`playwright.config.ts`, so a spec only has to work on its own revision. It then pairs the
images by filename, which holds the snapshot name and the viewport (`-mobile`):

- **Same name on both sides:** before, after and diff, or nothing when the pixels match. A
  redesign that leaves under half the rows alike has no diff image.
- **New name:** after only.
- **Renamed:** after only, so the comparison is lost. Keep the name when a screen is redesigned.
- **Removed:** not in the comment.
- **Changed fixture** (seeded names, dates, texts, the clock): a visual change on every screen that
  shows it, even if the app is the same.
- **Base capture failed:** after only for every screen, and the comment says so.

### Story recordings

Story specs (`*.story.ts`) hold one test per Done user story with a UI, titled `USn …`.
CI records them for the story gallery ([Story GIFs](../docs/pipeline.md#extra-checks)). To
record them locally:

```bash
STORIES=1 pnpm test:e2e   # writes stories/<test title>.webm (git-ignored)
```

## Structure

```
e2e/                  # end-to-end specs (*.spec.ts), their helpers and run.sh
├── showcase/         # showcase screenshot specs
└── stories/          # story recording specs
src/                  # the HTML shell, App typings, the server hook and the environment variables
├── lib/              # imported via the `#lib` alias; its own files are pure modules: limits,
│   │                 # validation, formatting, redirects and URL queries
│   ├── assets/
│   ├── components/   # Svelte components, with their shared helpers and test mocks
│   └── server/       # server-only: calls to Flask, the session, shared form actions
└── routes/           # one folder per page, named after its URL
    ├── auth/confirm/ # where the links in our emails land
    ├── logout/       # no page: a form action that logs out and redirects home
    ├── no-user/      # where Flask's 403 lands: logged in, but the Account has no User
    └── users/        # no page: JSON for the User search in the filters
static/               # served as is at the root
```

## Styling with Tailwind

Tailwind v4 is wired in through the `@tailwindcss/vite` plugin (see
`vite.config.ts`) and loaded once from `src/app.css`:

```css
@import 'tailwindcss';
```

`+layout.svelte` imports that file, so utility classes are available in every
route. There is **no `tailwind.config.js`** — v4 scans your source
automatically.

### Plugins

The official plugins are installed and registered with `@plugin` in
`src/app.css`:

```css
@plugin '@tailwindcss/forms';
@plugin '@tailwindcss/typography';
```

- **`@tailwindcss/forms`** — resets form controls to a consistent baseline, so
  `<input>`, `<select>` and `<textarea>` look sane without extra classes.
- **`@tailwindcss/typography`** — adds the `prose` classes for styling
  rendered HTML (Markdown, CMS content, etc.):
  `<article class="prose prose-slate">…</article>`.

### Customising the theme

`src/app.css` holds the theme. Its `@theme` block sets the fonts, and a value added
there generates utilities: `--color-brand-500` gives `bg-brand-500`. The colours are CSS
variables, such as `--surface`, with their dark values under `:root` and their light ones
under `html.light`. See the [Tailwind v4 docs](https://tailwindcss.com/docs) for details.

## Adding routes

Create a folder under `src/routes/` with a `+page.svelte`:

```
src/routes/about/+page.svelte   →  /about
```

Data loading (`+page.server.ts`), form actions, endpoints (`+server.ts`) and
layouts all work as usual. See the [SvelteKit docs](https://svelte.dev/docs/kit).

## SvelteKit 3 notes

This project is on SvelteKit 3, which differs from v2 in a couple of ways:

- The lib alias is **`#lib/...`** (not `$lib/...`), and imports include the
  **file extension**, e.g. `#lib/assets/favicon.svg`.
- Config lives in **`vite.config.ts`** — there is no `svelte.config.js`.

## Deploying by hand

A merge deploys the frontend ([Pipeline](../docs/pipeline.md#deployment)). To deploy your
checkout to the **production** Worker by hand, log in to Cloudflare once, then deploy:

```bash
npx wrangler login
pnpm run deploy     # vite build && wrangler deploy
```

`vite.config.ts` uses `@sveltejs/adapter-cloudflare`. `wrangler.jsonc` configures the
Workers: production at the top level, staging under `env.staging`. A Wrangler environment
inherits `main`, `assets` and `compatibility_*`, but **not** `vars` or bindings, so a new
variable goes in both.
