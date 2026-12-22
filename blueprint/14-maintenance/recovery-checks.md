---
title: Recovery checks
version: 1
needs: [backend, accounts, payments, user-content, webhooks]
when: [money, critical]
changeability: easy
ongoing: true
depends_on: [11-production-operations/backups-and-restore, 11-production-operations/incident-response, 10-deployment/rollback]
feeds: [11-production-operations/backups-and-restore, 11-production-operations/incident-response]
concerns: [risk]
---

## What breaks

A restore procedure that drifted from the system fails when needed, or
restores a copy that contacts real users.

## Purpose

11-production-operations/backups-and-restore proves a restore works once. This
step keeps it true as the system changes underneath.

## Guidance

- Write down what triggers a rehearsal: changes to schema, storage, providers
  or backups, plus a regular rhythm.
- Rehearse the recoveries you will need: one record or one user's data, a
  deploy rollback, file storage, an environment rebuilt from configuration.
- Have ==someone other than the author== run it from the written procedure.
- Disable outbound messages, payments, webhooks and scheduled jobs on any
  restored copy.
- Time it against the recovery time you need.
- Check backups still run and alert, the off-provider copy is current, and
  deleted personal data stays deleted.
- Record each rehearsal with timings, failures and follow-up.

## Risks

- Rehearsals on small test data that say nothing about real restore time.
- A procedure that drifted with the system.
- A restored copy contacting real users or providers.
- Rehearsals that skip the part that would fail.

## Deliverables

- A written rehearsal rule, a record of each rehearsal, and a procedure that
  disables outbound side effects.

## Done when

- A rehearsal has succeeded since the last triggering change, run by someone
  other than the procedure's author.
- A single deleted record has been recovered without restoring the whole
  database over production.
- The last rehearsal's timing is within the needed recovery time, or the gap
  is recorded as work.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
