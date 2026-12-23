---
title: Threat model
version: 2
changeability: moderate
when: [public, money, critical, scale]
ongoing: true
depends_on: [06-architecture/system-design, 06-architecture/integrations, 06-architecture/authentication, 06-architecture/authorization]
feeds: [06-architecture/security-and-privacy, 06-architecture/decision-records, 09-quality/security-testing, 02-discovery/risks]
concerns: [security, risk]
---

## What breaks

Defences go where they are easy rather than where attacks will come, and what
is worth stealing sits behind one weak check.

## Purpose

Decide what is worth protecting, from whom, and where, before the boundaries
are built. 06-architecture/security-and-privacy closes the plain holes; this
step ranks the threats specific to this system.

## Guidance

- List what is worth attacking: data, money, accounts, compute, and the power
  to act as the product or its users.
- Name the likely attackers and what each can already reach: anonymous
  visitors, signed-in users, other tenants, insiders, a compromised third
  party or dependency.
- Mark the trust boundaries, where data or control passes from less trusted to
  more trusted; the entry points are in 06-architecture/security-and-privacy.
- At each boundary, ask how it could be faked, altered, read, overloaded or
  used to gain more rights.
- Give each top threat ==a mitigation or an accepted risk==, with who accepted
  it and why.
- If untrusted content reaches a model that can act, treat that content as an
  attacker at that boundary.
- Revisit when the architecture changes: a new entry point, integration, role
  or kind of data.
- Never let one agent have all three of private data, untrusted content and a
  way to send data out. Remove one, and write down which.

## Risks

- A generic threat list that changes nothing in the design.
- Insiders, other tenants and compromised dependencies left out as unlikely.
- A model made once and never updated as the system grows.

## Deliverables

- Assets, attackers, the trust boundaries, and the ranked top threats, each
  with a mitigation or an accepted risk.

## Done when

- Every trust boundary in the system design appears in the model.
- Each top threat links to the task, test or decision that mitigates it, or
  to a recorded acceptance.
- The model matches the current architecture.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
