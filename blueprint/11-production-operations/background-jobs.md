---
title: Background jobs
version: 2
needs: [backend, accounts, payments, user-content, webhooks]
when: [users, critical]
changeability: moderate
ongoing: true
depends_on: [08-implementation/background-jobs]
feeds: [08-implementation/background-jobs]
concerns: [risk]
---

## What breaks

Background work fails quietly, so whatever it should have done just stops and
nobody knows until a user asks.

## Purpose

Make every job's success and failure visible, and its retries safe.

## Guidance

- Record each job's success or failure somewhere visible.
- Retry with backoff, and land final failures in a visible failed state.
- Make jobs safe to run twice.
- Watch queue depth and the age of the oldest waiting job.
- Give scheduled jobs ==a dead-man check==, and keep one list of every place a
  schedule is registered and the environment it runs in.
- Make a schedule with missing config fail loudly, and check after each deploy
  that every schedule exists and has run.
- Move side effects out of request, webhook and trigger handlers into jobs.

## Risks

- Jobs that are not idempotent duplicating their effect on retry.
- A poisoned message retried forever, blocking the rest.
- Provider rate limits turning a backlog into a cascade.

## Deliverables

- Visible success and failure per job, retries with a final failed state, queue
  depth and oldest-job age, and dead-man checks on schedules.

## Done when

- A job forced to fail shows up as failed, with its error, after its retries.
- Running any job twice with the same input does not duplicate its effect.
- Every schedule on the list exists in production and has a recent successful
  run.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
