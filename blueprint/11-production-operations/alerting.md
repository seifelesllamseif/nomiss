---
title: Alerting
version: 1
required_from: 10
changeability: easy
key: true
when: [users, money, critical]
ongoing: true
depends_on: [11-production-operations/availability, 11-production-operations/error-tracking]
feeds: [11-production-operations/incident-response]
concerns: [risk]
---

## What breaks

Without alerts that matter, problems wait for a user to report them, and noisy
alerts get muted along with the one that mattered.

## Purpose

Alerting makes the problem come to you. It is the difference between having
monitoring and monitoring that works.

## Guidance

- ==Alert on what users feel==: downtime, error spikes, a critical flow failing,
  latency past a line. Not on resource use alone.
- Give every alert an owner and a destination a person will see.
- Delete or retune any alert whose right response is to ignore it.
- Keep two levels: now, and today.
- Alert on absence too: expected activity missing, a scheduled job that did not
  run.
- With a reliability target, alert on how fast the failures it allows are used
  up, not on single errors.
- Check that an alert stops soon after the fault is fixed.

## Risks

- Alert fatigue, and the important alert muted with the rest.
- One destination: one person, one phone, away.
- Untested alerts firing into a dead endpoint.

## Deliverables

- Alerts for downtime, error spikes and each critical flow, a dead-man alert for
  scheduled jobs, and a destination and owner for each.

## Done when

- Each alert has fired once on purpose and reached its owner.
- In a normal week, nothing fires that did not need action.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
