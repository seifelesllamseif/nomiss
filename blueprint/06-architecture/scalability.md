---
title: Scalability
version: 2
changeability: moderate
when: [critical, scale]
ongoing: false
depends_on: [03-product-definition/non-functional-requirements, 06-architecture/infrastructure, 06-architecture/database-design]
feeds: [13-growth/scaling, 09-quality/performance-testing, 11-production-operations/metrics]
concerns: [cost, risk]
---

## What breaks

Without an expected size, the first limit is found by users at the busiest
moment, or complexity is built for load that never comes.

## Purpose

Write down the size you expect, find the first thing that would break, and
record what would make you change the design. Deferring with a threshold is a
valid answer.

## Guidance

- Write the expected size as rough numbers: users, peak activity, biggest
  tables, files.
- Find the first limit you would hit; for small products it is rarely raw
  compute.
- Close ==the few one-way doors== early: a missing tenant or owner column,
  guessable ids, files in the database, long work in the request, global locks.
- Leave the rest simple until a measured need appears.
- Know which costs grow with usage; cost often becomes the scaling problem
  first.
- Record the decision with a threshold a metric can show (see 13-growth/scaling).
- Mark every part in blueprint/_system-parts.md now, later (with its measured
  sign) or n/a (with why).

## Risks

- Services, queues and caches that add failure modes for traffic that never
  came.
- Data without a tenant key, needing every table migrated later.
- A list that works with little data and times out with a lot.
- A per-request cost found when a launch spikes the bill.

## Deliverables

- The expected size, the first likely bottleneck and its fix, the decision
  with its threshold, and every system part marked.

## Done when

- The main list and search queries use an index at the expected row count.
- The decision and its threshold are written, and the threshold is something
  a metric can show.
- No system part is left unmarked, and every "later" names a sign a metric
  can show.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
