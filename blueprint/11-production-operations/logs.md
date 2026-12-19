---
title: Application logs
version: 1
changeability: moderate
ongoing: true
depends_on: [07-foundations/logging]
feeds: [08-implementation/error-handling]
concerns: [privacy, security]
---

## Purpose

When something goes wrong, logs are how you reconstruct what happened to a
specific request or user. Without them, every bug report becomes guesswork.

## Guidance

- Log structured (JSON), not prose. A line you can filter by `user_id` or
  `request_id` is worth ten you can only read.
- Give every request an id and put it on every line that request produces,
  including calls it makes to other services and background jobs it enqueues.
- Log at the edges: incoming request (route, status, duration), outgoing calls
  (provider, status, duration), and every decision that changes data.
- Decide retention on purpose. Free tiers often keep one to seven days, which is
  shorter than the time it takes a user to report a bug.
- Ship logs somewhere searchable. Logs that only exist on a server or in a
  function's console are gone when it restarts.

## Risks

- Logging secrets or personal data: tokens, passwords, full request bodies,
  emails. This is the most common way logs become a breach. Redact at the logger,
  not at each call site.
- Too much noise hides the line you need and costs money per gigabyte.
- Inconsistent fields across services make cross-cutting search impossible.
  Agree the field names once.

## Deliverables

- A structured logger used everywhere instead of `console.log`.
- Request ids propagated through requests and jobs.
- A searchable log destination with a known retention period.
- A redaction list.

## Done when

- Given a user's complaint and rough time, you can find their requests and what
  happened to them in under five minutes.
- Grepping a day of logs for known secret patterns and emails finds nothing.

## From experience

<!-- Your own incidents and near misses, first person. Agents never write here. -->
