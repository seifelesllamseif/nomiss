---
title: Refactoring
version: 1
changeability: easy
when: [users, money, team, critical]
ongoing: true
depends_on: [14-maintenance/technical-debt, 09-quality/regression-testing]
feeds: [14-maintenance/technical-debt, 09-quality/unit-testing]
concerns: [knowledge-transfer, risk]
---

## What breaks

A restructure without tests pinning current behaviour, mixed with a feature,
silently drops an odd case the old code handled.

## Purpose

Refactoring changes the structure of the code everyone avoids without changing
what it does, so the next change there is ordinary.

## Guidance

- Find the avoided area from the team and the data: most-changed, most-bugged,
  most-nested code.
- ==Pin current behaviour with tests==, odd cases included, before changing
  structure.
- Keep refactors apart from behaviour changes, in small steps that each pass
  and could ship.
- Refactor where you are about to build.
- Delete dead code once it is confirmed unused.
- Judge the result by whether the next change there was faster and safer.
- Before rewriting a whole system, list what the current one already handles,
  odd cases included; a rewrite starts with none of it.

## Risks

- A behaviour change the tests did not cover, found in production.
- Refactor and feature in one unreviewable change.
- Money, permission or deletion code refactored without tests.
- A refactor abandoned halfway, two patterns side by side.

## Deliverables

- The avoided area named with pinning tests, refactors shipped separately, and
  14-maintenance/technical-debt items updated.

## Done when

- The avoided area is named, with tests covering its current behaviour.
- The last refactor shipped with no behaviour change, confirmed by those tests.
- No refactor is left halfway with two patterns in use.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
