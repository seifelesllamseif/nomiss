---
title: Analytics events
version: 1
required_from: 10
changeability: moderate
when: [public, money, scale]
ongoing: true
depends_on: [06-architecture/personal-data, 08-implementation/frontend, 08-implementation/backend]
feeds: [06-architecture/personal-data, 10-deployment/app-store, 12-analytics-feedback/activation, 12-analytics-feedback/funnels]
concerns: [privacy]
---

## What breaks

Untracked or careless events send personal data to a third party and leave
every dashboard built on them wrong.

## Purpose

Every step in this phase reads from events. Events also resist change:
renaming one splits its history.

## Guidance

- ==Keep a tracking plan in the repo==: each event, when it fires, its properties,
  the question it answers, named one way on every platform. Skip events nobody
  will look at.
- Send events that must be accurate (sign-up, payment, plan change) from the
  server.
- Identify users by internal id, link anonymous to signed-in at sign-up, and
  reset on sign-out.
- Where consent is required, nothing that tracks loads before it is given (see
  06-architecture/personal-data).
- Keep personal data and secrets out of properties and captured URLs; review
  what automatic capture and replay record.
- If it ships in the app stores, declare every analytics SDK and ask for
  tracking permission where required (see 10-deployment/app-store).
- Separate environments, exclude your team, and verify each new event before
  calling it shipped.

## Risks

- Analytics loading before consent or regardless of it.
- Personal data in analytics, outside the data inventory and missed by
  deletion.
- One action tracked under several names.
- Test traffic counted as real users.

## Deliverables

- A tracking plan, server-side events for sign-up and payments, consent
  gating, the provider in the data inventory.

## Done when

- After rejecting consent, no tracking request leaves the browser or app.
- A sample of recent events holds no personal data or tokens.
- Every planned event has been seen from each platform, with test traffic
  excluded.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
