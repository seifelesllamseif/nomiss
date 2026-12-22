---
status: done
guidance: 1
---

## Decision

Tests run the commands against map folders and small git repositories built on disk: init, scan, check, actions, unpack, install.

## Evidence

- tests/cli.rs
- tests/init.rs
- tests/scan.rs
- tests/actions.rs
- tests/unpack.rs
- Holds: CI builds a fresh database from the migrations and runs the integration tests on every pull request. Checked: nomiss has no database or migrations (map/MAP.md `features: []`, no migrations folder), so the database half is vacuous; .github/workflows/ci.yml:6 triggers on pull_request and line 19 runs `cargo test --locked --no-fail-fast`, which runs tests/cli.rs, init.rs, actions.rs, unpack.rs and the rest on Linux, macOS and Windows.
- Holds: A test proves one user cannot reach another's data on every endpoint that takes an id. Checked: vacuous; nomiss has no accounts or users (map/MAP.md `features: []`), and its only server listens on 127.0.0.1 only (src/server/mod.rs:32-33) for the one person running it.
- Holds: The tests' configuration names no production database or live key. Checked: there is no database; `grep -rn 'https\?://' tests/*.rs` finds only fixture strings; tests/common/mod.rs builds projects in temp folders; ci.yml's test job uses no secrets.

## Notes

- Still holds after 0.2.26: tests/cli.rs adds `check_fails_on_unfinished_work_only_before_a_release`, run on map folders on disk like the rest, and tests/scan.rs runs the scan on small repositories, one per thing it has to tell apart.
