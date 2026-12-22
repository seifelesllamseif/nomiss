---
title: Deep links
version: 1
for: [mobile]
when: [users]
changeability: moderate
ongoing: false
depends_on: [05-design/information-architecture, 08-implementation/frontend, 08-implementation/auth]
feeds: [09-quality/e2e-testing, 10-deployment/app-store]
concerns: [security]
---

## What breaks

Links that are not verified or mapped open the browser, land on the wrong
screen, or trigger actions nobody confirmed.

## Purpose

A deep link opens a specific app screen from outside: the app when installed,
the website when not. `n/a` without a mobile app.

## Guidance

- Use each platform's verified links, not only a custom scheme.
- Serve the verification files from every link domain, over HTTPS with no
  redirect, listing ==the release signing certificate== as well as development
  ones.
- Map every link to a screen in one place, and send unknown links somewhere
  sensible.
- For screens behind sign-in, return to the linked screen after sign-in, and
  check permission there.
- Treat link parameters as user input. Opening a link never performs an
  action without a confirmation.
- Use the same web URLs in emails and notifications, so they work on desktop.

## Risks

- A verification file behind a redirect or with the wrong type, so links open
  the browser.
- A missing release signing fingerprint, so links fail only in the store
  build.
- A protected link that drops the user on the home screen after sign-in.
- A custom scheme another app also claims.

## Deliverables

- Verification files on every link domain, one route table with unknown-link
  handling, and a sign-in redirect back to the linked screen.

## Done when

- On a real device on each platform with the store build, a link in an email
  opens the right screen, signed in and signed out.
- An unknown link opens a sensible screen.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
