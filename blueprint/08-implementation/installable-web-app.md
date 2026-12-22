---
title: Installable web app
version: 1
for: [web]
when: [public]
changeability: moderate
ongoing: true
depends_on: [08-implementation/frontend, 05-design/design-system, 07-foundations/environments]
feeds: [09-quality/compatibility, 10-deployment/app-store]
concerns: [privacy, risk]
---

## What breaks

A web app meant to be installed either cannot be, or installs with the wrong
name, a cropped icon, a start page in another environment, or an old version
that never updates.

## Purpose

Installed, the app lives on the home screen and in the app switcher and opens
without the browser around it. Each browser decides from the manifest, the
icons and how the app is served, and each platform reads different parts.
`n/a` when the product is not meant to be installed.

## Guidance

- Decide whether it should be installable, and on which platforms; a site
  people visit once does not need it.
- Generate the manifest from the app's config for each environment, so the
  name, start URL, scope and id are right everywhere and staging never installs
  as production.
- Keep the id and start URL stable and the scope wide enough for every page of
  the app; changing them turns installed copies into a different app.
- Provide every icon size each platform asks for, a maskable icon with the
  artwork inside its safe zone, and the platform's own icon tags where it
  ignores the manifest.
- Match the display mode and the theme and background colours to the design
  system, in light and dark.
- Decide what works offline and say plainly what needs a connection; cache only
  what is safe to show stale, and version the cache so updates reach installed
  copies.
- ==Test the install on each target platform==, not only in desktop tools: the
  install prompt or menu, the icon, the launch screen, the first page, and an
  update.
- Add shortcuts, share targets or file handlers only for a real flow.
- To list it in app stores, package it to each store's rules (see
  10-deployment/app-store).

## Risks

- A cached app shell that never updates, so installed users stay on an old
  version.
- Icons cropped by the platform's mask, or blurry at large sizes.
- A start page that needs sign-in at every launch, or opens another
  environment.
- Offline pages that show one person's data to the next on a shared device.

## Deliverables

- A manifest generated per environment, a full icon set including a maskable
  icon, a decided offline behaviour, and an install test per target platform.

## Done when

- The app installs on each target platform with the right name and icon and
  opens on the intended page.
- A release reaches an installed copy without reinstalling.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
