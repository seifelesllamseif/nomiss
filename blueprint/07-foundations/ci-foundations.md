---
title: CI foundations
version: 1
changeability: easy
key: true
when: [users, team, critical]
ongoing: true
depends_on: [07-foundations/branching, 07-foundations/conventions, 07-foundations/tooling]
feeds: [09-quality/unit-testing, 09-quality/security-testing, 10-deployment/release-pipeline]
concerns: [risk]
---

## What breaks

A pipeline whose checks cannot fail lets broken changes merge while it shows
green.

## Purpose

CI runs the checks on every change, on a machine that is not yours, before it
reaches main. Its value is that it can say no.

## Guidance

- On every pull request and push to main, install from the lockfile without
  changing it, then format check, lint, typecheck, test and build, using the
  same scripts developers run (07-foundations/tooling).
- Make sure ==each check can fail==: look for commands or flags that force
  success, including passing when no tests are found. Break something on
  purpose and watch it go red.
- In a monorepo, check every app and package. If only affected ones run,
  confirm a change to shared code triggers its dependents.
- Build a fresh database from every migration and test against it
  (07-foundations/migrations).
- Make the checks required in branch protection.
- Give CI only the secrets it needs, never production database credentials,
  and none to pull requests from forks.
- Keep it fast enough that people wait for it.

## Risks

- A check that is a no-op until someone reads the script.
- Checks that are not required, so failing pull requests merge.
- Parts of a monorepo that are never built until deploy.
- Production credentials readable by any workflow change in a pull request.

## Deliverables

- A CI workflow covering every app, required checks on main, and a
  fresh-database job from migrations.

## Done when

- A pull request with a deliberate lint error, type error and failing test
  shows three failed checks and cannot be merged.
- No CI script ends in a command that forces success.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
