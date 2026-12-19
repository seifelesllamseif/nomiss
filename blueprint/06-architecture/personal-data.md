---
title: Personal data and users' rights
version: 1
changeability: hard
ongoing: true
depends_on: [06-architecture/database-design, 06-architecture/integrations, 06-architecture/security-and-privacy]
feeds: [08-implementation/backend, 12-analytics-feedback/event-tracking, 11-production-operations/backups-and-restore]
concerns: [privacy, security]
---

## Purpose

Privacy law (GDPR in the EU, KVKK in Turkey, and similar laws elsewhere) and
the app stores turn privacy into things the code must actually do: delete an
account, export a user's data, not track people who said no. A privacy page
promises them; this step makes sure the system keeps the promise. The legal
side is out of scope here, so the engineering side has to be done on purpose.

## Guidance

- Write a data inventory: every kind of personal data you store, where it lives
  (tables, file storage, logs, analytics, third parties), why you keep it, and
  for how long. You cannot delete or export what you have not listed.
- List every processor that receives personal data (hosting, database, email,
  analytics, error tracking, AI providers) and whether you have their data
  processing agreement. Most offer one you only need to accept.
- Account deletion works end to end, in production, from inside the app. App
  Store and Play Store require an in-app path; "email us" is not enough. It
  must reach every place in the inventory, or anonymize what you must keep
  (invoices, for example).
- Consent gates the tools, not just the banner. Analytics, tag managers,
  session replay and ad pixels must not load until the user agrees. Check the
  network tab after clicking "reject".
- Decide retention: how long logs, inactive accounts, deleted-user backups and
  support messages are kept, and make something actually enforce it.
- Know your users: where they live decides which law applies, and if children
  may use the product, stricter rules apply (parental consent, no profiling).
- Collect less. A field you never store needs no deletion, export or breach
  notice.

## Risks

- Deletion that never worked: the button calls a function that exists locally
  but was never deployed, and nobody noticed because nobody tried it in prod.
- A consent banner that changes nothing: analytics and session replay load on
  every page view whatever the user chose.
- Personal data copied into logs, error payloads or AI prompts, outside the
  inventory, so deletion misses it.
- Deleted data returning from a backup restore.
- Retention never decided, so everything is kept forever by default.

## Deliverables

- A data inventory and a processor list, with agreements noted.
- A working in-app account deletion, and a way to export a user's data.
- Consent that blocks non-essential tracking until given.
- Written retention periods, and what enforces each.

## Done when

- A test account deleted in production is gone from every place in the
  inventory, or anonymized where it must be kept.
- After rejecting consent, no analytics or replay request leaves the browser.
- Every processor in the list appears in the privacy page.

## From experience

<!-- Your own incidents and near misses, first person. Agents never write here. -->
