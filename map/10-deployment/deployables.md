---
status: done
guidance: 1
---

## Decision

The binary for five targets and the install scripts; npm packages (a launcher and one per platform); a Homebrew formula with bottles for two macOS builds; a Nix flake; the GitHub Action (a Marketplace listing, installing the matching release); the skill and blueprint, inside the binary. The landing page is a separate repository.

## Evidence

- .github/workflows/release.yml
- packaging/npm/publish.sh
- packaging/homebrew/formula.sh
- action.yml
- flake.nix
