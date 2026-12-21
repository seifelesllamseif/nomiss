---
title: Migrations
version: 1
needs: [backend, accounts, payments, user-content, webhooks]
changeability: hard
ongoing: true
depends_on: [06-architecture/database-design, 07-foundations/local-services]
feeds: [10-deployment/migrations, 11-production-operations/backups-and-restore]
concerns: [risk]
---

## What breaks

A schema that cannot be rebuilt from the repo makes every new environment and
restore start from a guess, and lets migrations collide or skip silently.

## Purpose

Migrations are the schema's history in the repo. The test is whether a fresh
database can be built from the repo alone. Shipping changes safely is
10-deployment/migrations.

## Guidance

- Create every schema object through a migration, including
  ==anything made by hand== in a dashboard.
- Use one migration folder and one tool per database.
- Use versions that sort uniquely and in order, so two written the same day
  cannot collide.
- Commit the migration tool's config.
- In CI, build a fresh database from the first migration on every change.
- Compare production's schema with the one the migrations build, and turn each
  difference into a migration.
- Never edit a migration that has run anywhere shared. Keep seed data separate.

## Risks

- An object made by hand in production and in no migration.
- Duplicate versions applied in a different order on different machines.
- CI replaying only part of the history.
- A restore that cannot be checked against a clean schema.

## Deliverables

- One migrations folder with unique, ordered versions, the tool's config, a CI
  job that builds from every migration, and a recorded check against
  production's schema.

## Done when

- A new database built from the repo alone matches production's schema, and CI
  proves it on every change.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
