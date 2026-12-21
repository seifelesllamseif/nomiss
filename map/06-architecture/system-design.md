---
status: done
guidance: 2
---

## Decision

The CLI reads the blueprint and the project's `map/` files and prints the check. `serve` adds a local HTTP server that watches both and writes only the edits the page offers. Agent activity lives in the temp folder, never in git. It goes online only for `name`, `update` and the page's update check; if the code host is down, those fail and the rest keeps working.

## Evidence

- src/server/mod.rs
- src/server/actions.rs
- src/activity.rs
- SECURITY.md
