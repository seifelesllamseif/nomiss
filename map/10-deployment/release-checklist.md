---
status: done
guidance: 1
---

## Decision

Before a PR: `cargo test` and clippy with warnings denied. The release workflow checks the tag against `Cargo.toml` and the verify job checks the result.

## Evidence

- CONTRIBUTING.md
- .github/workflows/release.yml
