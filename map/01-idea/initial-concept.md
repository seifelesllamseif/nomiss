---
status: in-progress
guidance: 1
---

## Decision

A blueprint (14 phases of short steps) plus a per-project map in `map/` with a decision and evidence for each step, a CLI that reports what is missed, behind, stale or changed, and an agent skill that keeps the map current.

## Tasks

- Every external dependency is named and passed to feasibility: the dependencies are named (SECURITY.md:27-36: RDAP registries, App Store, Google Play, social sites, GitHub) but neither map/01-idea/initial-feasibility.md nor map/02-discovery/technical-feasibility.md mentions any of them.

## Evidence

- README.md
- FORMAT.md
- Holds: The concept names the form, the main user action and what the system does. Checked: README.md:14-24: form (a CLI, blueprint and map as plain markdown in the repo), main user action (README.md:62-63, ask the agent to fill the map and run `nomiss check`), what the system does (`nomiss check` lists the steps nobody has decided).
- Holds: Shared versus per-user data is decided or listed as an assumption. Checked: README.md:31 ("plain markdown in your repo" / not "a service, or an account") and SECURITY.md:27-36 (no telemetry): each project's map lives only in its own repo, the blueprint is the same for everyone, shipped in the binary (src/assets.rs, unpacked to ~/.nomiss).
