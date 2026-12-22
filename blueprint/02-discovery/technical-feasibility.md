---
title: Technical feasibility
version: 1
changeability: moderate
when: [users, money, critical]
ongoing: false
depends_on: [01-idea/initial-feasibility, 01-idea/assumptions]
feeds: [02-discovery/risks, 06-architecture/technology-selection, 06-architecture/integrations, 06-architecture/decision-records]
concerns: [risk, cost]
---

## What breaks

A risky part tried only in easy conditions fails in production, after the
architecture was built around it.

## Purpose

Try the riskiest uncertain parts for real before the architecture is fixed.

## Guidance

- Rank the uncertain parts by how much fails if they fail; try the top one
  first.
- Keep each spike to one question, and decide beforehand what counts as
  "works".
- ==Use real conditions==: the real provider account, real data shapes and sizes,
  the real device. Sandboxes and toy data hide limits.
- Measure what the architecture will depend on (latency, limits, errors,
  cost, accuracy) and check failure behaviour, not only success.
- Record the findings where architecture work will read them; throw the spike
  code away.
- If a spike fails, change the concept or scope now.

## Risks

- Spiking the easy part and calling it feasible.
- Testing in a sandbox or with tiny data.
- Spike code extended into the product.

## Deliverables

- Ranked uncertainties, and for each one tried: the question, result,
  numbers and what changed.

## Done when

- The riskiest technical part was tried before the architecture was chosen.
- Each spike recorded latency, limits, cost or accuracy where they matter.
- Every uncertainty is proven, changed in scope, or carried into the risks
  list.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
