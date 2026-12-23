---
title: Implementation
nodes: [frontend, localization, deep-links, installable-web-app, backend, database, api, auth, uploads, integrations, payments, webhooks, ai-features, background-jobs, notifications, email-delivery, admin, abuse-prevention, feature-flags, error-handling, documentation, code-review]
---

## Purpose

Implementation is building the product: the screens, the rules, the data and
every flow around them. Design and architecture say what to build; this phase
turns it into code that also handles what they did not draw: the failed
request, the second click, the webhook that arrives twice, the user who changes
an id in the URL.

Most failures here come from treating the happy path as the whole job. Sign-in
works but reset does not, checkout works but refunds do not, an endpoint works
for its own frontend and returns another user's record to anyone who asks.
These nodes exist so each part is built for how it fails, not only for the demo.

## How the nodes fit

- **What users see**: frontend, localization, deep links, an installable web
  app.
- **The core**: backend, database, API, authentication flows, files and
  uploads.
- **Talking to the outside**: integrations, payments, incoming webhooks, AI
  features.
- **Work out of sight**: background jobs, notifications, email delivery.
- **Running it day to day**: admin and back office, abuse prevention, feature
  flags, error handling.
- **Keeping it understandable**: documentation, code review.

Deep links are `n/a` without a mobile app; mark any other part the product does
not have `n/a` with a reason.

## Feeds back to

Tests and production send most of their work here: a failing integration or
security test to the API, backend or auth, an accessibility or compatibility
failure to the frontend, an error pattern to the code that threw it, support
pain to admin tools and documentation. When a fix needs a different schema or
permission model, it goes further back, to architecture.
