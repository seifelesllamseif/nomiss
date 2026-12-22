---
status: in-progress
guidance: 1
---

## Decision

Before a PR: `cargo test` and clippy with warnings denied. The release workflow checks the tag against `Cargo.toml` and the verify job checks the result.

## Tasks

- The last release ran `nomiss check` with nothing missed and no unexplained deferral: neither release.yml nor ci.yml runs `nomiss check` on this repo's map (ci.yml's `action` job runs it on a throwaway fresh map and expects failure), and nothing records a check run for v0.2.22.

## Evidence

- CONTRIBUTING.md
- .github/workflows/release.yml
- Holds: The post-deploy smoke test passed in production for the last release. Checked: release run 50957194607 for v0.2.22: the `verify` jobs on ubuntu, macos and windows succeeded (`gh run view --json jobs`); they install from the published release, npm (`npx nomiss@0.2.22 --version`) and the Homebrew bottle (release.yml lines 147-167).
