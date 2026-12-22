---
title: Retention
version: 1
changeability: easy
when: [scale]
ongoing: true
depends_on: [12-analytics-feedback/engagement, 12-analytics-feedback/activation, 12-analytics-feedback/event-tracking]
feeds: [13-growth/iteration, 13-growth/onboarding, 13-growth/acquisition]
concerns: [privacy]
---

## What breaks

One blended retention number holds steady on old users while every new group
leaves faster than the last.

## Purpose

Retention says whether people come back. Without it, growth only fills a
bucket with a hole.

## Guidance

- Measure by cohort of sign-up period, using the engagement definition of
  active and a fixed period.
- Check ==whether the curve flattens==, not only how far it drops.
- Break cohorts down by channel, platform, plan and activation.
- Identify signed-in users by internal id, and know how much traffic is
  anonymous.
- Compute retention from your own data too, so users who refused tracking
  still count (see 06-architecture/personal-data).
- For paid products, take revenue churn from payment data.
- Compare cohorts before and after each change; with small cohorts, read
  individual histories and ask those who left.

## Risks

- Retention on "any event", so background activity counts as returning.
- A blended number that hides worse new cohorts.
- Consent-blocked users missing, skewing the result.

## Deliverables

- A cohort retention view with breakdowns, and revenue churn for paid products.

## Done when

- Cohort retention is visible and uses the engagement definition of active.
- It is known whether the curve flattens, and at roughly what share.
- The cohorts of the last product change have been compared with earlier ones.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
