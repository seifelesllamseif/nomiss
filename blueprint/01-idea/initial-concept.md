---
title: Initial concept
version: 1
changeability: moderate
ongoing: false
depends_on: [01-idea/problem, 01-idea/value-proposition]
feeds: [01-idea/assumptions, 01-idea/initial-feasibility, 03-product-definition/functional-requirements, 06-architecture/architecture-pattern]
concerns: []
---

## What breaks

A vague concept lets the platform and data model be chosen by accident, and
the build reaches a form the users cannot use.

## Purpose

Give the solution a specific shape in a few sentences, so the commitments it
implies are visible while they are cheap to change.

## Guidance

- Describe it in two sentences: what the user does and what the system does
  for them.
- Name the form (web, mobile, extension, API, plugin, a service with a thin
  tool) and why it fits the users.
- Name what it stores, and whether data is shared between users or per user.
- List ==the hard properties hidden in it==, such as real-time, offline, several
  organisations, money, messages sent for the user, generated content.
- Name what it depends on that you do not control, and pass it to
  feasibility.
- Sketch the main flow in a few steps; if it needs many, it may be two
  products.
- For an existing product, write the concept the code implements and where it
  drifted.

## Risks

- A concept so vague it commits to nothing.
- A hard property found after the data model was built without it.
- A form chosen because it seems expected, not because it fits.

## Deliverables

- The concept, its form, what it stores and for whom, its hard properties,
  dependencies and main flow.

## Done when

- The concept names the form, the main user action and what the system does.
- Shared versus per-user data is decided or listed as an assumption.
- Every external dependency is named and passed to feasibility.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
