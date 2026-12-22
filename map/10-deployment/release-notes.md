---
status: in-progress
guidance: 1
---

## Decision

CHANGELOG.md has a section per release in plain words with a bold lead; the release workflow puts it in the GitHub release, the map's update list shows it, and `cargo test` fails when the current version has no section.

## Tasks

- Every release since launch has an entry with its version: CHANGELOG.md starts at 0.2.10; tags v0.1.1 and v0.2.0 to v0.2.9 have no section (`git tag` against `grep '^## '`), and v0.1.1 has no GitHub release either.
- Each breaking change lists how to upgrade: 0.2.0 replaced the Node version with the Rust one (the npm deprecation on 0.0.0-stage says so) and has no CHANGELOG entry or upgrade note; releases 0.1.1 to 0.2.9 cannot be checked for other breaking changes.

## Evidence

- .github/workflows/release.yml
- 1f904f4
- Holds: Support saw the last release's notes before it went out. Checked: vacuous as a separate role: a solo project (map/MAP.md) where the maintainer is the only support; the 0.2.22 section is in CHANGELOG.md in the tagged commit acf8ebe and is the body of the v0.2.22 GitHub release (`gh api repos/seifelesllamseif/nomiss/releases/tags/v0.2.22`).
