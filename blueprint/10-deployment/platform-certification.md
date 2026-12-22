---
title: Platform certification
version: 1
changeability: moderate
ongoing: true
for: [game]
when: [public]
depends_on: [10-deployment/accounts-and-access, 10-deployment/release-pipeline, 10-deployment/app-versioning]
feeds: [10-deployment/release-checklist, 10-deployment/launch-approval, 08-implementation/localization, 05-design/accessibility]
concerns: [risk, cost]
---

## What breaks

Platform requirements met for the first time at submission fail certification
and push the release date past what was announced.

## Purpose

On platforms whose holders test every build against their own requirements,
the holder decides when the game can ship, and every patch goes through it
again. `n/a` when no platform the game ships on certifies builds.

## Guidance

- Get ==each platform's requirement list early== and read it before the systems
  it covers are built: saving, accounts, network loss, errors, suspend and resume.
- Give each requirement an owner and a way to check it, and test against the list
  before every submission.
- Lock features, then content, before submitting; a change after submission
  means another submission.
- Plan for a failed submission and a resubmission, and for a day-one patch that
  must itself pass.
- Get the age rating for each market before it is needed, and resubmit when
  content changes it.
- Keep a log of each submission: the build, what failed, the fix and the reply.

## Risks

- A failed submission on a date the launch depends on.
- A late feature or content change that invalidates a passed build.
- A day-one patch that fails and leaves players on the disc or launch build.

## Deliverables

- A requirement list per platform with an owner and check for each, a
  submission log, and an age rating per market.

## Done when

- Every requirement on each platform's list has an owner and a recorded check.
- A build has passed certification on each platform, with room left for a
  resubmission before release.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
