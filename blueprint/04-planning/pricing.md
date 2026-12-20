---
title: Pricing
version: 1
changeability: moderate
ongoing: true
needs: [payments]
depends_on: [04-planning/business-model, 02-discovery/business-feasibility, 01-idea/existing-alternatives]
feeds: [08-implementation/payments, 10-deployment/legal-pages, 12-analytics-feedback/business-metrics, 13-growth/conversion]
concerns: [cost, risk]
---

## What breaks

A price set without its limits written down leaves the code unable to say what
a plan includes, and heavy users cost more than they pay.

## Purpose

Decide what each plan costs, what it includes and what changes when a buyer
moves between plans. 02-discovery/business-feasibility gives the floor, the
cost to serve; 08-implementation/payments charges it.

## Guidance

- Set the floor: cost to serve, plus payment and store fees, plus taxes you
  collect.
- Compare with what buyers pay for the alternatives they use today.
- List what each plan limits: seats, usage, storage, features. Each limit is
  something the code must meter and enforce.
- For a free tier or trial, say what ends it and what happens to the user's
  data after.
- Decide whether taxes are included or added, which currencies you take, and
  the refund rule.
- Write what happens on upgrade, downgrade and cancel partway through a
  billing period.
- ==Keep prices in one place the code reads==, never repeated in screens or
  copy.
- Write the rule for changing existing customers' prices: keep, or notify
  and move.
- Where it sells through an app store, price with the store's cut and rules.

## Risks

- A limit on the pricing page that nothing in the code enforces.
- A price below cost to serve for the heaviest users.
- Cancellation and refund rules nobody wrote, decided by support case by case.

## Deliverables

- Each plan with its price and enforced limits, the trial rule, and the tax,
  refund, plan change and price change rules.

## Done when

- Every plan limit names the part of the code that enforces it.
- The lowest price is above the cost to serve, fees included.
- Refund, cancel and plan change rules are written and sent to payments and
  the legal pages.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
