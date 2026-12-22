---
title: Assumptions
version: 1
changeability: easy
when: [money, client]
ongoing: true
depends_on: [01-idea/problem, 01-idea/value-proposition, 01-idea/initial-concept]
feeds: [02-discovery/validation-experiments, 02-discovery/technical-feasibility, 02-discovery/risks, 02-discovery/unknowns]
concerns: [risk]
---

## What breaks

Unwritten guesses get built on as facts, and the product fails on one nobody
thought to check.

## Purpose

Name what must be true for the product to work, so the weakest beliefs are
tested before the build depends on them.

## Guidance

- List what must be true about users, the technology, and outside
  dependencies (providers, platform rules, law, prices).
- Write each as a statement evidence could prove false.
- Mark how proven each is, and what breaks if it is false. Test
  ==the unproven, load-bearing ones== first.
- Include the technical ones that stay implicit: volumes, rates, provider
  limits and costs, whether a model or platform allows what you need.
- Update the list when a test confirms or kills an assumption.
- For an existing product, read assumptions from the code's hardcoded limits
  and single-value choices.

## Risks

- The assumption the design depends on is never written down.
- Only user assumptions listed, while a technical one fails.
- Testing the comfortable assumptions and skipping the risky one.

## Deliverables

- Assumptions grouped as users, technical and outside dependencies, each with
  how proven it is and what breaks if false.

## Done when

- Every assumption is written so evidence could prove it false.
- At least one technical and one outside-dependency assumption is listed.
- The riskiest assumption is named and has an experiment or spike planned.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
