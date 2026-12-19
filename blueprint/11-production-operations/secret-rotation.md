---
title: Secret rotation
version: 1
changeability: moderate
ongoing: true
depends_on: [10-deployment/production-secrets, 10-deployment/accounts-and-access]
feeds: [10-deployment/production-secrets, 07-foundations/env-and-secrets, 11-production-operations/incident-response]
concerns: [security, risk]
---

## Purpose

Secrets leak: into a browser bundle, a log, a screenshot, a former colleague's
laptop. When one does, the question is not whether you can change it, but
whether you can do it in one sitting without an outage, and prove the old one
no longer works. Most teams find out they cannot during the leak.

## Guidance

- Write a short rotation runbook per production secret: where it is issued,
  every place it is set (host, CI, edge functions, workers, app build config),
  what must redeploy, and who has the rights to do it.
- Rotating means the old one stops working. Issue the new one, set it
  everywhere, revoke the old one, then try the old one and see it rejected. Many
  providers keep legacy keys valid next to new ones until you turn them off.
- Rotate after any exposure, even a suspected one: a server-only key (a database
  admin or service role key, a payments secret) reaching a browser bundle, a
  public repo or a log. Write down when it was rotated. "We think so" is the
  answer this node exists to remove.
- Rotate what a person could see when they leave.
- One secret per purpose. A secret that falls back to another when its own
  variable is missing (a signing secret defaulting to the database secret) means
  a leak of one leaks both, and rotating one breaks the other. Remove the
  fallback and fail at startup instead.
- Know which rotations users feel: a new session signing key signs everyone out,
  a webhook secret must change on the provider side in step, a key built into a
  mobile app needs a new build.
- Prefer short-lived credentials (CI signing in to the cloud by OIDC) and keys
  the platform rotates for you over long-lived keys.

## Risks

- A leaked key replaced on the host but still valid, because the old one was
  never revoked.
- An outage from one consumer nobody listed still using the old value.
- Treating anything inside a mobile binary or browser bundle as secret. It is
  public.

## Deliverables

- A rotation runbook per secret, with who can rotate it.
- A record of each secret's last rotation and why.

## Done when

- Every secret ever exposed has been rotated, and its old value has been tried
  and rejected.
- At least one secret has been rotated end to end from its runbook, without an
  outage.

## From experience

<!-- Your own incidents and near misses, first person. Agents never write here. -->
