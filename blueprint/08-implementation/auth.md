---
title: Authentication flows
version: 3
changeability: hard
key: first
ongoing: true
needs: [accounts]
depends_on: [06-architecture/authentication, 06-architecture/authorization, 08-implementation/email-delivery]
feeds: [09-quality/e2e-testing, 09-quality/security-testing]
concerns: [security, privacy]
---

## What breaks

With only sign-in tested, resets fail, sessions outlive sign-out, and
redirects or email changes let attackers take accounts.

## Purpose

Wire every auth flow end to end, not just the sign-in form.

## Guidance

- Wire every flow: sign up, verification, sign in, sign out, reset, email and
  password change, social sign-in, account deletion (see 06-architecture/personal-data).
- Use a maintained auth library or provider, and verify sessions with its
  server-side check, never by decoding what the client sent.
- ==Sign-out revokes the session on the server==. A password reset or change ends
  every other session.
- Rotate refresh tokens on use, and revoke the whole session when a used one
  comes back.
- Make reset and magic links single use, expiring and tied to one account.
  Build every emailed link from the configured public address, never from the
  request's host. Word responses, and time them, so they do not reveal who has
  an account.
- Rate limit sign-in, sign-up, reset and resends, but never lock an account
  because of reset requests: anyone can send them. Changing email or password
  needs the current password or a fresh sign-in, and notifies the old address.
- Redirect after sign-in only to your own paths. Keep each environment's
  allowed redirect list free of development URLs.
- Sessions kept in cookies are HttpOnly, Secure and SameSite, and every request
  that changes state is checked to come from your own site.
- Store sessions securely on every platform. If it ships to the app stores
  with social sign-in, check the stores' sign-in rules.
- Give a new session id at sign-in and at every change of rights, and end the
  old one.

## Risks

- Reset emails landing in spam (see 08-implementation/email-delivery).
- A session that survives sign-out or a password change.
- An open redirect used for phishing.
- Account enumeration through sign-up or reset messages.
- Another site making a signed-in user's browser change their account.

## Deliverables

- Every flow working against production's auth configuration, with
  server-side session checks, rate limits and per-environment redirect lists.

## Done when

- Each flow has been completed end to end in production with a test account,
  including receiving its emails.
- After sign-out, the old session is refused by the API.
- A reset link works once and is refused the second time.
- A redirect target on another domain is ignored.
- A state-changing request sent from another site with the user's cookie is
  refused.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
