---
title: Background jobs
version: 1
needs: [backend, accounts, payments, user-content, webhooks]
changeability: moderate
ongoing: true
depends_on: [06-architecture/system-design, 06-architecture/infrastructure, 07-foundations/migrations]
feeds: [11-production-operations/background-jobs, 10-deployment/deployables]
concerns: [risk]
---

## What breaks

Jobs nobody listed run twice, run in the wrong environment, or stop without
anyone noticing.

## Purpose

Slow, retryable and scheduled work runs outside the request, often from
several places, and fails where nobody looks. This step builds jobs;
11-production-operations/background-jobs watches them.

## Guidance

- Keep one list of every job: what it does, its trigger, where it is
  registered, which environments run it. Check every place a schedule can
  live, including the database.
- Register schedules in code or migrations, with targets read from each
  environment, never a hardcoded production address.
- Fail with an error when required config or a secret is missing, never skip
  quietly.
- Make every job ==safe to run twice==. Pass ids and read the current state when
  it runs.
- Retry with backoff, and leave a visible failed state after the last attempt.
- Prevent overlapping runs, and chunk work to fit the platform's time limit.
- Make each job runnable by hand.
- When several jobs change the same record, keep their order, or make sure a
  late one cannot overwrite a newer change.

## Risks

- A job made by hand in a dashboard that no environment or teammate knows of.
- A schedule that skips silently when a secret is missing.
- Staging calling production through a hardcoded address.
- Duplicate emails or charges from a retried job.

## Deliverables

- The job list, schedules in code with per-environment targets, idempotent
  jobs with retries and a failed state.

## Done when

- Every job in production is on the list, and every job on the list exists in
  production, checked in each place schedules can be registered.
- Removing a job's required secret makes it fail with an error, not skip.
- Running a job twice by hand has the effect of running it once.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
