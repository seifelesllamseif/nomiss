---
title: User feedback
version: 1
changeability: easy
when: [users]
ongoing: true
depends_on: [06-architecture/personal-data, 08-implementation/frontend]
feeds: [12-analytics-feedback/feedback-triage, 12-analytics-feedback/bug-reports, 12-analytics-feedback/feature-requests]
concerns: [privacy]
---

## What breaks

A feedback path that fails silently or lands where nobody reads it looks like
happy users until they leave.

## Purpose

Analytics shows what users do; only users say why. Most unhappy users leave
without writing, so make it easy for the rest and make sure someone acts.

## Guidance

- Offer an obvious feedback path inside the product, and ==test that it arrives==.
- Attach context automatically (user id, version, platform, screen), say what
  is attached, and attach no more than needed.
- Send every channel to one place with an owner.
- Ask rarely and at the right moment, briefly, with room for free text.
- If it is in the app stores, read and reply to reviews.
- Reply to people who write in.
- Treat feedback as personal data: include it in deletion and list the tools as
  processors; load third-party widgets under the consent rules (see
  06-architecture/personal-data).

## Risks

- A form that sends to an unmonitored inbox or fails silently.
- Prompts so frequent users dismiss them or leave.
- Feedback kept forever outside the data inventory.
- Mistaking the loudest users for everyone.

## Deliverables

- An in-product feedback path with context, one owned place where it lands,
  the tools in the data inventory.

## Done when

- A test message from inside the product arrived with its context, and someone
  replied.
- Store reviews and every other channel feed into the same place.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
