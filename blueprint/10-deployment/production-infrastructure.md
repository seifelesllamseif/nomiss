---
title: Production infrastructure
version: 2
changeability: hard
key: true
when: [users, money, critical]
ongoing: true
depends_on: [06-architecture/infrastructure, 10-deployment/deployables]
feeds: [10-deployment/backups, 11-production-operations/availability, 11-production-operations/metrics, 11-production-operations/cost]
concerns: [risk, cost, privacy]
---

## What breaks

Production set up by default, in the wrong place or on the wrong plan, is slow,
fragile or paused, and moving it later costs downtime and a data migration.

## Purpose

Record the real projects, regions, plans and limits production runs on, in an
account the team owns. These are the hardest choices in the phase to undo.

## Guidance

- Record each deployable's provider, team-owned account, project, region and
  plan (see 10-deployment/accounts-and-access).
- ==Give production its own project==, separate from every other environment.
- Put the app and its database in the same region, near most users, and check
  where personal data may legally be stored (see 06-architecture/personal-data).
- Read the plan's limits before launch, and pool database connections where
  many short-lived processes connect.
- Choose the plan on purpose before real users; low tiers may pause, forbid
  commercial use or lack backups.
- Keep the setup reproducible: infrastructure as code, or a list of non-default
  settings. With code, review the planned change before it is applied, and let
  one change run against production at a time, from the current main only. Look
  first for changes made by hand, or the run undoes them.
- Set budget alerts on usage-priced services (see 11-production-operations/cost).
- Limit how much a single automated action can touch.

## Risks

- Production on a personal account or low tier, paused without warning.
- Connection limits hit at the first spike.
- App and database far apart, so every page is slow.
- A dashboard-only setting lost after a rebuild.
- An infrastructure apply that replaced a production resource nobody read
  the plan for.

## Deliverables

- A record per deployable of provider, account, project, region and plan; the
  limits that matter next to current usage; infrastructure as code or a
  non-default settings list.

## Done when

- Every production resource sits in a team-owned account, on a plan chosen on
  purpose, in a recorded region.
- Production shares no project, database or storage bucket with any other
  environment.
- The database connection limit and the peak connection count are both known.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
