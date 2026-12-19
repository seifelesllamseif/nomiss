---
title: App store release
version: 1
changeability: moderate
ongoing: true
depends_on: [10-deployment/app-versioning, 10-deployment/signing-keys, 10-deployment/accounts-and-access, 06-architecture/personal-data]
feeds: [08-implementation/auth, 08-implementation/payments, 06-architecture/personal-data, 10-deployment/release-checklist]
concerns: [privacy, risk]
---

## What breaks

Store rules met for the first time at submission turn into rejections and
missing features that delay the launch.

## Purpose

In an app store, the store decides when a release goes live, and its rules
reach into the code. `n/a` without an app in a store.

## Guidance

- ==Read the store rules before building==; some are features, like in-app account
  deletion, permission explanations, and store billing for digital goods.
- Find out whether the store makes new accounts run a closed test before
  production, and start it early.
- Fill data, privacy, content and ads declarations from what the app and its
  SDKs actually do, and update them when an SDK changes.
- Give reviewers a working demo account with data, and the steps to reach gated
  features.
- Keep the listing's source assets, a log of rejections with the replies that
  got through, and the devices tested per submission.
- Release through testing tracks, then a staged rollout you can halt.

## Risks

- Launch blocked by a required test period or a rejection nobody planned for.
- Declarations left stale after an SDK is added.
- The demo account expiring or losing its data between reviews.

## Deliverables

- A complete listing per store with source assets, written declaration answers,
  review notes with a demo account, a rejection log and a tested-devices list.

## Done when

- The declarations match the current app and its SDK list.
- An account can be deleted from inside the app.
- A build has passed review and reached production on each store through a
  staged rollout.

## From experience

<!-- Your own incidents and near misses, first person. Agents never write here. -->
