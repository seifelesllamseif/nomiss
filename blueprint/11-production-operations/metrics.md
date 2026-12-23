---
title: Metrics and performance
version: 1
changeability: moderate
when: [critical, scale]
ongoing: true
depends_on: [10-deployment/production-infrastructure]
feeds: [06-architecture/database-design, 13-growth/performance-optimization, 11-production-operations/alerting]
concerns: [cost]
---

## What breaks

Without the right metrics, slow decline and the slow tail stay hidden behind
averages until users leave.

## Purpose

Metrics show all requests at once, so slowdowns, filling storage and creeping
errors are seen before any single failure is dramatic.

## Guidance

- Watch request rate, error rate, ==tail latency (not the average)== and
  saturation.
- For the database, watch connections against the limit, slow queries, storage
  against the plan, and replica lag if any; turn on slow-query logging.
- Watch file storage size and growth.
- Use what the platform already gives you before adding a tool.
- Add distributed tracing only when requests cross enough services that logs
  stop answering where the time went. If you keep only some traces, choose once
  the request has ended, so failed and slow ones stay.
- Keep high-cardinality values out of metric labels.

## Risks

- Averages hiding the slow tail.
- High-cardinality labels blowing up cost.
- Dashboards nobody looks at; a metric should feed an alert or a decision.

## Deliverables

- Request rate, errors, tail latency and saturation for the app; database
  connections, slow queries and storage; slow-query logging on.

## Done when

- You can say the app's current tail latency and the database's storage
  headroom without guessing.
- The slowest queries are known.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
