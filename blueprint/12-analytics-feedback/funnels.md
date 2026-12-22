---
title: Funnels
version: 1
changeability: easy
when: [scale]
ongoing: true
depends_on: [12-analytics-feedback/event-tracking, 05-design/user-flows]
feeds: [13-growth/conversion, 05-design/user-flows, 09-quality/bug-triage]
concerns: []
---

## What breaks

A funnel read as one average sends effort into redesigning a step that is
really broken for one platform.

## Purpose

A funnel shows where users leave a flow, turning "conversion is low" into a
step you can fix. A sudden drop is also a fast sign a release broke something.

## Guidance

- Build funnels for the flows that matter, with an event per step in the
  tracking plan.
- Fix each funnel's steps and window so numbers compare across releases.
- Break funnels down by platform, browser, version and country before
  concluding; ==a segment near zero is a bug==, not a design problem.
- Check the last step against the database: trust it for counts, analytics for
  the shape.
- Look at errors and slow responses where people left, within consent rules.
- Watch funnels after each release, and update them when an event is renamed.
- With small numbers, read counts and individual sessions, not only rates.

## Risks

- Client-only events that undercount, so the drop is in the tracking.
- A platform bug treated as a design problem.
- A funnel broken by a renamed event, read as a collapse.

## Deliverables

- Funnels for the critical flows, with steps, window and breakdowns.

## Done when

- Each critical flow has a funnel whose last step matches the database closely
  enough to trust.
- The biggest drop in each funnel has an explanation or a task.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
