---
title: Service levels
version: 1
changeability: moderate
when: [critical, scale]
ongoing: true
depends_on: [11-production-operations/availability, 11-production-operations/metrics, 03-product-definition/non-functional-requirements]
feeds: [11-production-operations/alerting, 10-deployment/staged-rollout, 06-architecture/scalability, 13-growth/roadmap]
concerns: [risk]
---

## What breaks

Without stated targets, nobody can say whether the product is reliable enough,
so reliability work loses to features until users leave.

## Purpose

A service level turns "is it working well enough" into a number agreed in
advance, so the choice between shipping and fixing is already made when
reliability slips.

## Guidance

- Pick the few user-facing things that matter most, such as a critical flow
  succeeding or responding in time, not every metric.
- Set a target for each, and ==measure it from the user's side==, not from
  server health.
- Write down what happens when a target is missed: slow or stop releases and
  fix reliability first.
- Keep internal targets stricter than anything promised to customers, and make
  sure promises match what is measured.
- Review the targets when the product, its users or its promises change.
- Alert on targets at risk of being missed, not only on outages (see
  11-production-operations/alerting).

## Risks

- Targets nobody acts on when they are missed.
- A promise to customers stricter than what the system can meet.
- A measurement that looks fine while users have a bad time.

## Deliverables

- A short list of service levels, each with a target, how it is measured and
  what happens when it is missed.

## Done when

- Each service level is measured and its current value can be looked up.
- The rule for a missed target has been applied at least once, or agreed by
  whoever decides releases.
- Every promise made to customers maps to a measured service level.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
