---
status: in-progress
guidance: 1
---

## Decision

Coding agents write most of nomiss, on the owner's own computer and account, with no sandbox. What they follow is AGENTS.md and the map, short and in one place; what a tool can check is a test (`tests/skill.rs`, `tests/blueprint.rs`, clippy as errors) and runs again in CI. They may commit and push to main. A release, and steps nobody has read yet, wait for the owner's word. A change to the code comes with what was run and what it printed.

## Tasks

- [ ] Nothing but instructions stops an agent here from pushing a `v*` tag, which publishes to npm and Homebrew. Protect the tags on the host, or accept the risk (see 10-deployment/release-pipeline).
- [ ] Decide with the user whether agents here run in a sandbox.

## Evidence

- AGENTS.md
- tests/skill.rs
- tests/blueprint.rs
- .github/workflows/ci.yml
