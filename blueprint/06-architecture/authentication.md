---
title: Authentication
version: 1
changeability: hard
key: first
ongoing: true
needs: [accounts]
depends_on: [06-architecture/technology-selection, 03-product-definition/personas]
feeds: [06-architecture/authorization, 08-implementation/auth, 10-deployment/app-store]
concerns: [security, privacy]
---

## What breaks

Sessions that are not checked and ended on the server keep removed or
signed-out users inside, and every rule that trusts the user's identity
fails with them.

## Purpose

Decide who can sign in, how, and how a session ends. Everything downstream
trusts this answer, and it is hard to change later.

## Guidance

- Use an established auth provider or library, never hand-rolled password
  storage, tokens or resets.
- List the sign-in methods and why each; check the app stores' rules for the
  ones you offer.
- Decide how the same email through two methods is handled; never link
  accounts on an unverified email.
- ==Verify the session on the server== for every request; never trust a user id
  the client sends.
- End sessions on the server: sign-out, password change, reset and disabled
  accounts end them; tokens have a sensible lifetime.
- Rate-limit every auth endpoint, and answer the same for known and unknown
  emails.
- Keep redirect URLs on a per-environment allowlist, matched exactly and never
  by prefix or wildcard, and decide who cannot sign in.

## Risks

- A sign-out that clears the cookie while the token keeps working.
- Account takeover through linking an unverified email.
- Code sending with no limit, abused and billed to you.
- A user id taken from the request instead of the verified session.

## Deliverables

- The sign-in methods with reasons, rules for linking and ending sessions, and
  rate limits plus a redirect allowlist on every auth endpoint.

## Done when

- After sign-out, the old session token is rejected by the server.
- A password reset signs out every other device.
- Sign-up and reset forms answer the same way for known and unknown emails.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
