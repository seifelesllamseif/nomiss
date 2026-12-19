---
title: Localization
version: 1
changeability: moderate
ongoing: true
depends_on: [03-product-definition/non-functional-requirements, 05-design/responsive-behavior, 08-implementation/frontend]
feeds: [09-quality/compatibility, 05-design/design-system]
concerns: [accessibility]
---

## Purpose

Supporting another language is more than translating strings. Arabic and
Hebrew read right to left, so the whole layout flips. Dates, numbers and
currencies are written differently. German words run long and break buttons.
Done late, localization means touching every screen; done early, it is mostly
a habit.

## Guidance

- Decide the locales and the default, and how a user's locale is chosen:
  account setting, browser or device language, or the URL.
- No user-facing text in components. Every string goes through the
  translation system with a key, including errors, emails, push text and
  page titles.
- Keep UI strings (buttons, labels, messages) apart from content (articles,
  course text, product descriptions). UI strings live in the repo; content is
  translated where it is edited, usually a CMS or the database, per locale.
- For right-to-left locales, set `dir="rtl"` and `lang` on the document, and
  use logical CSS properties (`margin-inline-start`, not `margin-left`) or the
  framework's RTL support, so layouts flip by themselves. Icons that show
  direction (arrows, back buttons) flip too; logos and media controls do not.
- Format dates, numbers, currencies and plurals with the platform's locale
  tools (`Intl` in JavaScript), never by hand.
- Find untranslated strings automatically: a missing-key check in CI, or a
  pseudo-locale that makes untranslated text stand out.
- Test each locale's layout, not just the default: long strings, RTL, and
  mixed text such as an English product name inside an Arabic sentence.

## Risks

- Hardcoded strings scattered through components, found one by one by users.
- An RTL layout that is half flipped: text right to left, but padding,
  icons and navigation still left to right.
- Dates and prices formatted the English way in every locale.
- Translations falling behind new features, so new screens ship half in the
  default language.

## Deliverables

- A translation setup with every locale's strings, and a missing-key check.
- Locale-aware formatting for dates, numbers and currencies.
- RTL support, if any locale needs it.
- A written split between UI strings and translated content.

## Done when

- Every main screen has been checked in every locale, including RTL, with no
  untranslated text and no broken layout.
- CI fails on a missing translation key.

## From experience

<!-- Your own incidents and near misses, first person. Agents never write here. -->
