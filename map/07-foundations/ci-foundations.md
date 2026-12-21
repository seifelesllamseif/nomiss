---
status: done
guidance: 1
---

## Decision

On every push to main and every PR: clippy and tests on Linux, macOS and Windows, the PowerShell installer under PowerShell 7 and 5.1, and the GitHub Action on a fresh map that must fail.

## Evidence

- .github/workflows/ci.yml
