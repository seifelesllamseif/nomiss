---
title: Migration planning
version: 1
changeability: moderate
when: [users, critical]
ongoing: true
depends_on: [14-maintenance/compatibility, 14-maintenance/architecture-evolution, 14-maintenance/database-maintenance]
feeds: [13-growth/roadmap, 06-architecture/decision-records, 10-deployment/release-checklist]
concerns: [risk, privacy]
---

## What breaks

A migration that misses something pointing at the old system, or switches it
off too early, loses data or silently breaks a flow.

## Purpose

Some things must move. Migrations touch everything at once, so planning turns
one risky switch into small steps you can undo.

## Guidance

- List pending migrations as forced or chosen, with forced ones on the roadmap
  with their deadline.
- Map everything that depends on what is moving, including what providers,
  installed clients and other teams call directly.
- Move in reversible steps, old and new side by side, and keep the old as
  fallback until the new has proven itself.
- Verify data with counts, checksums and sampled records.
- ==Write each step's rollback first==; rehearse any step without one.
- Watch for what does not copy, such as credentials, provider-side ids and ids
  other systems store; shorten cache lifetimes before a cutover.
- Finish: remove old paths, cancel the old service, revoke its credentials,
  and update the processor list if personal data moved (see
  06-architecture/personal-data).
- If several teams must move, settle the plan first with the one it is hardest
  for, and get it among each team's priorities.

## Risks

- A one-shot cutover with no way back.
- Data left out of the plan and found missing later.
- The old service still billed, with credentials still valid.
- A forced migration noticed close to the shutdown.

## Deliverables

- A list of pending migrations with reasons; for each in progress, the
  dependency map, steps, checks and rollbacks; a clean-up list.

## Done when

- Every forced migration known from 14-maintenance/compatibility and provider
  notices is on the list and on the roadmap.
- The last completed migration was verified with counts or checksums, and the
  old system was shut down with its credentials revoked.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
