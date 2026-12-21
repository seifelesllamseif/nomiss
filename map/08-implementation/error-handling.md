---
status: done
guidance: 1
---

## Decision

Commands print a plain message and exit non-zero; a file nomiss cannot read as text is left alone and `init` exits 1; a closed pipe ends output quietly. Never lose what a user wrote.

## Evidence

- src/main.rs
- src/cli/init.rs
- tests/init.rs
