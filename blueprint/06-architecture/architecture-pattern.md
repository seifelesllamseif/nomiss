---
title: Architecture pattern
version: 2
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
  different scaling, security isolation, or another team owning it, and only
  once its boundary has held in running code.
- Count the deployables the pattern creates; each is one more thing to build,
  deploy, monitor and roll back.
- Decide where business logic lives (app server, database, edge) and keep it
  in one place.
- Decide how code is arranged inside each deployable (by layer, or with the
  domain kept apart from frameworks and storage), and keep to it.
- Decide how the pieces talk: direct calls, or events through a queue. Events
  decouple the pieces but make a flow harder to follow and debug.
- Add event sourcing, separate read and write models, or a message bus only
  for a concrete need; each is hard to take out once data depends on it.
- Write down how the pieces share data; two services writing the same tables
  are one service.
- Name the pattern in one line and draw the deployables (see
  10-deployment/deployables).
- Enforce which layer may use which with an import rule, so a wrong import
  fails a check instead of waiting for a reviewer.
- Give each module a small way in that hides its workings, and have callers and
  tests use only that.

## Risks

- Many services for a tiny team: network problems in place of function calls.
- Dozens of loose functions with no shared error handling or logging.
- Business rules in database triggers that nobody reading the app knows about.
- Module boundaries that exist only in folder names.
- Event sourcing or a message bus adopted by fashion, then too entangled to
  remove.

## Deliverables

- The pattern in one line with its reason, the list of deployables, where
  business logic lives, how code is arranged inside each, and how the pieces
  talk.

## Done when

- The folder structure and the deployables list match the named pattern.
- Anyone on the project can say which deployable a given feature runs in.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
