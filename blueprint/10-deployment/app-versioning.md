---
title: App versioning
version: 1
for: [mobile, desktop, game, extension, embedded]
when: [users]
changeability: moderate
ongoing: true
depends_on: [10-deployment/deployables, 10-deployment/release-pipeline]
feeds: [10-deployment/app-store, 10-deployment/ota-updates, 10-deployment/rollback, 11-production-operations/error-tracking]
concerns: [risk]
---

## What breaks

Without versions sent and a minimum enforced, a broken installed build keeps
running and nobody can tell which requests or crashes came from it.

## Purpose

An installed app has every version anyone ever installed running at once.
Versioning tells them apart and retires the ones too old to work. `n/a`
without an installed app.

## Guidance

- Keep the user-facing version and the build number apart; the build number
  goes up on every store upload.
- Keep one source of truth for the build number, bumped by the pipeline, and
  remove or mark any stale copy.
- Tag the commit each store build came from.
- Send the version, build number and update id with every API request and
  error event.
- Decide ==the oldest supported build== and enforce it: the server says the
  minimum, the app shows an update screen below it.
- Update only through the store the app was installed from.

## Risks

- Two builds with the same numbers, so no report says which one crashed.
- A forced update shipped untested, locking everyone out.
- Old builds calling endpoints or functions that changed (see
  10-deployment/migrations).

## Deliverables

- Where each number lives and what bumps it, a tag per store build, and a
  minimum-build check in the app and on the server.

## Done when

- Any crash or API request can be traced to a version, build number and commit.
- Raising the minimum build on the server has shown the update screen on an
  older build, once, on purpose.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
