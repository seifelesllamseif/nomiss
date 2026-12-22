---
status: in-progress
guidance: 1
---

## Decision

Clippy with warnings as errors on every push and PR; one idea per file in the blueprint; commit messages are plain sentences.

## Tasks

- Formatting, lint and type checks pass on the whole codebase, and CI fails when any of them fails: only lint is enforced (clippy -D warnings in ci.yml). Formatting is not checked: no `cargo fmt --check` in CI, no rustfmt.toml, and 343 lines in src/ are longer than rustfmt's default 100 columns (rustfmt is not installed here, so `cargo fmt --check` could not run). The page's TypeScript is not type-checked in CI; `tsc --noEmit -p ui/tsconfig.json` passes locally (exit 0). The latest CI run on main failed tests on Windows.
- Every rule disable in the code has a reason next to it: tests/common/mod.rs:1 `#![allow(dead_code)]` has no reason; it is the only rule disable found in src/, tests/ and ui/src.

## Evidence

- .github/workflows/ci.yml
- CONTRIBUTING.md
