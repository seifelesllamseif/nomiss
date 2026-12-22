---
title: Compatibility and end of life
version: 1
changeability: moderate
when: [users, critical]
ongoing: true
depends_on: [14-maintenance/dependency-updates, 10-deployment/production-infrastructure]
feeds: [14-maintenance/migration-planning, 09-quality/compatibility, 13-growth/roadmap]
concerns: [security, risk]
---

## What breaks

An unnoticed end-of-life date blocks deploys or store updates at the moment an
urgent fix needs to ship.

## Purpose

Everything you run on has an end-of-life date. Known ahead, it is a planned
upgrade; unknown, it is forced on you in the middle of something urgent.

## Guidance

- List every runtime, framework, database engine, base image, platform SDK and
  minimum OS, with ==version and end-of-life date==.
- Expect hosts to refuse deploys on retired runtimes, and app stores to refuse
  updates below their current requirements.
- Pin provider API versions, and route deprecation notices to an inbox someone
  reads.
- Run the same versions in local, CI and production.
- For clients you do not control, keep the server compatible with versions in
  use or enforce a minimum with a clear message.
- Keep one browser support list that the build uses, matched to real users.

## Risks

- A retired runtime found when an urgent fix fails to deploy.
- A store rejecting an update when a critical fix must ship.
- A provider API version removed with no code change on your side.
- A server change breaking old installed clients.

## Deliverables

- The version list with end-of-life dates, an upgrade plan in
  14-maintenance/migration-planning, and a minimum client version where
  relevant.

## Done when

- Nothing in production runs past its end of life without a recorded plan.
- Local, CI and production run the same runtime versions.
- If it ships through app stores, the app meets their current requirements for
  publishing an update.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
