---
title: API contracts
version: 1
needs: [backend, accounts, payments, user-content, webhooks]
changeability: moderate
ongoing: true
depends_on: [06-architecture/system-design, 06-architecture/database-design]
feeds: [08-implementation/api, 08-implementation/frontend, 10-deployment/migrations, 09-quality/integration-testing]
concerns: [security, risk]
---

## What breaks

Endpoints that accept whatever they are sent let a crafted request set fields
it should never touch, and unwritten shapes break clients when they change.

## Purpose

Write down what each entry point accepts, returns and fails with. It is the
first defence against hostile input, and permanent once installed clients
depend on it.

## Guidance

- List every entry point, including the ones a framework makes look like
  function calls; they are public endpoints too.
- Validate every input on the server against a schema, and
  ==reject unknown fields== instead of passing the body into a write.
- Return only what the caller needs, never whole records.
- Use one error shape everywhere, with a stable code and a message safe to
  show.
- Share or generate types from one source so client and server cannot drift.
- Decide how lists page, with a maximum size, before the first list grows.
- Accept an idempotency key on writes that may be retried.
- If installed apps call the API, only add to published shapes; change them
  through a new version (see 10-deployment/migrations).
- If outside callers build on the API, keep each on the version it started with
  until it chooses to move.

## Risks

- A handler that trusts the client, so a request sets a role, a price or
  another user's id.
- A rename that breaks every installed app version at once.
- Errors that leak stack traces, queries or internal ids.
- Unbounded lists that slow down and then time out.

## Deliverables

- Every entry point with its input schema and response shape, one error
  format with codes, and a rule for changing APIs installed clients use.

## Done when

- Every entry point validates its input on the server, and a request with an
  extra or wrong-typed field is rejected.
- No endpoint returns a field the client does not use.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
