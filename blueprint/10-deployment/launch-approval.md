---
title: Launch approval
version: 1
changeability: easy
ongoing: false
depends_on: [10-deployment/release-checklist, 09-quality/acceptance-testing]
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
- The decision, its conditions and the people watching after launch are
  recorded.

## From experience

<!-- Your own incidents and near misses, first person. Agents never write here. -->
