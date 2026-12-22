---
status: in-progress
guidance: 1
---

## Decision

About ninety tests across tests/*.rs, run with `cargo test --locked` on three OSes. `cargo test` and clippy with warnings denied must pass before a PR.

## Tasks

- The risky logic named above has tests, including its edge cases: the step names no risky logic. The page's write guard is tested (tests/server.rs), and its writes never leave the map (tests/actions.rs); task ticks are too (tests/step_file.rs); reading an id from a request (`Action::parse` in src/server/actions.rs) is not.
- CI runs the unit tests on every pull request, and a deliberately broken test blocks the merge: CI runs them on every pull request (.github/workflows/ci.yml:6,19), but commits land on main directly (`git log --merges` finds none), and branch protection requiring the test job could not be checked locally; no record of a deliberately broken test blocking a merge.

## Evidence

- tests/check.rs
- tests/frontmatter.rs
- tests/step_file.rs
- .github/workflows/ci.yml
- Holds: The suite passes the same way on repeated runs. Checked: `cargo test --locked --no-fail-fast` run three times in a row on macOS on 2026-12-22: 62 passed, 0 failed each time.
