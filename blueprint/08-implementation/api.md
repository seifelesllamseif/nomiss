---
title: API
version: 2
needs: [backend, accounts, payments, user-content, webhooks]
changeability: hard
key: first
ongoing: true
depends_on: [06-architecture/api-contracts, 06-architecture/authorization, 08-implementation/backend]
feeds: [09-quality/integration-testing, 09-quality/security-testing, 10-deployment/migrations]
concerns: [security]
---

## What breaks

An endpoint that trusts its caller lets one user read or change another's
data, and one call can pull far more than it should.

## Purpose

An endpoint accepts whatever anyone sends, not just what your frontend sends.
Once other clients depend on it, it cannot change freely.

## Guidance

- Validate every input against a schema at the boundary and reject what does
  not match. Accept only the fields the endpoint expects.
- Check ==ownership of every object== by the current user or tenant, not just
  sign-in.
- Return only the fields the caller needs, and paginate lists with a maximum
  page size.
- Use one error shape and correct status codes, with no stack traces or
  internal errors.
- Rate limit auth endpoints and anything that sends messages, searches or
  costs money. Accept an idempotency key where a retry could create a second
  record.
- If you issue keys to customers or integrations, scope each one to what its
  holder needs, show it once, store only a hash, and let the holder revoke it.
- Keep changes backward compatible for installed clients and version when you
  must break. Restrict cross-origin access on cookie-based endpoints.
- Refuse a page marker sent back with other filters or another order. Say how
  long an idempotency key is kept, and never keep a passing failure as its
  answer.

## Risks

- One user reaching another's data by changing an id.
- A user making themselves an admin through an extra field.
- Sensitive fields leaking in responses nobody reads closely.
- A breaking change that fails every installed client at once.
- One leaked customer key that reaches every endpoint and account.

## Deliverables

- An input schema and defined response per endpoint, ownership checks, rate
  limits, and a rule for what may change without a new version.

## Done when

- Every endpoint rejects malformed input with a 400 and no internal details.
- With two test accounts, no endpoint lets one read, change or delete the
  other's data.
- No response includes fields the client does not use, such as secrets or
  other users' data.
- Repeated sign-in or reset requests are stopped with a 429.
- Where keys are issued, a key scoped to one action is refused for any other.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
