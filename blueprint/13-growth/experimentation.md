---
title: Experimentation and feature flags
version: 2
changeability: easy
when: [scale]
ongoing: true
depends_on: [12-analytics-feedback/event-tracking, 07-foundations/environments]
feeds: [13-growth/iteration, 14-maintenance/technical-debt]
concerns: [privacy, risk]
---

## What breaks

A flag with an unsafe default, or a variant that changes between visits, turns
a careful rollout into an outage or a wrong conclusion.

## Purpose

Flags separate deploying from turning on, so a change can reach a few users
and be switched off without a deploy. Experiments use them to judge changes
with data.

## Guidance

- Use one flag system; give each flag an owner, a purpose and a removal
  condition, and delete finished ones.
- Give every flag ==a safe default in code== for when the flag source is
  unreachable.
- Assign variants by a stable id, and decide how anonymous visitors carry over
  at signup.
- Evaluate on the server where you can, so unreleased code is not exposed and
  nothing flashes.
- Log exposure when the variant is seen; decide the metric and sample size
  before starting. Before reading results, check the split matches the plan.
- Test both sides of each flag, and keep shared caches from serving one variant
  to everyone.
- Load flag and experiment tools under the consent rules (see
  06-architecture/personal-data).

## Risks

- Flags never removed, until nobody knows which combinations work.
- Too little traffic giving confident wrong answers.
- A split skewed by a bug, read as a real result.
- A kill switch never tried that does not stop the feature.
- Unreleased features readable in client code or responses.

## Deliverables

- One flag system with safe defaults, a list of live flags, exposure events and
  a decision rule per experiment.

## Done when

- Turning a flag off in production changes behaviour without a deploy, and has
  been tried.
- Every live flag has an owner and removal condition, and no finished
  experiment's flag remains.
- A user sees the same variant across sessions and devices.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
