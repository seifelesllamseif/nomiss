---
title: Integration testing
version: 1
changeability: moderate
when: [users, critical]
ongoing: true
depends_on: [07-foundations/local-services, 07-foundations/migrations, 08-implementation/database, 08-implementation/api]
feeds: [08-implementation/backend, 08-implementation/api, 09-quality/regression-testing]
concerns: [security, risk]
---

## What breaks

Code tested only against mocks passes while the real database, access rules
or providers reject it, or let the wrong user in.

## Purpose

Most real bugs live between the pieces. Integration tests run your code
against the real things it talks to.

## Guidance

- Run against ==a real database built from the migrations==, not mocks, so
  constraints, access rules, triggers and functions are checked.
- Test access control with two users and an anonymous caller on every
  endpoint, and through the database's own API if the client talks to it.
- Test that endpoints reject bad input with the agreed error shape.
- Test webhook handlers with signed events, a bad signature and a repeat
  event.
- Use providers' sandboxes, or recorded responses refreshed when their API
  changes, including timeouts, rate limits and errors.
- Give each test its own data and reset between runs. Never point at
  production or anything it shares (07-foundations/environments).
- Run them in CI on every pull request, after unit tests.
- Build a stand-in for an outside service from its docs or its real answers,
  never from what your code expects.

## Risks

- Access rules never tested, so an open table passes every test.
- Mocks that drift from the real service.
- Tests that depend on order or leftover data.
- A test database built some other way than the migrations.

## Deliverables

- An integration setup on a database built from migrations, access control,
  webhook and provider failure tests, and a CI job on every pull request.

## Done when

- CI builds a fresh database from the migrations and runs the integration
  tests on every pull request.
- A test proves one user cannot reach another's data on every endpoint that
  takes an id.
- The tests' configuration names no production database or live key.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
