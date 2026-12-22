---
title: Acceptance criteria
version: 2
changeability: easy
when: [client, team]
ongoing: true
depends_on: [03-product-definition/user-stories, 03-product-definition/functional-requirements, 03-product-definition/non-functional-requirements]
feeds: [09-quality/acceptance-testing, 09-quality/e2e-testing, 09-quality/functional-testing]
concerns: []
---

## What breaks

Without written criteria, "done" means the developer stopped, and the cases
nobody wrote down ship broken.

## Purpose

Say when a feature is finished in terms anyone can check, and that become
tests almost word for word.

## Guidance

- Write them before building, on the story or issue.
- Make each observable: given a state, when the user acts, then a specific
  result.
- Cover ==more than the happy path==: invalid input, empty states, other roles,
  failed network, a second attempt.
- Include the non-functional targets that apply to the feature.
- Where a criterion is measured rather than passed or failed, set two bars: the
  level below which it cannot launch, and the level past which more work is
  not worth it. Launch only when every launch bar is met, not when most are.
- Keep one shared definition of done so stories do not repeat it.
- Turn the important criteria into automated tests; hand checks stop being
  done.
- For an existing product, the end-to-end tests and QA notes are the criteria
  really enforced.

## Risks

- Criteria so vague any result passes.
- Only the happy path specified.
- A launch decided by how much passes overall, while one criterion that
  should block it still fails.
- Criteria not linked to tests, so they quietly break later.

## Deliverables

- Criteria on every story being built, a shared definition of done, and
  automated tests for the core flows.

## Done when

- Every story in progress has checkable criteria, including at least one
  unhappy path.
- The core flows' criteria each map to an automated test.
- Every measured criterion has a launch bar and a level past which more work
  is not worth it, and each launch bar is met before launch.
- Reviews check the definition of done, visibly in the pull request or review
  notes.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
