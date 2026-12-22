---
title: Engagement
version: 1
changeability: easy
when: [scale]
ongoing: true
depends_on: [12-analytics-feedback/event-tracking, 12-analytics-feedback/activation]
feeds: [12-analytics-feedback/retention, 13-growth/iteration]
concerns: []
---

## What breaks

"Active" counted from automatic activity makes users look engaged long after
they stopped using the product.

## Purpose

Engagement defines what an active user does and how often. Retention and
growth numbers rest on it, so a loose definition inflates all of them.

## Guidance

- Define active by the action that delivers value, ==not by opening the app==.
- Exclude activity the user did not do: background refreshes, notifications,
  scheduled jobs acting for them.
- Measure at the product's natural frequency.
- Track the ratio of frequent to occasional users, and look at the
  distribution, not the average.
- Note which actions separate active users from those who drift (see
  feature-adoption).
- For a tool meant to save time, measure the task, not the time spent.

## Risks

- "Active" meaning "app opened", inflated by background activity.
- Vanity totals reported as engagement.
- A definition changed between reports.

## Deliverables

- A written active-user definition and frequency, and active users over time
  with their distribution.

## Done when

- The definition is written, based on a value action, and excludes background
  activity.
- The current number of active users is known without test accounts.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
