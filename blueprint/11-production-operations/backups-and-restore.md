---
title: Backups and restore
version: 1
needs: [database, accounts, payments, user-content]
required_from: 10
changeability: hard
key: first
ongoing: true
depends_on: [10-deployment/backups]
feeds: [06-architecture/database-design, 11-production-operations/incident-response]
concerns: [risk, privacy]
---

## What breaks

A backup nobody has restored often turns out incomplete or unusable on the day
it is needed.

## Purpose

Prove the data comes back, not just that something is copied.

## Guidance

- Know what is and is not backed up: database, file storage, configuration,
  secrets.
- Know roughly how much data you can lose and how long you can be down.
- ==Restore into a separate environment==, check the data end to end with the app
  running on it, and record how long it took.
- Keep one copy outside the primary provider's account.
- Repeat the restore test after schema, storage or provider changes.
- Test the restore of every kind of backup you hold; a job that reports success
  proves nothing.

## Risks

- Backups failing silently for months.
- Restores far slower than anyone assumed.
- Data deleted on request coming back on restore.

## Deliverables

- Database and file storage backups with one copy off-provider, a written
  restore procedure with its timing, and a record of the last restore test.

## Done when

- A restore test has succeeded since the last schema or provider change, and the
  restored app worked against it.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
