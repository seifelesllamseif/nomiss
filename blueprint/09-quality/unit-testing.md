---
title: Unit testing
version: 1
changeability: easy
ongoing: true
depends_on: [07-foundations/ci-foundations, 07-foundations/tooling, 08-implementation/backend]
feeds: [09-quality/regression-testing, 08-implementation/backend]
concerns: []
---

## What breaks

Untested logic with branches and edge cases breaks on an input nobody thought
to try.

## Purpose

Unit tests check small pieces of logic on their own, fast enough to run on
every change. Their value is in logic with branches and edge cases, not line
coverage.

## Guidance

- Test ==where a mistake costs something==: money, access, dates and time zones,
  state changes, parsing and validation. Skip trivial wiring.
- Test behavior, not implementation, and mock as little as possible. Move
  logic that needs many mocks into plain functions.
- Write the edge cases on purpose: empty, zero, negative, huge, missing,
  duplicate, unusual text, calendar boundaries.
- Keep tests deterministic: fixed clock, seeded randomness, no network, no
  shared state.
- Run them in CI on every pull request, block the merge on failure, and check
  the script really fails (07-foundations/ci-foundations).
- Break the code briefly to see each new test fail.
- Use coverage to find untested risky code, not as a target.
- Take each expected value from outside the code: the spec, or an example
  worked out by hand.
- When a test fails only sometimes, look for a real bug in the code before
  calling the test flaky.

## Risks

- Tests that pass whatever the code does.
- Flaky tests that train everyone to rerun.
- A suite not run in CI, or run with failures ignored.
- Chasing coverage with tests of code that cannot break.

## Deliverables

- Unit tests for the risky logic, run by CI on every pull request and
  blocking on failure.

## Done when

- The risky logic named above has tests, including its edge cases.
- CI runs the unit tests on every pull request, and a deliberately broken
  test blocks the merge.
- The suite passes the same way on repeated runs.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
