---
title: App store release
version: 2
required_from: 10
for: [mobile, desktop, game, extension]
when: [users]
changeability: moderate
ongoing: true
depends_on: [10-deployment/app-versioning, 10-deployment/signing-keys, 10-deployment/accounts-and-access, 06-architecture/personal-data, 10-deployment/legal-pages]
feeds: [08-implementation/auth, 08-implementation/payments, 06-architecture/personal-data, 10-deployment/release-checklist, 14-maintenance/compatibility]
concerns: [privacy, risk]
---

## What breaks

Store rules met for the first time at submission turn into rejections and
missing features that delay the launch.

## Purpose

In an app store, the store decides when a release goes live, and its rules
reach into the code. A mobile app ships through Apple's App Store and Google
Play, and each has its own rules; plan for both from the start. `n/a` without
an app in a store.

## Guidance

- ==Read both stores' rules before building==; some are features: in-app account
  deletion, permission explanations, store billing for digital goods, and on
  Apple an equivalent privacy-focused sign-in when a third-party sign-in is
  offered.
- Verify the developer accounts early; identity and business checks take time
  on both stores.
- On Google Play, a new personal account must run a closed test with enough
  testers for enough days before it may publish; check the current numbers and
  start it before the app is finished.
- Fill each store's declarations from what the app and its SDKs actually do:
  Apple's privacy details and the privacy manifests of the app and every SDK,
  Google's data safety form, content rating and permission declarations.
  Update them when an SDK changes.
- Offer account deletion inside the app on both, and on Google Play also a
  deletion page reachable from the web.
- Build with what each store currently requires: Apple a recent Xcode and SDK,
  Google the current target API level; both raise it on a schedule (see
  14-maintenance/compatibility).
- Give reviewers a working demo account with data, and the steps to reach gated
  features.
- Release through each store's testing tracks, then a staged release you can
  halt (Apple's phased release, Google's staged rollout).
- For any other store the product ships to, read its review rules the same way.

## Risks

- Launch blocked by a required test period or a rejection nobody planned for.
- Declarations or privacy manifests left stale after an SDK is added.
- An upload refused because the build tools or target level fell behind.
- The demo account expiring or losing its data between reviews.

## Deliverables

- A complete listing per store with source assets, written declaration answers,
  review notes with a demo account, a rejection log and a tested-devices list.

## Done when

- Each store's declarations and privacy manifests match the current app and
  its SDK list.
- An account can be deleted from inside the app, and on Google Play from the
  web.
- A build has passed review and reached production on each store through a
  staged release.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
