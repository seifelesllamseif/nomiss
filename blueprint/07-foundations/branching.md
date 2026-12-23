---
title: Branching
version: 2
changeability: easy
when: [users, team, critical]
ongoing: true
depends_on: [07-foundations/repository]
feeds: [07-foundations/ci-foundations, 08-implementation/code-review, 10-deployment/release-pipeline]
concerns: [risk]
---

## What breaks

Changes that reach main without review or checks ship broken or lost work to
production without anyone choosing to ship it.

## Purpose

Branching is how work reaches main, and main usually reaches production. The
rule should be simple, written down and enforced by the host.

## Guidance

- Write the path in one line: branch from main, open a pull request, checks
  pass, merge. Prefer short-lived branches off main.
- ==Protect main on the host==: no force pushes, no deletion, required checks, a
  pull request for every change. Keep admin bypass rare.
- Use pull requests even when working alone, so checks run before the merge.
- Write down what deploys from which branch. A branch's name alone must never
  start a production deploy: whoever can create a branch can name it.
- Keep branches short; put unfinished work behind a flag instead.
- Name branches one way: the kind of change, then the task in a few words, all in
  small letters with hyphens, and the task's number if it has one.
- Pick one merge style, and delete branches after merge.
- Never rebase or force-push a branch someone else has pulled.
- Plan how a hotfix reaches production while main holds unshipped work. If
  users install versioned releases, keep a way to patch each shipped one.

## Risks

- Main unprotected, so a direct push skips checks and deploys.
- Checks that run but are not required, so a red pull request merges.
- A long-lived branch that breaks things nobody can trace when it merges.
- No hotfix path, so an urgent fix ships with half-finished work.
- Rewritten shared history that loses a teammate's commits.

## Deliverables

- The branching rule in one line, protection on main, what deploys from which
  branch, and the hotfix path.

## Done when

- A direct push to main is refused by the host.
- A pull request with a failing check cannot be merged.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
