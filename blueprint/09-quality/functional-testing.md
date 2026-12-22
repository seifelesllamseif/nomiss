---
title: Functional testing
version: 1
changeability: easy
when: [money, client, team]
ongoing: true
depends_on: [03-product-definition/functional-requirements, 03-product-definition/acceptance-criteria]
feeds: [09-quality/bug-triage, 09-quality/acceptance-testing, 09-quality/e2e-testing]
concerns: []
---

## What breaks

Without a written test pass per feature and role, "tested" means one person
clicked the happy path, and the same corners break for users every release.

## Purpose

Check feature by feature that the product does what the requirements say. A
written manual pass before each release covers what automation does not.

## Guidance

- Write the script from the functional requirements: feature, steps,
  expected result. Keep it short enough to run every release.
- Test the release build against a production-like environment, not a
  development build.
- Cover ==what automation usually misses==: messages actually arriving, payments
  end to end in test mode, permission prompts, uploads, exports, real
  devices.
- Test each role, and users with no data and with a lot of it.
- Test the unhappy paths: bad input, expired session, lost connection, going
  back, a second tab.
- Record each pass: who, which build, what passed, linked bugs
  (09-quality/bug-triage). Update the script with each feature change.
- Move stable checks that repeat every release into end-to-end tests.

## Risks

- Only the happy path tested.
- The development build tested, so release-only failures reach users.
- A script that describes the product as it used to be.
- Bugs reported in chat and forgotten.

## Deliverables

- A written test script per feature and role, and a record of each pass.

## Done when

- The script covers every functional requirement marked done.
- The last release has a recorded pass on its release build, with every
  failure linked to a bug.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
