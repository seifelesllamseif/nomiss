---
title: Security patches
version: 1
changeability: easy
key: true
ongoing: true
depends_on: [14-maintenance/dependency-updates, 07-foundations/ci-foundations]
feeds: [11-production-operations/incident-response, 11-production-operations/secret-rotation]
concerns: [security, risk]
---

## What breaks

A security fix merged but not running on every deployable leaves a known hole
open for scanners to find.

## Purpose

Most attacks on small products use known holes that already have a fix. The
work is noticing, judging urgency and getting the fix into production.

## Guidance

- Turn on security advisories for every repository.
- Run an audit in CI that fails on high and critical issues in production
  dependencies and reports the rest.
- Triage each advisory for reachability; ignore only with a written reason and
  a revisit condition.
- Set how fast each severity is fixed; critical ones interrupt other work.
- Patch everything that runs: runtime, base images, OS packages, database
  engine, framework.
- A patch is done when ==the running version is confirmed== on every deployable.
  If users run installed versions, enforce a minimum for serious issues.
- Rotate secrets an advisory may have exposed (see
  11-production-operations/secret-rotation).

## Risks

- Dev-only alerts drowning the one critical production issue.
- An audit step allowed to fail and never read.
- A fix merged but not released, or released to one deployable only.
- A compromised package update installed automatically.

## Deliverables

- Advisories on every repository, a CI audit with a failure rule and a
  reasoned ignore list, and a written fix-time rule per severity.

## Done when

- No high or critical advisory in production dependencies is open without a
  recorded reason.
- The audit runs in CI and fails the build on a new critical issue.
- The last security fix is confirmed running on every deployable it affects.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
