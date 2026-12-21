---
status: done
guidance: 1
---

## Decision

No servers of its own. The code host runs the repository, CI, releases and the Marketplace listing; npm and a Homebrew tap serve packages. The landing page lives in the nomiss-site repository, whose map covers where it is hosted.

## Evidence

- .github/workflows/release.yml
- action.yml
