---
title: Support
version: 1
changeability: easy
when: [money, scale]
ongoing: true
depends_on: [12-analytics-feedback/user-feedback, 08-implementation/admin, 10-deployment/accounts-and-access]
feeds: [12-analytics-feedback/feedback-triage, 08-implementation/admin, 08-implementation/documentation]
concerns: [privacy, security, knowledge-transfer]
---

## What breaks

Support with no identity check or proper tools lets someone talk their way
into another person's account.

## Purpose

When a user is stuck, locked out or charged wrongly, someone has to answer,
and the product is judged by it. Support is also where rough edges show first.

## Guidance

- Answer from a shared channel at least two people can read,
  ==never one person's inbox==.
- Publish the support contact in the product, on the site, and in the store
  listings if any (see 10-deployment/app-store).
- Give support a logged admin view instead of database access (see
  08-implementation/admin); restrict and log impersonation if offered.
- Verify identity with a check defined in advance before changing an account.
- Handle privacy requests, billing and refunds through a known path with a
  record (see 06-architecture/personal-data).
- Write down escalation, with security, data loss and payments going straight
  to whoever is on call.
- Turn repeated answers into help pages or fixes, and tag each conversation by
  cause for triage.

## Risks

- Support in one person's inbox, unanswered when they are away.
- An attacker talking support into changing an account's email or two-factor.
- Full database access given because there was no admin view.
- Deletion requests answered but never carried out.

## Deliverables

- A published shared channel, an audited admin view, an identity check, and
  written escalation and privacy-request paths.

## Done when

- A test request through the published contact got a reply from someone other
  than the founder.
- Support can answer an account question without touching the production
  database.
- The identity check for account changes is written and followed.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
