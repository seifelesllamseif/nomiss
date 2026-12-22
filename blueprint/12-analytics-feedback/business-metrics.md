---
title: Business metrics
version: 1
changeability: easy
when: [money]
ongoing: true
depends_on: [12-analytics-feedback/event-tracking, 08-implementation/payments, 12-analytics-feedback/retention]
feeds: [13-growth/roadmap, 13-growth/conversion, 11-production-operations/alerting]
concerns: [cost]
---

## What breaks

Without one written definition of the main numbers, decisions rest on a figure
that counts the wrong thing.

## Purpose

Business metrics say whether the product works as a business, or for the
client who paid for it. One defined number keeps every decision pointed the
same way.

## Guidance

- Pick one main number tied to the value users get, write down why, and add a
  few supporting ones.
- Define every number in writing: what is in, what is out (refunds, tax,
  trials, money passed through to others).
- Compute money from the payment provider or records reconciled with it (see
  08-implementation/payments), ==never from analytics events==.
- Exclude test mode and internal accounts.
- Track leading numbers next to lagging ones, and cost per active or paying
  user next to revenue (see 11-production-operations/cost).
- Alert when the number goes missing (see 11-production-operations/alerting).
- For client work, agree the success number with the client.

## Risks

- Revenue from analytics that disagrees with the bank.
- A main metric that can rise without users getting more value.
- Definitions changed silently.

## Deliverables

- One defined main metric with supporting ones, money from payment data, cost
  per user.

## Done when

- The main metric can be produced on demand, and two people computing it get
  the same answer.
- Revenue matches the payment provider's records.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
