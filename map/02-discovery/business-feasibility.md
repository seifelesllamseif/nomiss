---
status: in-progress
guidance: 1
---

## Decision

No servers and no per-user cost: everything runs on the user's machine, with no telemetry. It runs on free tiers of the code host's CI, releases and Marketplace, the npm registry and a Homebrew tap. A new user costs nothing.

## Tasks

- Every metered provider has its free-tier limit and next price noted: the free tiers used (GitHub Actions runners and releases, npm registry, Homebrew tap) are named but no limit or next price is noted for any.
- Commercial use is confirmed allowed for each key dependency: crate licences are permissive (miniz_oxide MIT OR Zlib OR Apache-2.0, regex-lite and serde_json MIT OR Apache-2.0 in ~/.cargo/registry; Inter font OFL, ui/fonts/Inter-OFL.txt) but nothing records it, and the terms of the App Store, Google Play and social pages `nomiss name` reads (src/cli/name.rs:10) are not checked.

## Evidence

- SECURITY.md
- .github/workflows/release.yml
- Holds: The step is marked n/a or deferred with a reason, or the cost per user is written with its main components. Checked: the Decision gives zero cost per user with its components (runs on the user's machine, no servers, free tiers); SECURITY.md:27-36 confirms no telemetry and only GitHub, registries and stores contacted; no server code in src/.
