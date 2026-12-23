---
title: Incident response
version: 2
changeability: easy
when: [critical, scale]
ongoing: true
depends_on: [11-production-operations/alerting, 11-production-operations/on-call, 10-deployment/rollback]
feeds: [06-architecture/system-design, 09-quality/regression-testing, 11-production-operations/security-incidents]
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
- Define severity levels by user impact, and what each triggers: who is
  called, whether users are told, whether a review is required.
- Name the roles in each incident: one person leads and decides, one
  communicates with users and the team, the rest fix. One person may hold two
  roles in a small team; say which.
- ==Stop the harm first== (roll back, turn off, scale up); find the root cause
  later.
- Tell users while it lasts, on a status page or notice that stays up when the
  product is down, and again when it is over.
- Treat a suspected breach or data exposure as a security incident (see
  11-production-operations/security-incidents).
- After every real incident, write a short blameless review: what users saw,
  how you found out, what you did, the cause, what changes.
- End every review in follow-up work, tracked to done: a test, an alert, a
  fix, or a change to another node in the map.
- Declare early: closing a small incident costs less than starting late. Keep
  whoever leads off the repairs when there are people for both.
- Look at what changed recently before any theory.
- Save logs and state before a restart or rollback removes them, and write down
  times and actions as they happen.
- Make at least one follow-up stop a repeat, by changing the system and not by
  asking people to be careful.

## Risks

- A rollback never tried, or migrations that turn rollback into a restore.
- Production access known to one person.
- Incidents fixed and forgotten.
- Users learning of an outage from each other instead of from you.
- Nobody leading, so several people change production at once.

## Deliverables

- A runbook in the repo, written severity levels and roles, a place to tell
  users, and a review for each incident linked from the nodes it changed.

## Done when

- Someone other than the author can roll back a deploy using only the runbook.
- Each severity level says what it triggers, and each incident had a named
  lead.
- Users can see an incident's status somewhere that works while the product
  is down.
- Every incident review names the follow-up work and where it is tracked.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
