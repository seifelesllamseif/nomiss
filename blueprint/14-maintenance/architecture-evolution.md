---
title: Architecture evolution
version: 1
changeability: hard
when: [team, scale]
ongoing: true
depends_on: [06-architecture/decision-records, 13-growth/scaling, 14-maintenance/technical-debt]
feeds: [06-architecture/decision-records, 14-maintenance/refactoring, 14-maintenance/migration-planning, 13-growth/roadmap]
concerns: [risk]
---

## What breaks

A big-bang rewrite beside the old system leaves two half-systems to maintain,
with every rule written twice and some missed.

## Purpose

The architecture was chosen with what you knew at the start. This step asks
what you would build differently now, and changes it early and in small steps
where it is worth it.

## Guidance

- Revisit the hard-to-change decisions first: data model, auth and
  permissions, tenancy, main providers, service boundaries.
- ==Act on signals, not opinions==: repeating incidents, one module every feature
  touches, a scaling limit (see 13-growth/scaling), cost outgrowing users.
- Record the answer as a decision record, even when you decide not to act.
- Change in steps that each ship and can roll back, old and new side by side,
  with a set point where the old path is removed.
- Change data models by expand and contract.
- Draw boundaries inside one codebase before splitting into services, and
  choose for the team you have.
- Let the first piece you move show what the old system really does, and
  correct the plan from it.

## Risks

- A rewrite that never reaches parity while the old system still needs fixes.
- Change for fashion rather than a real limit.
- Migrations abandoned midway.
- Decision records left describing the old system.

## Deliverables

- A written answer per major decision, decision records, and for any change in
  progress its steps, current step and rollback.

## Done when

- Each hard-to-change decision has been reviewed against what is known now,
  with the conclusion recorded.
- Any change in progress ships in steps that can each roll back, with a
  defined end where the old path is removed.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
