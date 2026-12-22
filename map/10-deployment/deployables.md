---
status: in-progress
guidance: 1
---

## Decision

The binary for five targets and the install scripts; npm packages (a launcher and one per platform); a Homebrew formula with bottles for two macOS builds; a Nix flake; the GitHub Action (a Marketplace listing, installing the matching release); the skill and blueprint, inside the binary. The landing page is a separate repository.

## Tasks

- For every deployable, someone other than the author can say where it runs, ship it and roll it back using only the list: the list names each deployable but not where each runs (GitHub releases, npm, the tap, the Marketplace), how each is shipped (a `v*` tag; the Marketplace listing by hand) or how each is rolled back; the pull-a-release commands are still a task in 10-deployment/rollback.
- The live version of each can be compared with main, and the ones shipped by hand are marked as such: the Marketplace listing is shipped by hand and not marked: its page lists only v0.2.16 as published to the Marketplace while the latest release is v0.2.22 (`curl https://github.com/marketplace/actions/nomiss-check`, `releases` array); the list does not say how to read each live version (npm `version`, the tap's Formula/nomiss.rb, the release tag).

## Evidence

- .github/workflows/release.yml
- packaging/npm/publish.sh
- packaging/homebrew/formula.sh
- action.yml
- flake.nix
