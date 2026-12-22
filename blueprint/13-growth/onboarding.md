---
title: Onboarding
version: 2
changeability: moderate
when: [users]
ongoing: true
depends_on: [05-design/user-flows, 12-analytics-feedback/activation, 08-implementation/email-delivery]
feeds: [12-analytics-feedback/activation, 05-design/user-flows]
concerns: []
---

## What breaks

Onboarding state kept on one device, or never tried from an empty account,
makes new users repeat setup, duplicate data or give up.

## Purpose

Onboarding is the path from a fresh account to activation. Most of it is
engineering: empty states, remembered progress, triggered messages.

## Guidance

- Get to the activation moment (see 12-analytics-feedback/activation) in as
  few steps as possible.
- Where the product grows by people showing it to each other, make the first
  result a new user gets worth sharing: check it still makes sense as a
  screenshot or a shared link, seen without the product around it.
- ==Design every empty state== to say what goes there and offer the action; check
  each with a brand new account.
- Store progress on the server, so it resumes on any device; make steps
  skippable and resumable.
- Mark sample data clearly, make it easy to delete, and keep it out of counts.
- Trigger onboarding emails from events, send each once, and stop when the
  user has done the thing.
- Decide what existing users see when onboarding changes.
- Track each step as an event (see 12-analytics-feedback/funnels).

## Risks

- Onboarding tested only by people who know the product.
- Progress on the client, so setup reappears on every device.
- Emails sent after the user finished or twice, and sample data inflating
  usage.
- A required third-party step failing silently.
- A first result that only makes sense inside the product, so nobody shares
  it and growth depends on paid reach.

## Deliverables

- A first-run path to activation with designed empty states, server-side
  progress, triggered emails and step events.

## Done when

- A fresh production account reaches activation without help, and the steps
  show as events.
- Starting on one device and continuing on another resumes where the user left
  off.
- Every empty state has been seen with a new account and offers a next action.
- Where growth is by word of mouth, the first result has been checked as a
  screenshot or shared link on its own.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
