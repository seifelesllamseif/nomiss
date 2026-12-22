---
title: Bug fixes
version: 1
changeability: easy
when: [users]
ongoing: true
depends_on: [09-quality/bug-triage, 12-analytics-feedback/bug-reports, 11-production-operations/error-tracking]
feeds: [09-quality/regression-testing, 14-maintenance/technical-debt]
concerns: []
---

## What breaks

A fix in the one path that was reported, with no test, leaves the same bug in
sibling code and lets it come back.

## Purpose

Bugs that wait teach users the product is not looked after. Know what is open
and how long it has waited, and fix the right ones in order.

## Guidance

- Keep one list of open bugs from every source, ordered by harm (see
  09-quality/bug-triage).
- Know the age of the oldest open bug and how long bugs usually wait.
- ==Reproduce first==; if you cannot, add the logging that would let you.
- Write a failing test first (see 09-quality/regression-testing), and fix the
  cause where every caller routes through.
- Confirm in production after deploy, and tell the reporter.
- Close what you will not fix, with a reason.
- If users run installed versions, check whether old ones need a server-side
  workaround.

## Risks

- A backlog too long to read, hiding new serious bugs.
- Fixes without tests that come back.
- The same bug left in sibling code.
- "Fixed" bugs merged but not deployed, or deployed to one platform only.

## Deliverables

- One list of open bugs with severity and age, a regression test per fix, and
  a reply to the reporter.

## Done when

- The open bug count and the oldest open bug's age can be stated.
- No high-severity bug is open without an owner.
- The last few fixes each came with a test and were confirmed in production.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
