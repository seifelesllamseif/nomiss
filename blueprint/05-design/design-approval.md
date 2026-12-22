---
title: Design approval
version: 1
changeability: easy
when: [client, team]
ongoing: false
depends_on: [05-design/ui-design, 05-design/responsive-behavior, 05-design/accessibility, 05-design/usability-testing]
feeds: [08-implementation/frontend, 09-quality/acceptance-testing]
concerns: []
---

## What breaks

Without a recorded sign-off, designs keep changing during the build and the
same screens are rebuilt several times.

## Purpose

Agree with whoever decides on design that the designs are ready to build, so
later changes become visible decisions instead of quiet rework.

## Guidance

- Name who approves. For client work, get it in writing somewhere you can link
  to.
- Approve ==a complete hand-off, not the happy path==: every state, breakpoints,
  tokens, the accessibility target, real content and required languages.
- Have an engineer review before approval for cost, missing data and undrawn
  states.
- Record what was approved (version, link, approver) and build against it.
- Decide how changes after approval are requested and approved; none go
  straight to a developer.
- For solo work, a note in the project map that the design is frozen for this
  release is enough.

## Risks

- No clear approver, so feedback arrives late and contradicts itself.
- Only happy-path screens approved, then disputes over the states never shown.
- Design changes during the build with no record.
- Engineers seeing the design for the first time after approval.

## Deliverables

- A recorded approval (who, which version, where), a complete hand-off, and a
  rule for changes after approval.

## Done when

- The approver is named and the approval is recorded with a link to the
  approved version.
- An engineer has reviewed the designs, and their concerns are resolved or
  recorded.
- The approved hand-off includes all states and breakpoints for the core
  screens.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
