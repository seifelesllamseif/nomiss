---
title: Tooling
version: 1
changeability: easy
when: [team]
ongoing: true
depends_on: [07-foundations/conventions, 07-foundations/dev-environment]
feeds: [07-foundations/ci-foundations, 08-implementation/documentation]
concerns: [risk]
---

## What breaks

Routine commands kept in memory run differently for each person, and one day
against production.

## Purpose

Named, committed scripts let developers, CI and agents do the same thing the
same way.

## Guidance

- Put every routine command in one place with predictable names: run, build,
  test, lint, typecheck, format, database reset, type generation.
- Have CI call the same scripts.
- Make code generation a script, and fail CI when regenerated output differs
  from what is committed.
- Make scripts that touch shared or production systems take the target
  explicitly, and ==never default to production==.
- Keep git hooks fast and limited to staged files. CI stays the real check.
- Remove unused scripts and ones that only echo. Describe non-obvious ones in
  the README.

## Risks

- A script that runs against whatever environment is linked.
- Hooks so slow everyone skips them.
- CI and local runs using different commands.
- Generated types out of date with the database.

## Deliverables

- Named scripts for every routine task, used by CI, with a drift check for
  generated code and fast optional hooks.

## Done when

- Every command CI runs is a committed script a developer can run locally.
- No script that writes to a shared database or deploys runs without an
  explicit target.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
