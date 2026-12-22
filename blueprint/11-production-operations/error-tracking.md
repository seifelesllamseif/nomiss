---
title: Error tracking
version: 2
required_from: 10
changeability: easy
key: true
when: [users, money, critical]
ongoing: true
depends_on: [08-implementation/error-handling, 10-deployment/release-pipeline, 10-deployment/deployables]
feeds: [08-implementation/error-handling, 09-quality/regression-testing]
concerns: [privacy, security]
---

## What breaks

Errors in a runtime nobody tracks are never reported: users hit them, give up
or work around them, and nobody is told.

## Purpose

Catch every exception with enough context to fix it, grouped, and tied to the
release that introduced it.

## Guidance

- Capture errors from every deployable on the list, client included, in one
  tool or linked projects; check the money paths by hand.
- If it runs on phones, add crash and freeze reporting and watch the stores' own
  quality signals.
- Upload source maps and symbols for every build and update, and tag events
  with release, environment and app version where there is one.
- Attach the user id (not personal details) and request id.
- ==Capture failures that are not exceptions==: failed provider calls, auth
  failures, failed webhooks, constraint violations.
- Scrub personal data before sending, and filter expected errors at the source.
- Give every new issue an owner and an outcome: fix, ignore with a reason, or
  watch.

## Risks

- Personal data in error payloads.
- Expected errors drowning real ones.
- Sampling or quota limits dropping errors during the spike you needed.

## Deliverables

- Error tracking on every deployable, crash reporting for apps, release tags
  with source maps and symbols, and a triage rule.

## Done when

- A deliberately thrown error in production shows up with a readable stack trace,
  the release sha and the user id.
- A test error from every deployable, including functions, workers and the
  mobile app, has shown up.
- There are no untriaged issues older than the last release.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
