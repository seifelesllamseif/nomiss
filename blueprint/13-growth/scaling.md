---
title: Scaling
version: 1
changeability: moderate
when: [scale]
ongoing: true
depends_on: [06-architecture/scalability, 11-production-operations/metrics, 09-quality/performance-testing]
feeds: [06-architecture/infrastructure, 06-architecture/database-design, 14-maintenance/architecture-evolution]
concerns: [cost, risk]
---

## What breaks

Growth hits one small limit first, and it fails silently until users notice.

## Purpose

Scaling is knowing what breaks first before users find it, and fixing that one
limit rather than rebuilding for scale you may never reach.

## Guidance

- Write down ==what breaks first== at ten times the users or data, with headroom
  for each limit.
- Check database connections against peak, and queries and lists that grow
  unbounded.
- Know your provider and plan limits, including rate limits and quotas.
- Move per-user state out of single processes before running more than one
  instance.
- Split jobs that loop over every user, and queue fan-out.
- Plan for spikes as well as growth, with an upper bound and a cost alert on
  anything that autoscales.
- Load test with realistic data volume (see 09-quality/performance-testing).
- If it scales by itself: let the scaler own the count and not the deploy,
  measure the app's own load once it has started, scale down slower than up,
  and check that refusing requests does not hide the load it watches.

## Risks

- Adding instances while the database is the bottleneck.
- Rebuilding for imagined scale while the real limit is one missing index.
- Unbounded autoscaling turning an attack into a large bill.
- A provider limit reached during a launch, dropping work silently.

## Deliverables

- A written "what breaks first" with headroom, the fixes it requires, and
  bounds and cost alerts on autoscaling.

## Done when

- The first limit to be hit is named, with its headroom.
- A load test against production-like data volume has run and its bottleneck
  is recorded.
- No per-user state lives in a single process.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
