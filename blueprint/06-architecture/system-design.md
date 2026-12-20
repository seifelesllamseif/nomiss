---
title: System design
version: 1
changeability: moderate
ongoing: true
depends_on: [06-architecture/architecture-pattern, 02-discovery/user-workflows]
feeds: [06-architecture/api-contracts, 06-architecture/integrations, 08-implementation/background-jobs, 10-deployment/deployables]
concerns: [risk, knowledge-transfer]
---

## What breaks

Without one true picture of how the parts talk, a slow or failing piece takes
down more than it should, and nobody can say where data goes.

## Purpose

Draw how the app, its data, jobs and every third party connect, so failures
can be reasoned about and the project can pass between people.

## Guidance

- Draw every part and every connection, labelled with what it carries and how.
- Mark which calls the user waits for; move slow or unreliable work to
  background jobs.
- Trace the main workflows end to end; steps that cross several systems are
  where failures come from.
- For each connection, write what happens when the other end is
  ==slow, down or answers twice==.
- Mark where the data of record lives for each kind of data.
- Show hidden paths: database triggers that call out, callbacks from
  providers, scheduled jobs.
- Keep the diagram in the repo in an editable form, and update it with the
  change that alters it.

## Risks

- A diagram drawn once and confidently wrong.
- Long chains of calls the user waits on.
- Calls from the database that appear in no diagram or code search.
- Two systems writing the same data with no rule for which wins.

## Deliverables

- A diagram of every part and connection in or linked from the repo, with
  sync or async and failure behaviour per connection, and the system of record
  for each kind of data.

## Done when

- Every deployable and third party in the code appears on the diagram.
- The main workflow can be traced through it, with a failure behaviour for
  each step.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
