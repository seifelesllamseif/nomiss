---
title: Data relationships
version: 1
needs: [database, accounts, payments, user-content]
changeability: hard
ongoing: true
depends_on: [06-architecture/database-design]
feeds: [06-architecture/authorization, 06-architecture/personal-data, 07-foundations/migrations, 08-implementation/database]
concerns: [risk, privacy]
---

## What breaks

Relationships without deliberate delete rules either leave orphaned data or
wipe out far more than anyone meant to delete.

## Purpose

Decide how records belong to each other and what deleting one does; this also
decides who owns what, and so who may see it.

## Guidance

- Make every relationship a real foreign key.
- Choose a delete rule for each key on purpose (cascade, restrict or set null)
  and write down why.
- ==Walk the cascade chains== so one delete cannot remove other people's data.
- Choose hard or soft delete; soft delete must be filtered everywhere, make
  unique fields unique among live rows only, and still honour account deletion.
- Remember data outside the database: files, indexes and third parties.
- Make every record lead to its owner or tenant through a short path.
- Model many-to-many with a join table that can carry its own data.

## Risks

- A cascade that deletes shared data with one account.
- Restrict rules that make account deletion fail.
- Soft-deleted records showing up in queries, exports or counts.
- Files and third-party records left behind.

## Deliverables

- Every relationship as a foreign key with its delete rule, and a note of what
  deleting a user and each top-level record removes, keeps or anonymizes.

## Done when

- No relationship column lacks a foreign key constraint.
- Deleting a test user outside production removes or anonymizes exactly what
  the note says, files included, and nothing belonging to anyone else.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
