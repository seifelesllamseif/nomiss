---
title: Incident response
version: 1
changeability: easy
ongoing: true
depends_on: [11-production-operations/alerting, 10-deployment/rollback]
feeds: [06-architecture/system-design, 09-quality/regression-testing]
concerns: [risk, knowledge-transfer]
---

## What breaks

Without a runbook and a record of past incidents, each outage is handled from
scratch, slowly, and the same one comes back.

## Purpose

Decide in advance what to do, where things are and how to roll back, so an
incident is a procedure instead of a panic.

## Guidance

- Keep a one-page runbook: where logs, errors and metrics live, how to roll
  back and restore, provider contacts, how to show a maintenance message.
- ==Stop the harm first== (roll back, turn off, scale up); find the root cause
  later.
- Write a short blameless record of every real incident: what users saw, how
  you found out, what you did, the cause, what changes.
- End every record in follow-up work: a test, an alert, a fix, or a change to
  another node in the map.

## Risks

- A rollback never tried, or migrations that turn rollback into a restore.
- Production access known to one person.
- Incidents fixed and forgotten.

## Deliverables

- A runbook in the repo, and an incident record for each incident linked from
  the nodes it changed.

## Done when

- Someone other than the author can roll back a deploy using only the runbook.
- Every incident record names the follow-up work and where it was recorded.

## From experience

<!-- Your own incidents and near misses, first person. Agents never write here. -->
