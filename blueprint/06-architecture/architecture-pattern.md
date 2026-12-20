---
title: Architecture pattern
version: 1
changeability: hard
ongoing: false
depends_on: [06-architecture/technology-selection, 03-product-definition/non-functional-requirements]
feeds: [06-architecture/system-design, 07-foundations/project-structure, 10-deployment/deployables]
concerns: [risk]
---

## What breaks

A system cut into more pieces than it needs, or with logic hidden where nobody
looks, becomes hard to follow, deploy and change safely.

## Purpose

Decide how many pieces the system is cut into and where its logic lives;
choosing the simplest pattern on purpose avoids accidental complexity.

## Guidance

- ==Default to one deployable== with code grouped by feature and clear module
  boundaries.
- Split a piece out only for a concrete reason: a different runtime, very
  different scaling, security isolation, or another team owning it.
- Count the deployables the pattern creates; each is one more thing to build,
  deploy, monitor and roll back.
- Decide where business logic lives (app server, database, edge) and keep it
  in one place.
- Write down how the pieces share data; two services writing the same tables
  are one service.
- Name the pattern in one line and draw the deployables (see
  10-deployment/deployables).

## Risks

- Many services for a tiny team: network problems in place of function calls.
- Dozens of loose functions with no shared error handling or logging.
- Business rules in database triggers that nobody reading the app knows about.
- Module boundaries that exist only in folder names.

## Deliverables

- The pattern in one line with its reason, the list of deployables, and where
  business logic lives.

## Done when

- The folder structure and the deployables list match the named pattern.
- Anyone on the project can say which deployable a given feature runs in.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
