---
title: Over-the-air updates
version: 1
changeability: moderate
ongoing: true
depends_on: [10-deployment/app-versioning, 10-deployment/release-pipeline]
feeds: [10-deployment/rollback, 11-production-operations/error-tracking]
concerns: [risk]
---

## Purpose

Over-the-air updates (Expo Updates and similar) replace an app's JavaScript and
assets without a store review. That speed is the danger: a bad update reaches
every user in minutes, and one built for the wrong native code crashes on
launch, before the user can reach any fix. `n/a` without over-the-air updates.

## Guidance

- An update only runs safely on binaries with the same native code. The runtime
  version draws that line, so pick its policy on purpose. A hand-set string
  relies on someone bumping it whenever a native module, SDK or config plugin
  changes. A fingerprint policy derives it from the native code and cannot
  forget. Prefer the fingerprint, or a CI check that fails when native code
  changed and the runtime version did not.
- The classic crash: an update that imports a native module the installed binary
  does not have. It works in development and crashes in the field. A change to
  native dependencies means a store build, not an update.
- One channel per environment, and each build wired to the right one. A preview
  update reaching production users is a release nobody approved.
- Publish from the pipeline, not a laptop, so every update has a commit.
- Know how to roll back: republish the previous update, or fall back to the
  bundle inside the binary. Try it once before you need it.
- When the runtime version changes, users on older binaries stop getting
  updates. A fix for them must target their runtime, or they need a store update
  (forced if needed, see app versioning).
- Tag crash reports and API requests with the update id, so a crash points at an
  update, not just a binary.
- Roll out gradually where the service allows it, and watch crashes before going
  to everyone.

## Risks

- A runtime mismatch crashing on launch, with reinstalling the only way out.
- An update that needs a backend change not deployed yet.
- Updates changing what the app does enough to break store rules on post-review
  changes.

## Deliverables

- A written runtime version policy, enforced in CI or by fingerprint.
- Channels per environment, with publishing from the pipeline.
- A rollback procedure, tried once.

## Done when

- Changing a native dependency without a new runtime version is caught before
  anything is published.
- A production update has been rolled back once, and crashes carry the update id.

## From experience

<!-- Your own incidents and near misses, first person. Agents never write here. -->
