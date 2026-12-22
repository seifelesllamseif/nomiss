---
title: Cost optimization
version: 1
changeability: moderate
when: [money, scale]
ongoing: true
depends_on: [11-production-operations/cost, 11-production-operations/metrics]
feeds: [06-architecture/infrastructure, 13-growth/scaling]
concerns: [cost]
---

## What breaks

Cutting costs without knowing what drives the biggest line saves little and
weakens what protects the product.

## Purpose

11-production-operations/cost watches and caps the bill. This step asks
whether what you pay for is worth it, before growth makes it expensive.

## Guidance

- ==Sort the bill by line== and start at the top.
- Tie each large line to what drives it: a feature, a job, a kind of traffic.
- Track cost per active user or unit of use over time.
- Remove waste first: idle environments, oversized instances, unused storage,
  old snapshots, unused seats.
- Reduce usage cost where it grows with use: media delivery, logs, compute time
  spent waiting, model calls.
- Commit to long-term pricing only for stable usage, and count engineering
  time and risk against any saving.

## Risks

- Cutting backups, monitoring or redundancy to save a little.
- A cheaper provider chosen without counting the migration and exit.
- A cheaper option that degrades quality or latency unmeasured.
- Savings undone silently because nothing alerts.

## Deliverables

- The bill by line with drivers, cost per user over time, and cuts made or
  rejected with reasons.

## Done when

- You can name the biggest line, what drives it, and whether it is worth it.
- No idle environments, instances or storage are paid for without a reason.
- Cost per active user is known.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
