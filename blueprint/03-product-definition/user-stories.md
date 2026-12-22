---
title: User stories
version: 1
changeability: easy
when: [client, team]
ongoing: true
depends_on: [03-product-definition/personas, 03-product-definition/functional-requirements]
feeds: [03-product-definition/acceptance-criteria, 03-product-definition/prioritization, 05-design/user-flows]
concerns: []
---

## What breaks

A story without its reason gets built to the letter and misses what the user
actually needed.

## Purpose

One requirement from the user's side: who, what and why. The why tells the
builder which shortcuts and edge cases matter.

## Guidance

- Use "As a persona, I want an action, so that an outcome", with a persona
  from the list.
- Keep each small enough to build, review and test alone; split by
  ==user-visible slice, not by layer==.
- Attach acceptance criteria before it is started.
- Write unhappy paths as their own stories or criteria.
- Link each story to its requirement, and each pull request to its story.
- For a small project, keep stories in the issue tracker, not a copy in the
  repo, and link the tracker from the project map.

## Risks

- Stories that are really tasks, with no user outcome.
- Huge stories that merge as one risky change.
- Closed stories with no links to code.

## Deliverables

- Stories in the tracker with persona, reason and criteria, linked from the
  project map.

## Done when

- Every story about to be built names a real persona and has acceptance
  criteria.
- Every merged feature pull request links to a story or issue.
- No in-progress story is too large to review as a whole.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
