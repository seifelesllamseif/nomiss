---
title: Access control tests
version: 1
changeability: easy
key: first
ongoing: true
needs: [accounts]
depends_on: [06-architecture/authorization, 06-architecture/authentication, 08-implementation/api, 08-implementation/auth, 07-foundations/ci-foundations]
feeds: [06-architecture/authorization, 08-implementation/api, 08-implementation/auth, 06-architecture/threat-model]
concerns: [security, privacy]
---

## What breaks

One user reads, changes or deletes another user's data, and nobody knows until
someone outside finds it.

## Purpose

Broken access control is the most common serious flaw, and it comes back with
every new route, query or role. A test that signs in as two real accounts and
tries to cross between them proves the rules hold; run on every change, it
keeps them holding. 09-quality/security-testing covers the rest.

## Guidance

- Make test identities that should not see each other's data: two users, two
  tenants if there are tenants, and one of each role.
- As one identity, create data; as the other, try to reach it by
  ==every path data leaves by==: read by id, lists, search, export, file
  links, live channels, caches, and anything an AI feature retrieves.
- Try the writes too: update and delete the other's records, and create records
  that name another owner or tenant in the request.
- Try the tenant a request names: switch it in a header, parameter or
  user-editable metadata, with your own token.
- Try every route a role should not reach, with every method and spelling the
  router accepts, and with no token or a made-up one.
- Check that access ends when it should: after sign-out, password change,
  removal from a team, and a role lowered to read-only.
- Run the tests in CI against a real stack, never production, and fail the
  build on a regression; add a case for every access bug found.

## Risks

- Tests that only check one account's happy path, which pass while every
  record is readable by everyone.
- New routes, search or export added later without a test.
- Tests run against a mocked layer that skips the real access rules.

## Deliverables

- An automated suite with at least two identities per boundary, covering
  reads, writes, roles and session ends, running in CI.

## Done when

- Every path that returns or changes user data has a cross-identity test.
- The suite runs on every change and has blocked a merge when it failed.
- Each access bug found so far has its own regression case.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
