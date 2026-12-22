---
title: Firmware updates
version: 1
changeability: hard
key: first
ongoing: true
for: [embedded]
when: [users]
depends_on: [06-architecture/device-security, 10-deployment/release-integrity, 10-deployment/signing-keys, 10-deployment/release-pipeline]
feeds: [10-deployment/staged-rollout, 10-deployment/rollback, 11-production-operations/error-tracking, 09-quality/compatibility]
concerns: [security, risk]
---

## What breaks

A firmware update that is unsigned, interrupted or broken turns devices into
bricks or hands them to an attacker, and nobody can reach them to fix it.

## Purpose

Devices in the field can only be fixed through the update path, so the update
path must never be the thing that breaks them. `n/a` for devices that are never
updated after they ship.

## Guidance

- Accept only signed images, and verify them on the device before switching.
- Make updates atomic and resumable: the device runs the old image or the new
  one, never half of each.
- ==Roll back automatically when a new image fails to boot== or fails its
  health check.
- Refuse older images with known vulnerabilities, with a version counter the
  device enforces.
- Roll out by cohort and watch devices report in before widening (see
  10-deployment/staged-rollout).
- Test updating from the oldest version in the field, and with power and
  network lost mid-update.
- Leave room for the update path itself to be updated, and for the next image
  to fit.

## Risks

- A bad image bricking devices that need a physical visit to recover.
- A leaked signing key letting anyone flash every device.
- An attacker downgrading devices to an older, vulnerable image.
- Devices stuck on an old version that no update can reach.

## Deliverables

- A signed, atomic update path with automatic rollback and anti-rollback, a
  cohort rollout, and a record of which version each device runs.

## Done when

- Cutting power mid-update leaves the device running a working image.
- An image that fails to boot is rolled back without help.
- An unsigned or older vulnerable image is refused.
- The oldest version in the field updates to the current one.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
