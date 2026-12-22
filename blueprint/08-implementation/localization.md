---
title: Localization
version: 1
changeability: moderate
when: [public]
ongoing: true
depends_on: [03-product-definition/non-functional-requirements, 05-design/responsive-behavior, 08-implementation/frontend]
feeds: [09-quality/compatibility, 05-design/design-system]
concerns: [accessibility]
---

## What breaks

Text outside the translation system, and layouts and formats built for one
language, reach other locales untranslated or broken.

## Purpose

Localization is translation plus direction, formats and text length. Early it
is a habit; late it touches every screen.

## Guidance

- Decide the locales, the default, and how a user's locale is chosen.
- Route every user-facing string through translation keys, including errors,
  emails, notifications and ==text the server generates==.
- Keep UI strings in the repo, and translate content where it is edited.
- If a locale reads right to left, set direction and language on the document
  and use logical layout properties. Flip directional icons only.
- Format dates, numbers, currencies and plurals with the platform's locale
  tools.
- Catch missing translations automatically, and check each locale's layout
  with long and mixed-direction text.

## Risks

- Hardcoded strings found one by one by users.
- A half-flipped right-to-left layout.
- Dates and prices formatted one way in every locale.
- Translations falling behind new features.

## Deliverables

- A translation setup with a missing-key check, locale-aware formatting,
  right-to-left support if needed, and a written split between UI strings and
  content.

## Done when

- Every main screen has been checked in every locale, right to left included,
  with no untranslated text and no broken layout.
- CI fails on a missing translation key.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
