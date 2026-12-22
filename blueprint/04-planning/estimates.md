---
title: Estimates
version: 1
changeability: easy
when: [client, team]
ongoing: true
depends_on: [04-planning/milestones, 04-planning/team, 03-product-definition/functional-requirements, 02-discovery/unknowns]
feeds: [04-planning/budget, 04-planning/delivery-agreement, 03-product-definition/mvp, 13-growth/roadmap]
concerns: [cost, risk]
---

## What breaks

A single-number estimate that leaves out testing, release and fixes becomes a
promise the work cannot keep.

## Purpose

Size the work for each milestone, with its uncertainty, so the budget and any
promise rest on something. 04-planning/milestones gives the units; this step
sizes them.

## Guidance

- Estimate from the milestones and requirements, piece by piece, never as one
  total guessed from the top.
- Give ==a range, not one number==, wider where unknowns remain.
- Include the work people forget: tests, review, deployment, migrations, store
  or platform review, documentation, fixing what testing finds, and, for
  client work, meetings and feedback rounds.
- Size a large unknown with a short spike first (see
  02-discovery/technical-feasibility), then estimate.
- Write what each estimate assumes and who gave it.
- Check the upper end against the budget and the team's real time. If it does
  not fit, cut scope, not quality (see 03-product-definition/mvp).
- Record actual effort against the estimate at each milestone, and use the gap
  for the next ones.

## Risks

- The low end of the range quoted as the plan.
- An estimate kept after the scope it was based on changed.
- Quality cut quietly to meet an estimate nobody revisited.

## Deliverables

- A range and its assumptions for each milestone, and a running record of
  estimate against actual.

## Done when

- Every milestone has a range, its assumptions and who gave it.
- Each forgotten category above is included or marked not needed.
- The upper end fits the budget, or scope was cut and written down.
- The last finished milestone has its actual effort recorded.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
