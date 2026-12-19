---
title: App store release
version: 1
changeability: moderate
ongoing: true
depends_on: [10-deployment/app-versioning, 10-deployment/signing-keys, 10-deployment/accounts-and-access, 06-architecture/personal-data]
feeds: [08-implementation/auth, 08-implementation/payments, 06-architecture/personal-data, 10-deployment/release-checklist]
concerns: [privacy, risk]
---

## Purpose

On the web you decide when a release goes live. In a store, the store does.
Review takes time, can reject, and asks for forms and rules that reach into the
code: account deletion, permission texts, data disclosures. Teams that meet them
at submission lose their launch to them. `n/a` without a mobile app.

## Guidance

- Read the store rules before building, not at submission. Some are features:
  - Account deletion: if users can sign up in the app, both stores require a way
    to delete the account from inside it (Google also wants a web link). That
    is backend work, not a settings link.
  - iOS permission texts: every camera, photos, location or tracking access
    needs a sentence saying why. Vague ones get rejected.
  - Digital goods sold inside the app usually must use store billing (see
    payments).
- New personal Google Play accounts must run a closed test with at least 12
  opted-in testers for 14 days in a row before they can apply for production.
  Start it early; it is the longest wait in the process. Check the current
  numbers, they change.
- Fill the declarations from facts: Play's data safety form and Apple's privacy
  labels (what is collected, why, shared with whom, including by your SDKs),
  content rating, target audience, ads. They must match what the app and its
  SDKs do. A mismatch is a policy breach that can get the app removed.
- Review notes: a working demo account with data in it, and the steps to reach
  features behind payment or an invitation. A reviewer who cannot sign in
  rejects.
- Store listing: name, description, screenshots per device size, icon, feature
  graphic, privacy policy and support URLs. Keep the source files.
- Keep a log of every rejection and information request, with the reply that got
  it through. The next review often asks the same thing.
- Keep the list of devices and OS versions tested before each submission.
- Use the testing tracks, then a staged rollout to production. A staged rollout
  you can halt is the closest thing to a rollback a store offers.

## Risks

- Launch blocked by the 14-day test or a rejection nobody allowed for.
- Disclosures left stale after an SDK is added.
- The demo account expiring or losing its data between reviews.

## Deliverables

- A complete listing on each store, with its source assets kept.
- Data safety and privacy label answers, written down with what they are based
  on.
- Review notes and a demo account that works.
- A log of rejections and replies, and a tested-devices list.

## Done when

- The declarations match the current app and its SDK list.
- An account can be deleted from inside the app.
- A build has passed review and reached production on each store through a
  staged rollout.

## From experience

<!-- Your own incidents and near misses, first person. Agents never write here. -->
