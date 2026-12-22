---
title: Release checklist
version: 1
changeability: easy
when: [users, team, critical]
ongoing: true
depends_on: [10-deployment/deployables, 10-deployment/rollback, 09-quality/acceptance-testing]
feeds: [10-deployment/launch-approval]
concerns: [risk]
---

## What breaks

Releases fail through something everyone knew about and nobody did, found by
users instead of a check.

## Purpose

The checklist is the memory of past bad releases. The map holds most of it, so
the checklist is mainly reading the map at the right moment.

## Guidance

- Run `nomiss check` before a release; every missed or behind step is done or
  deferred with a reason in its Decision.
- Keep a short per-release list of what the map cannot know: new variables or
  secrets, migrations and their order, provider settings, store declarations.
- ==Smoke test production after the deploy== through the main flow, including a
  real low-value payment if money is involved, then watch errors and metrics.
- On a first launch, remove development leftovers: test modes, test accounts,
  seed data, indexing blocks, and check production senders and consent.
- Move anything a machine can check into the pipeline.
- Keep the list in the repo, short, and add the item each bad release would have
  needed.

## Risks

- A checklist in one person's head or a document nobody opens.
- Items ticked from memory instead of checked.
- A list so long it is skipped under pressure.

## Deliverables

- `nomiss check` run before each release with every missed step resolved or
  deferred, a short per-release list in the repo, and a post-deploy smoke test.

## Done when

- The last release ran `nomiss check` with nothing missed and no unexplained
  deferral.
- The post-deploy smoke test passed in production for the last release.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
