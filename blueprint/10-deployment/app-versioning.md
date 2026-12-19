---
title: App versioning
version: 1
changeability: moderate
ongoing: true
depends_on: [10-deployment/deployables, 10-deployment/release-pipeline]
feeds: [10-deployment/app-store, 10-deployment/ota-updates, 10-deployment/rollback, 11-production-operations/error-tracking]
concerns: [risk]
---

## Purpose

A web app has one live version. A mobile or desktop app has every version anyone
ever installed, all running at once and calling your API. Versioning is how you
tell them apart in crash reports, how the stores accept a new upload, and how
you stop the ones too old to work. `n/a` without an installed app.

## Guidance

- Two numbers, two jobs. The marketing version (1.4.0) is what users see; you
  change it when you choose. The build number (Android `versionCode`, iOS
  `buildNumber`) must go up on every store upload or the store rejects it.
- Pick one source of truth for the build number. If the build service keeps it
  remotely (Expo's `appVersionSource: remote`), the number in `app.json` is
  stale and misleading: remove it or say so next to it. If it lives in the repo,
  the pipeline bumps it, not a person.
- Auto-increment it in every build profile that goes to a store, and decide
  whether test builds share the counter.
- Tag the commit each store build came from with its version and build number,
  so a crash in build 112 leads straight to code.
- Send the app version, build number and update id (if you use over-the-air
  updates) with every API request and every error event.
- Decide the oldest build the server supports, and enforce it: the app asks the
  server for a minimum build and shows an update screen when it is below. Without
  this you can never remove an old API, and a broken build stays in use forever.
- Updates come from the store the app was installed from. An in-app updater that
  offers a downloaded APK to Play users breaks Play policy, and fails anyway
  under Play App Signing because the signatures differ.

## Risks

- Two different builds with the same numbers, so no report can say which one
  crashed.
- A forced update shipped without testing the update screen, locking everyone
  out.
- Old builds still calling endpoints or database functions you have changed (see
  migrations).

## Deliverables

- Written down: where each number lives and what bumps it.
- A git tag per store build.
- A minimum-supported-build check, in the app and on the server.

## Done when

- Any crash or API request can be traced to a version, build number and commit.
- Raising the minimum build on the server has shown the update screen on an
  older build, once, on purpose.

## From experience

<!-- Your own incidents and near misses, first person. Agents never write here. -->
