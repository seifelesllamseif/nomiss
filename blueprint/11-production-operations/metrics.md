---
title: Metrics and performance
version: 1
changeability: moderate
ongoing: true
depends_on: [10-deployment/production-infrastructure]
feeds: [06-architecture/database-design, 13-growth/performance-optimization]
concerns: [cost]
---

## Purpose

Logs tell you about one request; metrics tell you about all of them. They are
how you see that the app is getting slower, the database is filling up or
errors are creeping up, before any single failure is dramatic enough to notice.

## Guidance

- Start with the four that matter for any service: request rate, error rate,
  latency (p50 and p95, not the average) and saturation (CPU, memory,
  connections, whatever runs out first).
- Database: connection count against the limit, slow queries, storage used
  against the plan, and replication lag if there is a replica. Most hosted
  databases expose these; turn on slow-query logging.
- Storage: bucket size and growth, so a plan limit is a forecast, not a surprise.
- Use what the platform already gives you before adding a tool. Hosting and
  database dashboards cover most of a small app.
- Distributed tracing only when a request crosses enough services that logs and
  request ids stop answering "where did the time go". A modular monolith rarely
  needs it.

## Risks

- Averages hide the slow tail. One user in twenty waiting five seconds does not
  move the mean.
- High-cardinality labels (user id, URL with ids in it) blow up cost and
  performance of metric stores.
- Dashboards nobody looks at. A metric matters only if it feeds an alert or a
  regular decision.

## Deliverables

- Request rate, error rate, p95 latency and saturation visible for the app.
- Database connections, slow queries and storage visible.
- Slow-query logging on.

## Done when

- You can say the app's current p95 latency and the database's storage headroom
  without guessing.
- The slowest three queries are known.

## From experience

<!-- Your own incidents and near misses, first person. Agents never write here. -->
