---
title: Early access
version: 1
changeability: easy
when: [public]
ongoing: false
depends_on: [10-deployment/release-pipeline, 08-implementation/feature-flags, 12-analytics-feedback/event-tracking]
feeds: [10-deployment/launch-approval, 12-analytics-feedback/user-feedback]
concerns: [risk, privacy]
---

## What breaks

A product that goes public without real users first meets its confusing flows
and missing pieces in front of everyone at once.

## Purpose

A small group using the real product before launch shows what tests and the
team could not: where people get stuck, what they expected, what they never
use. The point is to learn, not only to limit harm.

## Guidance

- Write down what the group must teach you before inviting anyone.
- Choose people who match the target audience, not only friends or
  colleagues, and include some who will not be polite.
- Invite them in a way you can control and revoke: an invite list, a flag, a
  separate build. Say plainly that it is early.
- Give them one obvious way to report a problem from inside the product, and
  answer every report.
- Measure the signals launch will use: activation, the key action, errors,
  where people drop off.
- Write ==exit criteria to go wide== before it starts: what must be fixed, and
  which numbers must hold.
- Tell the group what changed because of them, and what happens to their data
  and access at launch.
- Treat their data as real user data from the start.

## Risks

- A group of friends who say it works, so nothing is learned.
- Feedback collected and never read or answered.
- An early access with no end, because nobody wrote what ends it.
- Early users wiped or locked out at launch without warning.

## Deliverables

- A written goal and exit criteria, the invite list and how it was chosen, a
  reporting path, the measured signals, and a record of what changed.

## Done when

- The group used the real product in production, and was chosen against the
  target audience.
- Every report was answered and is fixed, planned or declined.
- The exit criteria were checked and the result went to launch approval.
- The group was told what changed and what launch means for them.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
