---
status: in-progress
guidance: 2
---

## Decision

The CLI reads the blueprint and the project's `map/` files and prints the check. `serve` adds a local HTTP server that watches both and writes only the edits the page offers. People the person invites reach a second listener of the same process through a tunnel program (src/server/share.rs), and ask it every few seconds for what changed. Agent activity lives in the temp folder, never in git. It goes online only for `name`, `update`, `self check`, the page's update check and pictures, an invitation, and once a day, in the background, to look for a newer release; if the code host is down, those fail and the rest keeps working.

## Tasks

- Every deployable and third party in the code appears on the diagram: there is no diagram: the step and docs have only prose, and nothing draws the binary, the page, the Action, GitHub, npm, the tap, the RDAP registries and stores, or the avatar lookup in ui/src/avatar.tsx.
- A change that alters how the parts connect updates the diagram in the same pull request: with no diagram there is nothing to update, and neither AGENTS.md nor CONTRIBUTING.md asks for it.
- The main workflow can be traced through it, with a failure behaviour for each step: the main workflow (init, check, serve, a write from the page) is not traced step by step; the Decision gives one failure behaviour (the code host down).
- Every workflow that crosses systems says what finishes or undoes a run that stopped halfway: release.yml crosses GitHub releases, npm and the tap, and the page's update (POST /api/update) replaces the running binary; nothing written says what finishes or undoes either when it stops halfway (for example npm published but the tap not updated).

## Evidence

- src/server/mod.rs
- src/server/actions.rs
- src/activity.rs
- SECURITY.md

## Notes

- Still holds: one more lookup from the same server, src/server/faces.rs, as it starts.
