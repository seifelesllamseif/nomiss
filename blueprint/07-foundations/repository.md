---
title: Repository
version: 3
changeability: easy
ongoing: false
depends_on: [06-architecture/technology-selection]
feeds: [07-foundations/branching, 07-foundations/project-structure, 10-deployment/accounts-and-access]
concerns: [security, knowledge-transfer]
---

## What breaks

A repository owned by one person, or with a secret in its history, passes
that problem to the whole project.

## Purpose

The repository holds the code, its history, config and decisions. Setting it
up well is cheap; fixing ownership or history later is disruptive.

## Guidance

- Choose the host on purpose: hosted or self-hosted, where it keeps the code
  and data if that is regulated, the review, CI and access control it comes
  with, and how you would move off it.
- Put it under an organization or shared account, with at least two admins.
- Start private unless there is a reason to be public. Anything pushed while
  public has been copied.
- Add an ignore file before the first commit: env files, build output,
  dependencies, local data, keystores and signing files.
- Commit the lockfile, and what the team relies on: tests, docs, migrations,
  instructions for agents. An ignore rule that hides one of these keeps it on
  one machine.
- Scan the full history for secrets, and turn on push protection if the host
  has it. ==Rotate any key found==; deleting it is not enough.
- Write a README: what it is, how to run it, where the docs are.
- Choose a license or state who owns the code. Decide one repo or several on
  purpose.

## Risks

- The repo in a former contributor's personal account.
- A host picked by habit that the data rules or the budget later forbid, with
  CI and reviews tied to it.
- A secret committed early, still readable in history.
- No lockfile, so CI and production install different versions.
- Tests or docs ignored by git, which everyone but their author believes exist.
- A public repo with no license, or a client repo with no stated owner.

## Deliverables

- A host chosen for a recorded reason, a shared-owned repository with two admins, an ignore file, a lockfile, a
  README, a history scan with push protection, and a license or stated owner.

## Done when

- A secret scanner run over the full history finds nothing that is not
  already rotated.
- At least two people can administer the repository.
- A fresh clone has the tests, docs, migrations and agent instructions the team
  relies on; the ignore file hides none of them.
- The host, the reason for it and the way off it are recorded.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
