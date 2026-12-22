---
title: End-to-end testing
version: 1
changeability: moderate
when: [money, team, critical, scale]
ongoing: true
depends_on: [03-product-definition/acceptance-criteria, 07-foundations/environments, 08-implementation/frontend]
feeds: [09-quality/regression-testing, 10-deployment/release-pipeline]
concerns: [risk, privacy]
---

## What breaks

Without stable end-to-end tests, a broken main flow ships, and with flaky ones
real failures hide behind reruns.

## Purpose

End-to-end tests drive the real app the way a user does. Keep them few and
stable; they are the only tests that prove the main flows work as a whole.

## Guidance

- Cover only the flows that make the product useless if broken: sign up, sign
  in, the core job, payment in test mode, sign out.
- Run against their own environment and database, never production. Read the
  config to confirm the base URL and database (07-foundations/environments).
- Make sure ==nothing real leaves a run==: payments in test mode, email captured,
  no pushes to real devices. Create and clean up each run's data.
- Find elements by role, label or test id, and wait for conditions, never
  fixed sleeps.
- Run them in CI on a preview or before each release, and keep traces,
  screenshots or video on failure.
- If it runs on phones, drive real builds, including deep links and sign-in
  redirects if the app has them.
- Treat a flaky test as a bug: fix it, or quarantine it with an owner and a
  task.

## Risks

- Tests writing to production or sending real emails and charges.
- A flaky suite rerun until green, hiding real failures.
- A suite so large and slow it gets skipped.
- Tests that pass on development builds and miss release-only failures.

## Deliverables

- End-to-end tests for each main flow, a dedicated test environment and data
  setup, and a CI job that keeps failure artifacts.

## Done when

- Every main flow has an end-to-end test that passes in CI.
- The test config points at a non-production URL and database, confirmed by
  reading it, and no real email or charge is made by a run.
- The suite gives the same result on repeated runs.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
