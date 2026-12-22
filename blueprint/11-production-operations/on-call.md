---
title: On-call
version: 1
changeability: easy
when: [team, critical]
ongoing: true
depends_on: [11-production-operations/alerting, 10-deployment/accounts-and-access]
feeds: [11-production-operations/incident-response, 11-production-operations/alerting]
concerns: [risk, knowledge-transfer]
---

## What breaks

An alert with nobody named to answer it fires into silence, and the outage
lasts until a user complains.

## Purpose

Alerts only help if a person sees them and can act. On-call names that person,
the hours, and who comes next, so a problem always reaches someone.

## Guidance

- Name who is reached when something breaks, at what hours, and how; outside
  those hours, decide what waits.
- ==Send alerts to a person, not a channel nobody watches==.
- Name who is next when the first person does not answer, and escalate
  automatically.
- Give whoever is on call the access, runbook and authority to roll back
  without asking (see 11-production-operations/incident-response).
- Hand over at each change of shift: what is open, what is fragile, what
  changed.
- Working alone, still decide what is allowed to wake you, and make everything
  else wait.
- Track how often on-call is interrupted, and fix the causes, not the people.

## Risks

- Everyone assuming someone else is watching.
- An on-call person without the access to fix what they were paged for.
- Pages so frequent that people stop answering.

## Deliverables

- A written on-call arrangement: who, which hours, how they are reached, who is
  next, and the handover.

## Done when

- A test alert reached the person on call, and escalated when unanswered.
- The person on call can reach the runbook and production access on their own.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
