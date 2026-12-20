---
title: Retirement
version: 1
changeability: moderate
ongoing: false
depends_on: [06-architecture/personal-data, 11-production-operations/backups-and-restore, 08-implementation/payments]
feeds: [06-architecture/personal-data, 11-production-operations/cost]
concerns: [privacy, security]
---

## What breaks

Something retired carelessly leaves data, charges, credentials or a dangling
domain record behind for someone else to use.

## Purpose

Everything ends. How it ends decides what happens to users' data and money,
and whether what is left becomes a security hole.

## Guidance

- Write down what happens to the data and the users if the product shut down,
  even if nothing is.
- Tell users in advance and let them export their data.
- Stop renewals, decide refunds, and ==make sure nothing keeps charging==.
- Delete what you do not need and keep what you must, including copies in
  backups and at processors.
- Turn off infrastructure in reverse dependency order, cancel plans, revoke
  keys, remove provider webhooks.
- Remove domain records pointing at deleted resources, and keep the domain
  registered long after; if it ships through app stores, remove it and make old
  installs show a clear message.
- Retire a feature in steps: stop writing, stop reading, then remove code,
  endpoints, jobs and data, and update docs and the map.

## Risks

- A forgotten store of personal data left after shutdown.
- Subscriptions still renewing.
- Dangling records or a lapsed domain used to impersonate you.
- A retired endpoint still reachable and unpatched.

## Deliverables

- A written shutdown plan for users, money, data, infrastructure and domains;
  for retired features, what was removed or kept and why.

## Done when

- "If this shut down, what happens to the data and the users?" has a written
  answer.
- For anything retired: no endpoint responds, nothing is billed, no credential
  works, and no domain record points at a removed resource.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
