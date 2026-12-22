---
title: User needs
version: 1
changeability: moderate
when: [users]
ongoing: false
depends_on: [01-idea/problem, 02-discovery/user-interviews, 02-discovery/market-research]
feeds: [03-product-definition/functional-requirements, 03-product-definition/non-functional-requirements, 03-product-definition/mvp]
concerns: []
---

## What breaks

Building the feature users asked for instead of the need behind it costs
weeks on something a simpler solution would have met.

## Purpose

Reduce interview requests to the few needs the first version must meet,
stated as needs so a simpler solution stays possible.

## Guidance

- Name the few needs the first version must meet, and force a ranking.
- Write each as ==a need, not a solution==; no technology or screen names.
- Back each with evidence: who said it and how often. A need nobody voiced is
  an assumption.
- Include the quiet needs: data not lost, data can be exported, works on
  their devices, fast enough. They feed non-functional requirements.
- Note who has each need, since it decides screens and permissions.
- Write what is explicitly not a need for the first version.

## Risks

- Needs written as features, locking in an expensive solution.
- A long unranked list the first version tries to meet in full.
- Quiet needs left out, then treated as bugs after launch.
- One loud user's need assumed to be shared.

## Deliverables

- The ranked needs with evidence and who has them, the quiet needs, and what
  is left for later.

## Done when

- No need on the list names a specific technology or screen.
- Each of the top three has evidence from more than one person, or is marked
  as an assumption.
- Data safety, data export and target devices are addressed as needs or
  explicitly excluded.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
