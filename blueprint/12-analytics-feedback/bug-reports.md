---
title: Bug reports
version: 1
changeability: easy
when: [users]
ongoing: true
depends_on: [12-analytics-feedback/user-feedback, 11-production-operations/error-tracking]
feeds: [09-quality/bug-triage, 09-quality/regression-testing, 12-analytics-feedback/feedback-triage]
concerns: [privacy, security]
---

## What breaks

Bug reports without version or context, or sent to one person, take weeks to
reproduce or are lost.

## Purpose

Error tracking catches crashes; users catch everything else. A report that
lands nowhere, or cannot be reproduced, wastes the favour and the user stops
reporting.

## Guidance

- Let users report ==from where the problem happens==, including error screens.
- Attach version, build, platform, user id, screen and request or error id,
  and link the report to the error-tracking event.
- Send reports to the issue tracker where bug triage sees them (see
  09-quality/bug-triage), not to a personal inbox.
- Ask only what makes it reproducible: what you did, expected, got.
- Merge duplicates and count them; tell the reporter when it is fixed.
- Scrub screenshots, logs and form state of secrets and personal data.
- Give security issues a private contact, never the public tracker.

## Risks

- Reports with no version or user id, so nobody can find the logs.
- Reports lost in one person's inbox.
- A vulnerability visible on a public board before it is fixed.
- Personal data in attachments, stored outside the data inventory.

## Deliverables

- An in-product report path with context, landing in the issue tracker, and a
  private security contact.

## Done when

- A test report from production reached the tracker with its context and could
  be matched to the user's logs and errors.
- Every recent report has a triage outcome, and fixed ones were answered.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
