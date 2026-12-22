---
title: Environment configuration
version: 1
changeability: moderate
when: [users, critical]
ongoing: true
depends_on: [07-foundations/environments, 07-foundations/env-and-secrets, 10-deployment/deployables]
feeds: [10-deployment/production-secrets, 10-deployment/release-pipeline, 07-foundations/environments]
concerns: [risk, privacy]
---

## What breaks

A deployable configured for the wrong environment works quietly until real
users act on test systems or testers act on real data.

## Purpose

Check that every deployable is configured for the environment it runs in:
production uses production's resources, and nothing else does.

## Guidance

- Keep a table per deployable of each variable, its source per environment, and
  where it is set, and compare it with ==what the host really holds==.
- Fail at startup when a required variable is missing; no fallbacks to another
  environment's values.
- Treat build-time and client-visible variables as public, and rebuild to
  change them.
- Give each build profile and preview deployment its own values; check how the
  host scopes variables to previews.
- Point third-party settings (redirects, webhooks, allowed origins, senders) at
  the right environment, registered at each provider.
- Check which mode each key is in by the key or provider, not by its name.
- Search the code and committed build config for hardcoded URLs and ids.

## Risks

- Production running on a development value through a fallback.
- Previews or testers sharing the production database (see
  07-foundations/environments).
- A variable added everywhere but production.
- A secret in a client-visible variable.

## Deliverables

- A configuration table per deployable and environment, startup validation with
  no production fallbacks, and build profiles with their own values.

## Done when

- Searching the code and build config finds no hardcoded production URL or
  project id, and no fallback to a development value.
- Previews, test builds and testers cannot reach production data.
- Every variable in the table exists in each environment's host settings.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
