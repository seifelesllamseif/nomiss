---
title: Availability and uptime
version: 2
required_from: 10
changeability: easy
when: [users, critical]
ongoing: true
depends_on: [10-deployment/production-infrastructure]
feeds: [06-architecture/infrastructure, 11-production-operations/incident-response]
concerns: [risk]
---

## What breaks

Without an honest outside check, the product can be down for users while every
signal says it is fine.

## Purpose

Know the product is down before a user tells you.

## Guidance

- ==Check from outside your infrastructure==, from more than one place.
- Check what users do: the main page, one authenticated route, and a health
  endpoint.
- Have the health endpoint for outside checks touch the database and any hard
  dependency, skip business logic, and never be cached.
- Follow the status of the providers you depend on.
- Keep the uptime history.
- When users report it down and your checks say up, check from their region
  and network before calling it their side.
- Once users or clients report outages you cannot see, or ask whether it is
  down, publish a status page hosted apart from the product, fed by the
  outside checks: it lets them tell their connection from an outage.
- Keep the check that restarts or removes an instance apart from that one, and
  let it look only at the process itself: one that waits on the database takes
  every instance out at once.
- Restart each large part on purpose now and then, so you know how long it
  takes from cold.

## Risks

- A health check that passes while the app is broken, which is worse than none.
- Checks frequent enough to keep a serverless app warm and hide cold starts.
- A status page is a promise: one on the product's own servers goes down with
  them, and one updated only by hand says all is well during an outage.

## Deliverables

- External checks on the main page, an authenticated route and a health endpoint
  that touches the database, and a list of critical providers and their status
  pages.

## Done when

- Stopping the database makes the health check fail within one check interval.
- A check failure reaches you through alerting, tested once on purpose.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
