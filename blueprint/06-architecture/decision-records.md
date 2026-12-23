---
title: Decision records
version: 1
changeability: easy
when: [client, team]
ongoing: true
depends_on: [06-architecture/technology-selection, 06-architecture/architecture-pattern]
feeds: [14-maintenance/architecture-evolution, 08-implementation/documentation]
concerns: [knowledge-transfer]
---

## What breaks

Choices made for a good reason get undone or re-argued, because the code shows
what was decided but never why.

## Purpose

Keep a short note of each important decision, written when it is made, where
the code lives.

## Guidance

- Write one for each decision that is hard to reverse or easy to question.
- Keep it short: context, decision, options rejected and why, consequences,
  and what would make you revisit it.
- Keep them in one agreed place that people can find.
- ==Never edit a past record== to match a new decision; supersede it with a new
  one.
- Write it at the moment of deciding, while the rejected options are fresh.
- The map's Decision and Rationale sections can serve as these records; say so
  and keep only one copy.
- Link the record from code that would otherwise look wrong.
- Sort decisions by how hard they are to undo: review the hard ones slowly and
  in writing, and let whoever owns the easy ones decide fast.
- Read the records before proposing to change what they settle.

## Risks

- Decisions that live only in chats or one person's head.
- Records so formal that nobody writes them.
- Records edited in place, hiding what was believed when.
- Two places holding decisions that disagree.

## Deliverables

- One agreed place for decision records, and a record for each hard-to-change
  decision so far.

## Done when

- Every step marked `changeability: hard` that the project has decided has a
  record, or a Decision and Rationale in the map, naming the options rejected.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
