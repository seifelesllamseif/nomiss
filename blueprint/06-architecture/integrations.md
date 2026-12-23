---
title: Integrations
version: 1
changeability: moderate
when: [users, critical]
ongoing: true
depends_on: [06-architecture/system-design]
feeds: [08-implementation/integrations, 08-implementation/webhooks, 06-architecture/personal-data, 07-foundations/env-and-secrets, 11-production-operations/cost]
concerns: [risk, privacy]
---

## What breaks

A third party that is slow, down, over its limits or changed breaks the app
for users, and nobody hears about it until they complain.

## Purpose

List every third party the system depends on, what it does and what breaks
without it, so its failures are decided in advance.

## Guidance

- Write one line per integration: what it does, what data it gets, what breaks
  when it is down. Find them in the dependencies and environment variables.
- Decide ==each one's failure behaviour==: retry later, show a message, fall back,
  or block, and alert on failures.
- Set a timeout on every outgoing call.
- Know the limits and the cost as usage grows, and raise them before you need
  to.
- Use test modes so non-production never reaches real people, cards or phones.
- Note which receive personal data (see 06-architecture/personal-data) and
  which call you back (see 08-implementation/webhooks).
- Record who owns each account and what leaving would take.
- Test each fallback under the failure it is for, and check it does not push
  more traffic onto the service that is struggling.

## Risks

- A provider outage that takes down unrelated pages.
- A quota hit on the busiest day, with no alert.
- A test environment sending real messages with live keys.
- An account tied to one person's email, lost when they leave.

## Deliverables

- An integrations list (purpose, data sent, failure behaviour, limits, test
  mode, account owner) and timeouts on outgoing calls.

## Done when

- Every SDK and API key in the code appears in the list.
- With one integration made unreachable in a non-production environment, the
  app behaves as the list says.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
