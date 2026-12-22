---
title: Non-functional requirements
version: 1
changeability: hard
when: [users, critical]
ongoing: true
depends_on: [03-product-definition/personas, 02-discovery/technical-feasibility]
feeds: [06-architecture/technology-selection, 06-architecture/scalability, 06-architecture/security-and-privacy, 05-design/accessibility, 08-implementation/localization, 09-quality/performance-testing, 11-production-operations/availability]
concerns: [accessibility, privacy, security]
---

## What breaks

A quality requirement found after launch, such as where data must live or
which languages to support, can mean reworking every screen or moving hosting.

## Purpose

Say how well the system must work, as measurable targets, because these are
the hardest requirements to add late.

## Guidance

- ==Make each one measurable==, with how it is measured.
- Cover the usual set, writing "not required" where it does not apply:
  languages and scripts, accessibility, performance, availability and
  acceptable data loss, supported devices, privacy and data location,
  security, expected scale.
- Pick realistic scale targets for this product, neither inflated nor absent.
- Note where each target comes from (law, contract, store rule, own choice);
  legal and contract ones cannot be traded away.
- Hand each to the step that enforces it.
- For an existing product, ask rather than guess.

## Risks

- A second language or right-to-left support added after launch.
- Accessibility demanded after the UI is built.
- Data location rules found after the hosting region is chosen.

## Deliverables

- Measurable targets, each with its source and the step or test that
  enforces it.

## Done when

- Languages, accessibility level, performance, availability, supported
  devices, privacy obligations and scale each have a written target or "not
  required".
- Every performance and availability target names how it is measured.
- Each target is linked to the architecture decision or test that checks it.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
