---
title: Staged rollout
version: 2
changeability: easy
when: [critical, scale]
ongoing: true
depends_on: [10-deployment/release-pipeline, 10-deployment/rollback, 11-production-operations/error-tracking, 08-implementation/feature-flags]
feeds: [10-deployment/rollback, 11-production-operations/alerting, 11-production-operations/incident-response]
concerns: [risk]
---

## What breaks

A release that goes to everyone at once turns any bug tests missed into an
outage for every user.

## Purpose

Sending a release to a small share first lets real traffic find what tests did
not, while few people are hurt. It only works if someone decides beforehand
what counts as healthy and acts on it.

## Guidance

- Write ==the halt and widen criteria before the release==: which signals, what
  counts as worse, and how long to watch.
- Choose signals users feel: errors, crashes, latency, failed key actions (see
  11-production-operations/service-levels).
- Compare the new share with the old one at the same time, not with
  yesterday.
- Start with a share small enough to absorb a bad release, and widen in steps.
- Decide who halts, and make halting one action; then follow
  10-deployment/rollback.
- Use the host's or store's staged release, or a flag for code paths (see
  08-implementation/feature-flags); keep a share stable per user.
- Keep releases that change data or shared state compatible with the version
  still serving the rest.
- Send configuration, rules and data files through the same stages as code; a
  bad one reaches everyone at once.
- Have whatever reads a generated file check it and keep the last good one.

## Risks

- A share too small, or watched too briefly, to show the problem.
- Criteria made up after the numbers come in.
- A bad version writing data the old version cannot read.

## Deliverables

- Written rollout criteria per kind of release, and the steps to widen and
  halt.

## Done when

- A release has gone out in stages with its criteria written first.
- A halt has been tried and stopped new users getting the release.
- The signals compare new and old versions side by side.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
