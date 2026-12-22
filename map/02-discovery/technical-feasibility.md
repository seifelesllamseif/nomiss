---
status: in-progress
guidance: 1
---

## Decision

The riskiest part was an agent skill that fires only where a map exists; `tests/agent/run.sh` runs a real agent on small projects to check it fires and stays out.

## Tasks

- The riskiest technical part was tried before the architecture was chosen: git log: the architecture (CLI + skill + map) shipped in 68299a7 and the Rust rewrite in 53635c8, both before tests/agent/run.sh arrived in 7036a03.
- Each spike recorded latency, limits, cost or accuracy where they matter: tests/agent/run.sh prints pass or fail per case, but no run's results (pass rate per model, cost per run) are recorded in the repo or the map.
- Every uncertainty is proven, changed in scope, or carried into the risks list: map/01-idea/assumptions.md lists four unproven assumptions, and map/02-discovery/risks.md is in-progress with no risks written.

## Evidence

- tests/agent/run.sh
- tests/skill.rs
