---
title: Team
version: 1
changeability: moderate
when: [team]
ongoing: true
depends_on: [04-planning/budget, 04-planning/milestones, 01-idea/opportunity-assessment]
feeds: [04-planning/estimates, 08-implementation/code-review, 10-deployment/accounts-and-access, 11-production-operations/on-call]
concerns: [knowledge-transfer, risk]
---

## What breaks

When nobody owns a role, its work is skipped until it fails, and what only one
person knows leaves with them.

## Purpose

Say who does the work and who decides. A solo developer is a team of one with
gaps to name. 10-deployment/accounts-and-access covers who can log in to
production; this step covers who is responsible.

## Guidance

- List the roles the project needs: product decisions, design, building,
  testing, operations, support, and money and legal.
- Put a name against each role, even when it is the same name every time.
- ==Name the gaps you will not cover== and how each is handled: hire, contract,
  learn, or leave out on purpose.
- Name who decides scope, who approves a release, and who is called when
  production breaks.
- Write the real time each person can give, next to what the milestones need.
- Find what only one person knows or can do, and plan a second person or
  written notes for it.
- For contractors and freelancers, agree their access, who owns their work
  (see 04-planning/legal-and-compliance), and how they hand over when they
  leave.
- For client work, name the client's people too: who decides, who tests, who
  supplies content.

## Risks

- One person who is the only one able to deploy, pay a bill or answer users.
- A role everyone assumes someone else has.
- A contractor leaving with knowledge and access nobody wrote down.

## Deliverables

- A role list with a name or a written gap for each, the decision makers, each
  person's available time, and the single points of knowledge.

## Done when

- Every role has a name or a gap with a plan.
- Scope, release and production decision makers are named.
- Each single point of knowledge has a second person or written notes.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
