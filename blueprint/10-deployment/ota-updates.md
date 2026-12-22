---
title: Over-the-air updates
version: 1
for: [mobile]
when: [users]
changeability: moderate
ongoing: true
depends_on: [10-deployment/app-versioning, 10-deployment/release-pipeline]
feeds: [10-deployment/rollback, 11-production-operations/error-tracking]
concerns: [risk]
---

## What breaks

An over-the-air update built for the wrong native code crashes the app on
launch, before it can fetch a fix.

## Purpose

Over-the-air updates skip store review, so a bad one reaches everyone fast.
`n/a` without over-the-air updates.

## Guidance

- Derive the runtime version from the native code, or have CI fail when native
  code changes without it.
- Ship native dependency changes ==as store builds, not updates==.
- Use one channel per environment and wire each build to the right one.
- Publish from the pipeline, so every update has a commit.
- Know how to roll back an update, and try it once.
- Target fixes at older runtimes, or force a store update for them (see
  10-deployment/app-versioning).
- Tag crashes and requests with the update id, and roll out gradually where
  possible.

## Risks

- A runtime mismatch crashing on launch, with reinstalling the only way out.
- An update that needs a backend change not deployed yet.
- Updates changing the app enough to break store rules.

## Deliverables

- A runtime version policy enforced automatically, channels per environment
  published from the pipeline, and a tried rollback procedure.

## Done when

- Changing a native dependency without a new runtime version is caught before
  anything is published.
- A production update has been rolled back once, and crashes carry the update id.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
