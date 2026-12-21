---
status: done
guidance: 1
---

## Decision

CHANGELOG.md has a section per release in plain words with a bold lead; the release workflow puts it in the GitHub release, the map's update list shows it, and `cargo test` fails when the current version has no section.

## Evidence

- .github/workflows/release.yml
- 1f904f4
