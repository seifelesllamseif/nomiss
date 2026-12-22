---
title: Compatibility
version: 2
changeability: moderate
when: [users]
ongoing: true
depends_on: [03-product-definition/non-functional-requirements, 05-design/responsive-behavior, 08-implementation/localization]
feeds: [08-implementation/frontend, 10-deployment/app-store, 14-maintenance/compatibility]
concerns: [accessibility]
---

## What breaks

A product checked only on the team's own devices fails on the older, cheaper
or different devices real users have.

## Purpose

Decide which browsers, devices, OS versions and screen sizes you support,
write it down, and check the product on them.

## Guidance

- Write a support matrix: browsers, OS versions, device types, screen sizes,
  languages including right to left. Use usage data if you have it.
- Make ==the build config match the matrix==: browser targets, minimum OS,
  tablet support, and on phones the CPU architectures you build for.
- If you declare tablet support, make the tablet layout usable; app review
  may test on one.
- Test each major browser engine on a real device, especially the one every
  browser on a platform is forced to use.
- Test on a low-end device with a throttled network, and on the oldest OS you
  claim to support.
- Check right-to-left layouts on each platform (08-implementation/localization),
  forced dark mode and large system text.
- Before using a newer CSS or script feature, check it is supported in the
  oldest browser of each engine you support; give it a fallback or leave it
  out. Detect newer APIs at run time, and know what the build polyfills.
- Supported is not smooth: check animations, scrolling, blur, shadows and
  large images on each engine on a real device, not only in the browser you
  build in.
- Run the automated browser tests on every engine you support.
- A tablet browser may ask for the desktop site: make the wide layout work by
  touch.

## Risks

- No agreed minimum, so every old-device report starts a debate.
- A tablet layout rejected in review or stretched from the phone.
- Engine-specific bugs found by customers.
- A feature that works in the browser you build in, missing or slow in an
  older version of another engine.
- Raising the minimum OS or dropping an architecture without knowing who it
  cuts off.

## Deliverables

- A written support matrix, build config that matches it, and a record of
  what each release was checked on.

## Done when

- The support matrix exists and the build config matches it.
- The main flows have been checked on the oldest supported OS, on each
  platform's forced browser engine, on a low-end device, and on a tablet if
  tablets are supported.
- Every newer CSS and script feature in use is supported by the oldest
  browser of each engine you support, or has a fallback.
- Animations and scrolling stay smooth on each engine, on a real device.
- Right-to-left layouts have been checked on each platform, if any locale
  needs them.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
