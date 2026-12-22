---
status: in-progress
guidance: 1
---

## Decision

Out of scope: dates, schedules and durations (the blueprint gives none), named products inside a blueprint step (they live in the catalog), hooks or harness settings in the skill, a hosted service or accounts. ==No hooks== and `SKILL.md` under 20 KB are enforced by `tests/skill.rs`; the blueprint reads as ==reminders, not tutorials==.

In scope, and never cut to make maps smaller: every step of the lifecycle. A map starts with the steps that fit the project's types, features and situation, and the rest wait, listed, until it grows into them. A fixed short list was turned down: it would fit no project for long.

## Tasks

- Every item the architecture is preparing for, or explicitly not preparing for, is noted: the list names only what is out; nothing says what the architecture is preparing for (e.g. other agent hosts, a hosted copy, other languages); also tests/skill.rs only checks size (:10), so "No hooks" is not enforced by it as the Decision says.
- Each feature added since the list was written either appears in scope or was added with the list updated: the list was written in 5e034b0 and not changed since; the git pre-commit hook (514bdf7) and agent stop hooks via `init --agents` (d54f9f1) came after it and the list still reads only "hooks ... in the skill" as out, with no note that these hooks are in.

## Evidence

- README.md
- CONTRIBUTING.md
- src/check/scope.rs
- tests/skill.rs
- Holds: The list exists and is linked from the project map. Checked: map/MAP.md Rules link (03-product-definition/scope-boundaries) twice; the list is this step's Decision.
