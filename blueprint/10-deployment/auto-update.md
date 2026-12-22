---
title: Auto-update
version: 1
changeability: hard
key: first
ongoing: true
for: [desktop]
when: [users]
depends_on: [10-deployment/release-integrity, 10-deployment/signing-keys, 10-deployment/release-pipeline, 10-deployment/app-versioning]
feeds: [10-deployment/staged-rollout, 10-deployment/rollback, 11-production-operations/error-tracking]
concerns: [security, risk]
---

## What breaks

An updater that installs what it is told without checking it, or that breaks
itself, leaves users on a hijacked or dead version with no way forward.

## Purpose

An installed app that updates itself is a channel straight onto every user's
machine. It must accept only your releases, and it must keep working, because
a broken updater cannot deliver its own fix. `n/a` when only a store updates
the app.

## Guidance

- Serve updates from a feed you control, and
  ==verify the signature before installing==, with a key the app already holds.
- Never let the feed or the app downgrade to an older version unless you chose
  it.
- Test updating from the oldest supported version, not only the last one, and
  keep a path for versions too old to update directly.
- Treat the updater as the most fragile code in the app: change it rarely,
  and test the next update with every change to it.
- Keep a way to stop a bad update in the feed, and to point users at a fixed one
  (see 10-deployment/staged-rollout, 10-deployment/rollback).
- Handle updates that fail halfway, run without admin rights, or happen while
  the app is open, without losing the user's work.
- Tell users what changed, and respect the update settings an organization
  manages.

## Risks

- A compromised feed or key that pushes malware to every user.
- An update that breaks the updater, stranding users on that version.
- An update installed while the app is running that corrupts its files or data.

## Deliverables

- A signed update feed published from the pipeline, a tested upgrade path from
  the oldest supported version, and a written way to halt an update.

## Done when

- An update with a bad signature is refused by the app.
- The oldest supported version updates to the current one on a clean machine.
- An update has been halted in the feed once, and installs stopped.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
