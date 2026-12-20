---
title: Technical planning and architecture
nodes: [technology-selection, architecture-pattern, system-design, database-design, data-relationships, training-data, api-contracts, public-interface, authentication, authorization, regulations, integrations, infrastructure, security-and-privacy, threat-model, device-security, extension-permissions, personal-data, scalability, decision-records]
---

## Purpose

Architecture makes the technical choices the rest of the project sits on: the
stack, how the system is cut into pieces, the shape of the data, who can sign
in and see what, which third parties it depends on, and where it runs. These
are expensive to undo once there is data and users, so they are worth making on
purpose and writing down.

Skipped, they still get made, by whoever writes the first pull request. The
result is a schema that has to be migrated row by row, a permission check
missing from one endpoint, a third party nobody planned for being down, and
nobody able to say why the system is the way it is.

## How the nodes fit

- **The stack and its shape**: technology selection, architecture pattern,
  system design.
- **The data**: database design, data relationships, training data for a
  project with its own models.
- **The boundaries**: API contracts, the public interface of a library or
  command-line tool, authentication, authorization.
- **The rules it must follow**: regulations, which drive data location,
  retention, consent and launch markets.
- **What it depends on and where it runs**: integrations, infrastructure.
- **Safe and sized**: security and privacy, threat model, personal data,
  scalability; device security for hardware and permissions for an extension.
- **Why**: decision records, written as each choice above is made.

Most nodes are `ongoing`: the design is kept matched to what production
actually has. Scalability can be deferred with a threshold for revisiting it.

## Feeds back to

Findings from later phases land here often. A performance limit goes to
scalability, growth limits from scaling and database maintenance to database
design, an outage or a cost problem to infrastructure. Architecture evolution
and migration planning in maintenance revisit the phase and record what
changed as decision records.
