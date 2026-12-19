---
title: Business feasibility
version: 1
changeability: moderate
ongoing: false
depends_on: [01-idea/opportunity-assessment, 02-discovery/technical-feasibility]
feeds: [02-discovery/risks, 06-architecture/infrastructure, 11-production-operations/cost]
concerns: [cost, risk]
---

## What breaks

A price promised before the running cost is known can leave the product
costing more to serve than it earns.

## Purpose

Know what one user costs to serve, because that number shapes the
architecture. Pricing itself belongs to planning, which v1 does not cover.

## Guidance

- If viability is out of scope for this project, mark the step n/a or
  deferred with the reason.
- Estimate the ==cost to serve one active user==, by provider, using numbers from
  technical feasibility where you have them.
- Find the pricing cliffs: where free tiers end, plans jump, or minimums
  apply, and at what usage.
- Note the cuts taken before revenue arrives (store commission, payment fees,
  currency conversion); they affect which payment path to support.
- Check that each key dependency's terms allow commercial use.
- Mark costs driven by heavy users; they point to limits or quotas.

## Risks

- A cost per user above any plausible price, found after launch.
- A free tier that ends at modest traffic.
- A dependency whose licence forbids the commercial use.

## Deliverables

- A reasoned n/a or deferred, or the cost per user by provider, the pricing
  cliffs, the fees, and the terms checked.

## Done when

- The step is marked n/a or deferred with a reason, or the cost per user is
  written with its main components.
- Every metered provider has its free-tier limit and next price noted.
- Commercial use is confirmed allowed for each key dependency.

## From experience

<!-- Your own incidents and near misses, first person. Agents never write here. -->
