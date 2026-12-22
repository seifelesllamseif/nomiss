---
status: in-progress
guidance: 1
---

## Decision

The first version was the blueprint, the map format and a check that lists what is missed; the viewer, live page, working strip and update flow came in later releases.

## Tasks

- The success signal is defined and being tracked: no success signal is written, and nomiss sends no telemetry (SECURITY.md:29); map/12-analytics-feedback has only event-tracking.md.
- Confirm with the user: the success signal for the first version.

## Evidence

- 68299a7
- 268e312
- README.md
- Holds: A new user can complete the core job end to end on the built product. Checked: it is released (24 git tags, last v0.2.22; CHANGELOG.md); .github/workflows/ci.yml job `action` installs the built nomiss and runs check on a fresh map; tests/init.rs and tests/check.rs run init and check end to end on temp repos.
- Holds: Authentication, server-side authorization, backups and error tracking are in place, or the reason one is not is written down. Checked: no accounts, so nobody signs in and there is nothing to authorize; the page answers only on 127.0.0.1 (06-architecture/security-and-privacy). No backups: nomiss keeps no data of its own, and the map is a folder in the user's repository, which git keeps. No error tracking, by design (11-production-operations/error-tracking).
- Holds: Every deliberate shortcut is listed with a follow-up. Checked: `grep -rn ponytail: src` is the list, five of them: the page is not watched while nobody has it open (what is missed shows with the next change); `nomiss name` reads public pages, so an odd answer is "unknown" (follow-up: fix that place when its page changes), and asks twelve App Store countries (add one when a project needs it); steps decided in one commit share one look at git (nothing to follow up); and a Holds line that fits two Done when lines goes to the first (split the claim).
