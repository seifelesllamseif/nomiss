---
title: Integrations
version: 1
changeability: moderate
ongoing: true
depends_on: [06-architecture/integrations, 07-foundations/env-and-secrets, 07-foundations/environments]
feeds: [11-production-operations/error-tracking, 11-production-operations/alerting, 09-quality/integration-testing]
concerns: [risk, security, privacy]
---

## What breaks

Calls to outside services with no timeout, blind retries or live keys in
development take the app down or reach real people.

## Purpose

Every outside service will be slow, down or changed at some point. This step
makes each call fail the way the architecture decided.

## Guidance

- ==Wrap each provider in one module== that owns its client, key, timeouts and
  retries, and set a timeout on every call.
- Retry only what is safe to repeat, with backoff, honoring rate-limit
  responses.
- Write in the map what the user sees when each provider is down, and make the
  code match. Check response fields instead of trusting the shape.
- Use test keys outside production, least-privilege and per environment (see
  07-foundations/environments).
- Pin API versions, and send deprecation notices to an inbox someone reads.
- Add providers that receive personal data to the processor list
  (06-architecture/personal-data). Report failures with the provider's name.
- Incoming calls from providers: see 08-implementation/webhooks.
- Set each timeout from how long the service normally takes, and check what it
  covers; some leave out finding the address and connecting.
- A timeout does not mean nothing happened: check, or repeat with the same
  idempotency key, before trying a change again.

## Risks

- No timeout, so one slow provider takes the whole app down.
- Blind retries that send or charge twice.
- A retired API version with the warning sent to nobody.
- Development or staging writing to a real third-party account.

## Deliverables

- One module per provider with timeouts and a retry rule, a written failure
  behavior for each, and least-privilege keys per environment.

## Done when

- With each provider blocked or timing out, the app shows the chosen behavior
  and the failure appears in error tracking.
- No non-production environment holds a live key for a provider that sends,
  charges or writes to real accounts.
- Every integration that receives personal data is on the processor list.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
