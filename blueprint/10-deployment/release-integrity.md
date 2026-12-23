---
title: Release integrity
version: 1
changeability: moderate
when: [public, critical]
ongoing: true
depends_on: [10-deployment/release-pipeline, 07-foundations/ci-foundations, 10-deployment/production-secrets]
feeds: [10-deployment/package-publishing, 14-maintenance/dependency-updates, 14-maintenance/security-patches]
concerns: [security, risk]
---

## What breaks

A release nobody can trace to a commit and a clean build can carry code that
was never reviewed, and nobody can prove otherwise.

## Purpose

Users and servers run whatever the build produced. Integrity means knowing
that build came from reviewed source, through the pipeline, with known
dependencies, and checking that before it runs.

## Guidance

- ==Build releases only in CI==, from a tagged or default-branch commit, never on
  a laptop.
- Pin build tools and dependencies, install from the lockfile, and make builds
  reproducible where the toolchain allows.
- Sign release artifacts with a key only the pipeline can use, and record the
  commit and build that made each one.
- Produce a list of what is inside each release, dependencies and versions, and
  keep it with the release.
- Verify the signature or checksum before deploying or installing, and refuse
  what fails.
- Restrict who can change the pipeline, its secrets and the signing key, and
  review those changes like code.
- Check new dependencies and build steps for where they come from before
  trusting them (see 14-maintenance/dependency-updates).
- Publish through a trust tied to the release workflow where the registry
  offers it, so there is no long-lived token to steal.

## Risks

- A compromised laptop or token shipping a release that looks official.
- A dependency swapped upstream between two builds of the same commit.
- Signatures produced but never checked, so they protect nothing.

## Deliverables

- Signed artifacts traced to a commit and pipeline run, each with its list of
  contents.

## Done when

- Every artifact in production or on sale traces to a pipeline run and commit.
- A tampered or unsigned artifact is refused at deploy or install.
- The list of contents for the current release can be produced on request.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
