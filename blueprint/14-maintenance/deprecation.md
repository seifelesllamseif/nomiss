---
title: Deprecation
version: 1
changeability: moderate
ongoing: true
for: [library, cli, service]
when: [users]
depends_on: [06-architecture/public-interface, 06-architecture/api-contracts, 10-deployment/release-notes]
feeds: [14-maintenance/retirement, 13-growth/roadmap, 12-analytics-feedback/support, 08-implementation/documentation]
concerns: [risk, knowledge-transfer]
---

## What breaks

Removing something others depend on without warning breaks their builds,
scripts or integrations, and they find out in production.

## Purpose

Anything others call, install or script against cannot just disappear.
Deprecation gives them warning, a replacement and time, so removal is a
non-event.

## Guidance

- Announce before removing, with the replacement and how long the old one stays
  supported (see 10-deployment/release-notes).
- ==Know who still uses it== before removing it: measure calls, downloads or
  usage where you can, and contact the heaviest users.
- Mark the deprecation in the product itself: warnings when it is used, a
  deprecation notice in responses, a note in help output and docs.
- Make the replacement available, documented and working before the old one is
  deprecated.
- Remove as announced, as a breaking change in the versioning scheme
  (see 06-architecture/public-interface).
- Keep a list of everything deprecated, with its replacement and when it goes.
- Move users yourself or help them move; a warning alone moves few. Keep few
  deprecations going at once, and finish them.
- People rely on what it does, not only on what the docs promise: check real
  use before a change.

## Risks

- Removal breaking a user nobody knew about.
- A deprecation warning so noisy that people silence it and miss the removal.
- Deprecations that never get removed, so old and new are maintained forever.

## Deliverables

- A list of deprecated items with replacement, announcement and planned removal,
  and warnings in the product for each.

## Done when

- Every deprecated item warns when used and names its replacement.
- Usage of each deprecated item is known before its removal.
- Items past their announced removal are removed.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
