---
title: Accounts and access
version: 1
changeability: moderate
ongoing: true
depends_on: [10-deployment/deployables, 10-deployment/dns]
feeds: [11-production-operations/secret-rotation, 11-production-operations/incident-response]
concerns: [security, risk, knowledge-transfer]
---

## Purpose

Production lives in other companies' dashboards: the registrar, DNS, host,
database, payments, email, app stores, analytics. Whoever can log in can change,
break or delete it; whoever cannot is locked out during an emergency. Accounts
outlive the person who opened them, so who owns what has to be written down.

## Guidance

- List every account production depends on: registrar, DNS, hosting, database,
  file storage, payments, email, app stores, analytics, error tracking, CI and
  the code host. For each: who owns it (an organisation or shared address, not
  one person's private login), who else can log in, and with what role.
- At least two people can get into each critical account, each with their own
  login, not a shared password. One person holding the keys is a single point
  of failure: holiday, illness, leaving.
- The same goes for the code host. A deploy or migration workflow limited to one
  user, or a CODEOWNERS file with one owner, means one absence blocks every
  release. Give the right to a team, not a person.
- Two-factor login on every account, with recovery codes stored where the second
  person can reach them (a shared password manager vault). Losing one phone
  should not lose the account.
- When a tool can be logged in to several accounts (a CLI with a personal and a
  work login), pin the account or project id in config, so a deploy cannot land
  in the wrong one.
- Billing: the card and billing email belong to whoever pays, so a failed
  payment warning reaches someone before the service is suspended.
- Write an offboarding list: accounts and roles to remove, tokens and keys the
  person created, devices. Then rotate what they could see (see secret
  rotation).

## Risks

- The domain registered under a former contractor's personal email. Lose the
  domain and you lose email, sign-in links and the app with it.
- Shared logins: nobody can tell who did what, and removing one person means
  changing the password for everyone.
- Free-plan accounts under a personal name, paused or deleted when that person
  stops logging in.

## Deliverables

- An access list: each account, its owner, who can log in, their role, whether
  two-factor is on, and where the recovery codes are.
- An offboarding checklist.

## Done when

- Every critical account has two people with their own logins and two-factor,
  and its recovery codes are not on one person's devices only.
- No deploy, migration or release path depends on one named person.

## From experience

<!-- Your own incidents and near misses, first person. Agents never write here. -->
