---
title: Release retrospective
version: 1
changeability: easy
when: [client, team]
ongoing: true
depends_on: [10-deployment/release-checklist]
feeds: [10-deployment/release-checklist, 10-deployment/release-pipeline, 11-production-operations/incident-response]
concerns: [risk, knowledge-transfer]
---

## What breaks

A release that went wrong without an outage leaves no record, so the same
slip, manual fix or surprise comes back on the next one.

## Purpose

Incidents get a review; releases that ran late, needed a hand fix or surprised
the team usually do not. A short look back after a release turns what went
wrong into a change to how releases are done, while people still remember it.

## Guidance

- Look back after every major release, and after any that needed a hotfix, a
  rollback or a step done by hand.
- Ask what went as planned, what surprised the team, what was done by hand,
  and what users noticed first.
- Compare the outcome with what was expected: the plan, the halt and widen
  criteria, the effect it was meant to have.
- Keep it blameless and about the process: the missing check, not who missed
  it.
- ==Every finding ends in a tracked change==: a release checklist item, a
  pipeline check, a test, or a step's Decision updated in the map.
- When the release caused an incident, the incident review covers it (see
  11-production-operations/incident-response); hold one review, not two.
- Keep each record short, linked to the release it covers, and read the last
  few before the next major release.

## Risks

- Looking back only after disasters, so small repeated slips never surface.
- Findings written down and never turned into work.
- Blame, so people stop saying what went wrong.

## Deliverables

- A short record per reviewed release: what happened, what surprised, and the
  changes it led to, each linked to where it was made.

## Done when

- The last major release has a record, and every change it named is done or
  tracked.
- At least one change in the release checklist, the pipeline or the map came
  from a retrospective.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
