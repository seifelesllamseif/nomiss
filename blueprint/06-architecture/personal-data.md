---
title: Personal data and users' rights
version: 2
changeability: hard
key: true
when: [users]
ongoing: true
depends_on: [06-architecture/database-design, 06-architecture/integrations, 06-architecture/security-and-privacy]
feeds: [08-implementation/backend, 12-analytics-feedback/event-tracking, 11-production-operations/backups-and-restore]
concerns: [privacy, security]
---

## What breaks

Deleting, exporting or withholding tracking only does what it promises if the
system knows every place personal data lives.

## Purpose

Make the code do what privacy law, the app stores and the privacy page
promise: delete, export, and respect refused consent. The legal side is out of
scope here.

## Guidance

- Keep a data inventory: each kind of personal data, where it lives (including
  logs, queues, analytics and third parties), why, and for how long.
- List every processor that receives personal data and whether its data
  processing agreement is in place.
- ==Make account deletion work in production== from inside the app, reaching every
  place in the inventory or anonymizing what must be kept.
- Let consent gate the tools, not just the banner: nothing non-essential loads
  before the user agrees.
- Decide retention periods and make something enforce them.
- Encrypt the most sensitive fields at rest beyond the disk, and keep their
  keys out of the database they protect.
- Know where users live and whether children may use the product; both change
  the rules.
- Collect less; what you never store needs no deletion or export.

## Risks

- A delete that never worked in production, because nobody tried it there.
- A consent banner that changes nothing.
- Personal data copied into logs, errors or prompts, outside the inventory.
- Deleted data returning from a backup restore, or kept forever by default.
- A leaked database dump that reads as plain text.

## Deliverables

- A data inventory and processor list with agreements, in-app deletion and
  export, consent that blocks tracking, and enforced retention periods.

## Done when

- A test account deleted in production is gone from every place in the
  inventory, or anonymized where it must be kept.
- After rejecting consent, no analytics or replay request leaves the browser.
- Every processor in the list appears in the privacy page.
- The most sensitive fields read as ciphertext in a raw database query.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
