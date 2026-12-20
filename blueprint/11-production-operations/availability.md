---
title: Availability and uptime
version: 1
required_from: 10
changeability: easy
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
- Make the health endpoint touch the database and any hard dependency, skip
  business logic, and never cache it.
- Follow the status of the providers you depend on.
- Keep the uptime history.

## Risks

- A health check that passes while the app is broken, which is worse than none.
- Checks frequent enough to keep a serverless app warm and hide cold starts.
- A public status page is a promise; skip it until someone needs it.

## Deliverables

- External checks on the main page, an authenticated route and a health endpoint
  that touches the database, and a list of critical providers and their status
  pages.

## Done when

- Stopping the database makes the health check fail within one check interval.
- A check failure reaches you through alerting, tested once on purpose.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
