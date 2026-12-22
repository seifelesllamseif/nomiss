---
status: in-progress
guidance: 1
---

## Decision

New installs get the last good version back first: its GitHub release is marked latest again (the install scripts follow that mark), npm's `latest` points at it and the bad version is deprecated, and the bad version's two commits in the tap are reverted. Then the cause is reverted on `main` and a new version released, because `nomiss update` goes by the newest tag, so only a higher version reaches people who have the bad one. The bad tag stays, since workflows may be pinned to it, and its release notes say what was wrong. Whoever holds the GitHub and npm accounts can do it: today the owner alone. The commands are in CONTRIBUTING.md, A bad release.

Data written by a bad version is the user's own map, in their git: the way back is git, and the release notes say what to look for.

## Tasks

- [ ] Try it once, on a version made for the trial. Nothing in it has been run yet.

## Evidence

- CONTRIBUTING.md
- src/install/release.rs
- packaging/install.sh
- Holds: The last release's migrations would still work with the previous code. Checked: vacuous: no database. The nearest thing is the map's format: an older nomiss reads a newer map, skips fields it does not know, and says so when a step was decided on newer guidance (`older` in src/check/mod.rs).
