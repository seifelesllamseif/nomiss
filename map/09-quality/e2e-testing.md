---
status: in-progress
guidance: 1
---

## Decision

`tests/agent/run.sh` runs a real agent on small projects and checks the skill fires where a map exists and stays out where it does not, that a typo leaves the map alone, that a reviewer needs only `nomiss review`, and prints what each case cost. It is run by hand after changing skill wording, since each case is a model call. `tests/holes/run.py` measures what an agent finds in three apps with planted holes, with and without nomiss; run it before quoting its numbers for a new release.

## Tasks

- Every main flow has an end-to-end test that passes in CI: `update` is run by no test from the command to the new version, and tests/agent/run.sh is not run in CI, as each case is a model call. The others are: init, check, working, the hook and unpack in tests/init.rs, tests/cli.rs, tests/hook.rs and tests/unpack.rs, `name`, `view` and `self check` in tests/cli.rs, the action in its own job, and the page with its writes in ui/check.mjs, in the job `page`.
- The suite gives the same result on repeated runs: the end-to-end suite this step names is tests/agent/run.sh, a real model run on each case, and no record shows all of it giving the same result twice. Run whole with Sonnet on 2026-12-26, 20 of 20 cases passed; the five without a map passed a second time, and none of those agents brought nomiss up by itself. (`cargo test --locked --no-fail-fast`, which holds the binary-level tests, gave 62 passed, 0 failed on each of three runs on macOS on 2026-12-22.)

## Evidence

- tests/agent/run.sh
- Holds: The test config points at a non-production URL and database, confirmed by reading it, and no real email or charge is made by a run. Checked: nomiss has no database, sends no email and takes no payment (map/MAP.md `features: []`); tests/common/mod.rs:9-22 builds each project in a temp folder, and `grep -rn 'https\?://' tests/*.rs` finds URLs only as strings in fixtures and assertions, none fetched; tests/agent/run.sh works in `mktemp -d` folders. Its only cost is model calls on the runner's own account, which its header states.
