---
status: done
guidance: 2
---

## Decision

Pushing a `v*` tag builds five targets, publishes a release with checksums and the CHANGELOG section, then npm, the Homebrew formula and bottles, and verifies the install on three OSes.

## Evidence

- .github/workflows/release.yml
