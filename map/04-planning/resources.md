---
status: done
guidance: 1
---

## Decision

Needs a code-host account, an npm account that can publish through the release workflow, a Homebrew tap repository with an SSH deploy key stored as `HOMEBREW_TAP_KEY`, and the landing site's host, kept in the nomiss-site repository.

## Evidence

- .github/workflows/release.yml
- packaging/homebrew/formula.sh
