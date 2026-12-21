---
status: done
guidance: 1
---

## Decision

The riskiest part was an agent skill that fires only where a map exists; `tests/agent/run.sh` runs a real agent on small projects to check it fires and stays out.

## Evidence

- tests/agent/run.sh
- tests/skill.rs
