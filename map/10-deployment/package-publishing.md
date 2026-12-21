---
status: done
guidance: 1
---

## Decision

CI publishes to npm with provenance from the tag, skipping versions already there; the package lists only `bin/`; the README's relative links are rewritten and the release stops if one is left; the `verify` job installs the published package fresh.

## Evidence

- packaging/npm/publish.sh
- .github/workflows/release.yml
