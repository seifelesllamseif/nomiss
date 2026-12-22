---
title: Information architecture
version: 1
changeability: hard
when: [users]
ongoing: false
depends_on: [03-product-definition/functional-requirements, 03-product-definition/personas]
feeds: [05-design/user-flows, 08-implementation/frontend, 08-implementation/deep-links]
concerns: []
---

## What breaks

Shared, saved or printed links stop working when routes are reorganized, and
one concept ends up with different names across the product.

## Purpose

Decide how the product is organized, what things are called and what its
addresses look like before routes multiply; addresses are hard to change once
shared.

## Guidance

- Group by the personas' tasks, not by the database tables.
- Keep a screen map as a tree that matches the routes; for an existing product,
  build it from the routes.
- Make addresses readable, stable and able to carry shareable state; decide
  early where ids and slugs go.
- Decide which screens are public, signed in, or limited to an organization or
  role.
- Use ==one name per concept== across the UI, routes, API and data.
- Leave room in the navigation for features to come.
- If it runs on phones, decide tabs, stacks and modals, and which screens deep
  links and notifications open.

## Risks

- Routes that mirror the database, so one task spans several sections.
- Addresses changed after launch without redirects.
- Two names for one thing in the UI and the code.
- Deep links that need context the link does not carry.

## Deliverables

- A screen map matched to the routes, the address patterns, a short glossary,
  and the split of public, signed-in and role-specific screens.

## Done when

- Every route in the code appears in the map, and every map entry has a route
  or is marked planned.
- Each core concept has one name used in the UI, routes and data model, or the
  differences are written down.
- Any route that has moved has a redirect from the old address.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
