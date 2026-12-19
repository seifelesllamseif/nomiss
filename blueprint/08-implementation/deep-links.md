---
title: Deep links
version: 1
changeability: moderate
ongoing: false
depends_on: [05-design/information-architecture, 08-implementation/frontend, 08-implementation/auth]
feeds: [09-quality/e2e-testing, 10-deployment/app-store]
concerns: [security]
---

## Purpose

A deep link opens a specific screen of a mobile app from outside it: an email,
a push notification, a shared link. Done right, a web URL opens the app when
it is installed and the website when it is not. Done wrong, links open the
browser, land on the home screen, or crash. `n/a` without a mobile app.

## Guidance

- Use verified links (universal links on iOS, app links on Android), not only
  a custom scheme like `myapp://`. Verified links work as normal URLs and
  cannot be claimed by another app.
- Serve the verification files from your domain:
  `/.well-known/apple-app-site-association` and `/.well-known/assetlinks.json`,
  over HTTPS, with no redirect and the right content type, listing your app id
  and signing certificate fingerprints (including the store's signing key on
  Android). On Android, set `autoVerify` on the intent filter.
- Map every link to a screen in one place, and decide what happens with links
  the app does not know: open a sensible screen or the website, never crash or
  show nothing.
- Links into screens that need sign-in: send the user to sign in, then on to
  where the link pointed. Check permission on that screen; a link is not proof
  the user may see it.
- Treat link parameters as user input. Validate ids and never let a link
  trigger an action (a payment, a delete) without confirmation.
- Links in emails and pushes should be the same web URLs, so they work on
  desktop too.

## Risks

- A verification file served with a redirect or the wrong content type, so
  links silently open the browser.
- A missing release signing fingerprint, so links work in development builds
  and fail in the store build.
- A link to a protected screen that drops the user on the home screen after
  sign-in.
- A custom scheme another app also registers.

## Deliverables

- Both verification files served correctly from every domain used in links.
- A route table for links, with handling for unknown ones.
- Sign-in redirect that returns to the linked screen.

## Done when

- On a real iOS and Android device with the store build, tapping a link in an
  email opens the right screen, both signed in and signed out.
- An unknown link opens a sensible screen.

## From experience

<!-- Your own incidents and near misses, first person. Agents never write here. -->
