---
title: Go or stop
version: 1
changeability: easy
when: [money, client, team]
ongoing: false
depends_on: [02-discovery/validation-experiments, 02-discovery/technical-feasibility, 02-discovery/business-feasibility, 02-discovery/risks, 02-discovery/unknowns]
feeds: [01-idea/initial-concept, 03-product-definition/mvp, 03-product-definition/scope-boundaries, 06-architecture/decision-records]
concerns: [risk, cost]
---

## What breaks

Without a deliberate decision, discovery drifts into building by momentum, and
evidence against the idea is noticed only after the time and money are spent.

## Purpose

Discovery ends with a choice, not a fade into the build. Write down whether to
build, change course or stop, and why, so the choice can be checked against
what was learned. Stopping here is the cheapest stop the project will get.

## Guidance

- Choose one: build as planned, change course and rerun the affected
  discovery, or stop.
- Base it on the evidence: experiment results against their thresholds,
  feasibility findings, the top risks and the blocking unknowns.
- Write the reason in a few lines, with the evidence it rests on and what was
  judged not good enough.
- Name ==the evidence that would change the decision==, so a later finding
  reopens it instead of being explained away.
- Treat stopping as a valid outcome: record what was learned and archive it.
- Name who decides; working alone, still write the reason down.
- On a go, carry its conditions (a scope cut, a risk to retire first) into
  product definition.

## Risks

- Building because the work already started, not because the evidence says so.
- A go whose conditions are forgotten by the time they matter.
- Evidence read generously after the fact, because nobody wrote what would
  mean stop.

## Deliverables

- A recorded decision (build, change course or stop), who made it, the reason,
  the evidence it rests on, and what would reopen it.

## Done when

- The decision and its reason are written where product definition will read
  them.
- Every missed experiment threshold and blocking unknown is addressed in the
  reason.
- The evidence that would reopen the decision is named.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
