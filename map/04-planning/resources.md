---
status: in-progress
guidance: 1
---

## Decision

Needs a code-host account, an npm account that can publish through the release workflow, a Homebrew tap repository with an SSH deploy key stored as `HOMEBREW_TAP_KEY`, and the landing site's host, kept in the nomiss-site repository.

## Tasks

- Each item has an owner, and each account is held by the business: no owner is named per item, and every account is the personal seifelesllamseif account; nothing says whether a business holds them.
- Content and data have a named producer: nobody is named as producing the blueprint and catalog content; AGENTS.md says only that the founder approves From experience entries.
- Confirm with the user: whether the accounts stay personal or move to a business.

## Evidence

- .github/workflows/release.yml
- packaging/homebrew/formula.sh
- Holds: Every item the first milestone needs is in hand. Checked: releases have shipped through every channel: 24 tags to v0.2.22, .github/workflows/release.yml uses secrets.HOMEBREW_TAP_KEY (:82, :132) and npm publishing, all of which ran.
- Holds: Client-supplied items are listed and agreed. Checked: vacuous: nomiss has no client; it is the owner's own open-source product (LICENSE MIT, map/MAP.md: solo project).
