---
title: Secret rotation
version: 1
changeability: moderate
when: [users, money, critical]
ongoing: true
depends_on: [10-deployment/production-secrets, 10-deployment/accounts-and-access]
feeds: [10-deployment/production-secrets, 07-foundations/env-and-secrets, 11-production-operations/incident-response]
concerns: [security, risk]
---

## What breaks

A leaked secret that is replaced but not revoked, or not replaced everywhere,
stays usable to an attacker or breaks whatever still holds the old value.

## Purpose

When a secret leaks, rotate it in one sitting without an outage, and prove the
old one no longer works.

## Guidance

- Write a rotation runbook per production secret: where it is issued, every
  place it is set, what must redeploy, and who can do it.
- Rotation ends with ==the old secret revoked, tried and rejected==.
- Rotate after any exposure, even suspected, and when a person leaves; record
  when and why.
- Use one secret per purpose, with no fallback from one to another.
- Know which rotations users feel (sign-outs, provider-side changes, new app
  builds) and plan for them.
- Prefer short-lived credentials and platform-rotated keys.
- Where users must not notice, issue the new one, move every reader to it, then
  revoke the old.
- After a build tool or dependency is compromised, rotate every secret that
  build could see. Before rotating many at once, check the providers' limits
  and the order.

## Risks

- A leaked key replaced but never revoked.
- An unlisted consumer breaking on the old value.
- Treating anything shipped to clients as secret.

## Deliverables

- A rotation runbook per secret with who can rotate it, and a record of each
  secret's last rotation and why.

## Done when

- Every secret ever exposed has been rotated, and its old value has been tried
  and rejected.
- At least one secret has been rotated end to end from its runbook, without an
  outage.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
