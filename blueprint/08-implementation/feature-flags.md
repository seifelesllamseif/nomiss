---
title: Feature flags
version: 1
changeability: easy
when: [team, critical, scale]
ongoing: true
depends_on: [07-foundations/environments, 07-foundations/env-and-secrets]
feeds: [10-deployment/staged-rollout, 10-deployment/rollback, 13-growth/experimentation, 14-maintenance/technical-debt]
concerns: [risk]
---

## What breaks

Unfinished work that can only ship by turning on for everyone forces long-lived
branches or half-built features in front of users.

## Purpose

A flag lets code reach production dark and be turned on, widened or turned off
without a deploy. Every flag left behind is a branch in the code someone has to
reason about. Experiments built on flags are in 13-growth/experimentation.

## Guidance

- Merge unfinished work behind a flag that is off, instead of holding it on a
  long-lived branch.
- Treat flags as configuration: each one has a name, ==a default in code==, and
  the same lookup in every environment.
- Give every flag an owner, a purpose and the condition for removing it, kept
  where the team will see it.
- Keep a kill switch, off-able without a deploy, for each risky path and each
  outside dependency that can fail, and try it before you need it.
- Hide unreleased code and data from clients while its flag is off, not only
  its button.
- Test both sides of every live flag, and the combinations that touch the same
  code.
- Remove a flag once it is fully on or abandoned: delete the dead branch, then
  the flag.

## Risks

- A forgotten flag turned off by accident years later, removing a feature.
- Flags that interact, so a combination nobody tested ships.
- Unreleased features found in client code or responses.

## Deliverables

- A list of live flags with owner, purpose, default and removal condition.

## Done when

- A change has reached production off, then been turned on without a deploy.
- Every live flag has an owner and a removal condition.
- No flag is fully on or off everywhere without a plan to remove it.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
