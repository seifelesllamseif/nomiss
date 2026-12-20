---
title: Maintenance and evolution
nodes: [dependency-updates, security-patches, technical-debt, database-maintenance, recovery-checks, documentation, bug-fixes, architecture-evolution, refactoring, compatibility, deprecation, migration-planning, retirement]
---

## Purpose

A product that ships is never finished. Dependencies move, runtimes reach end of
life, data grows, docs drift, shortcuts pile up, and known vulnerabilities get
published against what you run. Maintenance is the upkeep that keeps each of
those gaps small, so change stays ordinary instead of forced.

It gets skipped because nothing breaks right away. Then several major versions
must be upgraded at once to apply one security fix, the host stops accepting
the runtime, a restore that once worked fails, and the outage lands in the code
everyone avoided touching.

## How the nodes fit

- **Keep up**: dependency updates, security patches, compatibility and end of
  life.
- **Keep it healthy**: database maintenance, recovery checks, documentation
  upkeep, bug fixes.
- **Keep it changeable**: technical debt, refactoring, architecture evolution.
- **Move or end on purpose**: deprecation, migration planning, retirement.

Almost every node is `ongoing`: done means the upkeep is set up and happening,
not that it happened once.

## Feeds back to

Maintenance points back to the start of the map. Architecture evolution and
migration planning write new decision records, database maintenance feeds
database design, recovery checks feed backups and restore, compatibility
deadlines feed the roadmap. Retirement goes back to personal data: what happens
to users' data when something shuts down.
