---
status: done
guidance: 2
---

## Decision

The live page binds 127.0.0.1 only and accepts writes only with a local Host header, a same-origin check and JSON; the install scripts verify the archive's sha256 from `checksums.txt` before installing; no telemetry; npm packages are published with provenance.

## Evidence

- src/server/http.rs
- packaging/install.sh
- packaging/npm/publish.sh
- SECURITY.md
