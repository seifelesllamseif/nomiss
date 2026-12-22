---
title: Launch approval
version: 2
changeability: easy
when: [client, team]
ongoing: false
depends_on: [10-deployment/release-checklist, 09-quality/acceptance-testing, 09-quality/access-control-testing, 11-production-operations/error-tracking, 11-production-operations/alerting, 11-production-operations/availability, 11-production-operations/logs, 11-production-operations/backups-and-restore, 12-analytics-feedback/event-tracking]
feeds: [10-deployment/release-checklist, 11-production-operations/incident-response]
concerns: [risk, knowledge-transfer]
---

## What breaks

A launch nobody explicitly approved ships known gaps to people who were never
told about them.

## Purpose

Someone named says go, with the known risks in front of them, and the decision
is on record.

## Guidance

- Name who decides go or no-go; for a client, it is the client, in writing.
- Agree ==the go criteria before the launch==, so the decision is a check.
- The go criteria include what production needs from the first user on:
  errors tracked, alerts that reach a person, uptime checked, logs kept, a
  restore tested, and the success signal tracked.
- Give the approver a short summary: what launches, checklist result, known
  issues and workarounds, what was deferred, how to roll back.
- Decide who watches production after launch and who can roll back, and launch
  when they are available.
- Record who approved, what they saw and any conditions; mark the step
  `approval: approved` in the map.
- Record what blocked a no-go, and say which later major releases need the same
  decision.

## Risks

- Nobody owns the decision, so the launch happens by default.
- Approval given on a summary that left out a critical issue.
- Nobody watching after launch, so users report the first problem.

## Deliverables

- The named approver, written go criteria, and a recorded decision with what
  the approver saw.

## Done when

- The approver is named and the go criteria were agreed before the launch.
- Error tracking, alerting, uptime checks, logs, a tested restore and event
  tracking are in place, or the approver saw each gap and accepted it.
- The decision, its conditions and the people watching after launch are
  recorded.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
