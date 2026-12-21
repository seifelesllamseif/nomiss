---
status: in-progress
guidance: 1
---

## Decision

A bad release is pulled and fixed forward: deprecate its npm version, delete its GitHub release, point the Homebrew formula back at the previous tag, and ship a fix. Users can pin the previous version meanwhile (`npm install nomiss@<version>`, the install script's version setting, the Action's tag).

## Tasks

- [ ] Write the pull-a-release commands down in CONTRIBUTING.md once, so they are not worked out during an incident.
- [ ] Try it once on a throwaway prerelease.
