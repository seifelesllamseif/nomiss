---
title: Local services
version: 1
needs: [backend, accounts, payments, user-content, webhooks]
when: [users, team]
changeability: easy
ongoing: true
depends_on: [07-foundations/dev-environment, 06-architecture/database-design]
feeds: [07-foundations/migrations, 07-foundations/ci-foundations, 09-quality/integration-testing]
concerns: [privacy]
---

## What breaks

Without local services, development runs against shared or real data, and
real personal data ends up on laptops.

## Purpose

Local services let anyone break things, reset to a known state and test a
migration before it touches shared data.

## Guidance

- Run what the app needs locally: database on production's major version,
  storage, email, queues, scheduled jobs. Third parties with no local version
  run in test mode or behind a stub.
- Build the local database from the migrations, ==never from a production dump==
  (07-foundations/migrations).
- Seed fake but realistic data from scripts in the repo: several roles, enough
  rows to page, the awkward cases.
- Never seed from real user data. If a copy is truly needed, anonymize it and
  treat it as personal data.
- Catch outgoing email locally so nothing reaches a real inbox.
- Make one command reset everything to a clean, seeded state.
- Use the same setup in CI.

## Risks

- Developing against a shared or production database.
- A production dump on a laptop, outside every data control.
- A local database version that hides a failure until production.
- No seed data, so nobody can reproduce a bug.

## Deliverables

- Local services config, seed scripts and a reset command.

## Done when

- A fresh clone gets a running, seeded local database from the migrations and
  seeds alone.
- No developer machine needs production credentials, or a production dump, to
  work.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
