---
status: accepted
---

# Sign-up confirms the email address, sent through a team Gmail account

"Confirm email" is turned on, so a person who signs up must open the link
emailed to them before they can log in, and a forgotten password is replaced
through an emailed link. Supabase's built-in mailer only delivers to the
Supabase organization's team, at about 2 emails per hour, so Supabase Auth
sends through a custom SMTP sender: the team's Gmail account
`feup.les.group.8@gmail.com`, with an app password. This supersedes
[ADR 0002](0002-no-email-confirmation-for-the-demo.md).

The emails link to our own `/auth/confirm` route with a `token_hash`, which
calls `verifyOtp`, rather than relying on the PKCE code exchange that
`@supabase/ssr` defaults to. A PKCE link only works in the browser that asked
for it, so signing up on a laptop and opening the email on a phone would fail.

## Considered options

- **Buy a domain and send through Resend (or Brevo):** a sender on our own
  domain and better deliverability, but it costs money, needs DNS records, and
  adds an account to look after for a course project.
- **Gmail SMTP with an app password (chosen):** free and no DNS, but tied to
  one Google account, capped at about 500 emails a day, and Google may throttle
  or block it.
- **Keep confirmation off (ADR 0002):** no email at all, which also leaves no
  password reset.

## Consequences

- The app password lives only in the Supabase dashboard, never in the repo.
  Setting it up needs 2-step verification on the team account, and the steps
  are documented so anyone in the team can redo them.
- One Supabase project serves production, staging and local development, so
  each email link returns to the frontend that sent the request
  (`{{ .RedirectTo }}`), all three origins are on the redirect allowlist, and
  the Site URL, the fallback, is the production frontend. Flipping the
  dashboard switch changes every environment at once; production may run
  briefly with the switch on before its sign-up code catches up.
- Accounts made before the switch stay confirmed, including any made with an
  address nobody owns.
- Sign-up and "forgot password" answer the same way whether or not an Account
  exists for the address, so neither reveals who uses the app.
- Local `supabase/config.toml` mirrors the hosted settings, as
  [ADR 0005](0005-e2e-tests-use-a-throwaway-local-supabase.md) requires, with
  confirmation on, the same 30-per-hour email limit and Mailpit catching the
  emails. Tests that aren't about accounts create confirmed Accounts through
  the admin API; only the sign-up, confirmation and reset tests open real
  emails in Mailpit.
- If Gmail stops delivering, moving to a domain and a transactional provider
  changes only the dashboard's SMTP settings, not the code.
