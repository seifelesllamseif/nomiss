---
title: User workflows
version: 1
changeability: moderate
when: [users, money]
ongoing: false
depends_on: [02-discovery/user-interviews, 02-discovery/user-needs]
feeds: [03-product-definition/user-stories, 05-design/user-flows, 05-design/information-architecture, 06-architecture/database-design, 06-architecture/authorization]
concerns: []
---

## What breaks

A data model built from the happy path has no place for the steps, states and
handoffs people really go through.

## Purpose

Write the main job step by step as users do it today. Steps become screens,
the information passed becomes data, and the people involved become roles.

## Guidance

- Write the main job as numbered steps from trigger to outcome, including
  ==steps outside any software==.
- Mark who does each step; handoffs become roles, notifications and states.
- Mark what information each step needs and produces; it drafts the data
  model.
- Mark interruptions and returns; they need saved or resumable state.
- Note frequency, volume, and where and on what device it happens.
- Note the failure cases people already handle; they need edits, undo and
  history.
- For an existing product, compare the routes and main screens with how users
  describe the job.

## Risks

- Happy path only, so corrections and cancellations have no place.
- A missed handoff, so users fall back to messaging each other.
- A one-person workflow assumed when the job involves a team.

## Deliverables

- The main workflow as numbered steps with who does each, the information per
  step, and the interruptions, handoffs, failures and volumes.

## Done when

- The workflow runs from a real trigger to a real outcome.
- Every handoff between people is marked and has a named state.
- Every piece of information in it can be traced to a step that creates it.
- At least one failure or correction case is written for the main job.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
