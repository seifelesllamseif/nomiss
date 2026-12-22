---
title: Documentation upkeep
version: 1
changeability: easy
when: [client, team]
ongoing: true
depends_on: [08-implementation/documentation, 07-foundations/dev-environment]
feeds: [08-implementation/documentation, 07-foundations/dev-environment]
concerns: [knowledge-transfer]
---

## What breaks

Docs that drifted from the code send whoever follows them, under pressure, the
wrong way.

## Purpose

Wrong docs are worse than none: a teammate or agent follows them confidently.
This step checks the docs against the system and fixes the gap.

## Guidance

- ==Run setup from a clean checkout== on a fresh machine or container, and fix
  every step that fails or needs a question.
- Check every command, version, service and path the README and agent
  instruction files name.
- Match the environment variable list to what the code reads.
- Check runbooks, restore and deploy steps against the current system.
- Mark superseded decision records instead of editing them.
- Keep docs next to the code, update them in the same change, and generate what
  can be generated.
- Delete wrong docs nobody will fix, and keep secrets out of docs.

## Risks

- A README describing scripts or services removed long ago.
- Setup that works only on the author's machine.
- Secrets pasted into docs.
- Agent instructions pointing at old paths.

## Deliverables

- A working setup guide, an environment variable list that matches the code,
  runbooks and agent instructions checked.

## Done when

- Someone new, or a fresh container, set the project up from the README with
  no unrecorded questions.
- Every command and path named in the README and agent instruction files
  exists.
- The environment variable list matches what the code reads.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
