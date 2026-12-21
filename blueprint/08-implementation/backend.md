---
title: Backend
version: 1
needs: [backend, accounts, payments, user-content, webhooks]
changeability: moderate
ongoing: true
depends_on: [06-architecture/architecture-pattern, 06-architecture/system-design, 06-architecture/authorization]
feeds: [08-implementation/api, 08-implementation/background-jobs, 09-quality/integration-testing]
concerns: [security, risk]
---

## What breaks

Rules the backend does not enforce can be skipped by anyone, and a write that
fails halfway leaves data broken.

## Purpose

The backend enforces the product's rules. Its failures happen out of sight and
are found late.

## Guidance

- List every server entry point, including actions, functions and database
  calls reachable from the client. Each checks auth and ownership itself;
  ==middleware is not the check==.
- Use admin or service keys only on the server, for the one job that needs
  them, never to serve a normal user's request.
- Keep business rules in functions the handler calls, so jobs and tests can
  reuse them.
- Make actions that write in several places atomic, or able to be finished or
  undone.
- Set a timeout on every outgoing call, and move slow or retryable side
  effects to 08-implementation/background-jobs.
- Check required config at startup and fail loudly.
- Log each request with an id shared with error tracking. Never return
  internal error details.

## Risks

- An entry point with no auth check, found by anyone reading network traffic.
- A service key in user-facing code, so access rules protect nothing.
- Half-finished writes after a crash.
- One slow provider exhausting every instance.

## Deliverables

- A list of entry points with each one's check, testable business logic,
  timeouts and startup config checks.

## Done when

- Every entry point refuses an unauthenticated call, and a call from a user
  who does not own the data.
- No user-facing path uses an admin or service key.
- A missing required config value fails at startup or with a clear error, not
  halfway through a request.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
