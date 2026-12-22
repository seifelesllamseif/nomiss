---
title: Release notes and changelog
version: 1
changeability: easy
when: [users]
ongoing: true
depends_on: [10-deployment/release-pipeline, 07-foundations/conventions]
feeds: [12-analytics-feedback/support, 08-implementation/documentation, 14-maintenance/deprecation]
concerns: [knowledge-transfer]
---

## What breaks

Changes nobody announced reach users as surprises, and support hears about
them from the people they broke.

## Purpose

Release notes tell users, and the team, what changed and what to do about it.
A changelog in the repo is also the record of when each change went out.

## Guidance

- Keep a changelog in the repo, one entry per release, matching the version
  shipped.
- Put ==breaking changes first==, each with what to do: how to upgrade, migrate
  or keep the old behaviour.
- Write for the reader of each channel: what users can now do or must change,
  not commit subjects.
- Collect entries as changes merge, so writing the notes is assembly, not
  memory.
- Tell support and anyone facing customers before users see the change.
- Mention security fixes so users know to update, without enough detail to
  attack those who have not.
- Show users what changed where they will see it, if the product has such a
  place.

## Risks

- A breaking change buried in a list of small fixes.
- Notes that do not match what shipped.
- Support learning of a change from an upset user.

## Deliverables

- A changelog in the repo and published notes for each release.

## Done when

- Every release since launch has an entry with its version.
- Each breaking change lists how to upgrade.
- Support saw the last release's notes before it went out.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
