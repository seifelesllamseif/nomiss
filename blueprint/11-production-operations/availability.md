---
title: Availability and uptime
version: 1
changeability: easy
ongoing: true
depends_on: [10-deployment/production-infrastructure]
feeds: [06-architecture/infrastructure, 11-production-operations/incident-response]
concerns: [risk]
---

## Purpose

Know the product is down before a user tells you. Every other signal assumes the
thing is reachable; this is the one that checks.

## Guidance

- Check from outside your own infrastructure, from more than one region. A check
  that runs on the server it is checking goes down with it.
- Check what users actually do, not just that a port answers: load the main
  page, hit one authenticated API route, and a health endpoint that touches the
  database.
- Keep the health endpoint honest and cheap: it checks the database and any
  dependency the app cannot work without, it does not run business logic, and it
  is not cached.
- Watch the providers you depend on (database host, email, auth, payments).
  Subscribe to their status pages so their outage is not a mystery on your side.
- Keep the uptime history. "Was it down last Tuesday" comes up.

## Risks

- A health check that returns 200 while the app is broken (static page, cached
  response, no database touch) is worse than none: it says all is well.
- Too frequent checks on a serverless app can keep it warm and hide cold-start
  latency real users see.
- A public status page is a promise. Skip it until someone needs it.

## Deliverables

- External uptime checks on the main page, one authenticated route and a health
  endpoint.
- A health endpoint that touches the database.
- A list of critical providers and where their status lives.

## Done when

- Stopping the database makes the health check fail within one check interval.
- A check failure reaches you through alerting, tested once on purpose.

## From experience

<!-- Your own incidents and near misses, first person. Agents never write here. -->
