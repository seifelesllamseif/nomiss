---
title: Migrations
version: 1
changeability: hard
ongoing: true
depends_on: [06-architecture/database-design, 07-foundations/local-services]
feeds: [10-deployment/migrations, 11-production-operations/backups-and-restore]
concerns: [risk]
---

## Purpose

Migrations are the history of your schema, kept in the repository. The test of
whether you have them is simple: can a fresh database be built from the repo
alone? If it cannot, every new environment, restore drill and new developer
starts from a guess. This step sets up that foundation; shipping changes to
production safely is 10-deployment/migrations.

## Guidance

- Every schema object comes from a migration: tables, columns, indexes,
  functions, triggers, policies, extensions, scheduled jobs, storage buckets.
  If it was clicked into existence in a dashboard, write the migration for it.
- One migration folder per database, and one tool that applies it. Two folders
  feeding the same database means nobody knows the real order.
- Versions sort uniquely and in order: use a full timestamp, not just a date,
  so two migrations written the same day cannot collide.
- Commit the tool's config (for Supabase, `supabase/config.toml`) so local
  setup matches what production expects.
- CI builds a fresh database from all migrations, from the first one, on every
  change. Replaying only the recent ones proves nothing about the start.
- Compare production's schema with the one the migrations build. Differences
  mean someone changed production by hand; turn each into a migration.
- Never edit a migration that has run anywhere shared. Write a new one.
- Seed data is separate from migrations, so a fresh database can be empty or
  seeded on purpose.

## Risks

- A function or table created by hand in production and in no migration: code
  that calls it works in prod and fails everywhere else, or the reverse.
- Duplicate version prefixes applied in a different order on different
  machines.
- CI that replays part of the history, so a broken early migration is only
  found on the day you need a new environment.
- A restore that cannot be checked because no clean schema can be built.

## Deliverables

- One migrations folder, with unique, ordered versions.
- The migration tool's config committed.
- A CI job that builds a fresh database from every migration.
- A recorded check that production's schema matches the migrations.

## Done when

- A new database built from the repo alone matches production's schema, and CI
  proves it on every change.

## From experience

<!-- Your own incidents and near misses, first person. Agents never write here. -->
