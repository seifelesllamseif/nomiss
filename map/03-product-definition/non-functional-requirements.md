---
status: done
guidance: 1
---

## Decision

One static binary per platform (macOS, Linux, Windows; Intel and ARM where the OS has both); no telemetry; the live page listens on 127.0.0.1 only; a file nomiss edits keeps its encoding, line endings and every line it does not own, and one it cannot read is left alone. English only.

## Evidence

- SECURITY.md
- .github/workflows/ci.yml
