---
title: Rollback
version: 1
changeability: moderate
key: true
when: [users, money, critical]
ongoing: true
depends_on: [10-deployment/deployables, 10-deployment/release-pipeline, 10-deployment/migrations]
feeds: [11-production-operations/incident-response, 10-deployment/release-checklist]
concerns: [risk]
---

## What breaks

A bad release with no tried way back keeps hurting users while someone writes
a fix under pressure.

## Purpose

Know, for each deployable, how fast a bad release can be undone, and have tried
it.

## Guidance

- Write the undo for each deployable: the exact action or command, who can run
  it, and ==when it was last tried==.
- Know whether the host's rollback also restores configuration.
- Keep the schema working with the previous code, so code rollback stays safe
  (see 10-deployment/migrations); roll the schema forward rather than down, with
  restore as the last resort.
- Installed binaries cannot be rolled back: halt the rollout and ship a higher
  build (see 10-deployment/app-store, 10-deployment/app-versioning,
  10-deployment/ota-updates).
- Ship risky changes behind a flag that can turn them off without a deploy.
- Decide how to find and repair data written by a bad version.
- Time a real rollback; one that rebuilds everything can take longer than the
  harm it stops.

## Risks

- A rollback that fails because a migration removed what the old code needs.
- Assuming a store release can be undone.
- A rollback procedure only in one person's head.

## Deliverables

- A rollback method per deployable with who can run it and the exact action,
  and when each was last tried.

## Done when

- Every deployable has a written rollback, and each has been tried at least
  once.
- The last release's migrations would still work with the previous code.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
