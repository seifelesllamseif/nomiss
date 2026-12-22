---
title: Backups
version: 2
needs: [backend, accounts, payments, user-content, webhooks]
changeability: moderate
key: true
ongoing: true
depends_on: [10-deployment/production-infrastructure, 06-architecture/personal-data]
feeds: [11-production-operations/backups-and-restore]
concerns: [risk, privacy]
---

## What breaks

Without backups that match how much data you can lose, a bad write or a lost
account can only be undone by losing more data or none of it comes back.

## Purpose

Before real users write data, something copies it. This step turns backups on;
proving they restore is 11-production-operations/backups-and-restore.

## Guidance

- Check what the plan actually backs up, how often and how far back, and write
  it down.
- Decide how much data you can afford to lose; turn on point-in-time recovery
  if snapshots are too far apart.
- Back up file storage separately from the database.
- Keep ==one copy outside the primary provider's account==, encrypted, with
  restricted access, and in another region from production.
- Also back up what is hard to recreate: environment variable list, DNS zone,
  changed provider settings.
- Make any backup job you run report failures (see
  11-production-operations/alerting).
- Set backup retention and write it into the retention rules, since deleted
  users stay in old backups (see 06-architecture/personal-data).

## Risks

- Production on a plan with no backups, found after the data is gone.
- File storage never backed up, so a restored database points at missing files.
- Every backup inside the one account that got locked.
- The app and its only backup lost in the same regional outage.
- A backup job failing silently for months.

## Deliverables

- A record of what is backed up, how often, how far back and where; an
  off-provider database copy; a file storage copy; failure alerts.

## Done when

- The database and file storage both have backups, one copy outside the primary
  account and region.
- The backup retention period is written down and matches the privacy page.
- A deliberately broken backup job raised an alert.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
