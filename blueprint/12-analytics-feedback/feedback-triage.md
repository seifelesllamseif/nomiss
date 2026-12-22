---
title: Feedback triage
version: 1
changeability: easy
when: [scale]
ongoing: true
depends_on: [12-analytics-feedback/user-feedback, 12-analytics-feedback/bug-reports, 12-analytics-feedback/feature-requests, 12-analytics-feedback/support]
feeds: [09-quality/bug-triage, 03-product-definition/prioritization, 13-growth/iteration, 13-growth/roadmap]
concerns: []
---

## What breaks

Feedback nobody owns is read by no one, so a pattern repeated many times looks
like scattered one-offs until users leave.

## Purpose

Triage is the regular moment someone reads everything that came in and sends
each item where it belongs. Without it, feedback piles up and users stop giving
it.

## Guidance

- Give triage an owner and a rhythm the team keeps.
- Cover every channel; ==give each item one outcome==: fix, plan, answer, decline
  with a reason, or ask for more.
- Tag by theme and count across channels.
- Check strong themes against analytics, and strange numbers against what users
  said.
- Send bugs to 09-quality/bug-triage with the user's context; send other
  decisions to the step they affect.
- Close the loop with users, and decline what will never be done.

## Risks

- A feedback inbox collected but never read.
- Acting on the latest or loudest item instead of the most common.
- Triage that ends in "noted" with no outcome.

## Deliverables

- A named owner and rhythm, a theme count, an outcome per item, decisions
  recorded where the work lives.

## Done when

- No item older than the last triage is without an outcome.
- The top themes are known, each with a decision and where it was recorded.
- Users whose items were fixed or declined have been told.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
