---
status: in-progress
guidance: 1
---

## Decision

`cargo build --release` builds the CLI; the viewer is built in `ui/` with npm. A flake provides a Nix build.

## Tasks

- [ ] Record the minimum Rust and Node versions and pin them (no toolchain file exists).

## Evidence

- CONTRIBUTING.md
- flake.nix
- docs/install.md
