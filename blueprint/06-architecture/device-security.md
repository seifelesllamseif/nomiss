---
title: Device security
version: 1
changeability: hard
key: first
ongoing: true
for: [embedded]
depends_on: [06-architecture/technology-selection, 06-architecture/system-design, 06-architecture/threat-model]
feeds: [10-deployment/firmware-updates, 10-deployment/signing-keys, 10-deployment/hardware-certification, 09-quality/security-testing, 11-production-operations/secret-rotation]
concerns: [security, risk]
---

## What breaks

One device opened on a bench gives up a secret or a debug path that lets an
attacker take over every device in the fleet.

## Purpose

Devices sit in other people's hands, out of reach. How a device proves its
firmware and its identity is decided by the hardware and the boot design, and
much of it cannot be added after manufacture.

## Guidance

- Boot only signed firmware, verified from a root of trust in hardware that
  cannot be rewritten.
- Lock or disable debug and programming ports on production units, as a
  manufacturing step that is checked.
- Give each device ==a unique identity and its own credentials==; no secret is
  shared across the fleet.
- Keep keys in the chip's secure storage where it has one, never in plain
  flash or in the firmware image.
- Decide how credentials are provisioned at manufacture and how a compromised
  device is revoked.
- Keep firmware signing keys out of the firmware, the repo and the factory
  line (see 10-deployment/signing-keys).
- Ship no default passwords, and close every network service the device does
  not need.

## Risks

- A fleet-wide secret pulled from one device.
- Production units shipped with debug ports open.
- Hardware chosen without secure boot or key storage, which cannot be added
  later.

## Deliverables

- A boot chain that verifies signatures, per-device credentials with a
  provisioning process, a production lockdown step, and a revocation path.

## Done when

- A production unit refuses to boot an unsigned or altered image.
- Debug ports on a production unit are found closed when tested.
- Two units hold different credentials, and revoking one leaves the other
  working.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
