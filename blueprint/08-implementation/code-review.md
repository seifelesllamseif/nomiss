---
title: Code review
version: 1
changeability: easy
when: [users, team]
ongoing: true
depends_on: [07-foundations/branching, 07-foundations/ci-foundations]
feeds: [09-quality/regression-testing, 14-maintenance/technical-debt]
concerns: [security, knowledge-transfer]
---

## What breaks

Without real review, a risky change hides in a large diff and ships because
the checks were green.

## Purpose

Review catches what tests cannot and spreads knowledge of the code. Solo
projects need it too.

## Guidance

- Write down who reviews and what merging needs, and enforce it with branch
  protection. Solo, still open a pull request and read the diff later.
- Leave style, types and tests to CI. Read for auth and ownership on new entry
  points, migrations safe for running code, secrets, swallowed errors, and bug
  fixes without a test.
- Keep pull requests small and about one thing.
- ==Run risky changes== (money, access, migrations), do not only read them.
- Review agent-written code like any other, more closely around access
  control.
- Give sensitive paths a code owner. Do not approve what you do not
  understand.
- Turn shortcuts accepted in review into Tasks or debt notes.
- Ask for proof with the change: the feature running, as a recording, a
  screenshot or a trace.
- Ask two questions apart: does it meet the standards, and is it what was asked
  for.
- Read closest what is hard to undo or reaches many users.

## Risks

- Approvals that only check CI is green.
- Pull requests too large to review.
- Direct pushes to main, or agent changes merged without a human reading them.
- One reviewer for everything.

## Deliverables

- A written review rule, branch protection that enforces it, and a short
  checklist for this project's risky areas.

## Done when

- Main cannot be pushed to directly, and merging needs the agreed review.
- Recent merged pull requests show a review, or a self-review, before merge.
- Sensitive paths have a named owner who is asked to review changes to them.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
