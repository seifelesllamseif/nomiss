---
status: done
guidance: 1
---

## Decision

Install, `nomiss init`, ask the agent to fill the map, then the agent opens the touched steps before each task and records decisions after it, and `nomiss check` runs before a merge or release.

## Evidence

- README.md
- skills/nomiss/SKILL.md
- Holds: The workflow runs from a real trigger to a real outcome. Checked: README.md:45-66 and docs/usage.md:5-110: install, `nomiss init`, the agent fills the map, `nomiss check` reports what is missed before a merge or release; tests/init.rs and tests/check.rs run init and check on real temp repos.
- Holds: Every handoff between people is marked and has a named state. Checked: two handoffs: agent to owner (a question it cannot answer from code stays `in-progress` with a task to confirm with the user, docs/usage.md:50-58, skills/nomiss/fill.md) and author to reviewer (`review: all`, `by:`, `## Review`, reported as `unreviewed`, docs/usage.md:164-171).
- Holds: Every piece of information in it can be traced to a step that creates it. Checked: map/MAP.md is created by `nomiss init` (src/cli/init.rs), the step files by the agent's fill or task (skills/nomiss/SKILL.md, fill.md), the blueprint ships in the binary (src/assets.rs), and check's report is computed from those (src/check/).
- Holds: At least one failure or correction case is written for the main job. Checked: docs/usage.md:66-110: the example run where check reports a MISSED authorization step and a BEHIND rollback, with NEXT saying what to do; docs/usage.md:198 the no-map error with `fix: nomiss init`.

## Notes

- Still holds after 0.2.26: a small change (a typo, copy) now takes the light path in the skill, and the release half of the workflow is `nomiss check --release` (skills/nomiss/SKILL.md, docs/usage.md). The review now starts by trying to prove the Decision wrong; who does what, and when, is unchanged.
