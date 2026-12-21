---
status: done
guidance: 1
---

## Decision

After each release a `verify` job installs it three ways (the script, npx and Homebrew) on Linux, macOS and Windows and runs `--version`.

## Evidence

- .github/workflows/release.yml
