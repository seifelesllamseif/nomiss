---
status: in-progress
guidance: 1
---

## Decision

`tests/agent/run.sh` runs a real agent on small projects and checks the skill fires where a map exists and stays out where it does not, that a typo leaves the map alone, that a reviewer needs only `nomiss review`, and prints what each case cost. It is run by hand after changing skill wording, since each case is a model call. `tests/holes/run.py` measures what an agent finds in three apps with planted holes, with and without nomiss; run it before quoting its numbers for a new release.

## Tasks

- Every main flow has an end-to-end test that passes in CI: tests/agent/run.sh is not run in CI (its header says each case is a model call; ci.yml runs only `cargo test` and clippy). In CI, tests/init.rs, tests/cli.rs, tests/hook.rs and tests/unpack.rs run the binary for init, check, working, the hook and unpack, and the action job runs action.yml, but no test starts `nomiss serve` and drives the page or its writes (/api/task, /api/note, /api/skip, /api/phase, /api/step), and none runs `update`, `name`, `view` or `self check` end to end.
- The suite gives the same result on repeated runs: the end-to-end suite this step names is tests/agent/run.sh, a real model run on each case, and no record shows it giving the same result twice; it was not run here. (`cargo test --locked --no-fail-fast`, which holds the binary-level tests, gave 62 passed, 0 failed on each of three runs on macOS on 2026-12-22.)

## Evidence

- tests/agent/run.sh
- Holds: The test config points at a non-production URL and database, confirmed by reading it, and no real email or charge is made by a run. Checked: nomiss has no database, sends no email and takes no payment (map/MAP.md `features: []`); tests/common/mod.rs:9-22 builds each project in a temp folder, and `grep -rn 'https\?://' tests/*.rs` finds URLs only as strings in fixtures and assertions, none fetched; tests/agent/run.sh works in `mktemp -d` folders. Its only cost is model calls on the runner's own account, which its header states.
