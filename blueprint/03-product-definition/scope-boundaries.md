---
title: Scope boundaries
version: 1
changeability: easy
ongoing: true
depends_on: [03-product-definition/mvp, 03-product-definition/prioritization]
feeds: [06-architecture/system-design, 12-analytics-feedback/feature-requests, 13-growth/roadmap]
concerns: [risk]
---

## What breaks

With nothing written that says no, small requests pile up one at a time and
the release keeps slipping.

## Purpose

Say in writing what this version will not do, which also tells engineers what
not to design for.

## Guidance

- Write a "not in v1" list of what people are likely to assume or ask for.
- Give each a reason and, where useful, what would bring it back.
- For each, decide whether the architecture keeps room for it, and write
  which.
- Include the system's edges: regions, currencies, devices, file types and
  sizes, data you will not store.
- Check new requests against the list. ==Adding means saying what moves out==;
  cutting a request goes on the list with who asked and why, never dropped
  quietly.
- For client work, keep the list shared and current; it is what you point to
  when a change arrives.

## Risks

- No list, so every small request gets built.
- Excluded features half built anyway.
- Boundaries architecture never heard about.
- A list never revisited after the reason for a cut is gone.

## Deliverables

- A "not in v1" list with a reason for each, and whether the architecture
  keeps room for it.

## Done when

- The list exists and is linked from the project map.
- Every item the architecture is preparing for, or explicitly not preparing
  for, is noted.
- Each feature added since the list was written either appears in scope or
  was added with the list updated.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
