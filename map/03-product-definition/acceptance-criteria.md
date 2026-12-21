---
status: done
guidance: 1
---

## Decision

A change is finished when `cargo test` and `cargo clippy --all-targets -- -D warnings` pass on all three OSes in CI; skill wording changes also pass `tests/agent/run.sh`.

## Evidence

- .github/workflows/ci.yml
- CONTRIBUTING.md
