---
title: Package publishing
version: 1
changeability: hard
key: true
ongoing: true
for: [library, cli]
when: [users]
depends_on: [10-deployment/release-integrity, 10-deployment/release-pipeline, 06-architecture/public-interface]
feeds: [10-deployment/release-notes, 14-maintenance/deprecation, 11-production-operations/secret-rotation]
concerns: [security, risk]
---

## What breaks

A package published by hand from a laptop ships stray files, secrets or a
broken build that every installer gets and nobody can take back.

## Purpose

A published version is permanent and runs on other people's machines. The
publish step has to be repeatable, traceable, and checked from the installer's
side.

## Guidance

- ==Publish only from CI==, with short-lived or scoped credentials and provenance
  where the registry supports it; no long-lived tokens on laptops.
- List exactly which files go in the package, and check the built package's
  contents before publishing: no secrets, tests or local config.
- Install the published package fresh, outside the repo, on each supported
  platform and runtime, and run it.
- Set the version from the public interface's rules (see
  06-architecture/public-interface), and tag the commit it came from.
- Treat published versions as immutable: fix forward with a new version, and
  mark a bad one as not to use rather than replacing it.
- Protect the package name and account: several maintainers with strong
  sign-in, and reserve names users might mistype or expect.

## Risks

- A leaked publish token used to ship a malicious version.
- A package that works in the repo but fails once installed.
- A broken version that cannot be removed from caches and mirrors.

## Deliverables

- A publish job in CI, a list of package contents, and a fresh-install check.

## Done when

- The last release was published by CI, with provenance where supported.
- The package's contents have been compared with the intended file list.
- A fresh install of the published version ran on each supported platform.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
