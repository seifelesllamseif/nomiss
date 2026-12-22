---
title: Signing keys and store credentials
version: 2
for: [mobile, desktop, game, extension]
when: [users]
changeability: hard
key: first
ongoing: true
depends_on: [10-deployment/accounts-and-access, 10-deployment/production-secrets]
feeds: [10-deployment/app-store, 11-production-operations/secret-rotation]
concerns: [security, risk, knowledge-transfer]
---

## What breaks

A lost or leaked signing key or store credential can block every update to the
app, or let someone else publish in its name.

## Purpose

These are the hardest secrets to replace, so they get the most care about where
they live and who holds them. `n/a` when nothing is signed or published to a
store.

## Guidance

- Know which keys exist, which the store holds, and which can be reset or
  regenerated and which cannot.
- Back up ==every key that cannot be regenerated== in the team's vault, even when
  the build service manages it.
- On Google Play, know whether Google holds the app signing key and you hold
  only the upload key; an upload key can be reset, an app signing key you hold
  and lose cannot, and the app can never be updated.
- On Apple, certificates and provisioning profiles can be regenerated, but
  track their expiry and the push notification keys the server depends on.
- A desktop app installed from outside a store must still be signed for each
  system: on macOS, sign and notarize every build with Apple, staple the
  ticket, or the system refuses to open it; on Windows, a build that is
  unsigned, or signed with a certificate the system does not know yet, warns
  users away.
- Record each publishing credential's location, creator, least role, and how to
  revoke and replace it.
- Check what goes to remote builders, exclude key files, and never commit them.
- Give at least two people the ability to reach or regenerate the keys.
- Write how to rotate each one, and rotate what a departing person could reach.

## Risks

- Losing a key that cannot be regenerated, so the app can never be updated.
- An overpowered publishing credential leaked in a log or repo.
- Certificates or push keys expiring and blocking a release.
- A desktop build that is unsigned or not notarized, so the system blocks it or
  warns users away.

## Deliverables

- A list of every signing key and store credential (what, where, who, how to
  rotate), and a backup outside the build service of every key that cannot be
  regenerated.

## Done when

- A second person has produced and uploaded a store build from the documented
  credentials.
- The remote build upload has been checked and contains no key files.
- A desktop build, downloaded fresh, opens on each supported system without a
  security warning.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
