---
title: Incoming webhooks
version: 1
changeability: moderate
key: first
ongoing: true
needs: [webhooks]
depends_on: [06-architecture/integrations, 07-foundations/env-and-secrets]
feeds: [08-implementation/background-jobs, 11-production-operations/error-tracking]
concerns: [security, risk]
---

## What breaks

An unverified or non-idempotent webhook accepts fake events and processes
real ones twice.

## Purpose

A webhook is a public URL anyone can call, and the sender will call it more
than once.

## Guidance

- Verify each request's ==signature against the raw body==, and reject the rest.
  Complete any registration handshake the sender requires.
- Store each event id and ignore ones already processed.
- Record the event, acknowledge fast, and do the work in a background job.
- Know the sender's retry rules, and how to replay an event after them.
- Use one signing secret per environment and endpoint, stored as a secret.
- Log each event's id, type and outcome.

## Risks

- An unsigned endpoint that accepts fake events.
- Duplicate events creating duplicate records, messages or credits.
- A failing handler retried until the sender disables the endpoint.
- The wrong environment's secret, rejecting every real event.

## Deliverables

- Signature checks on every endpoint, an events record for deduplication and
  outcomes, quick handlers that hand off to jobs, and per-environment secrets.

## Done when

- A request with a missing or wrong signature is rejected.
- Sending the same event twice has the effect of sending it once.
- A failing handler shows in error tracking, and the event can be replayed.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
