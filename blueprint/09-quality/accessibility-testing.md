---
title: Accessibility testing
version: 1
changeability: moderate
when: [users]
ongoing: true
depends_on: [05-design/accessibility, 08-implementation/frontend]
feeds: [08-implementation/frontend, 05-design/design-system]
concerns: [accessibility]
---

## What breaks

A product checked only by automated tools and at default settings fails the
people who use a keyboard, a screen reader or large text.

## Purpose

Check that people using assistive technology and accessibility settings can
actually finish the main flows. Automated tools find only part of the
problems; in some markets accessibility is also a legal requirement.

## Guidance

- Test against the target set in 05-design/accessibility, not a vague
  "accessible".
- Run automated accessibility checks on components and main pages in CI. A
  ==clean result is a floor, not proof==.
- Do a keyboard pass of every main flow: sensible order, visible focus,
  dialogs and menus that take and return focus without trapping it.
- Do a screen reader pass on each supported platform: every control is named,
  and errors are announced, not only shown in colour.
- Check zoom and the largest system text size: text wraps, nothing is cut off
  or overlaps. Check colour is never the only signal, reduced motion is
  respected, and the page language and direction are set.
- Test every custom component on its own; that is where most failures hide.
- Record what was tested and with what, and file each failure against the
  component, not the page.

## Risks

- A green automated score while a main flow cannot be done by keyboard.
- One inaccessible custom component copied into every screen.
- Problems found so late that fixing them touches everything.
- Legal or contract exposure where accessibility is required.

## Deliverables

- Automated checks in CI, a recorded keyboard and screen reader pass, and bugs
  filed per component.

## Done when

- Automated checks run in CI with no unresolved violations on main pages.
- Every main flow has been completed using only a keyboard, and with a screen
  reader on each platform the product supports.
- Main screens stay usable at 200 percent zoom and the largest mobile text
  size.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
