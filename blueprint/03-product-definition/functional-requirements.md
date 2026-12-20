---
title: Functional requirements
version: 1
changeability: moderate
ongoing: true
depends_on: [02-discovery/user-workflows, 03-product-definition/personas]
feeds: [03-product-definition/user-stories, 06-architecture/system-design, 06-architecture/api-contracts, 06-architecture/database-design]
concerns: []
---

## What breaks

A rule that was only ever said aloud gets enforced in one screen and not on
the server, so other paths bypass it.

## Purpose

List what the system does and the rules it enforces, so architecture designs
for it and tests check against it.

## Guidance

- Group by capability, not by screen.
- For each, write who can do it, inputs, outputs and the rules: limits,
  validations, states and who may change them.
- Write the allowed state transitions for anything with a lifecycle.
- Include ==the unglamorous ones==: account deletion, data export, password
  reset, email change, admin tools, notifications.
- For an existing product, list what the routes, endpoints and flags do
  first, then add what is planned, marked as planned.
- Give each requirement a stable name, and update the list in the same change
  as the feature.

## Risks

- Only the happy path, so errors, permissions and concurrent edits are
  decided during implementation.
- Business rules enforced in the frontend but not the backend.
- A list that no longer matches the code.
- Layout detail here instead of in design.

## Deliverables

- Capabilities with who, inputs, outputs and rules; state transitions for
  each lifecycle; each marked built or planned.

## Done when

- Every route and API endpoint traces to a requirement, and every built
  requirement traces to code.
- Every entity with a status field has its allowed transitions written down.
- Account deletion, password reset and admin capabilities are on the list or
  explicitly out of scope.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
