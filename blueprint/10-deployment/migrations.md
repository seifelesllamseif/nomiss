---
title: Production migrations
version: 1
needs: [database, accounts, payments, user-content]
when: [users, money, critical]
changeability: hard
key: true
ongoing: true
depends_on: [07-foundations/migrations, 10-deployment/release-pipeline, 10-deployment/app-versioning]
feeds: [10-deployment/rollback, 11-production-operations/backups-and-restore, 08-implementation/database]
concerns: [risk]
---

## What breaks

A schema change that is correct on its own can lock a live table or break the
code and app builds still running against it.

## Purpose

Make each schema change safe to apply to a live system, with old code and old
installed builds still calling it. 07-foundations/migrations makes the history
reproducible.

## Guidance

- Expand, then contract: add, migrate readers and writers, backfill, and remove
  the old only in a later release.
- Make every migration ==work with the previous code version==, so a code rollback
  stays safe (see 10-deployment/rollback).
- Before removing anything, check which supported app builds still call it and
  raise the minimum build first (see 10-deployment/app-versioning).
- Apply migrations from the pipeline with one tool, and compare production's
  applied list with the repo.
- Avoid long locks on busy tables: use online operations, set a lock timeout,
  and backfill in batches as a job.
- Know whether the database runs schema changes in a transaction.
- Review access policies, triggers, functions and grants as schema, and
  security changes as security.
- Confirm a backup or point-in-time recovery covers a destructive migration.
- Before changing a busy table, look for long-running transactions: the change
  waits for them, and everything else waits behind it. Try again after a lock
  timeout, and never count that change as applied.
- Add a constraint to a big table for new rows first, and check the old rows in
  a later step. After an online index build fails, drop what it left behind.
- When you widen a key, widen every column that points at it in the same plan.
- Record the removal of each old path as a task with an owner, or two versions
  stay live.

## Risks

- Removing something an older build still calls.
- A migration that locks a busy table and stalls the app.
- Migrations applied by hand, so repo and production disagree.
- A destructive change with no way back but a restore.

## Deliverables

- A written rule for safe changes, the pipeline step that applies them, a check
  that production matches the repo, and for apps what each supported build
  still calls.

## Done when

- The last schema change was applied by the pipeline, with the previous code
  version still working against it.
- No migration removes anything a supported app build still calls.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
