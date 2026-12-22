---
status: in-progress
guidance: 1
---

## Decision

After each release a `verify` job installs it three ways (the script, npx and Homebrew) on Linux, macOS and Windows and runs `--version`.

## Tasks

- The script covers every functional requirement marked done: there is no functional test script. map/03-product-definition/functional-requirements.md (done) lists init, check, serve, view, data, working, name, path, self check, update, the blueprint, catalog, skill and the GitHub Action; the release's verify job (.github/workflows/release.yml:147-167) only installs and runs `--version`.
- The last release has a recorded pass on its release build, with every failure linked to a bug: no recorded pass exists in the repository; the verify job's result for the last release (0.2.22) cannot be seen locally, and nothing links failures to issues.

## Evidence

- .github/workflows/release.yml
