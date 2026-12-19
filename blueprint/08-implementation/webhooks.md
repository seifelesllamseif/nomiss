---
title: Incoming webhooks
version: 1
changeability: moderate
ongoing: true
depends_on: [06-architecture/integrations, 07-foundations/env-and-secrets]
feeds: [08-implementation/background-jobs, 11-production-operations/error-tracking]
concerns: [security, risk]
---

## Purpose

A webhook is a public URL that other services call to tell you something
happened: a payment, a message, a form submission. Because it is public,
anyone can call it. Because the sender retries, it will be called more than
once. Both facts have to be handled on purpose.

## Guidance

- Verify every request before trusting it: check the signature with the
  provider's signing secret (Stripe, Meta, GitHub and most others sign their
  calls), and reject unsigned or badly signed ones. Some providers also need a
  verification handshake when you register the URL.
- Verify against the raw request body. Frameworks that parse JSON first change
  the bytes, and the signature then fails for every request.
- Make handlers idempotent: store the event id and ignore one you have already
  processed. Senders retry on timeouts, so a duplicate is normal, not rare.
- Answer fast. Record the event, return 2xx, and do the real work in a
  background job. Slow handlers time out, get retried, and run twice.
- Know the sender's retry rules: how long it retries, and what happens after.
  A failed event after the last retry is lost unless you can replay it from
  the provider's dashboard or API.
- One signing secret per environment and endpoint, stored as a secret, never
  shared between test and live.
- Log each event received with its id, type and outcome, so "did we get it?"
  has an answer.

## Risks

- An unsigned endpoint: anyone who finds the URL can fake a payment or a
  message.
- Duplicate events creating duplicate orders, messages or credits.
- A handler that throws, returns 500, and gets retried into the same failure
  until the sender gives up and disables the endpoint.
- The wrong environment's secret, so every real event is rejected.

## Deliverables

- Signature verification on every webhook endpoint.
- An events table (or equivalent) for deduplication and a record of outcomes.
- Handlers that acknowledge quickly and hand work to jobs.
- Signing secrets per environment.

## Done when

- A request with a missing or wrong signature is rejected.
- Sending the same event twice has the effect of sending it once.
- A failing handler shows up in error tracking, and the event can be replayed.

## From experience

<!-- Your own incidents and near misses, first person. Agents never write here. -->
