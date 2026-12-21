---
status: done
guidance: 1
---

## Decision

Five targets: macOS on ARM and Intel, Linux on x86_64 and ARM (musl, static), Windows x64. CI runs on Linux, macOS and Windows, and the installers are tested under PowerShell 5.1 and 7. The page needs a current browser.

## Evidence

- .github/workflows/ci.yml
- .github/workflows/release.yml
