---
title: Alerting
version: 1
changeability: easy
ongoing: true
depends_on: [11-production-operations/availability, 11-production-operations/error-tracking, 11-production-operations/metrics]
feeds: [11-production-operations/incident-response]
concerns: [risk]
---

## Purpose

Seeing a problem requires looking. Alerting is what makes the problem come to
you. It is the difference between monitoring you have and monitoring that works.

## Guidance

- Alert on what users feel: the site is down, errors spiked, a critical flow
  (sign-up, payment, invitation) stopped succeeding, latency crossed a line.
  Not on CPU at 80 percent.
- Every alert has a destination a human will actually see, and an owner. An
  alert to an inbox nobody reads is not an alert.
- Every alert should be actionable. If the right response to an alert is "ignore
  it", delete or retune it. Noise trains everyone to ignore the real one.
- Two levels are enough: interrupt me now, and look at this today.
- Alert on the absence of things too: no sign-ups in a day that normally has
  dozens, a nightly job that did not run.

## Risks

- Alert fatigue: too many alerts, and the important one is muted with the rest.
- Single destination: one person, one phone, on holiday.
- Alerts that were never tested fire into a dead webhook.

## Deliverables

- Alerts for downtime, error spikes, and failure of each critical flow.
- A dead-man alert for scheduled jobs.
- A destination and owner for each.

## Done when

- Each alert has fired once on purpose and reached its owner.
- In a normal week, nothing fires that did not need action.

## From experience

<!-- Your own incidents and near misses, first person. Agents never write here. -->
