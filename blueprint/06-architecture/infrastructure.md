---
title: Infrastructure
version: 1
changeability: moderate
when: [users, money, critical]
ongoing: true
depends_on: [06-architecture/architecture-pattern, 06-architecture/technology-selection]
feeds: [07-foundations/environments, 10-deployment/production-infrastructure, 10-deployment/deployables, 11-production-operations/cost]
concerns: [risk, cost, knowledge-transfer]
---

## What breaks

When nobody knows for sure where each part runs, changes, backups and outage
fixes go to the wrong place and old copies keep serving.

## Purpose

Write one true answer for where each part of the system runs and how it is
configured, and keep it in the repo.

## Guidance

- For each deployable, write where it runs in production: provider, account,
  region, plan. Check it against the deploy workflow and the host, not memory.
- Keep host configuration as code where the host allows it.
- Put compute close to the database.
- Know ==each plan's limits before they bite==: timeouts, memory, connections,
  bandwidth, storage, build time.
- Prefer managed services for stateful parts.
- Note single points of failure, including people, and accept or remove each.
- Retire old hosts and the docs that describe them, including their addresses.
- If infrastructure is kept as code, treat its state file as a secret, since it
  holds values the output hides, and lock it so two runs cannot write it at
  once.

## Risks

- Deploys going to one host while addresses point at another.
- Connections exhausted under load.
- Settings that exist only in a dashboard, lost when a project is recreated.
- A forgotten old server still running, billed and unpatched.

## Deliverables

- Where each deployable runs (provider, project, region, plan), host
  configuration in the repo where supported, and plan limits and single points
  of failure noted.

## Done when

- The table, the deploy workflows, the server config and the docs all name the
  same hosts.
- No production setting that matters exists only in a dashboard, or each one
  that must is listed.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
