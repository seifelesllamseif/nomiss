---
title: Validation experiments
version: 1
changeability: easy
when: [money]
ongoing: false
depends_on: [01-idea/assumptions, 01-idea/value-proposition]
feeds: [01-idea/assumptions, 02-discovery/risks, 03-product-definition/mvp, 12-analytics-feedback/event-tracking]
concerns: [privacy]
---

## What breaks

An experiment with no threshold set beforehand reads any result as a yes, and
the product is built on it.

## Purpose

Test a risky assumption with the least building possible. The work is small,
but it handles real people's data and its numbers will be trusted.

## Guidance

- Test the riskiest assumption first, and write the result that confirms or
  kills it ==before running the test==.
- Choose the cheapest test that can answer it.
- Measure the one event that answers the question; exclude your own visits
  and bots.
- Treat collected contacts as personal data: one place you control, stated
  purpose, consent, working unsubscribe, exportable.
- Mark experiment code as throwaway so its shortcuts do not reach production.
- Record the result and what it changed in the assumptions list.

## Risks

- Success criteria set after the result.
- Collected contacts that cannot be exported or have no consent record.
- A prototype quietly becoming the product.

## Deliverables

- The assumption, the test, the threshold set beforehand, the result, and the
  contacts stored with consent.

## Done when

- The riskiest assumption has been tested, or there is a written reason it
  could not be.
- Each experiment's threshold was written before its result.
- The assumptions list reflects the outcome.
- Waitlist data can be exported and every entry has its consent recorded.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
