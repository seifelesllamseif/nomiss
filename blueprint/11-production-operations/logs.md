---
title: Application logs
version: 2
needs: [backend, accounts, payments, user-content, webhooks]
when: [users, money, critical]
required_from: 10
changeability: moderate
key: true
ongoing: true
depends_on: [07-foundations/logging]
feeds: [08-implementation/error-handling]
concerns: [privacy, security]
---

## What breaks

Without searchable, structured logs kept long enough, what happened to a
specific request or user cannot be reconstructed.

## Purpose

Logs are how you trace one request or user when something goes wrong.

## Guidance

- Log structured fields, not prose, with field names agreed across services.
- ==Give every request an id== and carry it through outgoing calls and the jobs it
  enqueues.
- Log at the edges (incoming, outgoing) and every decision that changes data.
- Ship logs somewhere searchable, with retention longer than users take to
  report problems.
- Redact secrets and personal data at the logger, not at each call.
- Log security events: failed sign-ins, denied requests, rate limits hit,
  admin actions and role changes, with who tried and no secret. Alert on a
  sudden rise (see 11-production-operations/alerting).
- Keep a copy of security and admin logs where the production account cannot
  delete it.

## Risks

- Secrets or personal data in logs, the most common way logs become a breach.
- Noise that hides the line you need and costs money.
- Inconsistent fields that make cross-service search impossible.
- An attack running unseen because failed sign-ins and denied requests were
  never logged.

## Deliverables

- One structured logger used everywhere, request ids through requests and jobs,
  a searchable destination with known retention, and a redaction list.

## Done when

- Given a user's complaint and rough time, you can quickly find their requests
  and what happened to them.
- Searching a day of logs for known secret patterns and emails finds nothing.
- A failed sign-in and a denied request each show up in the logs, with who
  tried and no secret.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
