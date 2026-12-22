---
title: Design system
version: 1
changeability: moderate
ongoing: true
for: [web, mobile, desktop, game, extension]
when: [money, client, team]
depends_on: [05-design/ui-design]
feeds: [08-implementation/frontend, 05-design/accessibility, 09-quality/accessibility-testing]
concerns: [accessibility]
---

## What breaks

Each feature builds its own copy of the same component, and focus, keyboard and
edge-case bugs have to be fixed again in every copy.

## Purpose

The shared tokens and components every screen is built from, so consistency
and accessibility are solved once instead of on every page.

## Guidance

- Grow it from real use: make a component when a pattern appears a second
  time.
- Keep components in one place and use them everywhere;
  ==never two versions of one control==.
- Build the hard ones (dialogs, menus, comboboxes, tabs, tooltips) on
  accessible primitives, not from scratch.
- Components read from tokens, offer a few variants, and cover their states;
  avoid a prop for every visual tweak.
- Show every component and state in one catalog, so people find and reuse
  them.
- Keep design files and code in step, or name which one is the source of
  truth.
- If right-to-left or translation is needed, handle it inside the components.

## Risks

- Several slightly different dialogs and dropdowns, none handling focus.
- A system built ahead of need that nobody maintains.
- Local values overriding tokens, so theme changes miss them.
- Design files and code drifting apart.

## Deliverables

- Shared tokens and components in one place, a catalog of their states, and
  accessible primitives behind the hard components.

## Done when

- Every screen uses the shared components for buttons, inputs, dialogs and
  menus, with no one-off copies.
- Every dialog traps focus, closes on escape and returns focus to its trigger.
- Each component in use appears in the catalog with its states.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
