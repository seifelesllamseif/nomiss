---
status: done
guidance: 1
---

## Decision

One secret: `HOMEBREW_TAP_KEY`, an SSH key for the tap repository. npm publishes through the workflow's identity, the release through the job token. No code fallbacks for missing secrets.

## Evidence

- .github/workflows/release.yml
