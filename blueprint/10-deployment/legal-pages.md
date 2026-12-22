---
title: Legal pages
version: 1
changeability: easy
key: true
when: [public]
ongoing: true
depends_on: [06-architecture/personal-data, 10-deployment/dns]
feeds: [10-deployment/app-store, 10-deployment/launch-approval, 06-architecture/personal-data]
concerns: [privacy, risk]
---

## What breaks

Missing or untrue legal pages block store and review approval, and promise
users something the product does not do.

## Purpose

A privacy policy, terms and a contact tell users what they agree to and how to
reach you; a license tells others what they may do with code they install. They
must say what the product actually does.

## Guidance

- Publish a privacy policy, terms of use and a working contact before launch,
  at addresses that will not change.
- Write the privacy policy from the data inventory and processor list (see
  06-architecture/personal-data); ==it must match what the product collects==.
- Link the pages from the product, the sign-up flow and every store listing
  or review form that asks for them.
- For code others install, ship a license file in the source and the package,
  and check dependency licenses allow how it is distributed.
- Add the pages the product's markets or features require, such as cookies,
  refunds, or rules for children, and have a qualified person review them when
  the risk calls for it.
- Update the pages when data use, processors or terms change, keep old
  versions, and tell users when a change affects them.

## Risks

- A policy copied from elsewhere that describes another product.
- A new tool or processor added without updating the policy.
- A dependency whose license forbids how the product ships.

## Deliverables

- Live privacy, terms and contact pages, a license for installed code, and a
  record of past versions.

## Done when

- Each page loads at its stable address and is linked from the product.
- The privacy policy names every kind of data and processor in the inventory.
- Dependency licenses have been checked against how the product ships.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
