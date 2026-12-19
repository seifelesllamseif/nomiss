---
title: Backups and restore
version: 1
changeability: hard
ongoing: true
depends_on: [10-deployment/backups]
feeds: [06-architecture/database-design, 11-production-operations/incident-response]
concerns: [risk, privacy]
---

## Purpose

A backup you have never restored is a hope, not a backup. This node exists to
prove you can get the data back, not just that something is being copied.

## Guidance

- Know exactly what is backed up and what is not: the database, but also file
  storage, environment configuration and secrets. A database restore that points
  at deleted files is half a restore.
- Know your recovery point (how much data you can lose) and recovery time (how
  long you can be down), even roughly. They decide whether daily backups are
  enough or you need point-in-time recovery.
- Restore to a separate environment and check the data, end to end: row counts,
  a known record, the app actually running against it. Then write down how long
  it took.
- Keep at least one copy outside the primary provider's account. An account
  problem takes the backups with it.
- Repeat the restore test after any change to the schema, storage or provider.

## Risks

- Backups silently failing for months.
- Restores that work but take far longer than anyone assumed.
- Backups holding personal data that was deleted on request, which then comes
  back on restore. Know how deletion and backups interact.

## Deliverables

- Backups of database and file storage, with one copy off-provider.
- A written restore procedure, with how long it took.
- A record of the last successful restore test.

## Done when

- A restore test has succeeded since the last schema or provider change, and the
  restored app worked against it.

## From experience

<!-- Your own incidents and near misses, first person. Agents never write here. -->
