---
status: done
guidance: 1
---

## Decision

Out of scope: dates, schedules and durations (the blueprint gives none), named products inside a blueprint step (they live in the catalog), hooks or harness settings in the skill, a hosted service or accounts. ==No hooks== and `SKILL.md` under 20 KB are enforced by `tests/skill.rs`; the blueprint reads as ==reminders, not tutorials==.

## Evidence

- README.md
- CONTRIBUTING.md
- tests/skill.rs
