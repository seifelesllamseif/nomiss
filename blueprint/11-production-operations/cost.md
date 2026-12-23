---
title: Infrastructure cost
version: 2
changeability: easy
key: true
ongoing: true
depends_on: [10-deployment/production-infrastructure]
feeds: [06-architecture/infrastructure, 13-growth/cost-optimization]
concerns: [cost]
---

## What breaks

Usage-priced services turn a bug or unwatched behaviour into a bill, and an
unpaid bill into an outage.

## Purpose

Watch cost as part of operations; a cost spike is often the first sign that
something is wrong.

## Guidance

- List every paid service, its plan, and what it is priced on.
- ==Set spend limits or budget alerts== wherever offered.
- Know which usage grows with users and which grows with mistakes.
- Check the lines priced on data sent out and on request counts, not only on
  storage; they rise unnoticed.
- Watch cost per active user once there are users.
- A budget alert comes after the money is spent: set a hard cap where one is
  offered, or decide in advance what turns the costly part off.
- Guard anything whose output can start itself again.

## Risks

- No cap on a usage-priced service, and a runaway loop overnight.
- Low tiers that pause or delete after inactivity.
- Paying for services nobody remembers adding.
- An outbound data or per-request charge that grew for months unseen.

## Deliverables

- A list of paid services, plans and pricing units, with limits or alerts on
  each.

## Done when

- Every paid service is on the list and has a limit or an alert, or a recorded
  reason why not.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
