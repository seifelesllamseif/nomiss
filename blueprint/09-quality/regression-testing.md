---
title: Regression testing
version: 1
changeability: easy
when: [users, critical]
ongoing: true
depends_on: [09-quality/unit-testing, 09-quality/integration-testing, 09-quality/e2e-testing]
feeds: [10-deployment/release-pipeline, 09-quality/bug-triage]
concerns: [risk]
---

## What breaks

Bugs fixed without a test come back on the next change, and nobody notices
until users do.

## Purpose

Make sure every fixed bug stays fixed, and a change in one place does not break
another.

## Guidance

- Ship every bug fix with ==a test that fails without the fix==. Watch it fail
  first.
- Put the test at the lowest level that reproduces the bug.
- Turn production errors (11-production-operations/error-tracking) and user
  reports into tests; they already got past you once.
- Run the full suite on every pull request and block the merge on failure.
- Before each release, rerun manual checks for what changed and what broke
  before.
- Treat dependency and framework upgrades as risky changes that get a manual
  look at the main flows.
- Label regressions so repeat areas show, and treat flaky tests as bugs.

## Risks

- Fixes merged without a test.
- A test that passes even without the fix.
- Failures overridden once, then every time.
- Upgrades merged on a green build that never ran the changed code.

## Deliverables

- A written rule that a bug fix needs a test, the full suite blocking on every
  pull request, and a regression label.

## Done when

- Recent bug fixes each include a test that fails without the fix.
- Main cannot be merged into with a failing suite.
- The release checks name the areas changed in this release.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
