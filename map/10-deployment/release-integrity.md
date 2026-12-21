---
status: in-progress
guidance: 1
---

## Decision

Releases come from CI only, built with `--locked`; the tag must match `Cargo.toml`; archives have a `checksums.txt` the installers verify; npm packages carry provenance.

## Tasks

- [ ] The binaries are not signed or notarized and no dependency list (SBOM) ships with a release.

## Evidence

- .github/workflows/release.yml
- packaging/install.sh
