---
title: Environment variables and secrets
version: 1
changeability: moderate
key: first
ongoing: true
depends_on: [07-foundations/environments, 06-architecture/integrations]
feeds: [10-deployment/environment-config, 10-deployment/production-secrets, 11-production-operations/secret-rotation]
concerns: [security, risk]
---

## What breaks

A missing or misplaced setting lets the app start and fail quietly, or puts a
secret where it can leak.

## Purpose

Configuration changes per environment; code should not. A missing value should
fail loudly, and no secret should reach the repository or the client.

## Guidance

- Keep one complete env example per app, each variable with what it is and
  where to get it. Check it against every env read in the code.
- Ignore real env files in git, and confirm the rule works before writing real
  values.
- Validate the environment at startup and stop with a message naming what is
  missing or malformed.
- No fallback from one secret to another, and no default that points at
  production.
- ==Anything built into the client is public==; only publishable keys go there.
- If the build system caches, declare the variables each task uses, so builds
  do not carry over between environments.
- Keep a table of where each secret is set per environment, including platform
  secret stores for functions or the database. Remove variables nothing reads.

## Risks

- Code reading a variable no example lists, so a new environment starts
  without it.
- A secret that falls back to another secret when its own is missing.
- A server-only key made public to make it work in the client.
- A cached build from one environment deployed to another.

## Deliverables

- A complete env example per app, startup validation, and a table of where
  each secret is set.

## Done when

- Every env read in the code is in its app's env example, and every variable
  there is read somewhere.
- Starting an app with a required variable removed fails at startup, naming
  the variable.
- The code has no fallback from one secret to another, and no production URL
  as a default.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
