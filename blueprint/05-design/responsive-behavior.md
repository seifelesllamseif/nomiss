---
title: Responsive behavior
version: 2
for: [web, mobile, desktop, game, extension]
when: [users]
changeability: moderate
ongoing: true
depends_on: [05-design/ui-design, 03-product-definition/non-functional-requirements]
feeds: [08-implementation/frontend, 08-implementation/localization, 09-quality/compatibility]
concerns: [accessibility]
---

## What breaks

Screens designed only for wide displays break on small ones, leaving content
and buttons out of reach.

## Purpose

Decide how layouts adapt to each screen size, so the code has a few rules
instead of one-off fixes.

## Guidance

- Write down the supported range from the non-functional requirements:
  narrowest and widest width, and whether tablet and landscape matter.
- Use a few named breakpoints from the theme, and only those.
- For each core screen, say what stacks, collapses, scrolls or moves at each
  breakpoint; ==hidden must mean reachable elsewhere==.
- Design small-screen navigation that works by thumb, keyboard and screen
  reader.
- Give touch targets room, and every hover action a tap and keyboard
  equivalent.
- Check the widths between breakpoints and, if tablets are in the range,
  tablet sizes in both orientations, not only the narrowest and widest.
- Handle real-device details: on-screen keyboards, safe areas, mobile
  viewport height, zoom and text size, right-to-left if required.

## Risks

- Layouts that only work wide: overflowing tables, fixed widths, dialogs taller
  than the screen.
- Content hidden on small screens with no other way to reach it.
- Inputs hidden behind the on-screen keyboard.
- Hover-only menus and tooltips on touch screens.

## Deliverables

- The supported width range and named breakpoints in the theme, each core
  screen's behavior at each breakpoint, and the small-screen navigation.

## Done when

- Every core screen works at the narrowest supported width with no horizontal
  page scrolling, checked on a real phone.
- If tablets are in the range, every core screen works at tablet sizes in
  both orientations, checked on a real tablet.
- Every action available by hover can be reached by tap and keyboard.
- Pages stay usable at the zoom level the accessibility target requires.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
