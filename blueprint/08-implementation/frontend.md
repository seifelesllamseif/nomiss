---
title: Frontend
version: 3
for: [web, mobile, desktop, game, extension]
changeability: moderate
ongoing: true
depends_on: [05-design/design-system, 05-design/responsive-behavior, 06-architecture/technology-selection]
feeds: [09-quality/e2e-testing, 09-quality/accessibility-testing, 09-quality/performance-testing]
concerns: [accessibility, security]
---

## What breaks

Screens built only for the happy path show an empty or frozen page when
something fails, and users act on it as if it were true.

## Purpose

Users see every unfinished edge here. Most of the work is the states the
design did not draw.

## Guidance

- Give every screen that loads data ==loading, empty, error and loaded states==.
  An error shows a message and a retry (see 08-implementation/error-handling).
- Finish, remove or list as a Task every placeholder, dead link and button
  without a handler. Sample testimonials, reviews, logos and figures are
  placeholders too.
- Keep content that changes out of components, in one decided place.
- Treat the client bundle as public: publishable keys only. Hiding a control
  is not access control.
- Validate forms in the client for speed, but let the server decide. Block
  double submits and keep input on failure.
- Build with the design system's components and tokens, and write accessible
  markup from the start.
- Check every page at a phone width as you build it.
- Where pages have addresses, an unknown one returns a not-found page with a
  not-found status, not the app's first page with success. Check the host's
  fallback rules do not send every address to the app.

## Risks

- A failed fetch that renders nothing, with no error report.
- A secret key shipped in the bundle under a public prefix.
- Placeholders or dead buttons reaching production.
- Double submissions creating duplicate records or charges.
- Every address answering with the app's page and success, so search engines
  index empty duplicates and missing files look present.

## Deliverables

- Every screen with its four states, placeholders listed as Tasks, a decided
  place for editable content, and no secrets in the bundle.

## Done when

- A search finds no placeholder text, dead links or buttons without a handler
  outside the Task list.
- With the network cut or the API failing, every main screen shows a message
  and a retry.
- The built bundle contains no secret key, searched for each one.
- Every main page works at a phone width.
- A request for a made-up address returns a not-found status.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
