---
title: Authorization
version: 2
changeability: hard
key: first
ongoing: true
needs: [accounts]
depends_on: [06-architecture/authentication, 06-architecture/data-relationships]
feeds: [08-implementation/backend, 08-implementation/api, 09-quality/security-testing]
concerns: [security, privacy]
---

## What breaks

Without a per-record check on every path, any user can read or change other
users' data by changing an id in a request.

## Purpose

Write down who may do what to each kind of record, and make every path
enforce it. Hidden buttons are not a check; the endpoint stays open.

## Guidance

- Write the rules as a short table: per kind of record, who can read, create,
  change and delete it.
- Enforce them where data is read and written: data-layer access rules or a
  check in every entry point. A layer in front is extra, not the check.
- Check ==the specific record, not just the role==, on writes as well as reads,
  and check the new value too.
- Turn data-layer access rules on for every table clients can reach, and deny
  by default.
- Keep roles and memberships where users cannot edit them, and never read them
  from profile fields or metadata users can change.
- Treat a tenant the request names (a header, a parameter) as a choice to
  check against the caller's memberships, never as proof.
- Check membership and role on each request, not from a claim set at sign-in,
  so a removed member or a lowered role loses access at once.
- Take the owner and tenant of new records from the session, never from the
  request body.
- List every path that skips the rules (privileged keys, elevated functions,
  views, file storage, live channels, jobs), each with its own check.
- Apply the same scope to search, export, file links, caches and AI retrieval
  as to reads; each is another way out for the same data.
- Prove the rules with cross-account tests in CI (see
  09-quality/access-control-testing).
- A hard-to-guess id is not a check: ids leak through links and logs. Where
  even a record's existence is private, answer the same for missing and
  forbidden.

## Risks

- An endpoint that loads a record by id and never checks its owner.
- A table without access rules, readable with the public key.
- A privileged key used in code that serves user requests.
- An admin flag users can set on themselves, or files open to anyone signed in.

## Deliverables

- A table of who can do what to each record, enforcement at the data or entry
  point level, and a list of bypass paths with their checks.

## Done when

- Signed in as one test user, every attempt to read, change or delete another
  user's record by id fails, through every endpoint and storage path.
- Every table clients can reach has data-layer access rules on, or the entry
  points that touch it are listed with their checks.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
