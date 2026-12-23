---
title: Production secrets
version: 1
changeability: moderate
key: first
ongoing: true
depends_on: [07-foundations/env-and-secrets, 10-deployment/environment-config]
feeds: [11-production-operations/secret-rotation, 10-deployment/signing-keys]
concerns: [security]
---

## What breaks

A leaked or unlisted secret exposes real data or money, and nobody can rotate
what they cannot find.

## Purpose

Know every production secret, where it is set, and that none has leaked (see
11-production-operations/secret-rotation).

## Guidance

- Keep a secrets list without values: what each unlocks, who issued it, every
  place it is set, and what reads it.
- Keep server-only keys out of client code and app builds, and
  ==check the built output==, not only the source.
- Fail at startup on a missing secret; no fallbacks between secrets or to
  development values.
- Scan the repo and its history for secrets in CI, and rotate anything ever
  pushed.
- Ask for the least access each use needs.
- Use different secrets in production than in any other environment.
- Mark secrets sensitive in the host, and never log configuration.
- Let only the deploy job read production secrets, behind an approval where the
  host offers one. If the pipeline signs in to a cloud account, tie that trust
  to this repository and this branch or environment.

## Risks

- An admin key in the client, bypassing every access rule.
- A secret in an old commit of a repo that later became public.
- A secret nobody knows the source of, so it cannot be rotated.
- A fallback hiding a missing secret until production fails.

## Deliverables

- A secrets list, a secret scanner in CI with a clean full-history scan, and
  startup checks with no fallbacks.

## Done when

- Every production secret is on the list and set only where the list says.
- The production bundle and mobile build contain no server-only key.
- The history scan is clean, or every secret it found has been rotated.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
