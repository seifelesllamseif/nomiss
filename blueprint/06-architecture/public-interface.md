---
title: Public interface and versioning
version: 1
changeability: hard
key: true
ongoing: true
for: [library, cli]
when: [users]
depends_on: [06-architecture/technology-selection, 06-architecture/system-design]
feeds: [10-deployment/package-publishing, 10-deployment/release-notes, 14-maintenance/deprecation, 08-implementation/documentation, 09-quality/regression-testing]
concerns: [risk, knowledge-transfer]
---

## What breaks

Users depend on whatever the code exposes, so an internal change breaks their
builds and scripts without warning.

## Purpose

People who install a library or tool depend on its surface, not its intent.
Declare what is public, version it so breaking changes are visible, and agree
what counts as breaking before the first release.

## Guidance

- Declare the public surface: exported functions and types, commands, flags,
  arguments, exit codes, output formats, config files and environment
  variables read.
- Mark everything else private in the code itself, so nobody reaches it by
  accident.
- Write down ==what counts as breaking==: removals, renames, changed defaults,
  behaviour or output, raised minimum runtime or platform, new required config.
- Version so a breaking change shows in the version number, and say which
  versions still get fixes.
- For a command-line tool, keep machine-readable output stable and separate
  from human output; scripts parse it.
- Compare the public surface with the last release in CI, so an accidental
  break fails the build.
- Deprecate before removing (see 14-maintenance/deprecation).

## Risks

- An internal helper used widely, frozen because removing it breaks users.
- A changed default or output format breaking scripts with no version change.
- A breaking change released as a non-breaking version.

## Deliverables

- A written list of the public surface, a versioning rule with what counts as
  breaking, and a check against the last release.

## Done when

- Every exported symbol, command and flag is documented as public or marked
  private.
- The versioning rule and the definition of breaking are published with the
  project.
- CI fails when a public signature or output format changes without a
  breaking version.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
