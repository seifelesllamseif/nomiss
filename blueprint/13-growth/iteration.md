---
title: Iteration
version: 1
changeability: easy
when: [money, scale]
ongoing: true
depends_on: [12-analytics-feedback/feedback-triage, 12-analytics-feedback/funnels, 12-analytics-feedback/feature-adoption]
feeds: [13-growth/roadmap, 03-product-definition/prioritization, 13-growth/experimentation]
concerns: []
---

## What breaks

Several changes shipped together with no expected effect leave nobody able to
say which one helped.

## Purpose

Iteration is the loop from a learning to a shipped change and back to checking
whether it worked. Without it, analytics changes nothing.

## Guidance

- Write each learning as one sentence with its evidence.
- Ship ==the smallest change that tests it==, and write down beforehand what should
  move and where you will look.
- Ship changes apart enough to tell them apart; flag risky ones (see
  13-growth/experimentation).
- Add the events for the new path in the same change.
- Link the change to its learning both ways, so the user who asked can be told.
- Check afterwards and record the result, including "no effect"; remove what
  did nothing.

## Risks

- One large customer's request treated as a trend.
- Changes with no expected outcome, so every result reads as success.
- Measuring too early or on too few users.
- Only ever adding, never removing.

## Deliverables

- Learnings recorded with evidence and linked to their work; for each change,
  the expected effect, where measured, and the result.

## Done when

- The last few changes each name their learning and the signal checked
  afterwards.
- At least one change was judged "no effect" and removed or recorded.
- A user who reported a problem that was fixed was told.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
