---
title: Technology selection
version: 2
changeability: hard
ongoing: false
depends_on: [03-product-definition/non-functional-requirements, 02-discovery/technical-feasibility]
feeds: [06-architecture/architecture-pattern, 06-architecture/infrastructure, 06-architecture/decision-records, 14-maintenance/dependency-updates]
concerns: [risk, cost]
---

## What breaks

A stack picked out of habit turns out unable to meet a requirement, and
swapping it once there are users means rewriting code and moving data.

## Purpose

Choose the stack on purpose, from the requirements, and write it down with why
each part was picked.

## Guidance

- Start from the requirements: platforms, languages and text direction,
  offline, real-time, expected load, where users live.
- Prefer what you, or whoever maintains it after you, already know well.
- Check each candidate's maintenance, support window, upgrade history and docs.
- Write down ==what each managed service locks you into== and what leaving would
  take; check pricing at the size you expect.
- Keep the number of languages and runtimes small.
- Pick tools only for the parts needed now (see blueprint/_system-parts.md).
- Write the stack as one sentence, with one line of why per part, in a
  decision record.
- Spend new or unproven tools only where the product is unlike others, and use
  well-understood ones for the rest. Weigh years of running a tool above the
  time it takes to learn.
- Note when support ends for each part, and plan its replacement before then.

## Risks

- A tool chosen for novelty, with no help when it breaks.
- A hard requirement the stack cannot meet, found halfway through.
- Two frameworks for the same job in one repo.
- Lock-in nobody priced, with no way out short of a rewrite.

## Deliverables

- The stack in one sentence with a reason per part, the lock-in and exit cost
  of each managed service, and a decision record for each hard-to-change part.

## Done when

- The dependency manifests match the written stack, with no second framework
  doing the same job.
- Every non-functional requirement has a named part of the stack that meets it.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
