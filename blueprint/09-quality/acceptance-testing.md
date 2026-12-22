---
title: Acceptance testing
version: 1
changeability: easy
when: [client]
ongoing: true
depends_on: [03-product-definition/acceptance-criteria, 09-quality/functional-testing]
feeds: [10-deployment/launch-approval, 09-quality/bug-triage]
concerns: [risk]
---

## What breaks

Approval without agreed criteria on the real build turns into a dispute about
what was asked for, after launch.

## Purpose

Acceptance is the person who asked for the work confirming it is what they
wanted, against criteria agreed in advance. Functional testing checks it
works; acceptance checks it is what was wanted.

## Guidance

- Name who accepts. One person makes the final call.
- Accept against criteria written before the work
  (03-product-definition/acceptance-criteria). If none exist, write and agree
  them before the session.
- Accept the release build, in a production-like environment, with realistic
  data.
- Let the acceptor ==use it themselves on their real tasks==, not watch a demo.
- Sort findings into blocks the release, accepted known issue with a bug
  filed, or new request with its own criteria.
- Record who accepted, which build, which criteria passed and which known
  issues were accepted. Get it in writing when someone else is paying.
- Re-accept the parts touched by later changes.

## Risks

- Approval on a demo, then a dispute when the release differs.
- Criteria invented during acceptance, so it never ends.
- A verbal yes nobody can point to later.
- New requests presented as failures, or late changes shipped unaccepted.

## Deliverables

- A named acceptor, agreed criteria, and a written acceptance record.

## Done when

- The acceptor has used the release build themselves against the agreed
  criteria.
- A written acceptance names the build and the accepted known issues.
- Every blocking finding is fixed and re-accepted.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
