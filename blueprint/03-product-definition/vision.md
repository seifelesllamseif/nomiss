---
title: Vision
version: 1
changeability: moderate
when: [money, team]
ongoing: false
depends_on: [01-idea/problem, 01-idea/value-proposition, 02-discovery/user-needs]
feeds: [03-product-definition/mvp, 03-product-definition/scope-boundaries, 06-architecture/technology-selection]
concerns: []
---

## What breaks

Without a stated direction, early technical bets are made by accident, and a
likely future has to be retrofitted through every table and query.

## Purpose

What the product becomes if it works, short enough to repeat, so early
choices that bet on the future are made on purpose.

## Guidance

- Write it in a few sentences: who it serves, what it lets them do, and what
  working well looks like.
- Keep it ==separate from the first version==.
- List its technical consequences (tenancy, platforms, languages, public
  APIs, offline, regulated data) as questions for 06-architecture.
- Mark each consequence likely or only possible; prepare for the likely ones,
  not every possible one.
- Put it where the code lives: the README or the project map.
- Revisit it when discovery or real use contradicts it.

## Risks

- A vision so vague it rules nothing out.
- The vision becoming the first-release scope.
- Ignoring a likely direction, or abstracting for one that never comes.

## Deliverables

- A short vision in the README or project map, and its technical
  consequences marked likely or possible.

## Done when

- Anyone on the project can say in a sentence or two what the product is for
  and who it serves, and it matches the written version.
- Each likely technical consequence has been raised in an architecture
  decision, even if the decision is to defer.
- The first-release scope is written separately from the vision.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
