---
status: in-progress
guidance: 2
---

## Decision

Pushing a `v*` tag builds five targets, publishes a release with checksums and the CHANGELOG section, then npm, the Homebrew formula and bottles, and verifies the install on three OSes.

## Tasks

- Every deployable reaches production only through its pipeline, and any manual step has a recorded reason and exact command: the Marketplace listing is published by hand outside release.yml (its page lists only v0.2.16 as published while the latest release is v0.2.22) with no recorded reason or command; npm nomiss 0.0.0-stage, 0.1.0 and 0.1.1 were published by hand (no provenance, `_npmUser` the maintainer), not recorded.
- A failing test on main blocks the production deploy: release.yml runs on any `v*` tag with no test job and no dependency on ci.yml; the only ruleset on main (30028656) blocks deletion and force-push, requires no status checks, and tags are unprotected. CI happened to pass on acf8ebe (run 50957193870), but nothing makes the release wait for it.

## Evidence

- .github/workflows/release.yml
- Holds: The live version of each deployable can be matched to a commit. Checked: npm nomiss@0.2.22 provenance names refs/tags/v0.2.22 at acf8ebe; `git log -1 v0.2.22` is acf8ebe; the tap's Formula/nomiss.rb is version 0.2.22 with urls and bottle root_url on the v0.2.22 release; release run 50957194607 head_sha acf8ebe; the Action and the flake are the repo at a tag.
