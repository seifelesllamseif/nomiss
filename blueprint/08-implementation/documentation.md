---
title: Documentation
version: 2
changeability: easy
when: [public, client, team]
ongoing: true
depends_on: [07-foundations/dev-environment, 07-foundations/project-structure, 07-foundations/env-and-secrets]
feeds: [14-maintenance/documentation]
concerns: [knowledge-transfer]
---

## What breaks

Without written setup steps and reasons, the next person cannot run the
project and undoes choices they did not know were deliberate.

## Purpose

Docs let someone other than the author, an agent included, work on the
project. Wrong docs are worse than none.

## Guidance

- Make the README cover what this is, how to run and test it, how it ships,
  and where each part runs.
- Test the setup steps on a fresh clone.
- Document every environment variable in each app's example env file (see
  07-foundations/env-and-secrets).
- ==Comment why, not what==: the quirk or limit behind odd code, with a link.
  Delete comments the code has outgrown.
- Record big decisions in decision records (06-architecture/decision-records)
  or the map's Decisions.
- Keep docs next to the code so they change with it. Generate API references
  from the schema.
- Decide where documents that are not code live (specs, designs, contracts,
  meeting notes): one shared-owned place for each kind, linked from the README.
- Put operational procedures in runbooks under phase 11.

## Risks

- A README that stopped being true.
- Knowledge that lives in one person's head.
- Comments that contradict the code.
- Docs nobody opens while coding.
- Specs and contracts spread across personal drives and chats, lost when
  someone leaves.

## Deliverables

- A README with setup, test, deploy and where-it-runs, a complete example env
  file per app, comments with reasons, and recorded decisions.

## Done when

- Someone new, or a fresh machine, gets the project running from the README
  alone.
- Every variable the code reads is in an example env file with a description.
- The README's deploy section matches how production is actually deployed.
- The README links the one place for each kind of document that is not code.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
