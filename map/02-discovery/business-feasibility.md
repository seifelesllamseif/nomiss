---
status: done
guidance: 1
---

## Decision

No servers and no per-user cost: everything runs on the user's machine, with no telemetry. It runs on free tiers of the code host's CI, releases and Marketplace, the npm registry and a Homebrew tap. A new user costs nothing.

## Evidence

- SECURITY.md
- .github/workflows/release.yml
