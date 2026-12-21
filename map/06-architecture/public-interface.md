---
status: in-progress
guidance: 1
---

## Decision

Public: command names and flags, the exit codes (`check` exits 1 on anything missed), the `--json` output, the map file format in FORMAT.md, and the skill. A breaking change is a change to any of these.

## Tasks

- [ ] Nothing fails the build on an accidental change of the `--json` shape or the exit codes beyond the tests in tests/cli.rs and tests/check.rs: add a snapshot of the `--json` output.

## Evidence

- FORMAT.md
- tests/cli.rs
