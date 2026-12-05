# Grilling session C: account lifecycle

- **Date:** 2026-12-05 UTC.
- **Who:** Alef Keuffer, with Claude Code (Claude Opus 5.5) running the
  `grill-with-docs` skill (`grilling` + `domain-modeling`) from Matt Pocock's
  [Skills For Real Engineers](https://github.com/mattpocock/skills).
- **Result:** a Gmail SMTP sender, email confirmation and password reset; two
  stories for epic E1 and three Tasks, and
  [ADR 0010](../../../adr/0010-confirm-email-through-a-team-gmail-account.md),
  which supersedes ADR 0002. To be ticketed with `/to-tickets`.
- **Summary:** see the session entry
  [2026-12-05-1459Z-account-lifecycle-grilling.md](../../../iterations/4/ai-log/2026-12-05-1459Z-account-lifecycle-grilling.md).

This is a structured record of the session. Alef's messages are quoted word for
word. The AI's questions are shortened to their decision and its answer.

## 1. How it started

> Session C of iteration 4: account lifecycle. Start from
> grilling-iteration-4-scope.md, section "Follow-up grilling sessions" → C.
> Scope: a custom SMTP sender and the domain it needs (Supabase's built-in
> mailer only reaches the org's team, about 2 emails/hour), email confirmation
> (superseding docs/adr/0002-no-email-confirmation-for-the-demo.md with a new
> ADR), and password reset. Cut for this iteration: account deletion, changing
> email or password. Record the session in
> docs/assets/iterations/4/grilling-account-lifecycle.md; I'll run /to-tickets
> after.

Session C of the [iteration 4 scope](grilling-iteration-4-scope.md#follow-up-grilling-sessions),
which left one opening question: which domain do we own, and which provider?

## 2. Facts the AI looked up

At commit `3d68dd4`:

- **Auth runs in SvelteKit, not Flask.** `frontend/src/hooks.server.ts` builds
  the Supabase client with `@supabase/ssr`, whose default flow is PKCE. Sign-up
  calls `signUp` and returns a 500 when no session comes back, since it assumes
  confirmation is off (`frontend/src/routes/signup/+page.server.ts`). There is
  no `/auth/confirm` or callback route.
- **The User row comes from a trigger** on `auth.users` insert
  (`backend/migrations/003a_create_user_on_signup.sql`), so it exists before
  the email is confirmed.
- **`supabase/config.toml`:** `enable_confirmations = false`, the SMTP section
  and email templates commented out, the Mailpit catcher (`[local_smtp]`)
  disabled, and `email_sent = 2` per hour.
- **One Supabase project** serves local development, staging and production
  ([ADR 0005](../../../adr/0005-e2e-tests-use-a-throwaway-local-supabase.md):
  the free tier allows no second one). The frontends are
  `les-frontend.les-h.workers.dev` and `les-frontend-staging.les-h.workers.dev`;
  there is no custom domain.
- **E2E tests:** 48 `signUp(` calls, all expecting to be logged in straight
  after sign-up (`frontend/e2e/account.ts`).
- **Stories:** epic E1 (Identity & access) holds US1 Create an account, US5 See
  who I am and US30 Rename my User; no password-reset story.

## 3. Decisions

### Sender

| # | Question | Answer |
| :- | :- | :- |
| Q1 | Sender and domain | The AI recommended buying a domain and sending through Resend. Alef chose Gmail SMTP with an app password, no domain: "(b) with feup.les.group.8@gmail.com". |
| Q10 | Setup and limits | The app password, which needs 2-step verification on the team account, lives only in the Supabase dashboard. The setup steps go in `docs/architecture.md`'s auth section. The hosted email limit stays at Supabase's custom-SMTP default of 30 an hour (Gmail caps about 500 a day), and local `config.toml` mirrors it, up from 2. |
| Q9, Q14 | Where links land | Each link returns to the frontend that sent the request (`{{ .RedirectTo }}`). Production, staging and `localhost` go on the redirect allowlist, and the Site URL, the fallback for a missing or unlisted redirect, is the production frontend. Alef asked "What do you mean SITE URL = production?"; the AI explained the setting, and Alef agreed. |

### Confirmation and reset

| # | Question | Answer |
| :- | :- | :- |
| Q2 | Link mechanism | Our own `/auth/confirm` route with a `token_hash` and `verifyOtp`, shared by both emails, with custom templates, so a link works on any device. A PKCE link only works in the browser that asked for it. |
| Q3 | Existing Accounts | Kept as they are: Supabase marked them confirmed at sign-up. No migration, no re-confirmation. |
| Q4 | Unconfirmed Account | Sign-up shows a "Check your inbox" page with "Resend email". Logging in unconfirmed shows "Confirm your email first" with the same button. Opening the link confirms the Account, logs the person in and lands on `/`. No clean-up of never-confirmed Accounts. |
| Q5 | Neutral messages | Alef asked "why neutral messages?"; the AI explained account enumeration and that Supabase already hides existing addresses. Then yes: sign-up always says "Check your inbox (if you already have an Account, log in or reset your password)", and forgot-password always says "If an Account exists for that address, we sent a link." |
| Q6 | Password reset | "Forgot password?" on the login page, then an email field, then the link through `/auth/confirm` into "Choose a new password", then `/`, logged in. That page is reachable only from the link, since changing a password is cut. Saving signs out the Account's other sessions. |
| Q15 | Expired or used links | Links last 1 hour and work once. `/auth/confirm` then says "This link has expired or was already used" and links to a fresh request: forgot-password for a reset, login with resend for a confirmation. Leaving the new-password page leaves the person logged in. |

### Tests, rollout and tickets

| # | Question | Answer |
| :- | :- | :- |
| Q7 | E2E tests | Confirmation on locally, as ADR 0005's mirror rule requires, with Mailpit enabled. Tests that aren't about accounts create confirmed Accounts through the admin API and log in; only the sign-up, confirmation and reset tests open real emails in Mailpit. |
| Q8 | Rollout order | The AI proposed promoting the confirmation code to `main` before flipping the shared switch. Alef: "no, our "production" is not really critical, no problem having it in an inconsistent state temporarily." The switch flips once the Confirm story merges into `staging`. |
| Q11 | Glossary | **Account** gains confirmation and reset; no new terms. |
| Q12 | ADR | [ADR 0010](../../../adr/0010-confirm-email-through-a-team-gmail-account.md); ADR 0002 marked superseded. ADR 0005 is unchanged. |
| Q13 | Tickets | No Contract or Backend Tasks, since Flask doesn't change. Two stories and three Tasks (§5). Reset first, then Confirm. |

## 4. Glossary and ADR changes

In [`GLOSSARY.md`](../../../../GLOSSARY.md): **Account** is confirmed once its
person opens the emailed link, only a confirmed Account can log in, and a
forgotten password is replaced through an emailed link.

[ADR 0010: Sign-up confirms the email address, sent through a team Gmail account](../../../adr/0010-confirm-email-through-a-team-gmail-account.md),
superseding [ADR 0002](../../../adr/0002-no-email-confirmation-for-the-demo.md).

## 5. What comes next

### Stories (epic E1, Identity & access)

Each story is one issue with Frontend and Acceptance Tasks
([`issue-tracker.md`](../../../agents/issue-tracker.md)).

1. **Reset my password.**
   - Frontend: "Forgot password?" on login, the email page with its neutral
     message, the shared `/auth/confirm` route with its expired-link message,
     both email templates in `config.toml`, and "Choose a new password", which
     signs out other sessions (Q2, Q5, Q6, Q15).
   - Acceptance: e2e through Mailpit, and the story recording.
2. **Confirm my email** (amends US1).
   - Frontend: the "Check your inbox" page with "Resend email", the login
     message for unconfirmed Accounts, and `enable_confirmations = true`
     locally (Q4, Q5). Blocked by story 1's Frontend, for `/auth/confirm`, and
     by Task 1.
   - Acceptance: e2e through Mailpit, and the story recording.

### Tasks

1. **E2E: confirmed Accounts from the admin API.** Enable Mailpit, raise the
   local email limit to 30 an hour, and replace the `signUp` helper for tests
   that aren't about accounts. It works with confirmation off too, so it can
   merge first (Q7, Q10).
2. **Gmail SMTP sender in Supabase** (human steps). 2-step verification and an
   app password on `feup.les.group.8@gmail.com`; the dashboard's SMTP
   settings, rate limit, email templates, Site URL and redirect allowlist; the
   steps documented in `docs/architecture.md` (Q1, Q9, Q10, Q14). Both stories'
   Acceptance on staging waits for it.
3. **Turn on "Confirm email" in the dashboard.** Blocked by story 2 merging
   into `staging` (Q8).

### Still cut for iteration 4

Account deletion, changing email or password, and clean-up of never-confirmed
Accounts.
