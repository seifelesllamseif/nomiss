---
status: in-progress
guidance: 1
---

## Decision

Out of scope: dates, schedules and durations (the blueprint gives none), named products inside a blueprint step (they live in the catalog), hooks or harness settings in the skill, a hosted service or accounts. ==No hooks== is a rule for whoever edits the skill; an agent's stop hook goes into a project only on the person's yes, and `tests/skill.rs` holds the size of what agents read; the blueprint reads as ==reminders, not tutorials==.

In scope, and never cut to make maps smaller: every step of the lifecycle. A new map holds all of them. The smaller one, with only the steps that fit the project's types, features and situation, is a suggestion the person takes or refuses, and can undo; the rest then wait, listed, until the project grows into them. What nobody can say yet is never a reason to leave a step out: "I don't know" keeps its steps in and is written down as that (`unsure` in map/MAP.md), not as a yes, also to what the project is. What is written since then counts, and stays when someone opens the questions and only looks. A fixed short list was turned down: it would fit no project for long.

## Tasks

- Every item the architecture is preparing for, or explicitly not preparing for, is noted: the list names only what is out; nothing says what the architecture is preparing for (e.g. other agent hosts, a hosted copy, other languages). No test holds "No hooks" either: tests/skill.rs checks sizes only.
- Each feature added since the list was written either appears in scope or was added with the list updated: the list was written in 5e034b0 and not changed since; the git pre-commit hook (514bdf7) and agent stop hooks via `init --agents` (d54f9f1) came after it and the list still reads only "hooks ... in the skill" as out, with no note that these hooks are in.

## Evidence

- README.md
- CONTRIBUTING.md
- src/check/scope.rs
- tests/skill.rs
- Holds: The list exists and is linked from the project map. Checked: map/MAP.md Rules link (03-product-definition/scope-boundaries) twice; the list is this step's Decision.
