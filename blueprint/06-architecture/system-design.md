---
title: System design
version: 2
changeability: moderate
when: [team, critical, scale]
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
- Where one action writes data and also has an outside effect (an email, a
  charge, an event), decide what happens when only one of them succeeds:
  record the effect with the write and send it after, or reconcile.
- For a workflow across several systems, name the one place that drives it,
  and how a run that stops halfway is finished or undone.
- For each copy of data (cache, replica, search index, another service),
  decide how stale it may be, and what users see right after their own change.
- Show hidden paths: database triggers that call out, callbacks from
  providers, scheduled jobs.
- Keep the diagram in the repo as text where you can, so it changes in the
  same pull request as the code and is reviewed with it.
- Give the notation meaning: each shape, line and colour stands for one kind
  of thing, with a legend, and the same levels across diagrams (the system in
  its context, its deployables, where they run).
- Give each outside service its own limit on connections, so a slow one cannot
  use up what the others need.

## Risks

- A diagram drawn once and confidently wrong.
- Boxes and arrows that mean something different in each diagram, readable
  only by whoever drew them.
- Long chains of calls the user waits on.
- Calls from the database that appear in no diagram or code search.
- Two systems writing the same data with no rule for which wins.
- A charge taken with no order saved, or an order saved whose email never
  goes, and nothing notices.

## Deliverables

- A diagram of every part and connection in or linked from the repo, with
  sync or async and failure behaviour per connection, and the system of record
  for each kind of data.

## Done when

- Every deployable and third party in the code appears on the diagram.
- A change that alters how the parts connect updates the diagram in the same
  pull request.
- The main workflow can be traced through it, with a failure behaviour for
  each step.
- Every workflow that crosses systems says what finishes or undoes a run that
  stopped halfway.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
