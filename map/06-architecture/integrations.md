---
status: done
guidance: 1
---

## Decision

The code host's release API (latest version, changelog), domain registries over RDAP, the App Store, Google Play and social sites (`name`), npm, and Homebrew. A failure only breaks the command that needs it: `name` and `update` report it, and everything else works offline.

## Evidence

- src/cli/name.rs
- src/install/release.rs
- SECURITY.md
