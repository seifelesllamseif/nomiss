---
status: done
guidance: 1
---

## Decision

`name` runs each lookup with a 10-second limit; `update` and the page check ask the code host for the latest release and say so when they cannot reach it.

## Evidence

- src/cli/name.rs
- src/install/release.rs
