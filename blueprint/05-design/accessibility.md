---
title: Accessibility
version: 1
changeability: hard
key: true
when: [users]
ongoing: true
depends_on: [03-product-definition/non-functional-requirements, 05-design/ui-design, 05-design/design-system]
feeds: [08-implementation/frontend, 08-implementation/localization, 09-quality/accessibility-testing]
concerns: [accessibility]
---

## What breaks

People who use a keyboard, a screen reader or magnification cannot finish core
tasks, and fixing it later means touching every component.

## Purpose

Make the product usable without a mouse, without sight, and with reduced
vision, hearing or motor control. It is often a legal or contract requirement,
and cheap only when designed in.

## Guidance

- Set the target level from the non-functional requirements and write it in
  the project map.
- Use native semantic elements first; add accessibility attributes only for
  the gaps, since wrong ones are worse than none.
- Make everything ==work by keyboard alone==: visible focus, logical order, no
  traps, dialogs that take focus and return it.
- Meet contrast, and never use color as the only signal.
- Name meaningful images and icon-only controls; let decorative ones be skipped.
- Announce form errors and tie them to their field; keep the input on error.
- Set the language and text direction, respect reduced motion, text size and
  zoom, and on native apps use the platform's accessibility tools.

## Risks

- Clickable elements that are not real controls, unusable by keyboard and
  screen reader.
- Custom dialogs and dropdowns without focus management.
- Focus outlines removed for looks.
- Trusting an automated scan, which misses most problems.

## Deliverables

- The target level written down, components that meet it, and a short manual
  keyboard and screen reader check list.

## Done when

- Every core flow can be completed by keyboard alone, with focus always
  visible.
- An automated scan shows no serious issues on the core pages.
- A screen reader pass through the main flow announces every control with a
  sensible name and role.
- Language and direction are correct on every page and change with the
  language.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
