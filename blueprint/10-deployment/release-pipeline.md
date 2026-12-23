---
title: Release pipeline
version: 2
changeability: moderate
key: true
when: [users, money, team, critical]
ongoing: true
depends_on: [10-deployment/deployables, 07-foundations/ci-foundations, 10-deployment/environment-config]
feeds: [10-deployment/rollback, 10-deployment/migrations, 11-production-operations/error-tracking, 09-quality/regression-testing]
concerns: [risk, security]
---

## What breaks

Without one pipeline, what is live depends on who deployed last and from where,
and fixes that exist on no commit get lost.

## Purpose

One road from a merged change to production, the same every time, with every
release a commit you can name.

## Guidance

- ==Give every deployable a pipeline==; anything shipped by a hand-typed command
  drifts from main.
- Run gates (build, checks, tests, migration check) before the deploy, and stop
  the release when one fails.
- Build once and promote the artifact that passed checks, named by its checksum
  and not by a tag or branch that can move.
- Where a deployable ships as a container image, pin its base image, keep
  secrets out of the image, and run it as a non-root user.
- Give each change a preview where the host supports it, with preview config
  (see 10-deployment/environment-config).
- Deploy production only from the default branch or a tag, through a protected
  environment a team can trigger, with short-lived CI credentials.
- Stamp each release with its commit in error tracking and upload symbols in
  the same run (see 11-production-operations/error-tracking).
- Order database changes around code (see 10-deployment/migrations), prevent
  concurrent deploys, and send failures to a person.
- Write down why auto-deploy is off wherever it is, and the manual trigger.
- Have each running process finish the requests it holds when told to stop, so
  a deploy drops none.

## Risks

- Code deployed from a laptop that is in no commit.
- Tests that run after the deploy instead of before.
- A CI token with full admin rights, never rotated.
- Releases with no tag, so nobody can say what changed.
- A rebuild that ships a different base image, or a secret baked into every
  copy of the image.

## Deliverables

- A pipeline per deployable with its gates and trigger, protected production
  deploys, and release tags with symbol upload.

## Done when

- Every deployable reaches production only through its pipeline, and any manual
  step has a recorded reason and exact command.
- A failing test on main blocks the production deploy.
- The live version of each deployable can be matched to a commit.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
