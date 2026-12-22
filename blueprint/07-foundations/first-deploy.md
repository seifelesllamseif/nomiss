---
title: First deploy
version: 1
changeability: easy
when: [users]
ongoing: false
depends_on: [07-foundations/repository, 07-foundations/ci-foundations, 07-foundations/environments, 06-architecture/infrastructure]
feeds: [10-deployment/production-infrastructure, 10-deployment/dns, 10-deployment/tls, 10-deployment/accounts-and-access, 10-deployment/release-pipeline]
concerns: [risk]
---

## What breaks

Hosting, domain, certificate and account problems found at launch delay it or
force rushed changes to choices already built on.

## Purpose

A trivial version of the real app, deployed early the way production will run
it, turns each surprise on the road to users into a small, early fix.

## Guidance

- Deploy ==a trivial version of the real app== early in this phase: the real
  stack and structure, one page or endpoint, no features.
- Deploy it through CI from main, never from a laptop.
- Use the real host, the real domain with TLS, and accounts the organization
  owns, not one person.
- Connect each part the product cannot launch without: the database, file
  storage, sign-in, a third party in test mode. One real call each is enough.
- Set config and secrets the way production will (see
  07-foundations/environments).
- Record every surprise: a host limit, a region, a verification wait, a
  missing permission, a cost. Send each to the step it affects.
- Keep the skeleton deploying on every merge from then on, so the road never
  goes stale.
- Keep it from the public until launch if it must not be found yet.

## Risks

- A first deploy left until launch, when a host or domain problem has no time
  to be fixed.
- A deploy that works only from one laptop or one person's account.
- A skeleton so trivial it skips the parts that fail: the database, secrets,
  sign-in.

## Deliverables

- A deployed skeleton on the real host and domain, a pipeline that deploys it
  from main, and the list of surprises with where each went.

## Done when

- A merge to main deploys to the real host through CI, with no laptop
  involved.
- The app answers on the real domain over HTTPS and reaches its database.
- Every account it uses belongs to the organization, and a second person can
  reach it.
- Every surprise found is recorded in the step it affects.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
