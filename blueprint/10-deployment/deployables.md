---
title: Everything that ships
version: 1
changeability: moderate
when: [money, team, critical]
ongoing: true
depends_on: [06-architecture/architecture-pattern, 06-architecture/infrastructure]
feeds: [06-architecture/infrastructure, 10-deployment/release-pipeline, 10-deployment/rollback, 11-production-operations/error-tracking]
concerns: [risk, knowledge-transfer]
---

## What breaks

A deployable nobody listed gets missed by deploys, monitoring and rollback, or
gets deleted as unused.

## Purpose

A project is rarely one app, and each piece ships, breaks and rolls back on its
own. If nobody can list them, nobody knows what is in production.

## Guidance

- Keep one list of ==everything built and run on its own==: apps, APIs, functions,
  workers, scheduled jobs, the schema, binaries, update bundles.
- For each: what it is, where it runs, how it ships, who can ship it, how to
  roll it back.
- Check where production runs against the live system, and fix or delete docs
  that disagree.
- Mark what ships automatically and what by hand; write down the exact command
  for manual ones and how to see the live version.
- In a monorepo, check each app rebuilds when its own or shared code changes,
  and only then.

## Risks

- A deployable with no error tracking, alerts or rollback, found when it breaks.
- Code merged but never deployed to a target that ships by hand.
- An old host still running an old copy with old secrets.

## Deliverables

- A deployables list in the repo with the five answers for each, and one true
  description of where production runs.

## Done when

- For every deployable, someone other than the author can say where it runs,
  ship it and roll it back using only the list.
- The live version of each can be compared with main, and the ones shipped by
  hand are marked as such.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
