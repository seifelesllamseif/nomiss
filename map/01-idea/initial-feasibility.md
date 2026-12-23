---
status: in-progress
guidance: 1
---

## Decision

Feasible and proven: a single Rust binary embedding the blueprint and the viewer, shipped for five targets, built and released by one maintainer.

## Tasks

- Every external API or data source is confirmed reachable and permitted, or listed as an unknown: `nomiss name` reads public App Store, Google Play and social-site pages, not APIs (src/cli/name.rs:10 ponytail comment); nothing records that each site's terms permit automated lookups, and map/02-discovery/unknowns.md has no list yet.
- Nothing depends on a platform capability nobody has checked: tests/agent/run.sh drives only Claude Code (`claude -p`); nothing checks that Codex loads the skill from ~/.agents/skills, or that Cursor and Gemini CLI honour the stop hook `init --agents` writes. Claude Code and Codex do: on 2026-12-23 both, run for real on a small project, were asked to go on and did; Codex runs it only once the person trusts the project. tests/hook.rs checks nomiss's own answer.

## Evidence

- Cargo.toml
- .github/workflows/release.yml
- Holds: The uncertain parts are handed to technical feasibility. Checked: map/02-discovery/technical-feasibility.md records the riskiest part (an agent skill that fires only where a map exists) and its test, tests/agent/run.sh.
