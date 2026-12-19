---
title: Notifications
version: 1
changeability: moderate
ongoing: true
depends_on: [08-implementation/background-jobs, 06-architecture/personal-data]
feeds: [08-implementation/email-delivery, 11-production-operations/background-jobs]
concerns: [privacy, risk]
---

## Purpose

Notifications are how the product reaches people who are not looking at it:
email, push, SMS, in-app. Too few and users miss what matters; too many and
they turn them off, uninstall, or mark you as spam. And because sending happens
out of sight, a broken notification can go unnoticed for weeks.

## Guidance

- Write the list: each event that notifies, who receives it, on which channel,
  and whether the user can turn it off. Security messages (password reset,
  new sign-in) are always sent; most others should be optional.
- Store preferences per user and per kind, and check them at send time, not
  when the event is created.
- Push tokens have a lifecycle: register on sign-in, refresh when the platform
  rotates them, remove on sign-out, and delete tokens the provider reports as
  invalid. With Expo, read the push receipts, which is where invalid tokens
  are reported; for Android, use the current FCM HTTP v1 API.
- Send from a job, not inline in a request or a database trigger. Record each
  send with its status, so a failure can be seen and retried.
- Fire-and-forget calls from the database (a trigger calling an HTTP endpoint,
  for example with `pg_net`) leave no record of failure. If you use them, have
  them write to a table that a job sends from.
- Make sends idempotent: a retried job should not notify twice.
- Respect quiet hours and batch noisy events into a digest where it fits.

## Risks

- Notifications that silently stopped: an expired credential, a revoked key,
  a trigger whose call fails with no record.
- Stale tokens piling up, so every send fails for most devices and the
  provider starts throttling you.
- Users notified after they opted out, or after they deleted their account.
- Duplicate pushes from retries.
- Personal data in push text, shown on a locked screen.

## Deliverables

- A notification list: event, recipient, channel, optional or not.
- Per-user preferences checked at send time.
- A sends table (or provider logs you can query) with status per send.
- Token registration, refresh, removal and cleanup of invalid tokens.

## Done when

- Each notification in the list has been received on a real device or inbox.
- A forced send failure shows up as failed and can be retried.
- Turning a notification off stops it.

## From experience

<!-- Your own incidents and near misses, first person. Agents never write here. -->
