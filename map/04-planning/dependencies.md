---
status: in-progress
guidance: 1
---

## Decision

Outside parties: the code host (repository, CI runners, releases, Marketplace listing, bottles), the npm registry, the Homebrew tap repository, domain registries, the App Store, Google Play and the social sites that `nomiss name` queries, and three Rust crates. Dependabot opens weekly updates for crates, workflow actions and the viewer's packages.

## Tasks

- Every outside dependency names the milestone it blocks and who chases it: the Decision names the parties but no milestone or owner for any.
- Each critical dependency has a fallback, or the risk is accepted in writing: no fallback or accepted risk is written for the code host, npm or the tap; map/02-discovery/risks.md is empty.

## Evidence

- Cargo.toml
- .github/dependabot.yml
- Holds: The slow approvals and reviews have been started. Checked: the only approvals nomiss needs are done: the Marketplace listing (docs/usage.md, Check every pull request) and npm trusted publishing (commit 1911688); releases go out through both (24 tags).
