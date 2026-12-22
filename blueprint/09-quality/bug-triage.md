---
title: Bug triage
version: 1
changeability: easy
when: [client, team, scale]
ongoing: true
depends_on: [07-foundations/repository]
feeds: [14-maintenance/bug-fixes, 09-quality/regression-testing, 13-growth/roadmap]
concerns: [security]
---

## What breaks

Bugs scattered across messages and memory, with no severity, let a serious one
sit unowned until it reaches users.

## Purpose

Triage puts every bug in one place and decides how bad each one is and what
happens next.

## Guidance

- ==Route every source into one tracker==: testing, user reports
  (12-analytics-feedback/bug-reports), error tracking, support.
- Use a report template: steps, expected, actual, environment, version, user
  id (not email), screenshot or recording.
- Write a severity scale with examples so two people rate a bug the same.
  Keep severity (how bad) apart from priority (when to fix).
- Triage each new bug, and always before a release: reproduce, set severity,
  link duplicates, then give it an owner, a backlog place, or a won't-fix
  reason.
- Keep security bugs private until fixed.
- Release with no open blockers; list and accept known high bugs
  (09-quality/acceptance-testing).
- Tell reporters what happened, and label regressions and product areas.

## Risks

- Nobody knowing what is open.
- A backlog so long that new blockers hide in it.
- A security bug made public before it is fixed.
- Every bug marked urgent, or reports closed as cannot reproduce.

## Deliverables

- One tracker with a report template, a severity scale, a triage and release
  rule, and a private path for security reports.

## Done when

- Every bug source named above feeds the tracker.
- No bug is open without a severity and an outcome.
- No blocker is open at release.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
