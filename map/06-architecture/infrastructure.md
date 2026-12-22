---
status: in-progress
guidance: 1
---

## Decision

No servers of its own. The code host runs the repository, CI, releases and the Marketplace listing; npm and a Homebrew tap serve packages. The landing page lives in the nomiss-site repository, whose map covers where it is hosted.

## Tasks

- The table, the deploy workflows, the server config and the docs all name the same hosts: there is no table: the Decision names "the code host", npm and "a Homebrew tap" in prose, with no provider, account or plan per deployable. The workflows and docs do agree (release.yml publishes to GitHub releases, registry.npmjs.org and git@github.com:seifelesllamseif/homebrew-tap.git; docs/install.md names the same, plus Nix and cargo from GitHub), but the table to check them against is missing.
- No production setting that matters exists only in a dashboard, or each one that must is listed: dashboard-only settings are not listed: the default-branch ruleset (`gh api repos/seifelesllamseif/nomiss/rulesets/30028656`: deletion and non_fast_forward only), secret scanning and push protection (enabled), the HOMEBREW_TAP_KEY secret and its deploy key on the tap repository, npm trusted publishing for the release workflow, and the Marketplace listing.

## Evidence

- .github/workflows/release.yml
- action.yml
