---
title: Dependency updates
version: 2
changeability: moderate
ongoing: true
depends_on: [07-foundations/repository, 07-foundations/ci-foundations]
feeds: [14-maintenance/security-patches, 14-maintenance/compatibility, 14-maintenance/migration-planning]
concerns: [security]
---

## What breaks

Updates left to pile up turn a small fix into an upgrade across several major
versions.

## Purpose

Dependencies keep moving whether you update or not. Small, regular updates are
cheap; a long freeze stacks breaking changes in front of every fix.

## Guidance

- Automate update pull requests, grouped, and ==merge them regularly==.
- Commit the lockfile and install from it exactly in CI; pin the runtime
  version.
- Auto-merge only when tests would catch a break.
- Plan major versions as work: read the migration guide, one major at a time,
  and run the app.
- In a repo with several apps, align shared frameworks on one major version or
  record a plan to.
- If it runs on phones, upgrade native dependencies with the platform SDK and
  test on real devices.
- Remove unused dependencies, and check who publishes a new one, its age and
  its history before adding it, above all when an agent suggests it: models
  invent names that others then register.
- Wait a while before installing a version that just came out; an urgent
  security fix skips the wait on purpose.
- Turn off the scripts dependencies run on install, and allow them only for
  packages you have checked.

## Risks

- Update pull requests ignored until the queue is noise.
- A long freeze turning a security fix into a multi-major upgrade.
- Auto-merged updates breaking an untested path.
- Abandoned packages that no tool flags.

## Deliverables

- Grouped automated updates, an exact lockfile install in CI, a pinned runtime,
  and a plan for any framework split across major versions.

## Done when

- Update pull requests are opened and merged, and none sits open without a
  decision.
- Each framework is on its current major, or the gap and plan are recorded.
- Apps in the same repo run the same major of shared frameworks, or a plan
  says when they will.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
