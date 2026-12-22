---
title: User flows
version: 1
changeability: moderate
when: [users]
ongoing: true
depends_on: [05-design/information-architecture, 03-product-definition/user-stories]
feeds: [05-design/wireframes, 06-architecture/api-contracts, 09-quality/e2e-testing, 12-analytics-feedback/funnels]
concerns: []
---

## What breaks

Flows built only for the happy path lose work, act twice, or leave things held
when users fail, retry or leave halfway.

## Purpose

Map the steps, branches and failure cases of each job a user does before
building it, since each flow is a sequence of states and calls to get right.

## Guidance

- Draw the core flows first: onboarding and sign-in, the main job, payment if
  any, account recovery and deletion.
- Mark every branch: errors, permission denied, timeout, leaving halfway; each
  needs a screen or a message.
- Decide what happens to partial progress, repeated submits, and anything held
  for the user mid-flow.
- Note where the flow ==leaves the app and comes back== (email, payment, external
  sign-in); state is most often lost there.
- List the data and API calls each step needs.
- Mark the steps worth measuring as a funnel.
- For an existing product, draw what the code really does.

## Risks

- Errors that show a raw message or a blank page.
- Work lost on a reload or a trip to an external page.
- Double submissions creating duplicates.
- Returns from external services landing with the context gone.

## Deliverables

- A diagram or step list for each core flow with its failure branches, the data
  and calls per step, and decisions on partial progress and duplicates.

## Done when

- Every core flow from the MVP is drawn, with at least the error, permission
  and abandoned-halfway branches.
- Every external round trip in a flow says where the user returns and what
  state is restored.
- Each core flow has an end-to-end test, or a task to add one.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
