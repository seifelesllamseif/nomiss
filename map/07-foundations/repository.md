---
status: in-progress
guidance: 2
---

## Decision

A repository on GitHub, MIT licensed, with issue forms, a security policy and a code of conduct.

## Tasks

- At least two people can administer the repository: one: `gh api repos/seifelesllamseif/nomiss/collaborators` lists only seifelesllamseif (admin), on a repository owned by that user.
- The host, the reason for it and the way off it are recorded: the Decision names GitHub but not why, nor how to leave it (the Actions workflows, the Marketplace listing, release downloads and the tap repository all depend on it).

## Evidence

- LICENSE
- SECURITY.md
- CODE_OF_CONDUCT.md
- Holds: A secret scanner run over the full history finds nothing that is not already rotated. Checked: `gitleaks git --redact .` scanned 206 commits and reported 8 matches, all rule sourcegraph-access-token in dist/view.html at 95df509: each is a 40-hex commit hash in simple-icons' source links (`https://github.com/laravel/art/tree/5a8325b0...`), not a secret. `gh api repos/seifelesllamseif/nomiss/secret-scanning/alerts`: 0 alerts.
