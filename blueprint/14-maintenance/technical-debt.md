---
title: Technical debt
version: 1
changeability: easy
when: [money, team, critical, scale]
ongoing: true
depends_on: [08-implementation/code-review]
feeds: [14-maintenance/refactoring, 14-maintenance/architecture-evolution, 13-growth/roadmap]
concerns: [knowledge-transfer]
---

## What breaks

Shortcuts buried in the code with no owner or trigger are found only when they
fail.

## Purpose

Technical debt is a shortcut that makes later work slower or riskier. Some is
wise; the problem is debt nobody can see.

## Guidance

- ==Move every debt marker in the code== into this node's Tasks, with file and
  line.
- For each, write what it costs to leave it and, for deliberate shortcuts, the
  trigger that means it must be paid.
- Delete stale markers.
- Rank debt in money, security and data paths above the rest.
- Pay debt where you are already working; count leftover flags, dead code and
  unused endpoints as debt.
- Give debt a place on the roadmap (see 13-growth/roadmap).
- Remove a workaround where you meet it; agents copy what the code already
  does.

## Risks

- Old markers everyone has learned to ignore.
- Debt only one person knows about.
- Large rewrites instead of fixing the specific shortcut.
- A shortcut in a payment or permission check treated as cleanup.

## Deliverables

- This node's Tasks with each debt item's location, cost and trigger, matching
  the markers in the code.

## Done when

- A search of the code for debt markers matches the Tasks list.
- Every item in money, security or data paths has a cost and a trigger written
  down.
- At least one debt item is on the roadmap or was paid in the last related
  work.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
