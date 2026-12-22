---
status: in-progress
key: true
guidance: 1
---

## Decision

The first version was the blueprint, the map format and a check that lists what is missed; the viewer, live page, working strip and update flow came in later releases.

## Tasks

- The success signal is defined and being tracked: no success signal is written, and nomiss sends no telemetry (SECURITY.md:29); map/12-analytics-feedback has only event-tracking.md.
- Authentication, server-side authorization, backups and error tracking are in place, or the reason one is not is written down: authentication and authorization: no accounts, page on 127.0.0.1 only (SECURITY.md:22); error tracking: n/a with a reason (map/11-production-operations/error-tracking.md); backups: no reason written anywhere (no map/11-production-operations/backups.md).
- Every deliberate shortcut is listed with a follow-up: shortcuts are marked only as `ponytail:` comments in code (src/server/watch.rs:48, src/cli/name.rs:10 and :129, src/check/changed.rs:44); no list with follow-ups exists.
- Confirm with the user: the success signal for the first version.

## Evidence

- 68299a7
- 268e312
- README.md
- Holds: A new user can complete the core job end to end on the built product. Checked: it is released (24 git tags, last v0.2.22; CHANGELOG.md); .github/workflows/ci.yml job `action` installs the built nomiss and runs check on a fresh map; tests/init.rs and tests/check.rs run init and check end to end on temp repos.
