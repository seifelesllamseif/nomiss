---
title: Background jobs
version: 2
changeability: moderate
ongoing: true
depends_on: [08-implementation/background-jobs]
feeds: [08-implementation/background-jobs]
concerns: [risk]
---

## Purpose

Jobs fail quietly. A request that breaks returns an error someone sees; an email
job that breaks just means emails stop, and nobody knows until a user asks why
they never got one.

## Guidance

- Every job records success or failure somewhere you can see: a jobs table, the
  queue's dashboard, or error tracking with the job name as a tag.
- Failed jobs retry with backoff, and after the last retry land somewhere
  visible (a dead-letter queue or a failed status), never just disappear.
- Make jobs safe to run twice. Retries and at-least-once queues will run them
  twice eventually.
- Watch queue depth and the age of the oldest waiting job. A growing queue is a
  failure in progress.
- Scheduled jobs get a dead-man check: alert when one has not succeeded in its
  expected window.
- Know every place a schedule is registered: host cron config, a provider
  dashboard, and SQL migrations (pg_cron). Keep one list, with the environment
  each runs in. A schedule inside a migration runs wherever that migration runs.
- A schedule whose config is missing must fail loudly. One that silently skips
  when a secret (in a database vault, say) is absent, or that hardcodes the
  production URL, leaves a worker unscheduled with nobody told. After a deploy,
  check each schedule exists and has run.
- Move side effects out of request and webhook handlers into jobs. Run inline,
  a slow step makes the provider time out and retry the webhook, duplicating it;
  a failing one is simply lost.
- Pushes and emails sent fire-and-forget from database triggers have no retry
  and no record. Enqueue them as jobs instead.

## Risks

- Non-idempotent jobs sending duplicate emails or double-counting points on
  retry.
- A poisoned message retried forever, blocking everything behind it.
- Provider rate limits turning a backlog into a cascade of failures.

## Deliverables

- Visible success and failure per job.
- Retries with a final failed state.
- Queue depth and oldest-job age visible; dead-man checks on scheduled jobs.

## Done when

- A job forced to fail shows up as failed, with its error, after its retries.
- Running any job twice with the same input does not duplicate its effect.
- Every schedule on the list exists in production and has a recent successful
  run.

## From experience

<!-- Your own incidents and near misses, first person. Agents never write here. -->
