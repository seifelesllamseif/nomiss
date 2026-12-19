---
title: Infrastructure cost
version: 1
changeability: easy
ongoing: true
depends_on: [10-deployment/production-infrastructure]
feeds: [06-architecture/infrastructure, 13-growth/cost-optimization]
concerns: [cost]
---

## Purpose

Usage-priced infrastructure turns a bug, a crawler or a viral day into a bill.
Watching cost is part of operating the system, because a cost spike is often
the first sign that something is behaving wrongly.

## Guidance

- List every paid service the project uses, its plan, and what it is priced on
  (requests, compute time, rows, emails, storage, seats).
- Set spend limits or budget alerts on every provider that offers them.
- Know which usage grows with users and which grows with mistakes: a retry loop,
  an unbounded query, logs at debug level, images served unoptimised.
- Look at cost per active user once there are users. It tells you whether growth
  is affordable.

## Risks

- No spend cap on a usage-priced service, and a runaway loop overnight.
- Free tiers that pause or delete a project after inactivity.
- Paying for services nobody remembers adding.

## Deliverables

- A list of paid services, plans and pricing units.
- Spend limits or budget alerts on each that supports them.

## Done when

- Every paid service is on the list and has a limit or an alert, or a recorded
  reason why not.

## From experience

<!-- Your own incidents and near misses, first person. Agents never write here. -->
