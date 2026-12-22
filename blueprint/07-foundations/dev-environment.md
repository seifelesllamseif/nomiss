---
title: Development environment
version: 1
changeability: easy
when: [team]
ongoing: true
depends_on: [07-foundations/repository, 06-architecture/technology-selection]
feeds: [07-foundations/environments, 07-foundations/local-services, 08-implementation/documentation]
concerns: [knowledge-transfer]
---

## What breaks

A setup that lives in one person's head gives every new machine a different
environment, and bugs that appear only after deploy.

## Purpose

The development environment is everything a machine needs to go from a fresh
clone to a running app. Keep it in the repo so it stays true.

## Guidance

- ==Pin runtime and package manager versions== in files the tools read, matching
  CI and production.
- Use one package manager and one lockfile.
- Keep setup a short ordered list in the README, ideally one command.
- Pin project tools as dev dependencies instead of relying on global installs.
- If it runs on phones, write down the required platform SDKs, simulators and
  build type.
- Run local setup against local or development services only, never with
  production credentials (07-foundations/environments).
- Retest the README on a fresh clone whenever setup changes.

## Risks

- Setup that depends on a tool version nobody wrote down.
- CI or production on a different runtime major version than development.
- A README missing the step everyone already did.
- A dev setup that quietly connects to production.

## Deliverables

- Pinned versions, README setup steps or one setup command, and platform tool
  versions if there is a mobile app.

## Done when

- A fresh clone on a clean machine runs the app by following the README, with
  no credentials for production.
- The runtime version pinned in the repo matches CI and production.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
