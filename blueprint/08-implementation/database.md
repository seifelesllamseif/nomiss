---
title: Database
version: 2
needs: [database, accounts, payments, user-content]
changeability: hard
key: first
ongoing: true
depends_on: [06-architecture/database-design, 06-architecture/data-relationships, 07-foundations/migrations]
feeds: [10-deployment/migrations, 09-quality/integration-testing, 14-maintenance/database-maintenance]
concerns: [security, privacy, risk]
---

## What breaks

Rules kept only in code, or tables without access rules, let bad or exposed
data in, and it stays long after the code is fixed.

## Purpose

The database outlives the code. This step is the schema as actually built and
the queries that use it.

## Guidance

- Make every schema change through a migration, and compare production with
  the migrations to catch drift (see 07-foundations/migrations).
- Put rules in the database as constraints, not only in code.
  ==There is always a second writer==.
- If clients reach the database directly, turn on access rules for every
  exposed table and operation, new tables included. Functions with elevated
  rights check the caller themselves.
- Index what you filter, join and sort by, and check the main query plans on
  realistic data. Avoid one query per row, and paginate what grows.
- Use parameterized queries only.
- Decide what each delete does to related rows.
- Where two requests can change the same row (a count, a balance, a shared
  record), decide how they resolve: one transaction, a version check, or a row
  lock that every path to that row takes. Change a count or balance in one
  statement that works out the new value in the database. Retry what the
  database rolls back for a deadlock.
- Seed development with invented or scrubbed data. On serverless hosting,
  connect through a pooler, and keep nothing in the session: the next request
  may get another connection.
- Count the connections of all instances together against the database's limit;
  more than it can work on slows every query.
- If reads go to a replica, read from the primary right after the user's own
  write.

## Risks

- A new table without access rules, open to anyone with the public key.
- Production drifted from the migrations, so a new environment is missing
  pieces.
- Duplicate or orphaned rows from a constraint that lived only in code.
- A query fast in development that times out at real size.
- Two requests at once that both succeed: something given out twice, an edit
  lost, a balance off.

## Deliverables

- Migrations that build the whole schema, matching production, with
  constraints, indexes and access rules, and a seed with no real personal data.

## Done when

- A fresh database built from the migrations matches production in a schema
  diff.
- Every client-reachable table has access rules on, and another user's id is
  refused.
- The main queries use an index on a table of realistic size.
- Parallel requests against the same row leave it correct.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
