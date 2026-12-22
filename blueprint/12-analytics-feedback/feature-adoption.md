---
title: Feature adoption
version: 1
changeability: easy
when: [scale]
ongoing: true
depends_on: [12-analytics-feedback/event-tracking, 12-analytics-feedback/engagement]
feeds: [13-growth/roadmap, 13-growth/experimentation, 14-maintenance/technical-debt]
concerns: []
---

## What breaks

Adoption measured against the wrong users makes a needed feature look unused,
and it gets removed from the people who relied on it.

## Purpose

Every feature costs something forever. Adoption shows where use is, so effort
follows it and unused features can be improved or removed.

## Guidance

- Give each feature an event for ==real use, not a screen view==, and ship it with
  the feature.
- Measure adoption among users who could use it: right plan, platform, role.
- Separate discovery from value: few trying it, or many trying once and
  leaving, need different fixes.
- Compare adoption among retained and churned users.
- Use gradual rollouts to see adoption and effect by cohort (see
  13-growth/experimentation).
- Review unused features for removal (see 14-maintenance/technical-debt), but
  check who uses them first.

## Risks

- Features with no tracking, judged by gut or the loudest complaint.
- Adoption over all users, so niche features look dead.
- Screen views counted as use.

## Deliverables

- A use event per feature, and an adoption view of eligible users, share who
  used it, and who returned.

## Done when

- Every feature shipped since tracking began has a use event.
- The least-used features each have a decision: improve, make findable, keep
  or remove.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
