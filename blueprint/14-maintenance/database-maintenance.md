---
title: Database maintenance
version: 1
needs: [backend, accounts, payments, user-content, webhooks]
when: [critical, scale]
changeability: moderate
ongoing: true
depends_on: [06-architecture/database-design, 07-foundations/migrations, 11-production-operations/metrics]
feeds: [06-architecture/database-design, 13-growth/scaling, 14-maintenance/migration-planning]
concerns: [cost, privacy]
---

## What breaks

A cleanup job that stops unnoticed lets a table grow until the database hits
its limit and refuses writes.

## Purpose

A database degrades quietly: tables grow, indexes drift from the queries, plan
limits get closer. This step is the upkeep that prevents a failure at the worst
moment.

## Guidance

- Review indexes against real queries: add missing ones, including on foreign
  keys you join on, and drop unused ones.
- ==Give every growing table a retention rule== from 06-architecture/personal-data
  and a job that enforces it, and watch that the job runs.
- Delete, update and backfill large tables in batches.
- Check the engine's own housekeeping keeps up on the busiest tables.
- Watch storage, connections and rows against the plan, with alerts.
- Add indexes on live tables without blocking writes.
- Track the engine's major version and plan upgrades in
  14-maintenance/migration-planning.

## Risks

- A cleanup job silently stopped, found when storage runs out.
- An index migration that locks a busy table.
- Plan limits making the database read-only.
- Old personal data kept past its retention period.

## Deliverables

- Growing tables each with a cleanup job, an index review, and headroom on
  storage and connections with alerts.

## Done when

- Every table that grows with time has a retention rule and a running cleanup,
  or a recorded reason to keep everything.
- The slowest queries use an index, or why not is written down.
- Storage and connection headroom are known and alerted on.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
