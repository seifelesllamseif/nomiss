---
title: Database design
version: 1
needs: [database, accounts, payments, user-content]
changeability: hard
key: true
ongoing: true
depends_on: [06-architecture/technology-selection, 03-product-definition/functional-requirements]
feeds: [06-architecture/data-relationships, 06-architecture/personal-data, 07-foundations/migrations, 08-implementation/database]
concerns: [risk, privacy]
---

## What breaks

Data stored in the wrong shape has to be migrated row by row while the app
keeps running, and invalid data gets in wherever the database does not stop it.

## Purpose

Name the main tables and what each holds, and keep that picture matched to
production. The schema outlives every refactor.

## Guidance

- Say what one row means in each main table; if you cannot, it holds two
  things.
- Choose primary keys on purpose; avoid guessable ids in public addresses.
- Enforce validity in the database with ==constraints, not only in app code==.
- Store money as integer minor units or a decimal type, and timestamps with a
  time zone. A timestamp keeps only the instant: store the user's own zone too
  where it matters.
- Plan for later: timestamps, an owner or tenant column, one status instead of
  conflicting flags.
- Mark personal data columns as you go (see 06-architecture/personal-data) and
  index the queries you know you will run.
- Bring anything created by hand in production into a migration (see
  07-foundations/migrations).
- Taking more than one currency: keep each one's number of decimals in one
  place; they are not all the same.

## Risks

- A schema nobody can describe, growing a column wherever one fits.
- Production objects that exist in no migration.
- Validation only in the app, then bad rows from an import or a second client.
- Loose structured columns used to avoid a decision, then queried like tables.

## Deliverables

- The main tables with a line each on what a row is, constraints and indexes
  for the known rules and queries, and personal data columns marked.

## Done when

- Someone new can name the main tables and what each row means.
- Production has no table, function or policy that the migrations do not
  create.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
