---
title: Notifications
version: 2
changeability: moderate
ongoing: true
needs: [notifications]
depends_on: [08-implementation/background-jobs, 06-architecture/personal-data]
feeds: [08-implementation/email-delivery, 11-production-operations/background-jobs]
concerns: [privacy, risk]
---

## What breaks

A notification that fails without a record can stay broken for weeks, and one
sent too often gets turned off.

## Purpose

Notifications reach people who are not looking at the product. Too few and
they miss what matters; too many and they leave.

## Guidance

- List each event that notifies: recipient, channel, and whether it can be
  turned off. Security messages always go.
- Store preferences per user and kind, and check them at send time.
- If it sends push, manage the token lifecycle: register, refresh, remove on
  sign-out, and delete tokens the provider reports invalid. Use the provider's
  current API.
- ==Send from a job, never fire-and-forget== from a request or a database trigger,
  and record each send's status.
- Start platform approvals early: push credentials, app review of how the app
  notifies, and sender registration for text messages can take days to weeks.
- Make sends idempotent. Respect quiet hours, and batch noisy events where it
  fits.

## Risks

- Notifications that silently stopped.
- Stale tokens making most sends fail until the provider throttles you.
- Users notified after opting out or deleting their account.
- Personal data in text shown on a locked screen.

## Deliverables

- The notification list, preferences checked at send time, a record of each
  send's status, and token cleanup.

## Done when

- Each notification in the list has been received on a real device or inbox.
- A forced send failure shows as failed and can be retried.
- Turning a notification off stops it.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
