---
title: Milestones
version: 1
changeability: easy
when: [client, team]
ongoing: true
depends_on: [03-product-definition/mvp, 03-product-definition/prioritization, 03-product-definition/acceptance-criteria, 02-discovery/risks]
feeds: [04-planning/estimates, 04-planning/delivery-agreement, 10-deployment/launch-approval, 13-growth/roadmap]
concerns: [risk]
---

## What breaks

Milestones measured in finished layers hide that nothing works end to end until
the very last one.

## Purpose

Split the path to launch into a few checkpoints, each a working result someone
can try. 03-product-definition/mvp says what launches; this step says in what
order it gets there.

## Guidance

- Keep the list short. ==Each milestone is something someone can try==, not a
  document or a finished layer.
- Put the riskiest part first, from 02-discovery/risks, so a bad answer comes
  while it is still cheap.
- Give each milestone done criteria taken from the acceptance criteria.
- Mark which milestones are decision points, what can be decided there
  (continue, change, stop), and who decides.
- Keep production basics inside the milestones, not after the last one:
  deploys, error tracking and backups arrive with the first real users.
- Note which milestones wait on something outside the team (see
  04-planning/dependencies).
- For client work, milestones are where review, acceptance and payment attach
  (see 04-planning/delivery-agreement).
- When one slips, re-plan the rest instead of squeezing it.

## Risks

- A first milestone that proves only the easy part.
- Milestones with no done criteria, so each one is finished when someone says
  so.
- Production work left for a final milestone that never gets the time.

## Deliverables

- An ordered list of milestones, each with what can be shown, its done
  criteria, and whether it is a decision point.

## Done when

- Every job in the MVP belongs to a milestone.
- Each milestone has done criteria a person can check on a running build.
- The first milestone tests the riskiest assumption.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
