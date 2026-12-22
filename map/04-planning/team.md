---
status: in-progress
guidance: 1
---

## Decision

A solo project: one maintainer, one commit author. Nobody else covers design, security review or support.

## Tasks

- Every role has a name or a gap with a plan: the Decision names design, security review and support as gaps with no plan for any.

## Evidence

- SECURITY.md
- CODE_OF_CONDUCT.md
- Holds: Scope, release and production decision makers are named. Checked: solo: git log shows one author (seifelesllamseif) on all 158 commits, the only maintainer per SECURITY.md:8, so all three are that maintainer.
- Holds: Each single point of knowledge has a second person or written notes. Checked: written notes: AGENTS.md and CONTRIBUTING.md (rules and code layout), .github/workflows/release.yml (the whole release), docs/install.md and docs/usage.md, and this map (map/04-planning/resources.md names HOMEBREW_TAP_KEY).
