---
title: UX and product design
nodes: [information-architecture, user-flows, wireframes, prototypes, vertical-slice, ui-design, design-system, responsive-behavior, accessibility, usability-testing, design-approval]
---

## Purpose

Design decides what users see and how they move through it, before the routes,
components and API are built to match. Moving a box in a wireframe is free; the
same change after the database and API exist costs a migration. It is also
where accessibility and responsive layout are cheap, because they live in every
component and are expensive to retrofit.

Skipped, the code becomes the design. Each screen is built slightly
differently, the states nobody drew (empty, loading, error) are improvised,
mobile layouts get patched one by one, and screens are rebuilt when someone
finally sees them and disagrees.

## How the nodes fit

- **Structure**: information architecture, user flows.
- **Shape and look**: wireframes, prototypes, UI design. A game proves its
  core loop with a vertical slice.
- **Rules the code applies everywhere**: design system, responsive behavior,
  accessibility.
- **Check and sign off**: usability testing, design approval.

## Feeds back to

Usability testing sends work back to user flows and UI design inside this
phase, and a screen that needs data nobody planned sends work back to product
definition. Later, accessibility testing and localization send work to the
design system, and funnels, activation, onboarding and conversion send it to
user flows when users fail at a step the design made hard.
