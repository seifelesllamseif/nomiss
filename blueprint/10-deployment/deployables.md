---
title: Everything that ships
version: 1
changeability: moderate
ongoing: true
depends_on: [06-architecture/architecture-pattern, 06-architecture/infrastructure]
feeds: [06-architecture/infrastructure, 10-deployment/release-pipeline, 10-deployment/rollback, 11-production-operations/error-tracking]
concerns: [risk, knowledge-transfer]
---

## Purpose

A project is rarely one app. It is a web app, plus an API, plus edge functions,
a worker, a scheduled job, a mobile app in two stores, maybe a desktop build.
Each one ships, breaks and rolls back on its own. If nobody can list them,
nobody can say what is in production, and the one deployed by hand from a
laptop is the one that drifts.

## Guidance

- Keep one list of every deployable: anything built and run somewhere on its
  own. Web apps, APIs, serverless and edge functions, workers, scheduled jobs,
  the database schema, mobile and desktop binaries, over-the-air update bundles,
  extensions and embedded apps.
- For each, five answers: what it is, where it runs (provider, account, project
  name, region), how it ships (which workflow or command, triggered by what),
  who can ship it, and how to roll it back.
- Settle where production runs from the live system, not from the docs. When a
  deploy workflow, a release doc and a server config each name a different
  host, only one is true. Fix or delete the others: contradicting docs send the
  person on call to the wrong dashboard.
- Note which deployables ship automatically and which do not. Auto-deploy turned
  off, or functions deployed by hand with a CLI, is fine when decided. When it
  is just how things ended up, main and production quietly diverge.
- Anything shipped by hand gets its exact command written down, and a way to see
  which version is live.
- In a monorepo, list every app the host knows about, and check each one
  rebuilds when its own code or a shared package changes, and only then.

## Risks

- A deployable nobody listed: no error tracking, no alerts, no rollback. Found
  when it breaks.
- Code merged but never deployed, because that target ships by hand and nobody
  did it.
- An old host still running an old copy at an old domain, with old secrets.

## Deliverables

- A deployables list in the repo, with the five answers for each.
- One true description of where production runs; contradicting docs fixed or
  removed.

## Done when

- For every deployable, someone other than the author can say where it runs,
  ship it and roll it back using only the list.
- The live version of each can be compared with main, and the ones shipped by
  hand are marked as such.

## From experience

<!-- Your own incidents and near misses, first person. Agents never write here. -->
