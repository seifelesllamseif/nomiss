---
title: Roadmap
version: 1
changeability: easy
when: [money, client, team]
ongoing: true
depends_on: [13-growth/iteration, 12-analytics-feedback/feedback-triage]
feeds: [03-product-definition/prioritization, 06-architecture/decision-records]
concerns: []
---

## What breaks

A roadmap of features only lets a forced upgrade or platform deadline arrive
unplanned and block everything else.

## Purpose

A roadmap answers "what are the next few things, and why those". Written down,
the order can be argued with and changed on purpose.

## Guidance

- Keep it short: the next few items in order, then candidates.
- Give every item its reason and evidence (see 13-growth/iteration and
  12-analytics-feedback/feedback-triage).
- Put engineering and maintenance work ==on the same list as features== (see
  14-maintenance/migration-planning, 14-maintenance/compatibility,
  14-maintenance/technical-debt).
- Note dependencies, and record hard-to-change decisions before the work
  starts.
- Keep a "not doing" list with reasons.
- Keep it in the repo or next to the issue tracker, and revisit it when the
  evidence changes.

## Risks

- Features only, until a forced upgrade takes over.
- Items with no reason, so nobody sees when one stops making sense.
- Far-off items treated as promises.
- A roadmap that does not match the work in progress.

## Deliverables

- An ordered list with reasons, engineering items included, and a "not doing"
  list.

## Done when

- The next three things can be named, with why each was chosen.
- At least one maintenance or engineering item is on the list, or the list
  says why none is needed.
- What is being worked on now matches the top of the list.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
