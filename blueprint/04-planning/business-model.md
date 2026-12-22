---
title: Business model
version: 1
changeability: hard
when: [money]
ongoing: false
depends_on: [01-idea/value-proposition, 01-idea/target-audience, 02-discovery/market-research, 02-discovery/business-feasibility]
feeds: [04-planning/budget, 04-planning/pricing, 06-architecture/system-design, 08-implementation/payments, 12-analytics-feedback/business-metrics]
concerns: [cost, risk]
---

## What breaks

A product built before anyone decides who pays ends up with accounts, limits
and data shaped for the wrong buyer.

## Purpose

Write who pays, for what, and how the money arrives. This step owns the plan;
02-discovery/business-feasibility owns what one user costs to serve, and
08-implementation/payments builds the money path.

## Guidance

- Name three parties, even when they are the same: who uses it, who decides to
  buy, and who pays.
- Say what is paid for: access, seats, usage, a one-off purchase, a share of
  each transaction, attention through ads, or nothing.
- For client work, the model is how the engagement is paid, and who pays to run
  the product after handover.
- For a free, internal or open project, say so and why, and who carries the
  running cost.
- ==Write what the model asks of the build==: personal or organisation
  accounts, roles for whoever holds billing, plans and limits the code
  enforces, what ads or data sharing mean for privacy.
- Check that what one user brings in is above what one user costs to serve.
- List the assumptions the model rests on and how each will be tested.

## Risks

- Accounts built for individuals when organisations pay, found at the first
  team sale.
- A model whose revenue per user sits below the cost to serve.
- Nobody covering the running cost of a free product.

## Deliverables

- A short written model: the three parties, what is paid for, how money
  arrives, what it asks of the build, and the assumptions behind it.

## Done when

- The user, buyer and payer are named, or the project is marked unpaid with a
  reason.
- Each build consequence points at the step that builds it.
- Revenue per user has been compared with the cost to serve.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
