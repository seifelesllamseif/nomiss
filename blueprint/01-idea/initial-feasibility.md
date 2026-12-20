---
title: Initial feasibility
version: 1
changeability: easy
ongoing: false
depends_on: [01-idea/initial-concept, 01-idea/assumptions]
feeds: [02-discovery/technical-feasibility, 02-discovery/risks, 06-architecture/technology-selection]
concerns: [risk, cost]
---

## What breaks

A part that cannot be built, or cannot be built by this team, is found after
the screens around it are done.

## Purpose

A quick, honest list of the parts nobody is sure can be built, so discovery
tests the right things.

## Guidance

- Mark each part of the concept as done before, done by others, or not sure.
  Only the last two need work.
- ==Check outside access first==: does the API or data source exist, is it open,
  do its terms allow this use, what are its limits.
- Check platform rules and what the chosen form cannot do.
- Name the known hard problems in the concept; each is a project of its own.
  For an existing product, list the parts that are still fragile.
- Estimate the costs that grow per user or per action. Cost above what users
  pay is not feasible.
- Be honest about the team's skills and whether the product needs people on
  call; change scope or tools if not.
- Holding other people's money is a licensing problem: use a provider that
  holds funds, or cut it.

## Risks

- An API or data source assumed open that is closed or forbids the use.
- A platform rule that kills the core feature after it is built.
- Per-use costs unchecked until real traffic arrives.

## Deliverables

- The parts marked known, learnable or uncertain, external dependencies
  checked, and a rough note of costs per use.

## Done when

- Every external API or data source is confirmed reachable and permitted, or
  listed as an unknown.
- The uncertain parts are handed to technical feasibility.
- Nothing depends on a platform capability nobody has checked.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
