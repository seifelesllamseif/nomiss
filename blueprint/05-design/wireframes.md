---
title: Wireframes
version: 1
changeability: easy
ongoing: false
for: [web, mobile, desktop, game, extension]
when: [client, team]
depends_on: [05-design/user-flows, 05-design/information-architecture]
feeds: [05-design/prototypes, 05-design/ui-design, 06-architecture/api-contracts]
concerns: []
---

## What breaks

Screens built from an idealized sketch fail with real amounts of data and
improvise their empty, loading and error states.

## Purpose

Rough layouts of each screen find missing data and shared components while
changing them still costs nothing.

## Guidance

- Wireframe the screens in the core flows at low fidelity, so feedback is about
  structure.
- ==Draw every state==: empty, loading, error, partial, too much data at real
  volume, no permission.
- Note what data each screen shows and where it comes from.
- Mark what repeats across screens as candidates for shared components.
- If it will be used on phones, sketch the narrow screen too.
- If there were no wireframes, record that and why.

## Risks

- Only the ideal filled-in screen drawn, so other states are invented in code.
- Going straight to polish, so feedback is about colors.
- Screens that need data the backend does not have, found after the API is
  built.

## Deliverables

- Low-fidelity wireframes for the core screens with their states, linked from
  the project map, or a recorded decision that there were none.

## Done when

- Each screen in the core flows has a wireframe that shows its empty, loading
  and error states.
- The data each screen needs is noted and exists in the planned data model or
  API.
- The link to the wireframes, or the reason there are none, is in the project
  map.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
