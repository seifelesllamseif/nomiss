---
title: Extension permissions
version: 1
changeability: moderate
ongoing: true
for: [extension]
when: [users]
depends_on: [03-product-definition/scope-boundaries, 06-architecture/system-design, 06-architecture/personal-data]
feeds: [10-deployment/app-store, 10-deployment/legal-pages, 09-quality/security-testing, 06-architecture/personal-data]
concerns: [security, privacy]
---

## What breaks

An extension that asks for more than it needs gets rejected in review,
distrusted by users, and opens every page they use if it is compromised.

## Purpose

An extension runs inside the user's browser or editor, and its store reviews
what it may touch. Ask only for what its single purpose needs, and make the
declared data use match the code.

## Guidance

- State the extension's single purpose in one sentence; every permission
  serves it.
- Ask for ==the fewest permissions==, scoped to the narrowest sites or files,
  and request optional ones when the feature is first used.
- Justify each permission in plain words, for the store review and for users.
- Ship all code in the package; never load or evaluate code from elsewhere.
- Declare what data is collected, why and where it goes, and keep the code
  matching the declaration.
- Treat page and workspace content as untrusted; never insert it as markup or
  run it as code.
- Recheck permissions when a feature or dependency is added; a new permission
  can disable the extension for existing users until they accept it.

## Risks

- A rejection or removal over a permission nobody can justify.
- A broad permission that turns a compromise into access to every site.
- A data declaration that drifts from what the code sends.

## Deliverables

- A single-purpose statement, each permission with its reason, and a data use
  declaration that matches the code.

## Done when

- Removing any one permission breaks a feature that needs it.
- The package loads no code from outside itself.
- Every network request the extension makes matches the declared data use.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
