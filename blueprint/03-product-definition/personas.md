---
title: Personas
version: 1
changeability: hard
when: [users]
ongoing: false
depends_on: [01-idea/target-audience, 02-discovery/user-interviews, 02-discovery/user-needs]
feeds: [03-product-definition/user-stories, 05-design/user-flows, 06-architecture/authorization, 06-architecture/database-design]
concerns: [security]
---

## What breaks

A kind of user nobody described gets screens and access built for someone
else, and the user table and permission checks are rewritten later.

## Purpose

Name each kind of user with a distinct goal, context and access, because each
becomes roles, permissions, screens and data.

## Guidance

- Keep to the kinds that matter, plus ==the internal ones==: admins, support, the
  person running the system.
- For each, write the goal, the device and setting, and what they must never
  see or do.
- Separate personas from roles. Decide early whether one account can hold
  several roles, and in what scope.
- Include people who touch the product without using the app: recipients of
  messages or shared links, API consumers.
- Note constraints that change the build: bandwidth, old or shared devices,
  language, accessibility.
- Check the roles in the code against the personas; a mismatch either way is
  a gap.

## Risks

- One generic user type with roles added as scattered flags.
- No admin or support persona, so support edits the database directly.
- Roles modelled as global that turn out to be per organisation.
- Personas imagined rather than taken from discovery.

## Deliverables

- Personas with goal, context and what each must not access, mapped to roles
  and their scope.

## Done when

- Every role in the auth or database schema maps to a persona, and every
  persona maps to a role or is explicitly anonymous.
- It is written whether one account can hold several roles, and in what
  scope.
- Internal personas (admin, support) are on the list with what they can do.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
