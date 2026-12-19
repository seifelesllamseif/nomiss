---
title: Incident response
version: 1
changeability: easy
ongoing: true
depends_on: [11-production-operations/alerting, 10-deployment/rollback]
feeds: [06-architecture/system-design, 09-quality/regression-testing]
concerns: [risk, knowledge-transfer]
---

## Purpose

When production breaks, the first ten minutes decide how bad it gets. Having
decided in advance what to do, where things are and how to roll back turns a
panic into a procedure.

## Guidance

- Write a one-page runbook per project: where logs, errors and metrics live, how
  to roll back the last deploy, how to restore the database, who to contact at
  each critical provider, how to put up a maintenance message.
- First move is usually to stop the bleeding (roll back, turn off the feature,
  scale up), not to find the root cause. Fix forward later.
- Keep a short written record of every real incident: what users saw, how you
  found out, what you did, the root cause, what changes so it does not repeat.
  Blameless and factual.
- Every incident record ends in work: a test, an alert, a fix, or a change to
  another node in the map. That is how production teaches the rest of the
  lifecycle.

## Risks

- A rollback that has never been tried. Database migrations that cannot be
  undone make "roll back" mean "restore from backup".
- Credentials for production access known only to one person.
- Incidents fixed and forgotten, so the same one happens again.

## Deliverables

- A runbook in the project repo.
- An incident record for every incident, linked from the nodes it changed.

## Done when

- Someone other than the author can roll back a deploy using only the runbook.
- Every incident record names the follow-up work and where it was recorded.

## From experience

<!-- Your own incidents and near misses, first person. Agents never write here. -->
