---
title: Accounts and access
version: 1
changeability: moderate
key: true
when: [money, client, team, critical]
ongoing: true
depends_on: [10-deployment/deployables, 10-deployment/dns]
feeds: [11-production-operations/secret-rotation, 11-production-operations/incident-response]
concerns: [security, risk, knowledge-transfer]
---

## What breaks

When production accounts belong to one person, nobody else can fix or roll
back production while that person is away.

## Purpose

Production lives in other companies' dashboards. Whoever can log in can change
or break it, whoever cannot is locked out in an emergency, so who owns what is
written down.

## Guidance

- List every account production depends on, with its owner (an organisation or
  shared address, not one person's login), who else can log in, and their role.
- Give each critical account ==at least two people==, each with their own login,
  never a shared password.
- Give deploy, migration and review rights on the code host to a team, not one
  person.
- Turn on two-factor everywhere, with recovery codes the second person can reach.
- Where a tool can be logged in to several accounts, pin the account or project
  in config so a deploy cannot land in the wrong one.
- Send billing warnings to whoever pays, before a service is suspended.
- Keep an offboarding list: accounts, roles, tokens, devices, then rotate what
  the person could see (see 11-production-operations/secret-rotation).
- Limit who can create production tokens, and watch their use.

## Risks

- The domain or an account under a former member's personal email.
- Shared logins: no audit trail, and removing one person changes it for all.
- Accounts under a personal name, paused or deleted when that person leaves.

## Deliverables

- An access list (account, owner, who can log in, role, two-factor, where the
  recovery codes are) and an offboarding checklist.

## Done when

- Every critical account has two people with their own logins and two-factor,
  and its recovery codes are not on one person's devices only.
- No deploy, migration or release path depends on one named person.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
