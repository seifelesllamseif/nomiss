---
status: in-progress
guidance: 1
---

## Decision

Releases come from CI only, built with `--locked`, Rust's own library included, from the source of the same Rust release (packaging/build.sh); the tag must match `Cargo.toml`; archives have a `checksums.txt` the installers verify; npm packages carry provenance. In the release workflow only the publishing jobs can write; `nomiss update` takes its install script from the release it installs, and the Action pinned to a commit runs the nomiss of that commit.

## Tasks

- [ ] The binaries are not signed or notarized and no dependency list (SBOM) ships with a release.

## Evidence

- .github/workflows/release.yml
- packaging/build.sh
- packaging/install.sh
- src/install/channel.rs
- action.yml
