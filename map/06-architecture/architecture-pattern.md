---
status: done
key: true
guidance: 2
---

## Decision

One crate, a library and a thin binary, split by area (cli, model, store, check, page, server, install, helpers). The blueprint, catalog and skill are files built into the binary and unpacked to `~/.nomiss`.

## Evidence

- CONTRIBUTING.md
- src/lib.rs
- src/assets.rs
