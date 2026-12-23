---
title: Performance testing
version: 1
changeability: moderate
when: [public, critical, scale]
ongoing: true
depends_on: [03-product-definition/non-functional-requirements, 08-implementation/frontend, 08-implementation/database]
feeds: [13-growth/performance-optimization, 06-architecture/scalability, 08-implementation/database]
concerns: [cost]
---

## What breaks

A product measured only on fast machines with little data is slow or falls
over for real users, and they leave without reporting it.

## Purpose

Measure speed against a target before users do, and find what breaks first
under load.

## Guidance

- Set budgets as numbers from the non-functional requirements: page load and
  responsiveness, bundle size, API response time, app start time.
- Measure ==production builds on what users have==: a mid-range device and a
  throttled network. Prefer real-user data when you can get it.
- Check key pages on each preview, and fail or flag the build when a budget is
  broken.
- Look at what the bundle contains; one heavy dependency often costs more than
  the rest.
- Test the backend with realistic data volumes: check the main query plans,
  repeated queries in lists, and slow query logs.
- Load test the endpoints a launch will spike, outside production with
  providers stubbed, and find what fails first. If serverless, include cold
  starts and connection limits.
- Send the load on a fixed schedule that does not wait for answers; a tool that
  waits leaves out the slowest ones. Never average percentiles: work them out
  from all the measurements.

## Risks

- A load test against production or live providers, causing an outage or a
  bill.
- An empty test database, so every query looks fast.
- Lab scores on a fast laptop hiding what real devices see.
- A budget that is never enforced.

## Deliverables

- Written budgets, automated page checks on previews, and a load test result:
  the load reached and what failed first.

## Done when

- Key pages meet their budgets on a throttled mid-range device profile.
- The main queries have been checked on a database of realistic size.
- A load test has found the breaking point of the main endpoints, and that
  point is above the expected launch traffic or recorded as a known limit.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
