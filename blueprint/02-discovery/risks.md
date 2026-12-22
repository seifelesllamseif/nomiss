---
title: Risks
version: 1
changeability: easy
when: [money, client, critical]
ongoing: true
depends_on: [01-idea/assumptions, 02-discovery/validation-experiments, 02-discovery/technical-feasibility, 02-discovery/business-feasibility]
feeds: [02-discovery/unknowns, 03-product-definition/scope-boundaries, 06-architecture/decision-records, 06-architecture/security-and-privacy]
concerns: [risk]
---

## What breaks

A risk nobody wrote down arrives as a surprise, with no warning sign watched
and no response designed in.

## Purpose

List what could kill the product or hurt its users, each with an early sign
to watch and a response that shapes the design.

## Guidance

- Ask what could kill it: users, technical limits, dependencies, platform
  rules, legal and privacy, and people (one person holding the knowledge).
- Write each with ==the early sign== that would show it coming.
- Rate likelihood and impact roughly, to rank them.
- Give each serious risk a response: avoid, reduce, accept with a reason, or
  watch. Note where a response changes the architecture.
- Include risks to users: leaked data, lost records, wrong numbers shown as
  correct.
- Revisit the list when assumptions change and before major releases; close
  what no longer applies.

## Risks

- Generic risks that suggest no action.
- Risks with no early sign.
- Dependency and platform risks ignored as out of your control.

## Deliverables

- A ranked list of risks with likelihood, impact, early sign and response,
  and the decisions they led to.

## Done when

- Every high-impact risk has an early warning sign someone can check.
- Every high-impact risk has a response: avoid, reduce, accept or watch.
- Risks to users' data are on the list.
- Each "reduce" response is traceable to a decision or task elsewhere in the
  map.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
