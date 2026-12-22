---
title: Regulations
version: 1
changeability: hard
key: true
when: [users]
ongoing: true
depends_on: [01-idea/target-audience, 03-product-definition/scope-boundaries, 03-product-definition/non-functional-requirements]
feeds: [06-architecture/personal-data, 06-architecture/infrastructure, 10-deployment/legal-pages]
concerns: [privacy, risk, accessibility]
---

## What breaks

A rule found after launch forces changes to where data lives, what is kept and
who may sign up, the hardest things to change once there is data.

## Purpose

Laws and rules decide retention, consent, data location, payments scope and
which markets can launch. The legal reading can stay with a lawyer; this step
records which apply and what each asks of the build.

## Guidance

- Start from where users live, where the business is, and where data is
  stored and processed.
- Check each area: data protection where users live, sector rules for the
  domain, age rules if children may use it, accessibility law, payment,
  consumer and tax rules, and export or data-location rules.
- For each rule that applies, ==write what it requires of the build==:
  retention, consent, data location, records to keep, features to add, markets
  to leave out.
- Send each requirement to the step that builds it.
- Note what each answer rests on, such as the planned markets or the data
  collected, and revisit when that changes.
- Get legal advice where the stakes are high or the answer is unclear, and
  record who gave it.
- Prefer designs that make rules easy to meet: collect less, keep data in one
  region, let a provider carry payment and tax duties where it can.

## Risks

- A new market or kind of data added without checking what it brings.
- Data stored where the law does not allow it, found when moving it is
  costly.
- Treating a provider's compliance as covering your own duties.

## Deliverables

- A list of the laws and rules that apply, each with what it requires of the
  build, where that requirement went, and what the answer rests on.

## Done when

- Every area above is marked applies or does not, with a reason.
- Every requirement points at the step that builds it.
- The list was checked against the markets and data in the current plan.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
