---
status: done
guidance: 1
---

## Decision

About fifty tests across tests/*.rs, run with `cargo test --locked` on three OSes. `cargo test` and clippy with warnings denied must pass before a PR.

## Evidence

- tests/check.rs
- tests/frontmatter.rs
- tests/step_file.rs
- .github/workflows/ci.yml
