---
title: Error tracking
version: 2
changeability: easy
ongoing: true
depends_on: [08-implementation/error-handling, 10-deployment/release-pipeline, 10-deployment/deployables]
feeds: [08-implementation/error-handling, 09-quality/regression-testing]
concerns: [privacy, security]
---

## Purpose

Most production errors are never reported by users: they hit the error, shrug
and leave. Error tracking catches every exception with enough context to fix
it, groups duplicates, and tells you which release introduced it.

## Guidance

- Capture every runtime, not just frontend and backend: browser exceptions
  (including unhandled promise rejections), servers, edge functions, workers,
  cron jobs and the mobile app. Walk the deployables list; each one is either
  reporting or a blind spot. Same tool, so one user's broken session reads as
  one story.
- Check the money paths by hand: checkout, payment webhooks, refunds. They often
  run in a separately deployed function that was never wired up.
- A mobile app needs crash reporting, not just exceptions: native crashes,
  freezes (ANRs on Android), and the crash-free rate. Also watch the store's own
  vitals (Play Console, App Store Connect), which the store uses to rank you.
  Upload JavaScript (Hermes) source maps and native symbols for every build and
  every over-the-air update, or the stack traces are unreadable. Tag events with
  app version, build number and update id.
- Tag every event with release (commit sha) and environment. Upload source maps
  so frontend stack traces point at real code. Without release tags, "did the
  last deploy cause this" cannot be answered.
- Attach the user id (not email) and request id, so an error links to the logs.
- Capture the failures that are not exceptions: failed calls to providers,
  authentication and authorization failures, failed webhooks, database
  constraint violations. Decide which are errors and which are expected.
- Every new issue gets an owner and one of: fix, ignore with a reason, or watch.
  An inbox of 400 untriaged issues is the same as no error tracking.

## Risks

- Personal data in error payloads: form contents, request bodies, local state.
  Scrub before sending, and check the tool's default scrubbing.
- Expected errors (404s, validation failures, user cancellations) drowning real
  ones. Filter them at the source.
- Sampling or quota limits silently dropping errors during exactly the spike you
  needed to see.

## Deliverables

- Error tracking on every deployable in the list, one project or linked
  projects.
- For a mobile app: crash reporting, symbols uploaded per build and update.
- Release and environment tags, source maps uploaded on deploy.
- A triage rule: who looks at new issues and what the three outcomes are.

## Done when

- A deliberately thrown error in production shows up with a readable stack trace,
  the release sha and the user id.
- A test error from every deployable, including functions, workers and the
  mobile app, has shown up.
- There are no untriaged issues older than the last release.

## From experience

<!-- Your own incidents and near misses, first person. Agents never write here. -->
